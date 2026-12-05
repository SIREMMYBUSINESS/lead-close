"""
Twilio API Integration for email automation and A/B testing
"""
import requests
import json
from typing import Dict, List, Optional, Any
import logging
from datetime import datetime, timedelta
import base64
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import smtplib

from ..utils.config import Config
from ..utils.logger import get_logger

logger = get_logger(__name__)

class TwilioAPI:
    """
    Twilio SendGrid API integration for email automation and tracking
    """
    
    def __init__(self, config: Config):
        self.config = config
        self.api_key = config.twilio.sendgrid_api_key
        self.base_url = "https://api.sendgrid.com/v3"
        
        # Email tracking
        self.tracking_enabled = True
        self.click_tracking = True
        self.open_tracking = True
        
        # A/B testing
        self.ab_tests = {}
        
        # Rate limiting
        self.rate_limit_remaining = 1000
        self.rate_limit_reset = datetime.now()
    
    def _make_request(self, method: str, endpoint: str, data: Dict = None, params: Dict = None) -> Dict:
        """Make authenticated request to SendGrid API"""
        url = f"{self.base_url}/{endpoint}"
        
        headers = {
            'Authorization': f'Bearer {self.api_key}',
            'Content-Type': 'application/json'
        }
        
        try:
            if method.upper() == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method.upper() == 'POST':
                response = requests.post(url, headers=headers, json=data)
            elif method.upper() == 'PUT':
                response = requests.put(url, headers=headers, json=data)
            elif method.upper() == 'DELETE':
                response = requests.delete(url, headers=headers)
            else:
                raise ValueError(f"Unsupported HTTP method: {method}")
            
            # Update rate limit info
            self.rate_limit_remaining = int(response.headers.get('X-RateLimit-Remaining', 1000))
            reset_timestamp = response.headers.get('X-RateLimit-Reset')
            if reset_timestamp:
                self.rate_limit_reset = datetime.fromtimestamp(int(reset_timestamp))
            
            response.raise_for_status()
            
            # Handle empty responses
            if response.status_code == 202:  # Accepted
                return {'success': True, 'message': 'Request accepted'}
            
            if response.content:
                return response.json()
            else:
                return {'success': True}
                
        except requests.exceptions.RequestException as e:
            logger.error(f"Twilio API request failed: {str(e)}")
            if hasattr(e, 'response') and e.response is not None:
                logger.error(f"Response content: {e.response.text}")
            raise
    
    def send_email(self, to_email: str, subject: str, body: str, 
                   from_email: str = None, from_name: str = None,
                   send_time: datetime = None, tracking_id: str = None,
                   template_id: str = None, ab_test_id: str = None) -> Dict:
        """Send email through SendGrid with tracking"""
        try:
            # Prepare email data
            email_data = {
                'personalizations': [{
                    'to': [{'email': to_email}],
                    'subject': subject
                }],
                'from': {
                    'email': from_email or self.config.email.from_email,
                    'name': from_name or self.config.email.from_name
                },
                'content': [{
                    'type': 'text/html',
                    'value': body
                }],
                'tracking_settings': {
                    'click_tracking': {'enable': self.click_tracking},
                    'open_tracking': {'enable': self.open_tracking},
                    'subscription_tracking': {'enable': False}
                }
            }
            
            # Add custom tracking
            if tracking_id:
                email_data['custom_args'] = {
                    'tracking_id': tracking_id,
                    'ab_test_id': ab_test_id or '',
                    'sent_at': datetime.now().isoformat()
                }
            
            # Schedule email if send_time is specified
            if send_time and send_time > datetime.now():
                email_data['send_at'] = int(send_time.timestamp())
            
            # Use template if specified
            if template_id:
                email_data['template_id'] = template_id
            
            # Send email
            response = self._make_request('POST', 'mail/send', data=email_data)
            
            # Generate message ID for tracking
            message_id = f"msg_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{hash(to_email) % 10000}"
            
            logger.info(f"Email sent successfully to {to_email}")
            
            return {
                'success': True,
                'message_id': message_id,
                'to_email': to_email,
                'subject': subject,
                'tracking_id': tracking_id,
                'sent_at': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error sending email: {str(e)}")
            return {
                'success': False,
                'error': str(e),
                'to_email': to_email,
                'subject': subject
            }
    
    def send_bulk_emails(self, email_list: List[Dict], template_id: str = None) -> Dict:
        """Send bulk emails with personalization"""
        try:
            results = {
                'sent': 0,
                'failed': 0,
                'details': []
            }
            
            # Prepare bulk email data
            personalizations = []
            
            for email_data in email_list:
                personalization = {
                    'to': [{'email': email_data['to_email']}],
                    'subject': email_data['subject']
                }
                
                # Add dynamic template data if using template
                if template_id and email_data.get('template_data'):
                    personalization['dynamic_template_data'] = email_data['template_data']
                
                # Add custom args for tracking
                if email_data.get('tracking_id'):
                    personalization['custom_args'] = {
                        'tracking_id': email_data['tracking_id'],
                        'lead_id': email_data.get('lead_id', ''),
                        'campaign_id': email_data.get('campaign_id', '')
                    }
                
                personalizations.append(personalization)
            
            # Split into batches of 1000 (SendGrid limit)
            batch_size = 1000
            for i in range(0, len(personalizations), batch_size):
                batch = personalizations[i:i + batch_size]
                
                bulk_email_data = {
                    'personalizations': batch,
                    'from': {
                        'email': self.config.email.from_email,
                        'name': self.config.email.from_name
                    },
                    'tracking_settings': {
                        'click_tracking': {'enable': True},
                        'open_tracking': {'enable': True}
                    }
                }
                
                # Add template or content
                if template_id:
                    bulk_email_data['template_id'] = template_id
                else:
                    # Use first email's content as default
                    bulk_email_data['content'] = [{
                        'type': 'text/html',
                        'value': email_list[0].get('body', 'Default content')
                    }]
                
                # Send batch
                response = self._make_request('POST', 'mail/send', data=bulk_email_data)
                
                results['sent'] += len(batch)
                results['details'].append(f"Batch {i//batch_size + 1}: {len(batch)} emails sent")
            
            logger.info(f"Bulk email sent: {results['sent']} emails")
            return results
            
        except Exception as e:
            logger.error(f"Error sending bulk emails: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def create_ab_test(self, test_name: str, variant_a: Dict, variant_b: Dict, 
                       test_percentage: float = 0.5, winner_criteria: str = 'open_rate') -> str:
        """Create A/B test for email optimization"""
        test_id = f"ab_test_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        
        ab_test = {
            'id': test_id,
            'name': test_name,
            'variant_a': variant_a,
            'variant_b': variant_b,
            'test_percentage': test_percentage,
            'winner_criteria': winner_criteria,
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
        
        logger.info(f"Created A/B test: {test_name} ({test_id})")
        return test_id
    
    def send_ab_test_email(self, ab_test_id: str, recipient_data: Dict) -> Dict:
        """Send email as part of A/B test"""
        if ab_test_id not in self.ab_tests:
            return {'success': False, 'error': 'A/B test not found'}
        
        ab_test = self.ab_tests[ab_test_id]
        
        # Determine variant based on test percentage
        import random
        variant = 'variant_a' if random.random() < ab_test['test_percentage'] else 'variant_b'
        
        # Get variant data
        variant_data = ab_test[variant]
        
        # Send email with variant content
        result = self.send_email(
            to_email=recipient_data['email'],
            subject=variant_data['subject'],
            body=variant_data['body'],
            tracking_id=f"{ab_test_id}_{variant}_{recipient_data.get('lead_id', 'unknown')}",
            ab_test_id=ab_test_id
        )
        
        # Track A/B test metrics
        if result['success']:
            ab_test['results'][variant]['sent'] += 1
        
        result['ab_test_variant'] = variant
        return result
    
    def process_webhook_event(self, event_data: Dict) -> Dict:
        """Process SendGrid webhook events for tracking"""
        try:
            event_type = event_data.get('event')
            email = event_data.get('email')
            timestamp = event_data.get('timestamp')
            
            # Extract custom tracking data
            tracking_id = event_data.get('tracking_id')
            ab_test_id = event_data.get('ab_test_id')
            
            # Process different event types
            if event_type == 'open':
                self._process_open_event(event_data, tracking_id, ab_test_id)
            elif event_type == 'click':
                self._process_click_event(event_data, tracking_id, ab_test_id)
            elif event_type == 'bounce':
                self._process_bounce_event(event_data, tracking_id)
            elif event_type == 'delivered':
                self._process_delivery_event(event_data, tracking_id)
            
            logger.info(f"Processed webhook event: {event_type} for {email}")
            
            return {
                'success': True,
                'event_type': event_type,
                'email': email,
                'processed_at': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error processing webhook event: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def _process_open_event(self, event_data: Dict, tracking_id: str, ab_test_id: str):
        """Process email open event"""
        # Update A/B test results
        if ab_test_id and ab_test_id in self.ab_tests:
            # Determine variant from tracking_id
            if 'variant_a' in tracking_id:
                self.ab_tests[ab_test_id]['results']['variant_a']['opened'] += 1
            elif 'variant_b' in tracking_id:
                self.ab_tests[ab_test_id]['results']['variant_b']['opened'] += 1
        
        # Store event for analytics
        self._store_email_event({
            'type': 'open',
            'email': event_data.get('email'),
            'timestamp': event_data.get('timestamp'),
            'tracking_id': tracking_id,
            'ab_test_id': ab_test_id,
            'user_agent': event_data.get('useragent'),
            'ip': event_data.get('ip')
        })
    
    def _process_click_event(self, event_data: Dict, tracking_id: str, ab_test_id: str):
        """Process email click event"""
        # Update A/B test results
        if ab_test_id and ab_test_id in self.ab_tests:
            if 'variant_a' in tracking_id:
                self.ab_tests[ab_test_id]['results']['variant_a']['clicked'] += 1
            elif 'variant_b' in tracking_id:
                self.ab_tests[ab_test_id]['results']['variant_b']['clicked'] += 1
        
        # Store event for analytics
        self._store_email_event({
            'type': 'click',
            'email': event_data.get('email'),
            'timestamp': event_data.get('timestamp'),
            'tracking_id': tracking_id,
            'ab_test_id': ab_test_id,
            'url': event_data.get('url'),
            'user_agent': event_data.get('useragent'),
            'ip': event_data.get('ip')
        })
    
    def _process_bounce_event(self, event_data: Dict, tracking_id: str):
        """Process email bounce event"""
        bounce_type = event_data.get('type', 'unknown')
        reason = event_data.get('reason', 'Unknown reason')
        
        self._store_email_event({
            'type': 'bounce',
            'email': event_data.get('email'),
            'timestamp': event_data.get('timestamp'),
            'tracking_id': tracking_id,
            'bounce_type': bounce_type,
            'reason': reason
        })
        
        # Handle bounces (e.g., mark email as invalid)
        if bounce_type == 'bounce':
            logger.warning(f"Hard bounce for {event_data.get('email')}: {reason}")
    
    def _process_delivery_event(self, event_data: Dict, tracking_id: str):
        """Process email delivery event"""
        self._store_email_event({
            'type': 'delivered',
            'email': event_data.get('email'),
            'timestamp': event_data.get('timestamp'),
            'tracking_id': tracking_id,
            'smtp_id': event_data.get('smtp-id')
        })
    
    
    
    def _store_email_event(self, event: Dict):
        """Store email event for analytics (would typically save to database)"""
        # In a real implementation, this would save to a database
        logger.info(f"Email event stored: {event['type']} for {event['email']}")
    
    def get_email_analytics(self, start_date: datetime = None, end_date: datetime = None) -> Dict:
        """Get email performance analytics"""
        try:
            # Default to last 30 days if no dates provided
            if not start_date:
                start_date = datetime.now() - timedelta(days=30)
            if not end_date:
                end_date = datetime.now()
            
            # Format dates for API
            start_date_str = start_date.strftime('%Y-%m-%d')
            end_date_str = end_date.strftime('%Y-%m-%d')
            
            # Get stats from SendGrid
            params = {
                'start_date': start_date_str,
                'end_date': end_date_str,
                'aggregated_by': 'day'
            }
            
            response = self._make_request('GET', 'stats', params=params)
            
            # Process and aggregate stats
            analytics = {
                'date_range': {
                    'start': start_date_str,
                    'end': end_date_str
                },
                'totals': {
                    'requests': 0,
                    'delivered': 0,
                    'opens': 0,
                    'unique_opens': 0,
                    'clicks': 0,
                    'unique_clicks': 0,
                    'bounces': 0,
                    'spam_reports': 0
                },
                'rates': {},
                'daily_stats': response
            }
            
            # Calculate totals
            for day_stats in response:
                stats = day_stats.get('stats', [{}])[0]
                for metric in analytics['totals']:
                    analytics['totals'][metric] += stats.get(metric, 0)
            
            # Calculate rates
            total_delivered = analytics['totals']['delivered']
            if total_delivered > 0:
                analytics['rates'] = {
                    'delivery_rate': (total_delivered / analytics['totals']['requests']) * 100,
                    'open_rate': (analytics['totals']['unique_opens'] / total_delivered) * 100,
                    'click_rate': (analytics['totals']['unique_clicks'] / total_delivered) * 100,
                    'bounce_rate': (analytics['totals']['bounces'] / analytics['totals']['requests']) * 100
                }
            
            return analytics
            
        except Exception as e:
            logger.error(f"Error getting email analytics: {str(e)}")
            return {'error': str(e)}
    
    def get_ab_test_results(self, ab_test_id: str) -> Dict:
        """Get A/B test results and determine winner"""
        if ab_test_id not in self.ab_tests:
            return {'error': 'A/B test not found'}
        
        ab_test = self.ab_tests[ab_test_id]
        results_a = ab_test['results']['variant_a']
        results_b = ab_test['results']['variant_b']
        
        # Calculate rates
        def calculate_rates(results):
            sent = results['sent']
            if sent == 0:
                return {'open_rate': 0, 'click_rate': 0, 'reply_rate': 0}
            
            return {
                'open_rate': (results['opened'] / sent) * 100,
                'click_rate': (results['clicked'] / sent) * 100,
                'reply_rate': (results['replied'] / sent) * 100
            }
        
        rates_a = calculate_rates(results_a)
        rates_b = calculate_rates(results_b)
        
        # Determine winner based on criteria
        winner_criteria = ab_test['winner_criteria']
        winner = None
        confidence = 0.0
        
        if results_a['sent'] > 0 and results_b['sent'] > 0:
            if winner_criteria == 'open_rate':
                if rates_a['open_rate'] > rates_b['open_rate']:
                    winner = 'variant_a'
                    confidence = self._calculate_statistical_significance(
                        results_a['opened'], results_a['sent'],
                        results_b['opened'], results_b['sent']
                    )
                elif rates_b['open_rate'] > rates_a['open_rate']:
                    winner = 'variant_b'
                    confidence = self._calculate_statistical_significance(
                        results_b['opened'], results_b['sent'],
                        results_a['opened'], results_a['sent']
                    )
            elif winner_criteria == 'click_rate':
                if rates_a['click_rate'] > rates_b['click_rate']:
                    winner = 'variant_a'
                elif rates_b['click_rate'] > rates_a['click_rate']:
                    winner = 'variant_b'
        
        # Update test with winner
        ab_test['winner'] = winner
        ab_test['confidence'] = confidence
        
        return {
            'test_id': ab_test_id,
            'test_name': ab_test['name'],
            'status': ab_test['status'],
            'winner': winner,
            'confidence': confidence,
            'variant_a': {
                'results': results_a,
                'rates': rates_a
            },
            'variant_b': {
                'results': results_b,
                'rates': rates_b
            },
            'created_at': ab_test['created_at']
        }
    
    def _calculate_statistical_significance(self, successes_a: int, trials_a: int, 
                                          successes_b: int, trials_b: int) -> float:
        """Calculate statistical significance between two variants"""
        # Simplified z-test for proportions
        if trials_a == 0 or trials_b == 0:
            return 0.0
        
        p_a = successes_a / trials_a
        p_b = successes_b / trials_b
        
        # Pooled proportion
        p_pool = (successes_a + successes_b) / (trials_a + trials_b)
        
        # Standard error
        se = (p_pool * (1 - p_pool) * (1/trials_a + 1/trials_b)) ** 0.5
        
        if se == 0:
            return 0.0
        
        # Z-score
        z = abs(p_a - p_b) / se
        
        # Convert to confidence percentage (simplified)
        if z > 2.58:  # 99% confidence
            return 99.0
        elif z > 1.96:  # 95% confidence
            return 95.0
        elif z > 1.65:  # 90% confidence
            return 90.0
        else:
            return z * 50  # Rough approximation
    
    def create_email_template(self, template_name: str, subject: str, html_content: str, 
                             plain_content: str = None) -> Dict:
        """Create email template in SendGrid"""
        try:
            template_data = {
                'name': template_name,
                'generation': 'dynamic'
            }
            
            # Create template
            template_response = self._make_request('POST', 'templates', data=template_data)
            template_id = template_response['id']
            
            # Create version
            version_data = {
                'template_id': template_id,
                'active': 1,
                'name': f"{template_name} v1",
                'subject': subject,
                'html_content': html_content,
                'plain_content': plain_content or self._html_to_plain(html_content)
            }
            
            version_response = self._make_request('POST', f'templates/{template_id}/versions', data=version_data)
            
            logger.info(f"Created email template: {template_name} ({template_id})")
            
            return {
                'success': True,
                'template_id': template_id,
                'version_id': version_response['id'],
                'template_name': template_name
            }
            
        except Exception as e:
            logger.error(f"Error creating email template: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def _html_to_plain(self, html_content: str) -> str:
        """Convert HTML content to plain text"""
        # Simple HTML to text conversion
        import re
        
        # Remove HTML tags
        plain = re.sub('<[^<]+?>', '', html_content)
        
        # Clean up whitespace
        plain = re.sub(r'\s+', ' ', plain).strip()
        
        return plain
    
    def get_suppression_list(self) -> List[str]:
        """Get list of suppressed email addresses"""
        try:
            response = self._make_request('GET', 'suppression/bounces')
            bounces = [item['email'] for item in response]
            
            response = self._make_request('GET', 'suppression/spam_reports')
            spam_reports = [item['email'] for item in response]
            
            response = self._make_request('GET', 'suppression/unsubscribes')
            unsubscribes = [item['email'] for item in response]
            
            # Combine all suppressed emails
            suppressed = list(set(bounces + spam_reports + unsubscribes))
            
            logger.info(f"Retrieved {len(suppressed)} suppressed email addresses")
            return suppressed
            
        except Exception as e:
            logger.error(f"Error getting suppression list: {str(e)}")
            return []
    
    def validate_email_list(self, email_list: List[str]) -> Dict:
        """Validate email addresses against suppression list"""
        try:
            suppressed_emails = set(self.get_suppression_list())
            
            valid_emails = []
            invalid_emails = []
            suppressed_count = 0
            
            for email in email_list:
                if email in suppressed_emails:
                    suppressed_count += 1
                    invalid_emails.append({'email': email, 'reason': 'suppressed'})
                elif self._is_valid_email(email):
                    valid_emails.append(email)
                else:
                    invalid_emails.append({'email': email, 'reason': 'invalid_format'})
            
            return {
                'total_emails': len(email_list),
                'valid_emails': valid_emails,
                'invalid_emails': invalid_emails,
                'valid_count': len(valid_emails),
                'invalid_count': len(invalid_emails),
                'suppressed_count': suppressed_count
            }
            
        except Exception as e:
            logger.error(f"Error validating email list: {str(e)}")
            return {'error': str(e)}
    
    def _is_valid_email(self, email: str) -> bool:
        """Basic email validation"""
        import re
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return re.match(pattern, email) is not None
    
    def get_api_status(self) -> Dict:
        """Get Twilio SendGrid API status and limits"""
        try:
            return {
                'connection_status': 'connected',
                'rate_limit_remaining': self.rate_limit_remaining,
                'rate_limit_reset': self.rate_limit_reset.isoformat(),
                'api_key_valid': bool(self.api_key),
                'tracking_enabled': self.tracking_enabled,
                'active_ab_tests': len([test for test in self.ab_tests.values() if test['status'] == 'active'])
            }
            
        except Exception as e:
            logger.error(f"Error getting API status: {str(e)}")
            return {'error': str(e)}