import React, { createContext, useContext, ReactNode } from 'react';
import { useAuth0, User } from '@auth0/auth0-react';
import { ensureSupabaseSession } from '../services/authBridge';
import { supabase } from '../lib/supabaseClient';

const supabaseAuthSignOut = () => {
  supabase.auth.signOut().catch(() => {});
};

interface AuthContextType {
  user: User | undefined;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithRedirect: () => void;
  logout: () => void;
  getAccessTokenSilently: () => Promise<string>;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
  error: Error | undefined;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const {
    user,
    isAuthenticated,
    isLoading,
    loginWithRedirect,
    logout: auth0Logout,
    getAccessTokenSilently,
    error,
  } = useAuth0();

  const logout = () => {
    supabaseAuthSignOut();
    auth0Logout({
      logoutParams: {
        returnTo: window.location.origin
      }
    });
  };

  ensureSupabaseSession(getAccessTokenSilently, isAuthenticated);

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    
    // Check user metadata for permissions
    const permissions = user['https://leadtoclose.ai/permissions'] || [];
    const roles = user['https://leadtoclose.ai/roles'] || [];
    
    // Admin role has all permissions
    if (roles.includes('admin')) return true;
    
    return permissions.includes(permission);
  };

  const hasRole = (role: string): boolean => {
    if (!user) return false;
    
    const roles = user['https://leadtoclose.ai/roles'] || [];
    return roles.includes(role);
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    loginWithRedirect,
    logout,
    getAccessTokenSilently,
    hasPermission,
    hasRole,
    error,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};