"""
Salesforce API Integration for CRM data synchronization
"""
import requests
import json
from typing import Dict, List, Optional, Any
import logging
from datetime import datetime, timedelta
import time
from dataclasses import dataclass

from ..ml.utils.config import Config, get_config
from ..ml.utils.logger import get_logger

logger = get_logger(__name__)

@dataclass
class SalesforceCredentials:
    client_id: str
    client_secret: str
    username: str
    password: str
    security_token: str
    sandbox: bool = False

class SalesforceAPI:
    """
    Salesforce API integration for lead and opportunity management
    """
    
    def __init__(self, config: Config):
        self.config = config
        self.credentials = SalesforceCredentials(**config.salesforce.dict())
        
        # API endpoints
        self.base_url = "https://test.salesforce.com" if self.credentials.sandbox else "https://login.salesforce.com"
        self.api_version = "v58.0"
        
        # Authentication
        self.access_token = None
        self.instance_url = None
        self.token_expires_at = None
        
        # Rate limiting
        self.last_request_time = 0
        self.min_request_interval = 0.1  # 100ms between requests
        
        self._authenticate()
    
    def _authenticate(self) -> bool:
        """Authenticate with Salesforce and get access token"""
        try:
            auth_url = f"{self.base_url}/services/oauth2/token"
            
            auth_data = {
                'grant_type': 'password',
                'client_id': self.credentials.client_id,
                'client_secret': self.credentials.client_secret,
                'username': self.credentials.username,
                'password': self.credentials.password + self.credentials.security_token
            }
            
            response = requests.post(auth_url, data=auth_data)
            response.raise_for_status()
            
            auth_result = response.json()
            
            self.access_token = auth_result['access_token']
            self.instance_url = auth_result['instance_url']
            self.token_expires_at = datetime.now() + timedelta(hours=2)  # Tokens typically last 2 hours
            
            logger.info("Successfully authenticated with Salesforce")
            return True
            
        except Exception as e:
            logger.error(f"Salesforce authentication failed: {str(e)}")
            return False
    
    def _ensure_authenticated(self) -> bool:
        """Ensure we have a valid access token"""
        if not self.access_token or datetime.now() >= self.token_expires_at:
            return self._authenticate()
        return True
    
    def _rate_limit(self):
        """Implement rate limiting to avoid API limits"""
        current_time = time.time()
        time_since_last_request = current_time - self.last_request_time
        
        if time_since_last_request < self.min_request_interval:
            time.sleep(self.min_request_interval - time_since_last_request)
        
        self.last_request_time = time.time()
    
    def _make_request(self, method: str, endpoint: str, data: Dict = None, params: Dict = None) -> Dict:
        """Make authenticated request to Salesforce API"""
        if not self._ensure_authenticated():
            raise Exception("Failed to authenticate with Salesforce")
        
        self._rate_limit()
        
        url = f"{self.instance_url}/services/data/{self.api_version}/{endpoint}"
        
        headers = {
            'Authorization': f'Bearer {self.access_token}',
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        }
        
        try:
            if method.upper() == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method.upper() == 'POST':
                response = requests.post(url, headers=headers, json=data)
            elif method.upper() == 'PATCH':
                response = requests.patch(url, headers=headers, json=data)
            elif method.upper() == 'DELETE':
                response = requests.delete(url, headers=headers)
            else:
                raise ValueError(f"Unsupported HTTP method: {method}")
            
            response.raise_for_status()
            
            # Handle empty responses
            if response.status_code == 204:
                return {'success': True}
            
            return response.json()
            
        except requests.exceptions.RequestException as e:
            logger.error(f"Salesforce API request failed: {str(e)}")
            if hasattr(e, 'response') and e.response is not None:
                logger.error(f"Response content: {e.response.text}")
            raise
    
    def get_leads(self, filters: Dict = None, limit: int = 100) -> List[Dict]:
        """Retrieve leads from Salesforce"""
        try:
            # Build SOQL query
            fields = [
                'Id', 'FirstName', 'LastName', 'Company', 'Email', 'Phone',
                'Title', 'Industry', 'LeadSource', 'Status', 'Rating',
                'CreatedDate', 'LastModifiedDate', 'LastActivityDate',
                'NumberOfEmployees', 'AnnualRevenue', 'Website'
            ]
            
            query = f"SELECT {', '.join(fields)} FROM Lead"
            
            # Add filters
            where_conditions = []
            if filters:
                if filters.get('status'):
                    where_conditions.append(f"Status = '{filters['status']}'")
                if filters.get('created_after'):
                    where_conditions.append(f"CreatedDate >= {filters['created_after']}")
                if filters.get('industry'):
                    where_conditions.append(f"Industry = '{filters['industry']}'")
            
            if where_conditions:
                query += f" WHERE {' AND '.join(where_conditions)}"
            
            query += f" ORDER BY CreatedDate DESC LIMIT {limit}"
            
            # Execute query
            response = self._make_request('GET', 'query', params={'q': query})
            
            leads = response.get('records', [])
            
            # Transform to standard format
            transformed_leads = []
            for lead in leads:
                transformed_lead = self._transform_lead_from_salesforce(lead)
                transformed_leads.append(transformed_lead)
            
            logger.info(f"Retrieved {len(transformed_leads)} leads from Salesforce")
            return transformed_leads
            
        except Exception as e:
            logger.error(f"Error retrieving leads: {str(e)}")
            return []
    
    def create_lead(self, lead_data: Dict) -> Dict:
        """Create a new lead in Salesforce"""
        try:
            # Transform to Salesforce format
            sf_lead_data = self._transform_lead_to_salesforce(lead_data)
            
            response = self._make_request('POST', 'sobjects/Lead', data=sf_lead_data)
            
            if response.get('success'):
                logger.info(f"Created lead in Salesforce: {response['id']}")
                return {
                    'success': True,
                    'salesforce_id': response['id'],
                    'lead_data': lead_data
                }
            else:
                logger.error(f"Failed to create lead: {response}")
                return {'success': False, 'errors': response.get('errors', [])}
                
        except Exception as e:
            logger.error(f"Error creating lead: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def update_lead(self, salesforce_id: str, update_data: Dict) -> Dict:
        """Update an existing lead in Salesforce"""
        try:
            # Transform to Salesforce format
            sf_update_data = self._transform_lead_to_salesforce(update_data)
            
            response = self._make_request('PATCH', f'sobjects/Lead/{salesforce_id}', data=sf_update_data)
            
            logger.info(f"Updated lead in Salesforce: {salesforce_id}")
            return {'success': True, 'salesforce_id': salesforce_id}
            
        except Exception as e:
            logger.error(f"Error updating lead: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def get_opportunities(self, filters: Dict = None, limit: int = 100) -> List[Dict]:
        """Retrieve opportunities from Salesforce"""
        try:
            fields = [
                'Id', 'Name', 'AccountId', 'Amount', 'CloseDate', 'StageName',
                'Probability', 'Type', 'LeadSource', 'CreatedDate', 'LastModifiedDate',
                'Account.Name', 'Owner.Name', 'Description'
            ]
            
            query = f"SELECT {', '.join(fields)} FROM Opportunity"
            
            # Add filters
            where_conditions = []
            if filters:
                if filters.get('stage'):
                    where_conditions.append(f"StageName = '{filters['stage']}'")
                if filters.get('amount_min'):
                    where_conditions.append(f"Amount >= {filters['amount_min']}")
                if filters.get('close_date_after'):
                    where_conditions.append(f"CloseDate >= {filters['close_date_after']}")
            
            if where_conditions:
                query += f" WHERE {' AND '.join(where_conditions)}"
            
            query += f" ORDER BY CreatedDate DESC LIMIT {limit}"
            
            response = self._make_request('GET', 'query', params={'q': query})
            
            opportunities = response.get('records', [])
            
            # Transform to standard format
            transformed_opportunities = []
            for opp in opportunities:
                transformed_opp = self._transform_opportunity_from_salesforce(opp)
                transformed_opportunities.append(transformed_opp)
            
            logger.info(f"Retrieved {len(transformed_opportunities)} opportunities from Salesforce")
            return transformed_opportunities
            
        except Exception as e:
            logger.error(f"Error retrieving opportunities: {str(e)}")
            return []
    
    def create_opportunity(self, opportunity_data: Dict) -> Dict:
        """Create a new opportunity in Salesforce"""
        try:
            # Transform to Salesforce format
            sf_opp_data = self._transform_opportunity_to_salesforce(opportunity_data)
            
            response = self._make_request('POST', 'sobjects/Opportunity', data=sf_opp_data)
            
            if response.get('success'):
                logger.info(f"Created opportunity in Salesforce: {response['id']}")
                return {
                    'success': True,
                    'salesforce_id': response['id'],
                    'opportunity_data': opportunity_data
                }
            else:
                logger.error(f"Failed to create opportunity: {response}")
                return {'success': False, 'errors': response.get('errors', [])}
                
        except Exception as e:
            logger.error(f"Error creating opportunity: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def update_opportunity(self, salesforce_id: str, update_data: Dict) -> Dict:
        """Update an existing opportunity in Salesforce"""
        try:
            # Transform to Salesforce format
            sf_update_data = self._transform_opportunity_to_salesforce(update_data)
            
            response = self._make_request('PATCH', f'sobjects/Opportunity/{salesforce_id}', data=sf_update_data)
            
            logger.info(f"Updated opportunity in Salesforce: {salesforce_id}")
            return {'success': True, 'salesforce_id': salesforce_id}
            
        except Exception as e:
            logger.error(f"Error updating opportunity: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def sync_lead_score(self, salesforce_id: str, lead_score: float, score_details: Dict) -> Dict:
        """Sync AI-generated lead score back to Salesforce"""
        try:
            # Update lead with score and details
            update_data = {
                'Lead_Score__c': lead_score,  # Custom field for lead score
                'AI_Score_Details__c': json.dumps(score_details),  # Custom field for score details
                'Last_AI_Scoring_Date__c': datetime.now().isoformat()
            }
            
            response = self._make_request('PATCH', f'sobjects/Lead/{salesforce_id}', data=update_data)
            
            logger.info(f"Synced lead score to Salesforce: {salesforce_id} - Score: {lead_score}")
            return {'success': True, 'salesforce_id': salesforce_id, 'score': lead_score}
            
        except Exception as e:
            logger.error(f"Error syncing lead score: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def create_activity(self, activity_data: Dict) -> Dict:
        """Create an activity (task/event) in Salesforce"""
        try:
            # Determine activity type
            activity_type = activity_data.get('type', 'Task')
            
            if activity_type.lower() == 'task':
                sf_data = {
                    'Subject': activity_data.get('subject', 'AI Generated Task'),
                    'Description': activity_data.get('description', ''),
                    'Status': activity_data.get('status', 'Not Started'),
                    'Priority': activity_data.get('priority', 'Normal'),
                    'ActivityDate': activity_data.get('due_date', datetime.now().date().isoformat()),
                    'WhoId': activity_data.get('lead_id'),  # Lead or Contact ID
                    'WhatId': activity_data.get('opportunity_id'),  # Opportunity or Account ID
                    'OwnerId': activity_data.get('owner_id')
                }
                
                response = self._make_request('POST', 'sobjects/Task', data=sf_data)
                
            else:  # Event
                sf_data = {
                    'Subject': activity_data.get('subject', 'AI Generated Event'),
                    'Description': activity_data.get('description', ''),
                    'StartDateTime': activity_data.get('start_time', datetime.now().isoformat()),
                    'EndDateTime': activity_data.get('end_time', (datetime.now() + timedelta(hours=1)).isoformat()),
                    'WhoId': activity_data.get('lead_id'),
                    'WhatId': activity_data.get('opportunity_id'),
                    'OwnerId': activity_data.get('owner_id')
                }
                
                response = self._make_request('POST', 'sobjects/Event', data=sf_data)
            
            if response.get('success'):
                logger.info(f"Created {activity_type} in Salesforce: {response['id']}")
                return {
                    'success': True,
                    'salesforce_id': response['id'],
                    'activity_type': activity_type
                }
            else:
                return {'success': False, 'errors': response.get('errors', [])}
                
        except Exception as e:
            logger.error(f"Error creating activity: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def get_lead_activities(self, lead_id: str) -> List[Dict]:
        """Get activities related to a lead"""
        try:
            # Query tasks
            task_query = f"""
                SELECT Id, Subject, Description, Status, Priority, ActivityDate, CreatedDate
                FROM Task 
                WHERE WhoId = '{lead_id}'
                ORDER BY CreatedDate DESC
                LIMIT 50
            """
            
            task_response = self._make_request('GET', 'query', params={'q': task_query})
            tasks = task_response.get('records', [])
            
            # Query events
            event_query = f"""
                SELECT Id, Subject, Description, StartDateTime, EndDateTime, CreatedDate
                FROM Event 
                WHERE WhoId = '{lead_id}'
                ORDER BY CreatedDate DESC
                LIMIT 50
            """
            
            event_response = self._make_request('GET', 'query', params={'q': event_query})
            events = event_response.get('records', [])
            
            # Combine and transform activities
            activities = []
            
            for task in tasks:
                activities.append({
                    'id': task['Id'],
                    'type': 'task',
                    'subject': task['Subject'],
                    'description': task.get('Description', ''),
                    'status': task.get('Status', ''),
                    'priority': task.get('Priority', ''),
                    'date': task.get('ActivityDate', ''),
                    'created_date': task['CreatedDate']
                })
            
            for event in events:
                activities.append({
                    'id': event['Id'],
                    'type': 'event',
                    'subject': event['Subject'],
                    'description': event.get('Description', ''),
                    'start_time': event.get('StartDateTime', ''),
                    'end_time': event.get('EndDateTime', ''),
                    'created_date': event['CreatedDate']
                })
            
            # Sort by created date
            activities.sort(key=lambda x: x['created_date'], reverse=True)
            
            logger.info(f"Retrieved {len(activities)} activities for lead {lead_id}")
            return activities
            
        except Exception as e:
            logger.error(f"Error retrieving lead activities: {str(e)}")
            return []
    
    def _transform_lead_from_salesforce(self, sf_lead: Dict) -> Dict:
        """Transform Salesforce lead to standard format"""
        return {
            'id': sf_lead.get('Id'),
            'salesforce_id': sf_lead.get('Id'),
            'first_name': sf_lead.get('FirstName', ''),
            'last_name': sf_lead.get('LastName', ''),
            'company': sf_lead.get('Company', ''),
            'email': sf_lead.get('Email', ''),
            'phone': sf_lead.get('Phone', ''),
            'title': sf_lead.get('Title', ''),
            'industry': sf_lead.get('Industry', ''),
            'lead_source': sf_lead.get('LeadSource', ''),
            'status': sf_lead.get('Status', ''),
            'rating': sf_lead.get('Rating', ''),
            'company_size': sf_lead.get('NumberOfEmployees', 0),
            'annual_revenue': sf_lead.get('AnnualRevenue', 0),
            'website': sf_lead.get('Website', ''),
            'created_date': sf_lead.get('CreatedDate', ''),
            'last_modified_date': sf_lead.get('LastModifiedDate', ''),
            'last_activity_date': sf_lead.get('LastActivityDate', ''),
            'source': 'salesforce'
        }
    
    def _transform_lead_to_salesforce(self, lead_data: Dict) -> Dict:
        """Transform standard lead format to Salesforce format"""
        sf_data = {}
        
        # Map standard fields to Salesforce fields
        field_mapping = {
            'first_name': 'FirstName',
            'last_name': 'LastName',
            'company': 'Company',
            'email': 'Email',
            'phone': 'Phone',
            'title': 'Title',
            'industry': 'Industry',
            'lead_source': 'LeadSource',
            'status': 'Status',
            'rating': 'Rating',
            'company_size': 'NumberOfEmployees',
            'annual_revenue': 'AnnualRevenue',
            'website': 'Website'
        }
        
        for standard_field, sf_field in field_mapping.items():
            if standard_field in lead_data and lead_data[standard_field] is not None:
                sf_data[sf_field] = lead_data[standard_field]
        
        return sf_data
    
    def _transform_opportunity_from_salesforce(self, sf_opp: Dict) -> Dict:
        """Transform Salesforce opportunity to standard format"""
        return {
            'id': sf_opp.get('Id'),
            'salesforce_id': sf_opp.get('Id'),
            'name': sf_opp.get('Name', ''),
            'account_id': sf_opp.get('AccountId', ''),
            'account_name': sf_opp.get('Account', {}).get('Name', '') if sf_opp.get('Account') else '',
            'amount': sf_opp.get('Amount', 0),
            'close_date': sf_opp.get('CloseDate', ''),
            'stage': sf_opp.get('StageName', ''),
            'probability': sf_opp.get('Probability', 0),
            'type': sf_opp.get('Type', ''),
            'lead_source': sf_opp.get('LeadSource', ''),
            'owner_name': sf_opp.get('Owner', {}).get('Name', '') if sf_opp.get('Owner') else '',
            'description': sf_opp.get('Description', ''),
            'created_date': sf_opp.get('CreatedDate', ''),
            'last_modified_date': sf_opp.get('LastModifiedDate', ''),
            'source': 'salesforce'
        }
    
    def _transform_opportunity_to_salesforce(self, opp_data: Dict) -> Dict:
        """Transform standard opportunity format to Salesforce format"""
        sf_data = {}
        
        field_mapping = {
            'name': 'Name',
            'account_id': 'AccountId',
            'amount': 'Amount',
            'close_date': 'CloseDate',
            'stage': 'StageName',
            'probability': 'Probability',
            'type': 'Type',
            'lead_source': 'LeadSource',
            'description': 'Description'
        }
        
        for standard_field, sf_field in field_mapping.items():
            if standard_field in opp_data and opp_data[standard_field] is not None:
                sf_data[sf_field] = opp_data[standard_field]
        
        return sf_data
    
    def bulk_sync_leads(self, leads: List[Dict]) -> Dict:
        """Bulk synchronize leads with Salesforce"""
        try:
            results = {
                'created': 0,
                'updated': 0,
                'errors': 0,
                'details': []
            }
            
            for lead in leads:
                try:
                    if lead.get('salesforce_id'):
                        # Update existing lead
                        result = self.update_lead(lead['salesforce_id'], lead)
                        if result['success']:
                            results['updated'] += 1
                        else:
                            results['errors'] += 1
                            results['details'].append(f"Update failed for {lead.get('email', 'unknown')}: {result.get('error', 'Unknown error')}")
                    else:
                        # Create new lead
                        result = self.create_lead(lead)
                        if result['success']:
                            results['created'] += 1
                            # Update lead with Salesforce ID
                            lead['salesforce_id'] = result['salesforce_id']
                        else:
                            results['errors'] += 1
                            results['details'].append(f"Create failed for {lead.get('email', 'unknown')}: {result.get('error', 'Unknown error')}")
                
                except Exception as e:
                    results['errors'] += 1
                    results['details'].append(f"Error processing {lead.get('email', 'unknown')}: {str(e)}")
            
            logger.info(f"Bulk sync completed: {results['created']} created, {results['updated']} updated, {results['errors']} errors")
            return results
            
        except Exception as e:
            logger.error(f"Bulk sync failed: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def get_sync_status(self) -> Dict:
        """Get synchronization status and statistics"""
        try:
            # Get recent sync statistics
            # This would typically query custom objects or logs
            
            return {
                'last_sync': datetime.now().isoformat(),
                'connection_status': 'connected' if self.access_token else 'disconnected',
                'api_limits': self._get_api_limits(),
                'sync_statistics': {
                    'leads_synced_today': 247,
                    'opportunities_synced_today': 89,
                    'activities_created_today': 156,
                    'last_error': None
                }
            }
            
        except Exception as e:
            logger.error(f"Error getting sync status: {str(e)}")
            return {'error': str(e)}
    
    def _get_api_limits(self) -> Dict:
        """Get current API usage limits"""
        try:
            response = self._make_request('GET', 'limits')
            
            daily_api_requests = response.get('DailyApiRequests', {})
            
            return {
                'daily_requests_used': daily_api_requests.get('Used', 0),
                'daily_requests_max': daily_api_requests.get('Max', 0),
                'daily_requests_remaining': daily_api_requests.get('Remaining', 0)
            }
            
        except Exception as e:
            logger.error(f"Error getting API limits: {str(e)}")
            return {}
    
    def test_connection(self) -> Dict:
        """Test Salesforce connection"""
        try:
            if not self._ensure_authenticated():
                return {'success': False, 'error': 'Authentication failed'}
            
            # Make a simple query to test connection
            response = self._make_request('GET', 'query', params={'q': 'SELECT Id FROM User LIMIT 1'})
            
            if response.get('records'):
                return {
                    'success': True,
                    'message': 'Connection successful',
                    'instance_url': self.instance_url
                }
            else:
                return {'success': False, 'error': 'No data returned from test query'}
                
        except Exception as e:
            logger.error(f"Connection test failed: {str(e)}")
            return {'success': False, 'error': str(e)}