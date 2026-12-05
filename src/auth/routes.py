"""
Authentication routes for Auth0 integration
"""
from fastapi import APIRouter, Depends, HTTPException
from typing import Dict, Any
import logging

from .middleware import get_current_user, get_optional_user, UserClaims

logger = logging.getLogger(__name__)

auth_router = APIRouter(prefix="/auth", tags=["authentication"])

@auth_router.get("/me")
async def get_user_profile(current_user: UserClaims = Depends(get_current_user)):
    """Get current user profile"""
    return {
        "user_id": current_user.user_id,
        "email": current_user.email,
        "roles": current_user.roles,
        "permissions": current_user.permissions,
        "authenticated": True
    }

@auth_router.get("/permissions")
async def get_user_permissions(current_user: UserClaims = Depends(get_current_user)):
    """Get current user permissions"""
    return {
        "permissions": current_user.permissions,
        "roles": current_user.roles,
        "is_admin": 'admin' in current_user.roles
    }

@auth_router.post("/verify")
async def verify_token(current_user: UserClaims = Depends(get_current_user)):
    """Verify token validity"""
    return {
        "valid": True,
        "user_id": current_user.user_id,
        "email": current_user.email
    }

@auth_router.get("/status")
async def auth_status(current_user: UserClaims = Depends(get_optional_user)):
    """Get authentication status"""
    if current_user:
        return {
            "authenticated": True,
            "user_id": current_user.user_id,
            "email": current_user.email,
            "roles": current_user.roles
        }
    else:
        return {
            "authenticated": False
        }