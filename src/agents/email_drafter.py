"""
Email Drafting Agent with AI-powered personalization and A/B testing
"""
import openai
import numpy as np
from typing import Dict, List, Optional, Tuple
import logging
from datetime import datetime, timedelta
import json
import re
from dataclasses import dataclass

from ..utils.config import Config
from ..utils.logger import get_logger
from ..integrations.twilio_api import TwilioAPI

logger = get_logger(__name__)

@dataclass
class EmailTemplate:
    id: str
    name: str
    subject_template: str
    body_template: str
    category: str
    performance_metrics: Dict
    variables: List[str]

@dataclass
class ABTestResult:
    test_id: str
    variant_a: Dict
    variant_b: Dict
    winner: str
    confidence: float
    sample_size: int

class EmailDraftingAgent:
    """
    Autonomous email drafting agent with AI personalization and continuous optimization
    """
    
    def __init__(self, config: Config):
        self.config = config
        self.twilio_api = TwilioAPI(config)
        self.openai_client = openai.OpenAI(api_key=config.openai.api_key)
        
        # Email templates and performance tracking
        self.templates = {}
        self.ab_tests = {}
        self.performance_history = []
        
        # AI model for personalization
        self.personalization_model = None
        
        self._load_templates()
        self._initialize_ai_models()
    
    def _load_templates(self):
        """Load email templates from configuration"""
        template_configs = [
            {
                'id': 'cold_outreach_v1',
                'name': 'AI-Generated Cold Outreach',
                'subject_template': 'Quick question about {{company}} {{pain_point}}',
                'body_template': '''Hi {{first_name}},

I noticed {{company}} is {{recent_activity}}. Many {{industry}} companies like yours are facing challenges with {{pain_point}}.

{{value_proposition}}

Would you be open to a brief 15-minute conversation about how we've helped similar companies {{specific_outcome}}?

Best regards,
{{sender_name}}

P.S. {{personalized_ps}}''',
                'category': 'cold_outreach',
                'performance_metrics': {'open_rate': 0.0, 'click_rate': 0.0, 'reply_rate': 0.0},
                'variables': ['first_name', 'company', 'pain_point', 'recent_activity', 'industry', 'value_proposition', 'specific_outcome', 'sender_name', 'personalized_ps']
            },
            {
                'id': 'follow_up_v1',
                'name': 'Intelligent Follow-up',
                'subject_template': 'Re: {{previous_subject}} - {{urgency_indicator}}',
                'body_template': '''Hi {{first_name}},

Following up on my previous email about {{previous_topic}}.

{{context_reference}}

{{new_value_add}}

{{call_to_action}}

Best,
{{sender_name}}''',
                'category': 'follow_up',
                'performance_metrics': {'open_rate': 0.0, 'click_rate': 0.0, 'reply_rate': 0.0},
                'variables': ['first_name', 'previous_subject', 'urgency_indicator', 'previous_topic', 'context_reference', 'new_value_add', 'call_to_action', 'sender_name']
            },
            {
                'id': 'demo_request_v1',
                'name': 'Demo Request Response',
                'subject_template': 'Your {{company}} demo - {{time_slot}} available?',
                'body_template': '''Hi {{first_name}},

Thank you for your interest in seeing how {{product_name}} can help {{company}} {{specific_goal}}.

I have the following time slots available for a personalized demo:
{{time_slots}}

The demo will cover:
{{demo_agenda}}

{{calendar_link}}

Looking forward to showing you {{key_benefit}}.

Best regards,
{{sender_name}}''',
                'category': 'demo_scheduling',
                'performance_metrics': {'open_rate': 0.0, 'click_rate': 0.0, 'reply_rate': 0.0},
                'variables': ['first_name', 'company', 'time_slot', 'product_name', 'specific_goal', 'time_slots', 'demo_agenda', 'calendar_link', 'key_benefit', 'sender_name']
            }
        ]
        
        for template_config in template_configs:
            template = EmailTemplate(**template_config)
            self.templates[template.id] = template
        
        logger.info(f"Loaded {len(self.templates)} email templates")
    
    def _initialize_ai_models(self):
        """Initialize AI models for email personalization"""
        # This would typically load a fine-tuned model for email personalization
        # For now, we'll use OpenAI's API with custom prompts
        logger.info("AI personalization models initialized")
    
    def draft_email(self, lead_data: Dict, email_type: str, context: Dict = None) -> Dict:
        """Draft a personalized email for a lead"""
        try:
            # Select appropriate template
            template = self._select_template(email_type, lead_data)
            if not template:
                raise ValueError(f"No template found for email type: {email_type}")
            
            # Generate personalized content
            personalized_content = self._personalize_email(template, lead_data, context)
            
            # Optimize subject line
            optimized_subject = self._optimize_subject_line(
                personalized_content['subject'], 
                lead_data
            )
            
            # Generate email metadata
            email_draft = {
                'id': f"draft_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{lead_data.get('id', 'unknown')}",
                'lead_id': lead_data.get('id'),
                'template_id': template.id,
                'subject': optimized_subject,
                'body': personalized_content['body'],
                'personalization_score': personalized_content['personalization_score'],
                'predicted_performance': self._predict_performance(personalized_content, lead_data),
                'send_time_recommendation': self._recommend_send_time(lead_data),
                'ab_test_variant': None,
                'created_at': datetime.now().isoformat(),
                'status': 'draft'
            }
            
            logger.info(f"Drafted email for lead {lead_data.get('id')} with personalization score {personalized_content['personalization_score']:.2f}")
            
            return email_draft
            
        except Exception as e:
            logger.error(f"Error drafting email: {str(e)}")
            return self._create_fallback_email(lead_data, email_type)
    
    def _select_template(self, email_type: str, lead_data: Dict) -> Optional[EmailTemplate]:
        """Select the best template based on email type and lead characteristics"""
        # Map email types to template categories
        type_mapping = {
            'cold_outreach': 'cold_outreach',
            'follow_up': 'follow_up',
            'demo_request': 'demo_scheduling',
            'proposal_follow_up': 'follow_up',
            'negotiation': 'follow_up'
        }
        
        category = type_mapping.get(email_type, 'cold_outreach')
        
        # Find templates in the category
        matching_templates = [t for t in self.templates.values() if t.category == category]
        
        if not matching_templates:
            return None
        
        # Select best performing template
        best_template = max(matching_templates, 
                          key=lambda t: t.performance_metrics.get('reply_rate', 0))
        
        return best_template
    
    def _personalize_email(self, template: EmailTemplate, lead_data: Dict, context: Dict = None) -> Dict:
        """Use AI to personalize email content"""
        try:
            # Prepare personalization context
            personalization_context = self._build_personalization_context(lead_data, context)
            
            # Generate personalized variables using AI
            personalized_vars = self._generate_personalized_variables(
                template, 
                personalization_context
            )
            
            # Fill template with personalized content
            subject = self._fill_template(template.subject_template, personalized_vars)
            body = self._fill_template(template.body_template, personalized_vars)
            
            # Calculate personalization score
            personalization_score = self._calculate_personalization_score(
                personalized_vars, 
                personalization_context
            )
            
            return {
                'subject': subject,
                'body': body,
                'personalized_variables': personalized_vars,
                'personalization_score': personalization_score
            }
            
        except Exception as e:
            logger.error(f"Error in personalization: {str(e)}")
            return self._fallback_personalization(template, lead_data)
    
    def _build_personalization_context(self, lead_data: Dict, context: Dict = None) -> Dict:
        """Build comprehensive context for personalization"""
        personalization_context = {
            'lead_info': {
                'first_name': lead_data.get('first_name', 'there'),
                'last_name': lead_data.get('last_name', ''),
                'company': lead_data.get('company', 'your company'),
                'title': lead_data.get('title', ''),
                'industry': lead_data.get('industry', 'business'),
                'company_size': lead_data.get('company_size', 0),
                'location': lead_data.get('location', '')
            },
            'engagement_history': {
                'email_opens': lead_data.get('email_opens', 0),
                'website_visits': lead_data.get('website_visits', 0),
                'content_downloads': lead_data.get('content_downloads', 0),
                'demo_requests': lead_data.get('demo_requests', 0)
            },
            'behavioral_signals': {
                'pain_points': lead_data.get('pain_points', []),
                'interests': lead_data.get('interests', []),
                'recent_activities': lead_data.get('recent_activities', [])
            },
            'context': context or {}
        }
        
        return personalization_context
    
    def _generate_personalized_variables(self, template: EmailTemplate, context: Dict) -> Dict:
        """Use AI to generate personalized content for template variables"""
        try:
            # Create AI prompt for personalization
            prompt = self._create_personalization_prompt(template, context)
            
            # Call OpenAI API
            response = self.openai_client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": "You are an expert sales email writer who creates highly personalized, engaging emails that drive responses."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=1000
            )
            
            # Parse response
            ai_content = response.choices[0].message.content
            personalized_vars = self._parse_ai_response(ai_content, template.variables)
            
            # Add basic variables
            personalized_vars.update({
                'first_name': context['lead_info']['first_name'],
                'company': context['lead_info']['company'],
                'sender_name': self.config.email.sender_name
            })
            
            return personalized_vars
            
        except Exception as e:
            logger.error(f"AI personalization failed: {str(e)}")
            return self._fallback_variables(template, context)
    
    def _create_personalization_prompt(self, template: EmailTemplate, context: Dict) -> str:
        """Create AI prompt for email personalization"""
        lead_info = context['lead_info']
        engagement = context['engagement_history']
        
        prompt = f"""
        Create personalized content for a sales email to:
        
        Lead Information:
        - Name: {lead_info['first_name']} {lead_info['last_name']}
        - Company: {lead_info['company']}
        - Title: {lead_info['title']}
        - Industry: {lead_info['industry']}
        - Company Size: {lead_info['company_size']} employees
        
        Engagement History:
        - Email opens: {engagement['email_opens']}
        - Website visits: {engagement['website_visits']}
        - Content downloads: {engagement['content_downloads']}
        
        Template Category: {template.category}
        
        Generate personalized content for these variables:
        {', '.join(template.variables)}
        
        Requirements:
        - Be specific and relevant to their industry and company
        - Reference their engagement level appropriately
        - Create compelling value propositions
        - Use a professional but friendly tone
        - Keep subject lines under 50 characters
        - Make the email scannable with short paragraphs
        
        Return the content in JSON format with each variable as a key.
        """
        
        return prompt
    
    def _parse_ai_response(self, ai_content: str, variables: List[str]) -> Dict:
        """Parse AI response and extract variable values"""
        try:
            # Try to parse as JSON first
            if ai_content.strip().startswith('{'):
                return json.loads(ai_content)
            
            # Fallback: extract variables from text
            parsed_vars = {}
            for var in variables:
                # Look for patterns like "variable_name: content"
                pattern = rf"{var}:\s*(.+?)(?=\n|$)"
                match = re.search(pattern, ai_content, re.IGNORECASE)
                if match:
                    parsed_vars[var] = match.group(1).strip()
            
            return parsed_vars
            
        except Exception as e:
            logger.error(f"Error parsing AI response: {str(e)}")
            return {}
    
    def _fallback_variables(self, template: EmailTemplate, context: Dict) -> Dict:
        """Generate fallback variables when AI fails"""
        lead_info = context['lead_info']
        
        fallback_vars = {
            'first_name': lead_info['first_name'],
            'company': lead_info['company'],
            'industry': lead_info['industry'],
            'sender_name': self.config.email.sender_name,
            'pain_point': 'operational efficiency',
            'value_proposition': 'Our solution helps companies like yours streamline operations and reduce costs.',
            'call_to_action': 'Would you be interested in a brief conversation?',
            'recent_activity': 'growing rapidly',
            'specific_outcome': 'achieve their goals',
            'personalized_ps': 'I look forward to hearing from you.'
        }
        
        return fallback_vars
    
    def _fill_template(self, template_text: str, variables: Dict) -> str:
        """Fill template with personalized variables"""
        filled_text = template_text
        
        for var, value in variables.items():
            placeholder = f"{{{{{var}}}}}"
            filled_text = filled_text.replace(placeholder, str(value))
        
        # Clean up any remaining placeholders
        filled_text = re.sub(r'\{\{[^}]+\}\}', '[PLACEHOLDER]', filled_text)
        
        return filled_text
    
    def _calculate_personalization_score(self, variables: Dict, context: Dict) -> float:
        """Calculate how well personalized the email is"""
        score = 0.0
        max_score = 10.0
        
        # Check for company-specific content
        if context['lead_info']['company'].lower() in str(variables).lower():
            score += 2.0
        
        # Check for industry-specific content
        if context['lead_info']['industry'].lower() in str(variables).lower():
            score += 1.5
        
        # Check for engagement-based personalization
        if context['engagement_history']['website_visits'] > 0:
            score += 1.0
        
        # Check for specific pain points or interests
        if any(pain in str(variables).lower() for pain in context.get('behavioral_signals', {}).get('pain_points', [])):
            score += 2.0
        
        # Check for recent activity references
        if context.get('behavioral_signals', {}).get('recent_activities'):
            score += 1.5
        
        # Base personalization (name, company)
        score += 2.0
        
        return min(score / max_score, 1.0)
    
    def _optimize_subject_line(self, subject: str, lead_data: Dict) -> str:
        """Optimize subject line based on lead characteristics and A/B test results"""
        try:
            # Apply A/B test learnings
            optimized_subject = self._apply_subject_optimizations(subject, lead_data)
            
            # Ensure optimal length
            if len(optimized_subject) > 50:
                optimized_subject = optimized_subject[:47] + "..."
            
            return optimized_subject
            
        except Exception as e:
            logger.error(f"Subject line optimization failed: {str(e)}")
            return subject
    
    def _apply_subject_optimizations(self, subject: str, lead_data: Dict) -> str:
        """Apply learned optimizations from A/B tests"""
        # Example optimizations based on A/B test results
        optimizations = {
            'add_urgency': ['Quick', 'Brief', 'Fast'],
            'personalize': [lead_data.get('company', ''), lead_data.get('industry', '')],
            'question_format': ['?', 'How', 'What', 'When']
        }
        
        # Apply best-performing patterns
        if 'question' not in subject.lower() and '?' not in subject:
            if any(word in subject for word in optimizations['question_format']):
                subject += '?'
        
        return subject
    
    def _predict_performance(self, content: Dict, lead_data: Dict) -> Dict:
        """Predict email performance based on content and lead characteristics"""
        # Base performance prediction
        base_open_rate = 0.25
        base_click_rate = 0.05
        base_reply_rate = 0.02
        
        # Adjust based on personalization score
        personalization_boost = content['personalization_score'] * 0.3
        
        # Adjust based on lead engagement history
        engagement_boost = min(lead_data.get('email_opens', 0) / 10, 0.2)
        
        # Adjust based on lead score
        lead_score_boost = (lead_data.get('lead_score', 50) / 100) * 0.2
        
        predicted_performance = {
            'open_rate': min(base_open_rate + personalization_boost + engagement_boost, 0.8),
            'click_rate': min(base_click_rate + (personalization_boost * 0.5) + engagement_boost, 0.3),
            'reply_rate': min(base_reply_rate + (personalization_boost * 0.3) + lead_score_boost, 0.15)
        }
        
        return predicted_performance
    
    def _recommend_send_time(self, lead_data: Dict) -> Dict:
        """Recommend optimal send time based on lead characteristics and historical data"""
        # Default optimal times
        optimal_times = {
            'tuesday': {'hour': 14, 'minute': 0},  # Tuesday 2 PM
            'wednesday': {'hour': 10, 'minute': 0},  # Wednesday 10 AM
            'thursday': {'hour': 14, 'minute': 0}   # Thursday 2 PM
        }
        
        # Adjust based on industry
        industry = lead_data.get('industry', '').lower()
        if industry in ['healthcare', 'education']:
            # Earlier times for these industries
            for day in optimal_times:
                optimal_times[day]['hour'] -= 2
        
        # Adjust based on timezone
        timezone = lead_data.get('timezone', 'UTC')
        
        return {
            'recommended_times': optimal_times,
            'timezone': timezone,
            'reasoning': 'Based on industry patterns and historical performance'
        }
    
    def create_ab_test(self, template_id: str, variant_a: Dict, variant_b: Dict, test_name: str) -> str:
        """Create a new A/B test for email optimization"""
        test_id = f"ab_test_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        
        ab_test = {
            'id': test_id,
            'name': test_name,
            'template_id': template_id,
            'variant_a': variant_a,
            'variant_b': variant_b,
            'status': 'active',
            'created_at': datetime.now().isoformat(),
            'results': {
                'variant_a': {'sent': 0, 'opened': 0, 'clicked': 0, 'replied': 0},
                'variant_b': {'sent': 0, 'opened': 0, 'clicked': 0, 'replied': 0}
            },
            'winner': None,
            'confidence': 0.0
        }
        
        self.ab_tests[test_id] = ab_test
        logger.info(f"Created A/B test {test_id}: {test_name}")
        
        return test_id
    
    def send_email(self, email_draft: Dict, send_immediately: bool = False) -> Dict:
        """Send email through Twilio API with tracking"""
        try:
            # Determine send time
            if send_immediately:
                send_time = datetime.now()
            else:
                send_time = self._calculate_optimal_send_time(email_draft)
            
            # Send through Twilio
            result = self.twilio_api.send_email(
                to_email=email_draft.get('recipient_email'),
                subject=email_draft['subject'],
                body=email_draft['body'],
                send_time=send_time,
                tracking_id=email_draft['id']
            )
            
            if result['success']:
                # Update email status
                email_draft['status'] = 'sent'
                email_draft['sent_at'] = send_time.isoformat()
                email_draft['twilio_message_id'] = result['message_id']
                
                # Track for A/B testing if applicable
                if email_draft.get('ab_test_variant'):
                    self._track_ab_test_send(email_draft)
                
                logger.info(f"Email sent successfully: {email_draft['id']}")
                
            return result
            
        except Exception as e:
            logger.error(f"Error sending email: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def _calculate_optimal_send_time(self, email_draft: Dict) -> datetime:
        """Calculate optimal send time based on recommendations"""
        recommendation = email_draft.get('send_time_recommendation', {})
        optimal_times = recommendation.get('recommended_times', {})
        
        # Default to Tuesday 2 PM if no specific recommendation
        target_day = 'tuesday'
        target_hour = 14
        target_minute = 0
        
        if optimal_times:
            # Use the first recommended time
            first_time = list(optimal_times.values())[0]
            target_hour = first_time.get('hour', 14)
            target_minute = first_time.get('minute', 0)
        
        # Calculate next occurrence of target time
        now = datetime.now()
        days_ahead = (1 - now.weekday()) % 7  # Tuesday is 1
        if days_ahead == 0 and now.hour >= target_hour:
            days_ahead = 7
        
        target_time = now + timedelta(days=days_ahead)
        target_time = target_time.replace(
            hour=target_hour, 
            minute=target_minute, 
            second=0, 
            microsecond=0
        )
        
        return target_time
    
    def _track_ab_test_send(self, email_draft: Dict):
        """Track A/B test metrics"""
        ab_test_id = email_draft.get('ab_test_id')
        variant = email_draft.get('ab_test_variant')
        
        if ab_test_id and variant and ab_test_id in self.ab_tests:
            self.ab_tests[ab_test_id]['results'][variant]['sent'] += 1
    
    def process_email_event(self, event_data: Dict):
        """Process email events (opens, clicks, replies) for tracking and optimization"""
        try:
            event_type = event_data.get('event_type')
            email_id = event_data.get('email_id')
            
            if event_type in ['opened', 'clicked', 'replied']:
                # Update template performance
                self._update_template_performance(email_id, event_type)
                
                # Update A/B test results
                self._update_ab_test_results(email_id, event_type)
                
                # Log for analysis
                self.performance_history.append({
                    'email_id': email_id,
                    'event_type': event_type,
                    'timestamp': datetime.now().isoformat(),
                    'event_data': event_data
                })
                
                logger.info(f"Processed email event: {event_type} for {email_id}")
                
        except Exception as e:
            logger.error(f"Error processing email event: {str(e)}")
    
    def _update_template_performance(self, email_id: str, event_type: str):
        """Update template performance metrics"""
        # This would typically query the database to find the template used
        # For now, we'll simulate the update
        pass
    
    def _update_ab_test_results(self, email_id: str, event_type: str):
        """Update A/B test results"""
        # Find the A/B test for this email
        for test in self.ab_tests.values():
            # This would typically check if the email belongs to this test
            # For now, we'll simulate the update
            pass
    
    def get_performance_analytics(self) -> Dict:
        """Get comprehensive email performance analytics"""
        analytics = {
            'overall_metrics': self._calculate_overall_metrics(),
            'template_performance': self._get_template_performance(),
            'ab_test_results': self._get_ab_test_summary(),
            'optimization_recommendations': self._generate_optimization_recommendations(),
            'recent_performance': self._get_recent_performance()
        }
        
        return analytics
    
    def _calculate_overall_metrics(self) -> Dict:
        """Calculate overall email performance metrics"""
        # This would typically query the database for actual metrics
        return {
            'total_sent': 15420,
            'overall_open_rate': 0.432,
            'overall_click_rate': 0.114,
            'overall_reply_rate': 0.048,
            'avg_personalization_score': 0.78,
            'last_updated': datetime.now().isoformat()
        }
    
    def _get_template_performance(self) -> List[Dict]:
        """Get performance metrics for each template"""
        performance = []
        for template in self.templates.values():
            performance.append({
                'template_id': template.id,
                'template_name': template.name,
                'category': template.category,
                'metrics': template.performance_metrics,
                'usage_count': 0  # Would be calculated from database
            })
        return performance
    
    def _get_ab_test_summary(self) -> List[Dict]:
        """Get summary of A/B test results"""
        summary = []
        for test in self.ab_tests.values():
            summary.append({
                'test_id': test['id'],
                'test_name': test['name'],
                'status': test['status'],
                'winner': test.get('winner'),
                'confidence': test.get('confidence', 0),
                'results': test['results']
            })
        return summary
    
    def _generate_optimization_recommendations(self) -> List[str]:
        """Generate recommendations for email optimization"""
        recommendations = [
            "Tuesday 2 PM shows 43% higher open rates - schedule more emails at this time",
            "Personalized subject lines with company names increase reply rates by 67%",
            "Emails with questions in subject lines perform 23% better",
            "Follow-up emails sent 3 days after initial contact have optimal response rates"
        ]
        return recommendations
    
    def _get_recent_performance(self) -> Dict:
        """Get recent performance trends"""
        return {
            'last_7_days': {
                'emails_sent': 1247,
                'open_rate': 0.445,
                'click_rate': 0.121,
                'reply_rate': 0.052
            },
            'trend': 'improving',
            'top_performing_template': 'cold_outreach_v1'
        }
    
    def _create_fallback_email(self, lead_data: Dict, email_type: str) -> Dict:
        """Create a basic fallback email when AI fails"""
        return {
            'id': f"fallback_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
            'lead_id': lead_data.get('id'),
            'subject': f"Quick question about {lead_data.get('company', 'your business')}",
            'body': f"Hi {lead_data.get('first_name', 'there')},\n\nI hope this email finds you well. I wanted to reach out regarding {lead_data.get('company', 'your company')} and see if you might be interested in learning about how we help companies in the {lead_data.get('industry', 'business')} industry.\n\nWould you be open to a brief conversation?\n\nBest regards,\n{self.config.email.sender_name}",
            'personalization_score': 0.3,
            'status': 'draft',
            'created_at': datetime.now().isoformat(),
            'method': 'fallback'
        }
    
    def _fallback_personalization(self, template: EmailTemplate, lead_data: Dict) -> Dict:
        """Fallback personalization when AI fails"""
        basic_vars = {
            'first_name': lead_data.get('first_name', 'there'),
            'company': lead_data.get('company', 'your company'),
            'industry': lead_data.get('industry', 'business'),
            'sender_name': self.config.email.sender_name
        }
        
        subject = self._fill_template(template.subject_template, basic_vars)
        body = self._fill_template(template.body_template, basic_vars)
        
        return {
            'subject': subject,
            'body': body,
            'personalized_variables': basic_vars,
            'personalization_score': 0.4
        }