import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { Auth0Provider } from '@auth0/auth0-react';
import { AuthProvider, useAuth } from './components/AuthProvider';
import { AuthModal, SignupData } from './components/AuthModal';
import { getAuth0Config } from './utils/env';

const LandingContent: React.FC = () => {
  const { loginWithRedirect, isAuthenticated, isLoading } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'signin' | 'signup'>('signup');

  useEffect(() => {
    (window as any).openAuthModal = (mode: 'signin' | 'signup') => {
      setModalMode(mode);
      setIsModalOpen(true);
    };

    return () => {
      delete (window as any).openAuthModal;
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      window.location.href = '/app.html';
    }
  }, [isAuthenticated, isLoading]);

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const handleAuth = async (data: SignupData) => {
    try {
      const commonParams = {
        login_hint: data.email,
      };

      const appState = {
        returnTo: '/app.html',
        ...(modalMode === 'signup' ? { signupData: data } : {}),
      };

      await loginWithRedirect({
        authorizationParams: {
          screen_hint: modalMode,
          ...commonParams,
        },
        appState,
      });
    } catch (error) {
      console.error('Auth error:', error);
      setIsModalOpen(false);
    }
  };

  if (isLoading) return null;

  return (
    <AuthModal
      isOpen={isModalOpen}
      onClose={closeModal}
      mode={modalMode}
      onSwitchMode={setModalMode}
      onAuth={handleAuth}
    />
  );
};

const LandingPage: React.FC = () => {
  const auth0Config = getAuth0Config();

  return (
    <Auth0Provider
      domain={auth0Config.domain}
      clientId={auth0Config.clientId}
      authorizationParams={{
        redirect_uri: window.location.origin + '/app.html',
        audience: auth0Config.audience,
      }}
      useRefreshTokens={true}
      cacheLocation="localstorage"
      onRedirectCallback={(appState) => {
        window.location.href = '/app.html';
      }}
    >
      <AuthProvider>
        <LandingContent />
      </AuthProvider>
    </Auth0Provider>
  );
};

const rootElement = document.getElementById('auth-modal-root');
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(<LandingPage />);
}
