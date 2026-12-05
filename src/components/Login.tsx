import React, { useEffect, useState } from 'react';
import { Shield,
        Bot, 
        Zap,
        Users,
        TrendingUp,
        Lock,
        AlertTriangle,
        Wifi, 
        WifiOff } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { envConfig, getAuth0Config } from '../utils/env';

const Login: React.FC = () => {
  const { loginWithRedirect, isLoading, error } = useAuth();
  const [connectivityStatus, setConnectivityStatus] = useState<'checking' | 'connected' | 'failed' | 'skipped' | null>(null);

  const handleLogin = () => {
    try {
      loginWithRedirect({
        authorizationParams: {
          prompt: 'login',
          screen_hint: 'login'
        }
      });
    } catch (err) {
      console.error('Login error:', err);
    }
  };

  // Check if Auth0 domain is accessible
  useEffect(() => {
    const checkAuth0Connectivity = async () => {
      const { domain } = getAuth0Config();
      
      if (!domain || domain.includes('demo') || domain.includes('example')) {
        setConnectivityStatus('skipped');
        return;
      }

      setConnectivityStatus('checking');

      try {
        // Use a shorter timeout to prevent hanging requests
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

        // Try to fetch the Auth0 well-known configuration
        const response = await fetch(`https://${domain}/.well-known/openid_configuration`, {
          method: 'GET',
          mode: 'cors',
          signal: controller.signal,
          headers: {
            'Accept': 'application/json',
          }
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
          setConnectivityStatus('connected');
        } else {
          console.warn(`Auth0 configuration endpoint returned status: ${response.status}`);
          setConnectivityStatus('failed');
        }
      } catch (err) {
        console.warn('Auth0 connectivity check failed (this is non-critical):', err);
        setConnectivityStatus('failed');
        
        // Log more specific error information for debugging
        if (err instanceof Error) {
          if (err.name === 'AbortError') {
            console.warn('Auth0 connectivity check timed out - this may indicate network restrictions');
          } else if (err.message.includes('Failed to fetch')) {
            console.warn('Network error during Auth0 connectivity check - login may still work');
          }
        }
      }
    };

    // Only run connectivity check if we have a valid domain
    const { domain } = getAuth0Config();
    if (domain && !domain.includes('http') && !domain.includes('demo') && !domain.includes('example')) {
      checkAuth0Connectivity();
    } else {
      setConnectivityStatus('skipped');
    }
  }, []);

  const features = [
    {
      icon: Bot,
      title: 'AI-Powered Lead Scoring',
      description: 'Advanced machine learning models score leads with 94% accuracy'
    },
    {
      icon: Zap,
      title: 'Automated Outreach',
      description: 'Personalized email campaigns with 43% higher open rates'
    },
    {
      icon: Users,
      title: 'Real-Time Coaching',
      description: 'Live negotiation assistance with sentiment analysis'
    },
    {
      icon: TrendingUp,
      title: 'Predictive Analytics',
      description: 'Revenue forecasting with differential privacy protection'
    }
  ];

  const getConnectivityIndicator = () => {
    switch (connectivityStatus) {
      case 'checking':
        return (
          <div className="flex items-center space-x-2 text-yellow-400">
            <div className="w-3 h-3 border border-yellow-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs">Checking Auth0 connection...</span>
          </div>
        );
      case 'connected':
        return (
          <div className="flex items-center space-x-2 text-green-400">
            <Wifi className="w-3 h-3" />
            <span className="text-xs">Auth0 connection verified</span>
          </div>
        );
      case 'failed':
        return (
          <div className="flex items-center space-x-2 text-orange-400">
            <WifiOff className="w-3 h-3" />
            <span className="text-xs">Auth0 pre-check failed (login may still work)</span>
          </div>
        );
      case 'skipped':
        return (
          <div className="flex items-center space-x-2 text-gray-400">
            <Shield className="w-3 h-3" />
            <span className="text-xs">Using demo Auth0 configuration</span>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <div className="flex min-h-screen">
        {/* Left Side - Branding and Features */}
        <div className="hidden lg:flex lg:w-1/2 flex-col justify-center px-12">
          <div className="max-w-lg">
            <div className="flex items-center space-x-3 mb-8">
              <div className="p-3 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl">
                <Bot className="w-8 h-8 text-white" />
              </div>
              <div>
                <span className="text-3xl font-bold text-white" role="img" aria-label={envConfig.APP_NAME}>{envConfig.APP_NAME}</span>
                <p className="text-gray-400">{envConfig.APP_DESCRIPTION}</p>
              </div>
            </div>

            <h2 className="text-4xl font-bold text-white mb-6">
              Transform Your Sales Process with AI
            </h2>
            
            <p className="text-xl text-gray-300 mb-12">
              Leverage NVIDIA NIM microservices and differential privacy to automate 
              lead scoring, email drafting, and negotiation coaching.
            </p>

            <div className="space-y-6">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div key={index} className="flex items-start space-x-4">
                    <div className="p-2 bg-blue-600/20 rounded-lg">
                      <Icon className="w-6 h-6 text-blue-400" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold mb-1">{feature.title}</h3>
                      <p className="text-gray-400 text-sm">{feature.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side - Login */}
        <div className="w-full lg:w-1/2 flex items-center justify-center px-8">
          <div className="max-w-md w-full space-y-8">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-8">
              <div className="flex items-center justify-center space-x-3 mb-4">
                <div className="p-3 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl">
                  <Bot className="w-8 h-8 text-white" />
                </div>
                <div>
                  <span className="text-2xl font-bold text-white" role="img" aria-label={envConfig.APP_NAME}>{envConfig.APP_NAME}</span>
                  <p className="text-sm text-gray-400">Autonomous Sales Agent</p>
                </div>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="bg-red-600/10 border border-red-600/20 rounded-lg p-4 mb-6">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-medium text-red-300">Authentication Error</h4>
                    <p className="text-xs text-red-400 mt-1">
                      {error.message || 'Unable to authenticate. Please try again.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Connectivity Info (only show if failed and no auth error) */}
            {connectivityStatus === 'failed' && !error && (
              <div className="bg-blue-600/10 border border-blue-600/20 rounded-lg p-4 mb-6">
                <div className="flex items-start space-x-3">
                  <WifiOff className="w-5 h-5 text-blue-400 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-medium text-blue-300">Network Info</h4>
                    <p className="text-xs text-blue-400 mt-1">
                      Pre-connection check failed, but authentication may still work. 
                      This can happen due to network restrictions or firewall settings.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Login Card */}
            <div className="bg-gray-800 rounded-xl p-8 border border-gray-700">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-white mb-2">Welcome Back</h2>
                <p className="text-gray-400">Sign in with your Auth0 account to continue</p>
              </div>

              <button
                onClick={handleLogin}
                disabled={isLoading}
                className="w-full flex items-center justify-center space-x-3 py-4 px-6 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span className="text-lg">Connecting...</span>
                  </>
                ) : (
                  <>
                    <Shield className="w-6 h-6" />
                    <span className="text-lg">Sign In with Auth0</span>
                  </>
                )}
              </button>

              {/* Troubleshooting Link */}
              {error && (
                <div className="mt-4 text-center">
                  <button
                    onClick={() => window.location.reload()}
                    className="text-sm text-blue-400 hover:text-blue-300 underline"
                  >
                    Retry Connection
                  </button>
                </div>
              )}

              {/* Security Features */}
              <div className="mt-8 space-y-4">
                <div className="flex items-center space-x-3 text-sm text-gray-400">
                  <Lock className="w-4 h-4 text-green-400" />
                  <span>Enterprise-grade security with Auth0</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-gray-400">
                  <Shield className="w-4 h-4 text-blue-400" />
                  <span>Multi-factor authentication supported</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-gray-400">
                  <Zap className="w-4 h-4 text-purple-400" />
                  <span>Single sign-on (SSO) enabled</span>
                </div>
              </div>

              {/* Privacy Notice */}
              <div className="mt-8 p-4 bg-blue-600/10 border border-blue-600/20 rounded-lg">
                <div className="flex items-start space-x-3">
                  <Shield className="w-5 h-5 text-blue-400 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-medium text-blue-300">Privacy Protected</h4>
                    <p className="text-xs text-blue-400 mt-1">
                      Your data is protected with differential privacy and encrypted at rest.
                      We comply with GDPR, CCPA, and enterprise security standards.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Connection Status */}
            <div className="text-center text-sm text-gray-400">
              <div className="mb-2">
                {getConnectivityIndicator()}
              </div>
              <p className="mb-2">
                Auth0 Domain: <code className="bg-gray-700 px-2 py-1 rounded text-xs">
                  {envConfig.AUTH0_DOMAIN}
                </code>
              </p>
              <p>
                By signing in, you agree to our{' '}
                <a href="#" className="text-blue-400 hover:text-blue-300">Terms of Service</a>
                {' '}and{' '}
                <a href="#" className="text-blue-400 hover:text-blue-300">Privacy Policy</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;