from langgraph.graph import StateGraph, END
from langchain.chat_models import ChatOpenAI
from langchain.prompts import ChatPromptTemplate
from langchain.chains import LLMChain
from supabase import create_client, Client
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import os

# Supabase credentials (ensure these are set in your environment)
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# LangChain setup
llm = ChatOpenAI(model="gpt-4", temperature=0.3)
prompt = ChatPromptTemplate.from_template(
    "Extract the user's sales intent and urgency from this text:\n\n{transcript}"
)
intent_chain = LLMChain(llm=llm, prompt=prompt)

# Mock implementations
def riva_verify_contact(input_data):
    return {
        "name": "Jane Doe",
        "email": "jane.doe@example.com",
        "phone": "+1234567890",
        "company": "OpenAI Inc.",
        "job_title": "VP of Marketing"
    }

def crunchbase_lookup(company_name):
    return {
        "company": company_name,
        "employee_count": 150,
        "funding_rounds": 3,
        "industry": "AI",
        "revenue": "15M",
        "tech_stack": ["Python", "FastAPI", "Postgres"]
    }

def estimate_budget(size, funding):
    if size > 100 and funding >= 3:
        return "$10k-$50k"
    else:
        return "$1k-$5k"

# LangGraph Node Functions
def VerifyContact(state):
    verified = riva_verify_contact(state["raw_input"])
    return {**state, "verified_contact": verified}

def EnrichCompanyData(state):
    company_data = crunchbase_lookup(state["verified_contact"]["company"])
    return {**state, "company_data": company_data}

def AnalyzeIntent(state):
    result = intent_chain.run({"transcript": state["raw_input"]})
    return {**state, "intent_data": {
        "intent": result,
        "urgency_score": 0.87  # Optionally compute with additional logic
    }}

def QualifyBudget(state):
    budget = estimate_budget(
        state["company_data"].get("employee_count"),
        state["company_data"].get("funding_rounds")
    )
    return {**state, "estimated_budget": budget}

def CheckAuthority(state):
    title = state["verified_contact"].get("job_title", "").lower()
    is_auth = any(role in title for role in ["vp", "head", "director", "cxo", "founder"])
    return {**state, "decision_maker": is_auth, "authority_confidence": 0.8 if is_auth else 0.4}

def EstimateTimeline(state):
    urgency = state["intent_data"]["urgency_score"]
    if urgency > 0.8:
        timeline = "immediate"
    elif urgency > 0.5:
        timeline = "3-6 months"
    else:
        timeline = "long-term"
    return {**state, "estimated_timeline": timeline}

def SaveToSupabase(state):
    data = {
        "name": state["verified_contact"]["name"],
        "email": state["verified_contact"]["email"],
        "company": state["verified_contact"]["company"],
        "budget": state["estimated_budget"],
        "decision_maker": state["decision_maker"],
        "urgency": state["intent_data"]["urgency_score"],
        "timeline": state["estimated_timeline"]
    }
    supabase.table("lead_qualification").insert(data).execute()
    return state

# LangGraph DAG
workflow = StateGraph()
workflow.add_node("VerifyContact", VerifyContact)
workflow.add_node("EnrichCompanyData", EnrichCompanyData)
workflow.add_node("AnalyzeIntent", AnalyzeIntent)
workflow.add_node("QualifyBudget", QualifyBudget)
workflow.add_node("CheckAuthority", CheckAuthority)
workflow.add_node("EstimateTimeline", EstimateTimeline)
workflow.add_node("SaveToSupabase", SaveToSupabase)

workflow.set_entry_point("VerifyContact")
workflow.add_edge("VerifyContact", "EnrichCompanyData")
workflow.add_edge("EnrichCompanyData", "AnalyzeIntent")
workflow.add_edge("AnalyzeIntent", "QualifyBudget")
workflow.add_edge("QualifyBudget", "CheckAuthority")
workflow.add_edge("CheckAuthority", "EstimateTimeline")
workflow.add_edge("EstimateTimeline", "SaveToSupabase")
workflow.add_edge("SaveToSupabase", END)

# Compile the graph
graph_app = workflow.compile()

# FastAPI setup
api = FastAPI()
api.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@api.post("/qualify")
async def qualify(request: Request):
    body = await request.json()
    input_text = body.get("input")
    result = graph_app.invoke({"raw_input": input_text})
    return result

if __name__ == "__main__":
    uvicorn.run(api, host="0.0.0.0", port=8000)
