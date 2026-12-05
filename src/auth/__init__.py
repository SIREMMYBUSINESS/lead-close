"""
Authentication module for Auth0 integration
"""
from .middleware import (
    initialize_auth0_middleware,
    get_current_user,
    get_optional_user,
    require_permission,
    require_role,
    UserClaims
)
from .routes import auth_router

__all__ = [
    'initialize_auth0_middleware',
    'get_current_user', 
    'get_optional_user',
    'require_permission',
    'require_role',
    'UserClaims',
    'auth_router'
]