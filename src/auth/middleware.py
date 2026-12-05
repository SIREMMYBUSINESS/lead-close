"""
Auth0 authentication middleware for FastAPI
"""
import jwt
import requests
from typing import Optional, Dict, Any, List
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import logging
from functools import lru_cache
import time
from dataclasses import dataclass
import os

logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()

@dataclass
class UserClaims:
    user_id: str
    email: str
    roles: List[str]
    permissions: List[str]
    raw_claims: Dict[str, Any]

class Auth0Middleware:
    """Auth0 JWT token validation middleware"""
    
    def __init__(self, domain: str, audience: str):
        self.domain = domain
        self.audience = audience
        self.algorithms = ["RS256"]
        self.jwks_cache = {}
        self.jwks_cache_time = 0
        self.jwks_cache_ttl = 3600  # 1 hour
    
    @lru_cache(maxsize=128)
    def get_jwks(self) -> Dict[str, Any]:
        """Get JWKS from Auth0 with caching"""
        current_time = time.time()
        
        # Check cache
        if (self.jwks_cache and 
            current_time - self.jwks_cache_time < self.jwks_cache_ttl):
            return self.jwks_cache
        
        try:
            jwks_url = f"https://{self.domain}/.well-known/jwks.json"
            response = requests.get(jwks_url, timeout=10)
            response.raise_for_status()
            
            self.jwks_cache = response.json()
            self.jwks_cache_time = current_time
            
            logger.info("JWKS refreshed from Auth0")
            return self.jwks_cache
            
        except Exception as e:
            logger.error(f"Failed to fetch JWKS: {str(e)}")
            if self.jwks_cache:
                # Return cached version if available
                return self.jwks_cache
            raise HTTPException(
                status_code=503,
                detail="Unable to verify token - authentication service unavailable"
            )
    
    def get_signing_key(self, token_header: Dict[str, Any]) -> str:
        """Get the signing key for token verification"""
        jwks = self.get_jwks()
        
        kid = token_header.get('kid')
        if not kid:
            raise HTTPException(
                status_code=401,
                detail="Token header missing 'kid' claim"
            )
        
        # Find the key
        for key in jwks.get('keys', []):
            if key.get('kid') == kid:
                # Construct the key
                return jwt.algorithms.RSAAlgorithm.from_jwk(key)
        
        raise HTTPException(
            status_code=401,
            detail="Unable to find appropriate signing key"
        )
    
    def verify_token(self, token: str) -> Dict[str, Any]:
        """Verify and decode JWT token"""
        try:
            # Decode header to get kid
            unverified_header = jwt.get_unverified_header(token)
            
            # Get signing key
            signing_key = self.get_signing_key(unverified_header)
            
            # Verify and decode token
            payload = jwt.decode(
                token,
                signing_key,
                algorithms=self.algorithms,
                audience=self.audience,
                issuer=f"https://{self.domain}/"
            )
            
            return payload
            
        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=401,
                detail="Token has expired"
            )
        except jwt.InvalidAudienceError:
            raise HTTPException(
                status_code=401,
                detail="Invalid token audience"
            )
        except jwt.InvalidIssuerError:
            raise HTTPException(
                status_code=401,
                detail="Invalid token issuer"
            )
        except jwt.InvalidSignatureError:
            raise HTTPException(
                status_code=401,
                detail="Invalid token signature"
            )
        except jwt.InvalidTokenError as e:
            raise HTTPException(
                status_code=401,
                detail=f"Invalid token: {str(e)}"
            )
        except Exception as e:
            logger.error(f"Token verification error: {str(e)}")
            raise HTTPException(
                status_code=401,
                detail="Token verification failed"
            )
    
    def extract_user_claims(self, payload: Dict[str, Any]) -> UserClaims:
        """Extract user claims from JWT payload"""
        namespace = "https://leadtoclose.ai/"
        
        user_id = payload.get('sub', '')
        email = payload.get('email', '')
        
        # Extract custom claims
        roles = payload.get(f'{namespace}roles', [])
        permissions = payload.get(f'{namespace}permissions', [])
        
        # Ensure roles and permissions are lists
        if isinstance(roles, str):
            roles = [roles]
        if isinstance(permissions, str):
            permissions = [permissions]
        
        return UserClaims(
            user_id=user_id,
            email=email,
            roles=roles,
            permissions=permissions,
            raw_claims=payload
        )

# Global Auth0 middleware instance
auth0_middleware: Optional[Auth0Middleware] = None

def initialize_auth0_middleware(domain: str = None, audience: str = None):
    """Initialize Auth0 middleware"""
    global auth0_middleware
    
    # Get from environment if not provided
    domain = domain or os.getenv('AUTH0_DOMAIN')
    audience = audience or os.getenv('AUTH0_AUDIENCE')
    
    if not domain or not audience:
        logger.error("Auth0 domain and audience must be provided")
        raise ValueError("Auth0 domain and audience are required")
    
    auth0_middleware = Auth0Middleware(domain, audience)
    logger.info(f"Auth0 middleware initialized for domain: {domain}, audience: {audience}")

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> UserClaims:
    """Dependency to get current authenticated user"""
    if not auth0_middleware:
        raise HTTPException(
            status_code=500,
            detail="Authentication not configured"
        )
    
    try:
        # Verify token
        payload = auth0_middleware.verify_token(credentials.credentials)
        
        # Extract user claims
        user_claims = auth0_middleware.extract_user_claims(payload)
        
        logger.debug(f"Authenticated user: {user_claims.email}")
        return user_claims
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Authentication error: {str(e)}")
        raise HTTPException(
            status_code=401,
            detail="Authentication failed"
        )

def require_permission(permission: str):
    """Decorator to require specific permission"""
    def decorator(user: UserClaims = Depends(get_current_user)):
        if permission not in user.permissions and 'admin' not in user.roles:
            raise HTTPException(
                status_code=403,
                detail=f"Permission '{permission}' required"
            )
        return user
    return decorator

def require_role(role: str):
    """Decorator to require specific role"""
    def decorator(user: UserClaims = Depends(get_current_user)):
        if role not in user.roles and 'admin' not in user.roles:
            raise HTTPException(
                status_code=403,
                detail=f"Role '{role}' required"
            )
        return user
    return decorator

# Optional user dependency (doesn't raise error if not authenticated)
async def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False))
) -> Optional[UserClaims]:
    """Get current user if authenticated, None otherwise"""
    if not credentials or not auth0_middleware:
        return None
    
    try:
        payload = auth0_middleware.verify_token(credentials.credentials)
        return auth0_middleware.extract_user_claims(payload)
    except:
        return None