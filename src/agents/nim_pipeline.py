from langgraph.graph import Graph
from langchain_openai import ChatOpenAI
from nvidia_nim import NIM

# Initialize LLM and NIM microservice
llm = ChatOpenAI(model="gpt-4o", temperature=0.7)
nim = NIM(model="llama-3.3-70b", api_key="your_nim_key")

# Define graph for lead-to-close workflow
workflow = Graph()
workflow.add_node("score_lead", nim.score_lead)
workflow.add_node("draft_email", nim.draft_email)
workflow.add_edge("score_lead", "draft_email")
workflow.set_entry_point("score_lead")

# Function to run the NIM workflow
def run_nim_agent(input_data):
    return workflow.run(input_data=input_data)
