import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { AuthModal, SignupData } from './AuthModal';

export const LandingPage: React.FC = () => {
  const { loginWithRedirect, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'signin' | 'signup'>('signup');

  useEffect(() => {
    // Redirect to dashboard if already authenticated
    if (isAuthenticated && !isLoading) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, isLoading, navigate]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'openAuthModal') {
        setModalMode(event.data.mode || 'signup');
        setIsModalOpen(true);
      }
    };

    window.addEventListener('message', handleMessage);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const handleAuth = async (data: SignupData) => {
    try {
      const commonParams = {
        login_hint: data.email,
      };

      const appState = {
        returnTo: '/dashboard',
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <iframe
        src="/landing.html"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          border: 'none',
          zIndex: 1
        }}
        title="Landing Page"
      />
      <AuthModal
        isOpen={isModalOpen}
        onClose={closeModal}
        mode={modalMode}
        onSwitchMode={setModalMode}
        onAuth={handleAuth}
      />
    </>
  );
};
