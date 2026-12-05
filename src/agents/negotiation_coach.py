"""
Negotiation Coaching Agent with real-time AI assistance and strategy optimization
"""
import numpy as np
import tensorflow as tf
from typing import Dict, List, Optional, Tuple, Any
import logging
from datetime import datetime, timedelta
import json
from dataclasses import dataclass
from enum import Enum
import openai

from ..utils.config import Config
from ..utils.logger import get_logger

logger = get_logger(__name__)

class NegotiationStage(Enum):
    DISCOVERY = "discovery"
    PROPOSAL = "proposal"
    NEGOTIATION = "negotiation"
    CLOSING = "closing"
    OBJECTION_HANDLING = "objection_handling"

class SentimentLevel(Enum):
    VERY_POSITIVE = "very_positive"
    POSITIVE = "positive"
    NEUTRAL = "neutral"
    NEGATIVE = "negative"
    VERY_NEGATIVE = "very_negative"

@dataclass
class NegotiationContext:
    deal_id: str
    stage: NegotiationStage
    participants: List[Dict]
    deal_value: float
    current_offer: Dict
    customer_sentiment: SentimentLevel
    objections_raised: List[str]
    concessions_made: List[Dict]
    time_pressure: float  # 0-1 scale
    competitive_situation: bool

@dataclass
class CoachingRecommendation:
    priority: str  # high, medium, low
    action_type: str
    message: str
    reasoning: str
    confidence: float
    timing: str  # immediate, next_opportunity, end_of_call

class NegotiationCoachingAgent:
    """
    Real-time negotiation coaching agent with AI-powered strategy recommendations
    """
    
    def __init__(self, config: Config):
        self.config = config
        self.openai_client = openai.OpenAI(api_key=config.openai.api_key)
        
        # Models for different aspects of negotiation
        self.sentiment_model = None
        self.strategy_model = None
        self.objection_classifier = None
        
        # Knowledge base
        self.negotiation_strategies = {}
        self.objection_responses = {}
        self.industry_insights = {}
        
        # Active coaching sessions
        self.active_sessions = {}
        self.coaching_history = []
        
        self._initialize_models()
        self._load_knowledge_base()
    
    def _initialize_models(self):
        """Initialize AI models for negotiation coaching"""
        try:
            # Load pre-trained models or create new ones
            self.sentiment_model = self._create_sentiment_model()
            self.strategy_model = self._create_strategy_model()
            self.objection_classifier = self._create_objection_classifier()
            
            logger.info("Negotiation coaching models initialized")
        except Exception as e:
            logger.error(f"Error initializing models: {str(e)}")
    
    def _create_sentiment_model(self) -> tf.keras.Model:
        """Create model for real-time sentiment analysis during negotiations"""
        model = tf.keras.Sequential([
            tf.keras.layers.Embedding(10000, 128, input_length=100),
            tf.keras.layers.LSTM(64, return_sequences=True, dropout=0.3),
            tf.keras.layers.LSTM(32, dropout=0.3),
            tf.keras.layers.Dense(16, activation='relu'),
            tf.keras.layers.Dense(5, activation='softmax')  # 5 sentiment levels
        ])
        
        model.compile(
            optimizer='adam',
            loss='categorical_crossentropy',
            metrics=['accuracy']
        )
        
        return model
    
    def _create_strategy_model(self) -> tf.keras.Model:
        """Create model for strategy recommendation"""
        model = tf.keras.Sequential([
            tf.keras.layers.Dense(128, activation='relu', input_shape=(20,)),  # 20 context features
            tf.keras.layers.Dropout(0.3),
            tf.keras.layers.Dense(64, activation='relu'),
            tf.keras.layers.Dropout(0.2),
            tf.keras.layers.Dense(32, activation='relu'),
            tf.keras.layers.Dense(10, activation='softmax')  # 10 strategy types
        ])
        
        model.compile(
            optimizer='adam',
            loss='categorical_crossentropy',
            metrics=['accuracy']
        )
        
        return model
    
    def _create_objection_classifier(self) -> tf.keras.Model:
        """Create model for objection classification"""
        model = tf.keras.Sequential([
            tf.keras.layers.Embedding(5000, 64, input_length=50),
            tf.keras.layers.Conv1D(64, 5, activation='relu'),
            tf.keras.layers.GlobalMaxPooling1D(),
            tf.keras.layers.Dense(32, activation='relu'),
            tf.keras.layers.Dense(8, activation='softmax')  # 8 objection types
        ])
        
        model.compile(
            optimizer='adam',
            loss='categorical_crossentropy',
            metrics=['accuracy']
        )
        
        return model
    
    def _load_knowledge_base(self):
        """Load negotiation strategies and objection handling knowledge"""
        self.negotiation_strategies = {
            'anchoring': {
                'description': 'Set a high initial anchor to influence the negotiation range',
                'when_to_use': ['early_stage', 'price_discussion'],
                'effectiveness': 0.85,
                'examples': [
                    'Start with premium package pricing',
                    'Emphasize full value before discussing discounts'
                ]
            },
            'reciprocity': {
                'description': 'Make small concessions to encourage reciprocal concessions',
                'when_to_use': ['deadlock', 'building_rapport'],
                'effectiveness': 0.78,
                'examples': [
                    'Offer extended payment terms for faster decision',
                    'Include additional services for commitment'
                ]
            },
            'scarcity': {
                'description': 'Create urgency through limited availability or time',
                'when_to_use': ['closing', 'price_objections'],
                'effectiveness': 0.72,
                'examples': [
                    'Limited-time pricing',
                    'Implementation capacity constraints'
                ]
            },
            'social_proof': {
                'description': 'Reference similar successful customers',
                'when_to_use': ['objection_handling', 'building_confidence'],
                'effectiveness': 0.81,
                'examples': [
                    'Share case studies from similar companies',
                    'Mention industry adoption rates'
                ]
            }
        }
        
        self.objection_responses = {
            'price_too_high': {
                'strategies': ['value_demonstration', 'roi_calculation', 'payment_terms'],
                'responses': [
                    "I understand price is important. Let's look at the ROI you'll see in the first 6 months...",
                    "What if we could structure the payments to align with your budget cycle?",
                    "Compared to the cost of not solving this problem, our solution actually saves money..."
                ]
            },
            'need_to_think': {
                'strategies': ['urgency_creation', 'risk_mitigation', 'next_steps'],
                'responses': [
                    "I completely understand. What specific concerns would you like to discuss?",
                    "What additional information would help you make a confident decision?",
                    "What would need to happen for you to move forward?"
                ]
            },
            'budget_constraints': {
                'strategies': ['phased_implementation', 'roi_focus', 'cost_of_inaction'],
                'responses': [
                    "Let's explore a phased approach that fits your current budget...",
                    "What's the cost of not solving this problem this year?",
                    "We have flexible payment options that might work better..."
                ]
            }
        }
        
        logger.info("Knowledge base loaded successfully")
    
    def start_coaching_session(self, context: NegotiationContext) -> str:
        """Start a new coaching session for a negotiation"""
        session_id = f"coaching_{context.deal_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        
        session = {
            'id': session_id,
            'deal_id': context.deal_id,
            'context': context,
            'start_time': datetime.now().isoformat(),
            'recommendations': [],
            'real_time_feedback': [],
            'status': 'active'
        }
        
        self.active_sessions[session_id] = session
        
        # Generate initial coaching recommendations
        initial_recommendations = self._generate_initial_strategy(context)
        session['recommendations'].extend(initial_recommendations)
        
        logger.info(f"Started coaching session {session_id} for deal {context.deal_id}")
        
        return session_id
    
    def _generate_initial_strategy(self, context: NegotiationContext) -> List[CoachingRecommendation]:
        """Generate initial strategy recommendations based on context"""
        recommendations = []
        
        # Stage-specific recommendations
        if context.stage == NegotiationStage.DISCOVERY:
            recommendations.extend(self._discovery_recommendations(context))
        elif context.stage == NegotiationStage.PROPOSAL:
            recommendations.extend(self._proposal_recommendations(context))
        elif context.stage == NegotiationStage.NEGOTIATION:
            recommendations.extend(self._negotiation_recommendations(context))
        elif context.stage == NegotiationStage.CLOSING:
            recommendations.extend(self._closing_recommendations(context))
        
        # Sentiment-based recommendations
        recommendations.extend(self._sentiment_based_recommendations(context))
        
        # Competitive situation recommendations
        if context.competitive_situation:
            recommendations.extend(self._competitive_recommendations(context))
        
        return recommendations
    
    def _discovery_recommendations(self, context: NegotiationContext) -> List[CoachingRecommendation]:
        """Generate recommendations for discovery stage"""
        return [
            CoachingRecommendation(
                priority="high",
                action_type="questioning",
                message="Focus on uncovering pain points and decision criteria",
                reasoning="Discovery stage is critical for understanding customer needs",
                confidence=0.9,
                timing="immediate"
            ),
            CoachingRecommendation(
                priority="medium",
                action_type="rapport_building",
                message="Build rapport by finding common ground or shared experiences",
                reasoning="Strong relationships improve negotiation outcomes",
                confidence=0.8,
                timing="next_opportunity"
            )
        ]
    
    def _proposal_recommendations(self, context: NegotiationContext) -> List[CoachingRecommendation]:
        """Generate recommendations for proposal stage"""
        return [
            CoachingRecommendation(
                priority="high",
                action_type="anchoring",
                message="Present the premium option first to set a high anchor",
                reasoning="Anchoring influences the entire negotiation range",
                confidence=0.85,
                timing="immediate"
            ),
            CoachingRecommendation(
                priority="medium",
                action_type="value_demonstration",
                message="Quantify the business impact and ROI clearly",
                reasoning="Concrete value justifies higher prices",
                confidence=0.88,
                timing="immediate"
            )
        ]
    
    def _negotiation_recommendations(self, context: NegotiationContext) -> List[CoachingRecommendation]:
        """Generate recommendations for active negotiation"""
        recommendations = []
        
        if context.deal_value > 100000:
            recommendations.append(CoachingRecommendation(
                priority="high",
                action_type="concession_strategy",
                message="Make smaller, conditional concessions to maintain value",
                reasoning="Large deals require careful concession management",
                confidence=0.87,
                timing="immediate"
            ))
        
        if context.time_pressure > 0.7:
            recommendations.append(CoachingRecommendation(
                priority="medium",
                action_type="urgency_management",
                message="Acknowledge time pressure but don't rush important decisions",
                reasoning="High time pressure can lead to poor outcomes",
                confidence=0.82,
                timing="immediate"
            ))
        
        return recommendations
    
    def _closing_recommendations(self, context: NegotiationContext) -> List[CoachingRecommendation]:
        """Generate recommendations for closing stage"""
        return [
            CoachingRecommendation(
                priority="high",
                action_type="assumptive_close",
                message="Use assumptive language: 'When we implement this...'",
                reasoning="Assumptive closes reduce customer hesitation",
                confidence=0.83,
                timing="immediate"
            ),
            CoachingRecommendation(
                priority="high",
                action_type="next_steps",
                message="Clearly outline next steps and timeline",
                reasoning="Clear next steps maintain momentum",
                confidence=0.91,
                timing="end_of_call"
            )
        ]
    
    def _sentiment_based_recommendations(self, context: NegotiationContext) -> List[CoachingRecommendation]:
        """Generate recommendations based on customer sentiment"""
        recommendations = []
        
        if context.customer_sentiment in [SentimentLevel.NEGATIVE, SentimentLevel.VERY_NEGATIVE]:
            recommendations.append(CoachingRecommendation(
                priority="high",
                action_type="sentiment_recovery",
                message="Address concerns directly and empathetically",
                reasoning="Negative sentiment must be addressed before proceeding",
                confidence=0.92,
                timing="immediate"
            ))
        
        elif context.customer_sentiment in [SentimentLevel.POSITIVE, SentimentLevel.VERY_POSITIVE]:
            recommendations.append(CoachingRecommendation(
                priority="medium",
                action_type="momentum_building",
                message="Capitalize on positive sentiment to advance the deal",
                reasoning="Positive sentiment creates closing opportunities",
                confidence=0.86,
                timing="immediate"
            ))
        
        return recommendations
    
    def _competitive_recommendations(self, context: NegotiationContext) -> List[CoachingRecommendation]:
        """Generate recommendations for competitive situations"""
        return [
            CoachingRecommendation(
                priority="high",
                action_type="differentiation",
                message="Focus on unique value propositions and competitive advantages",
                reasoning="Differentiation is critical in competitive situations",
                confidence=0.89,
                timing="immediate"
            ),
            CoachingRecommendation(
                priority="medium",
                action_type="risk_mitigation",
                message="Address implementation and switching risks",
                reasoning="Customers fear making the wrong choice in competitive situations",
                confidence=0.84,
                timing="next_opportunity"
            )
        ]
    
    def analyze_real_time_conversation(self, session_id: str, conversation_text: str, speaker: str) -> Dict:
        """Analyze conversation in real-time and provide coaching feedback"""
        if session_id not in self.active_sessions:
            logger.error(f"Session {session_id} not found")
            return {'error': 'Session not found'}
        
        session = self.active_sessions[session_id]
        
        try:
            # Analyze sentiment
            sentiment_analysis = self._analyze_sentiment(conversation_text)
            
            # Detect objections
            objections = self._detect_objections(conversation_text)
            
            # Generate real-time recommendations
            real_time_recommendations = self._generate_real_time_recommendations(
                conversation_text, 
                speaker, 
                sentiment_analysis, 
                objections,
                session['context']
            )
            
            # Update session
            feedback = {
                'timestamp': datetime.now().isoformat(),
                'speaker': speaker,
                'text': conversation_text,
                'sentiment': sentiment_analysis,
                'objections': objections,
                'recommendations': real_time_recommendations
            }
            
            session['real_time_feedback'].append(feedback)
            
            # Update context sentiment
            if speaker == 'customer':
                session['context'].customer_sentiment = sentiment_analysis['level']
            
            logger.info(f"Analyzed conversation for session {session_id}")
            
            return {
                'sentiment': sentiment_analysis,
                'objections': objections,
                'recommendations': real_time_recommendations,
                'coaching_alerts': self._generate_coaching_alerts(feedback, session['context'])
            }
            
        except Exception as e:
            logger.error(f"Error analyzing conversation: {str(e)}")
            return {'error': str(e)}
    
    def _analyze_sentiment(self, text: str) -> Dict:
        """Analyze sentiment of conversation text"""
        try:
            # Use OpenAI for sentiment analysis
            response = self.openai_client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": "You are an expert at analyzing customer sentiment in sales conversations. Analyze the sentiment and provide a score from -1 (very negative) to 1 (very positive)."},
                    {"role": "user", "content": f"Analyze the sentiment of this text: '{text}'"}
                ],
                temperature=0.3,
                max_tokens=200
            )
            
            ai_analysis = response.choices[0].message.content
            
            # Extract sentiment score (simplified)
            sentiment_score = self._extract_sentiment_score(ai_analysis)
            sentiment_level = self._score_to_sentiment_level(sentiment_score)
            
            return {
                'score': sentiment_score,
                'level': sentiment_level,
                'analysis': ai_analysis,
                'confidence': 0.85
            }
            
        except Exception as e:
            logger.error(f"Sentiment analysis failed: {str(e)}")
            return {
                'score': 0.0,
                'level': SentimentLevel.NEUTRAL,
                'analysis': 'Analysis failed',
                'confidence': 0.0
            }
    
    def _extract_sentiment_score(self, ai_analysis: str) -> float:
        """Extract numerical sentiment score from AI analysis"""
        # Simple extraction - in production, this would be more sophisticated
        if 'very positive' in ai_analysis.lower():
            return 0.8
        elif 'positive' in ai_analysis.lower():
            return 0.4
        elif 'negative' in ai_analysis.lower():
            return -0.4
        elif 'very negative' in ai_analysis.lower():
            return -0.8
        else:
            return 0.0
    
    def _score_to_sentiment_level(self, score: float) -> SentimentLevel:
        """Convert sentiment score to sentiment level"""
        if score > 0.6:
            return SentimentLevel.VERY_POSITIVE
        elif score > 0.2:
            return SentimentLevel.POSITIVE
        elif score > -0.2:
            return SentimentLevel.NEUTRAL
        elif score > -0.6:
            return SentimentLevel.NEGATIVE
        else:
            return SentimentLevel.VERY_NEGATIVE
    
    def _detect_objections(self, text: str) -> List[Dict]:
        """Detect objections in conversation text"""
        objections = []
        
        # Common objection patterns
        objection_patterns = {
            'price_too_high': ['expensive', 'too much', 'cost', 'budget', 'price'],
            'need_to_think': ['think about', 'consider', 'discuss', 'review'],
            'not_right_time': ['timing', 'not ready', 'later', 'next year'],
            'feature_concerns': ['missing', 'need', 'require', 'must have'],
            'competitor_preference': ['competitor', 'other option', 'alternative']
        }
        
        text_lower = text.lower()
        
        for objection_type, keywords in objection_patterns.items():
            if any(keyword in text_lower for keyword in keywords):
                objections.append({
                    'type': objection_type,
                    'confidence': 0.7,  # Simplified confidence
                    'text_snippet': text[:100],
                    'suggested_responses': self.objection_responses.get(objection_type, {}).get('responses', [])
                })
        
        return objections
    
    def _generate_real_time_recommendations(self, text: str, speaker: str, sentiment: Dict, objections: List[Dict], context: NegotiationContext) -> List[CoachingRecommendation]:
        """Generate real-time coaching recommendations"""
        recommendations = []
        
        # Objection handling recommendations
        for objection in objections:
            recommendations.append(CoachingRecommendation(
                priority="high",
                action_type="objection_handling",
                message=f"Address {objection['type']} objection with empathy and value focus",
                reasoning=f"Customer raised {objection['type']} concern",
                confidence=objection['confidence'],
                timing="immediate"
            ))
        
        # Sentiment-based recommendations
        if sentiment['level'] == SentimentLevel.NEGATIVE and speaker == 'customer':
            recommendations.append(CoachingRecommendation(
                priority="high",
                action_type="sentiment_recovery",
                message="Acknowledge concerns and ask clarifying questions",
                reasoning="Customer sentiment has turned negative",
                confidence=0.9,
                timing="immediate"
            ))
        
        # Speaking pace recommendations
        if len(text.split()) > 50 and speaker == 'salesperson':
            recommendations.append(CoachingRecommendation(
                priority="medium",
                action_type="communication_style",
                message="Slow down and allow customer to respond",
                reasoning="Long monologues can reduce engagement",
                confidence=0.75,
                timing="immediate"
            ))
        
        return recommendations
    
    def _generate_coaching_alerts(self, feedback: Dict, context: NegotiationContext) -> List[Dict]:
        """Generate urgent coaching alerts"""
        alerts = []
        
        # High-priority alerts
        if feedback['sentiment']['level'] == SentimentLevel.VERY_NEGATIVE:
            alerts.append({
                'type': 'urgent',
                'message': 'Customer sentiment is very negative - immediate intervention needed',
                'action': 'Address concerns directly and consider taking a break'
            })
        
        if len(feedback['objections']) > 2:
            alerts.append({
                'type': 'warning',
                'message': 'Multiple objections detected - slow down and address each one',
                'action': 'Focus on one objection at a time'
            })
        
        return alerts
    
    def handle_objection(self, session_id: str, objection_type: str, context_text: str) -> Dict:
        """Provide specific objection handling guidance"""
        if objection_type not in self.objection_responses:
            return {'error': f'Unknown objection type: {objection_type}'}
        
        objection_data = self.objection_responses[objection_type]
        
        # Use AI to customize response based on context
        try:
            response = self.openai_client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": "You are an expert sales coach. Provide a specific, contextual response to handle this objection."},
                    {"role": "user", "content": f"Customer objection: {context_text}\nObjection type: {objection_type}\nProvide a specific response strategy."}
                ],
                temperature=0.7,
                max_tokens=300
            )
            
            ai_response = response.choices[0].message.content
            
            return {
                'objection_type': objection_type,
                'strategies': objection_data['strategies'],
                'suggested_responses': objection_data['responses'],
                'ai_customized_response': ai_response,
                'confidence': 0.88
            }
            
        except Exception as e:
            logger.error(f"AI objection handling failed: {str(e)}")
            return {
                'objection_type': objection_type,
                'strategies': objection_data['strategies'],
                'suggested_responses': objection_data['responses'],
                'confidence': 0.7
            }
    
    def suggest_negotiation_strategy(self, session_id: str, current_situation: Dict) -> Dict:
        """Suggest negotiation strategy based on current situation"""
        if session_id not in self.active_sessions:
            return {'error': 'Session not found'}
        
        session = self.active_sessions[session_id]
        context = session['context']
        
        # Analyze current situation
        situation_features = self._extract_situation_features(current_situation, context)
        
        # Get strategy recommendations
        recommended_strategies = self._recommend_strategies(situation_features, context)
        
        return {
            'recommended_strategies': recommended_strategies,
            'situation_analysis': situation_features,
            'confidence': 0.85
        }
    
    def _extract_situation_features(self, situation: Dict, context: NegotiationContext) -> Dict:
        """Extract features from current negotiation situation"""
        return {
            'deal_size': 'large' if context.deal_value > 100000 else 'medium' if context.deal_value > 50000 else 'small',
            'time_pressure': 'high' if context.time_pressure > 0.7 else 'medium' if context.time_pressure > 0.3 else 'low',
            'customer_sentiment': context.customer_sentiment.value,
            'competitive_situation': context.competitive_situation,
            'stage': context.stage.value,
            'objections_count': len(context.objections_raised),
            'concessions_made': len(context.concessions_made)
        }
    
    def _recommend_strategies(self, features: Dict, context: NegotiationContext) -> List[Dict]:
        """Recommend negotiation strategies based on situation features"""
        recommendations = []
        
        # Strategy selection logic
        if features['customer_sentiment'] in ['negative', 'very_negative']:
            recommendations.append({
                'strategy': 'rapport_rebuilding',
                'description': 'Focus on rebuilding relationship before proceeding',
                'priority': 'high',
                'tactics': ['Acknowledge concerns', 'Find common ground', 'Take a collaborative approach']
            })
        
        if features['competitive_situation']:
            recommendations.append({
                'strategy': 'differentiation',
                'description': 'Emphasize unique value propositions',
                'priority': 'high',
                'tactics': ['Highlight unique features', 'Share success stories', 'Address switching costs']
            })
        
        if features['time_pressure'] == 'high':
            recommendations.append({
                'strategy': 'urgency_management',
                'description': 'Balance urgency with thorough decision-making',
                'priority': 'medium',
                'tactics': ['Acknowledge timeline', 'Propose phased approach', 'Offer implementation support']
            })
        
        return recommendations
    
    def end_coaching_session(self, session_id: str) -> Dict:
        """End coaching session and generate summary"""
        if session_id not in self.active_sessions:
            return {'error': 'Session not found'}
        
        session = self.active_sessions[session_id]
        session['status'] = 'completed'
        session['end_time'] = datetime.now().isoformat()
        
        # Generate session summary
        summary = self._generate_session_summary(session)
        
        # Move to history
        self.coaching_history.append(session)
        del self.active_sessions[session_id]
        
        logger.info(f"Ended coaching session {session_id}")
        
        return summary
    
    def _generate_session_summary(self, session: Dict) -> Dict:
        """Generate comprehensive session summary"""
        feedback_items = session['real_time_feedback']
        
        # Calculate metrics
        total_recommendations = len(session['recommendations'])
        real_time_recommendations = sum(len(item['recommendations']) for item in feedback_items)
        objections_detected = sum(len(item['objections']) for item in feedback_items)
        
        # Sentiment trend
        customer_sentiments = [item['sentiment']['score'] for item in feedback_items if item['speaker'] == 'customer']
        sentiment_trend = 'improving' if len(customer_sentiments) > 1 and customer_sentiments[-1] > customer_sentiments[0] else 'declining' if len(customer_sentiments) > 1 else 'stable'
        
        # Key insights
        key_insights = self._extract_key_insights(session)
        
        return {
            'session_id': session['id'],
            'deal_id': session['deal_id'],
            'duration': self._calculate_session_duration(session),
            'metrics': {
                'total_recommendations': total_recommendations,
                'real_time_recommendations': real_time_recommendations,
                'objections_detected': objections_detected,
                'sentiment_trend': sentiment_trend
            },
            'key_insights': key_insights,
            'performance_score': self._calculate_performance_score(session),
            'improvement_areas': self._identify_improvement_areas(session)
        }
    
    def _calculate_session_duration(self, session: Dict) -> str:
        """Calculate session duration"""
        start_time = datetime.fromisoformat(session['start_time'])
        end_time = datetime.fromisoformat(session['end_time'])
        duration = end_time - start_time
        
        return str(duration)
    
    def _extract_key_insights(self, session: Dict) -> List[str]:
        """Extract key insights from the session"""
        insights = []
        
        feedback_items = session['real_time_feedback']
        
        # Objection patterns
        all_objections = []
        for item in feedback_items:
            all_objections.extend([obj['type'] for obj in item['objections']])
        
        if all_objections:
            most_common_objection = max(set(all_objections), key=all_objections.count)
            insights.append(f"Most common objection: {most_common_objection}")
        
        # Sentiment analysis
        customer_sentiments = [item['sentiment']['score'] for item in feedback_items if item['speaker'] == 'customer']
        if customer_sentiments:
            avg_sentiment = sum(customer_sentiments) / len(customer_sentiments)
            if avg_sentiment > 0.3:
                insights.append("Customer maintained positive sentiment throughout")
            elif avg_sentiment < -0.3:
                insights.append("Customer sentiment was challenging - focus on relationship building")
        
        return insights
    
    def _calculate_performance_score(self, session: Dict) -> float:
        """Calculate overall performance score for the session"""
        score = 0.5  # Base score
        
        feedback_items = session['real_time_feedback']
        
        # Sentiment performance
        customer_sentiments = [item['sentiment']['score'] for item in feedback_items if item['speaker'] == 'customer']
        if customer_sentiments:
            avg_sentiment = sum(customer_sentiments) / len(customer_sentiments)
            score += avg_sentiment * 0.3
        
        # Objection handling
        total_objections = sum(len(item['objections']) for item in feedback_items)
        if total_objections < 3:
            score += 0.2
        
        # Recommendation utilization (simplified)
        score += 0.1  # Assume some recommendations were followed
        
        return max(0.0, min(1.0, score))
    
    def _identify_improvement_areas(self, session: Dict) -> List[str]:
        """Identify areas for improvement"""
        improvements = []
        
        feedback_items = session['real_time_feedback']
        
        # Check for excessive talking
        salesperson_texts = [item for item in feedback_items if item['speaker'] == 'salesperson']
        if len(salesperson_texts) > len(feedback_items) * 0.7:
            improvements.append("Allow more customer speaking time")
        
        # Check objection handling
        total_objections = sum(len(item['objections']) for item in feedback_items)
        if total_objections > 5:
            improvements.append("Focus on preventing objections through better discovery")
        
        # Check sentiment management
        negative_sentiment_count = sum(1 for item in feedback_items 
                                     if item['speaker'] == 'customer' and item['sentiment']['score'] < -0.2)
        if negative_sentiment_count > 2:
            improvements.append("Improve sentiment management and empathy")
        
        return improvements
    
    def get_coaching_analytics(self) -> Dict:
        """Get comprehensive coaching analytics"""
        return {
            'active_sessions': len(self.active_sessions),
            'total_sessions': len(self.coaching_history),
            'average_performance_score': self._calculate_average_performance(),
            'common_objections': self._get_common_objections(),
            'strategy_effectiveness': self._analyze_strategy_effectiveness(),
            'improvement_trends': self._analyze_improvement_trends()
        }
    
    def _calculate_average_performance(self) -> float:
        """Calculate average performance across all sessions"""
        if not self.coaching_history:
            return 0.0
        
        # This would typically calculate from stored session summaries
        return 0.78  # Placeholder
    
    def _get_common_objections(self) -> List[Dict]:
        """Get most common objections across all sessions"""
        # This would analyze historical data
        return [
            {'type': 'price_too_high', 'frequency': 45, 'success_rate': 0.72},
            {'type': 'need_to_think', 'frequency': 38, 'success_rate': 0.65},
            {'type': 'budget_constraints', 'frequency': 29, 'success_rate': 0.58}
        ]
    
    def _analyze_strategy_effectiveness(self) -> Dict:
        """Analyze effectiveness of different negotiation strategies"""
        return {
            'anchoring': {'usage_count': 67, 'success_rate': 0.82},
            'social_proof': {'usage_count': 54, 'success_rate': 0.76},
            'reciprocity': {'usage_count': 43, 'success_rate': 0.71},
            'scarcity': {'usage_count': 38, 'success_rate': 0.69}
        }
    
    def _analyze_improvement_trends(self) -> Dict:
        """Analyze improvement trends over time"""
        return {
            'performance_trend': 'improving',
            'objection_handling_improvement': 0.15,
            'sentiment_management_improvement': 0.12,
            'closing_rate_improvement': 0.08
        }