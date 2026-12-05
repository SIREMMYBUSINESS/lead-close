"""
CORS Configuration utilities for Lead-to-Close Agent
"""
import os
import re
from typing import List, Dict, Any
from urllib.parse import urlparse
import logging

logger = logging.getLogger(__name__)

class CORSConfig:
    """
    CORS configuration manager with security validation
    """
    
    def __init__(self, environment: str = None):
        self.environment = environment or os.getenv('ENVIRONMENT', 'development').lower()
        self.is_production = self.environment == 'production'
    
    def get_allowed_origins(self) -> List[str]:
        """Get allowed origins based on environment"""
        if self.is_production:
            return self._get_production_origins()
        else:
            return self._get_development_origins()
    
    def _get_production_origins(self) -> List[str]:
        """Get production allowed origins"""
        # Default production origins
        default_origins = []
        
        # Get custom origins from environment
        custom_origins = os.getenv('ALLOWED_ORIGINS', '').split(',')
        origins = [origin.strip() for origin in custom_origins if origin.strip()]
        
        # Validate each origin
        validated_origins = []
        for origin in origins:
            if self._validate_origin(origin):
                validated_origins.append(origin)
            else:
                logger.warning(f"Invalid origin rejected: {origin}")
        
        # Ensure we have at least some origins
        if not validated_origins:
            logger.warning("No valid origins configured for production")
        
        return validated_origins
    
    def _get_development_origins(self) -> List[str]:
        """Get development allowed origins"""
        # Default development origins
        default_origins = [
            "http://localhost:3000",
            "http://localhost:5173",
            "http://localhost:8080",
            "http://127.0.0.1:3000",
            "http://127.0.0.1:5173",
            "http://127.0.0.1:8080"
        ]
        
        # Add custom development origins
        dev_origins = os.getenv('DEV_ALLOWED_ORIGINS', '').split(',')
        custom_origins = [origin.strip() for origin in dev_origins if origin.strip()]
        
        # Validate custom origins
        for origin in custom_origins:
            if self._validate_origin(origin, allow_localhost=True):
                default_origins.append(origin)
            else:
                logger.warning(f"Invalid development origin rejected: {origin}")
        
        # Remove duplicates
        return list(set(default_origins))
    
    def _validate_origin(self, origin: str, allow_localhost: bool = False) -> bool:
        """Validate origin URL"""
        try:
            parsed = urlparse(origin)
            
            # Must have scheme and netloc
            if not parsed.scheme or not parsed.netloc:
                return False
            
            # Must be HTTP or HTTPS
            if parsed.scheme not in ['http', 'https']:
                return False
            
            # Production should only allow HTTPS (except localhost in dev)
            if self.is_production and parsed.scheme != 'https':
                return False
            
            # Check for localhost/127.0.0.1 in production
            if self.is_production and not allow_localhost:
                if 'localhost' in parsed.netloc or '127.0.0.1' in parsed.netloc:
                    return False
            
            # Validate hostname format
            hostname = parsed.netloc.split(':')[0]  # Remove port
            if not self._is_valid_hostname(hostname):
                return False
            
            return True
            
        except Exception as e:
            logger.error(f"Error validating origin {origin}: {str(e)}")
            return False
    
    def _is_valid_hostname(self, hostname: str) -> bool:
        """Validate hostname format"""
        # Allow localhost and IP addresses in development
        if not self.is_production:
            if hostname in ['localhost', '127.0.0.1', '0.0.0.0']:
                return True
        
        # Validate domain name format
        domain_pattern = re.compile(
            r'^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)*[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$'
        )
        
        return bool(domain_pattern.match(hostname))
    
    def get_trusted_hosts(self) -> List[str]:
        """Get trusted hosts for production"""
        if not self.is_production:
            return []
        
        # Get trusted hosts from environment
        custom_hosts = os.getenv('TRUSTED_HOSTS', '').split(',')
        hosts = [host.strip() for host in custom_hosts if host.strip()]
        
        # Validate hosts
        validated_hosts = []
        for host in hosts:
            if self._is_valid_hostname(host):
                validated_hosts.append(host)
            else:
                logger.warning(f"Invalid trusted host rejected: {host}")
        
        return validated_hosts
    
    def get_cors_settings(self) -> Dict[str, Any]:
        """Get complete CORS settings"""
        return {
            'allow_origins': self.get_allowed_origins(),
            'allow_credentials': True,
            'allow_methods': ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            'allow_headers': [
                "Accept",
                "Accept-Language",
                "Content-Language", 
                "Content-Type",
                "Authorization",
                "X-Requested-With",
                "X-CSRF-Token"
            ],
            'expose_headers': [
                "X-Total-Count",
                "X-Rate-Limit-Remaining",
                "X-Rate-Limit-Reset"
            ],
            'max_age': 600  # 10 minutes
        }
    
    def get_security_headers(self) -> Dict[str, str]:
        """Get security headers"""
        headers = {
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY", 
            "X-XSS-Protection": "1; mode=block",
            "Referrer-Policy": "strict-origin-when-cross-origin"
        }
        
        if self.is_production:
            headers.update({
                "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
                "Content-Security-Policy": (
                    "default-src 'self'; "
                    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
                    "style-src 'self' 'unsafe-inline'; "
                    "img-src 'self' data: https:; "
                    "font-src 'self' data:; "
                    "connect-src 'self' https://api.openai.com https://api.sendgrid.com; "
                    "frame-ancestors 'none';"
                )
            })
        
        return headers
    
    def validate_request_origin(self, origin: str) -> bool:
        """Validate if request origin is allowed"""
        allowed_origins = self.get_allowed_origins()
        return origin in allowed_origins
    
    def log_cors_config(self):
        """Log current CORS configuration"""
        origins = self.get_allowed_origins()
        trusted_hosts = self.get_trusted_hosts()
        
        logger.info(f"CORS Configuration:")
        logger.info(f"  Environment: {self.environment}")
        logger.info(f"  Production mode: {self.is_production}")
        logger.info(f"  Allowed origins ({len(origins)}): {origins}")
        
        if trusted_hosts:
            logger.info(f"  Trusted hosts ({len(trusted_hosts)}): {trusted_hosts}")
        
        logger.info(f"  Credentials allowed: True")
        logger.info(f"  Max age: 600 seconds")

def get_cors_config(environment: str = None) -> CORSConfig:
    """Get CORS configuration instance"""
    return CORSConfig(environment)