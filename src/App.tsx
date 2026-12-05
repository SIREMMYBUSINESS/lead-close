import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Auth0Provider } from '@auth0/auth0-react';
import { AuthProvider } from './components/AuthProvider';
import { LandingPage } from './components/LandingPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import Dashboard from './components/Dashboard';
import LeadsManager from './components/LeadsManager';
import Pipeline from './components/Pipeline';
import Analytics from './components/Analytics';
import Settings from './components/Settings';
import Navigation from './components/Navigation';
import CRMIntegration from './components/CRMIntegration';
import OutreachAutomation from './components/OutreachAutomation';
import DealNegotiation from './components/DealNegotiation';
import RealTimeCoaching from './components/RealTimeCoaching';
import AIArchitecture from './components/AIArchitecture';
import SentimentAnalysis from './components/SentimentAnalysis';
import TwilioIntegration from './components/TwilioIntegration';
import MLModelsDashboard from './components/MLModelsDashboard';
import ConfigurationTest from './components/ConfigurationTest';
import AgentOrchestrationDashboard from './components/AgentOrchestrationDashboard';
import ResumeScreening from './components/ResumeScreening';
import CandidateDashboard from './components/CandidateDashboard';
import RoleRecommendations from './components/RoleRecommendations';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { SkipLink } from './hooks/useAccessibility';
import { getAuth0Config, validateEnvConfig } from './utils/env';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    navigate(`/${tab}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <SkipLink targetId="main-content" />
      <Navigation activeTab={activeTab} setActiveTab={handleTabChange} />
      <main id="main-content" className="ml-64 p-8">
        {children}
      </main>
    </div>
  );
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route path="/dashboard" element={
        <ProtectedRoute>
          <DashboardLayout>
            <Dashboard />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/agents" element={
        <ProtectedRoute>
          <DashboardLayout>
            <AgentOrchestrationDashboard />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/leads" element={
        <ProtectedRoute>
          <DashboardLayout>
            <LeadsManager />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/pipeline" element={
        <ProtectedRoute>
          <DashboardLayout>
            <Pipeline />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/outreach" element={
        <ProtectedRoute>
          <DashboardLayout>
            <OutreachAutomation />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/coaching" element={
        <ProtectedRoute>
          <DashboardLayout>
            <RealTimeCoaching />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/negotiation" element={
        <ProtectedRoute>
          <DashboardLayout>
            <DealNegotiation />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/analytics" element={
        <ProtectedRoute>
          <DashboardLayout>
            <Analytics />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/crm" element={
        <ProtectedRoute>
          <DashboardLayout>
            <CRMIntegration />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/architecture" element={
        <ProtectedRoute>
          <DashboardLayout>
            <AIArchitecture />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/sentiment" element={
        <ProtectedRoute>
          <DashboardLayout>
            <SentimentAnalysis />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/twilio" element={
        <ProtectedRoute>
          <DashboardLayout>
            <TwilioIntegration />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/ml-models" element={
        <ProtectedRoute>
          <DashboardLayout>
            <MLModelsDashboard />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/config-test" element={
        <ProtectedRoute>
          <DashboardLayout>
            <ConfigurationTest />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/resume-screening" element={
        <ProtectedRoute>
          <DashboardLayout>
            <ResumeScreening />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/candidates" element={
        <ProtectedRoute>
          <DashboardLayout>
            <CandidateDashboard />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/role-recommendations" element={
        <ProtectedRoute>
          <DashboardLayout>
            <RoleRecommendations />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/settings" element={
        <ProtectedRoute>
          <DashboardLayout>
            <Settings />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const App: React.FC = () => {
  const [configValid, setConfigValid] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const isValid = validateEnvConfig();
      setConfigValid(isValid);

      if (!isValid) {
        setConfigError('Environment configuration validation failed. Check console for details.');
      }
    } catch (error) {
      setConfigError(error instanceof Error ? error.message : 'Configuration error');
      setConfigValid(false);
    }
  }, []);

  if (!configValid && configError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center p-8">
          <div className="bg-red-600/10 border border-red-600/20 rounded-lg p-6">
            <h2 className="text-xl font-bold text-red-300 mb-4">Configuration Error</h2>
            <p className="text-red-400 text-sm mb-4">{configError}</p>
            <p className="text-gray-400 text-xs">
              Please check your environment variables and ensure all required VITE_ prefixed variables are set.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const auth0Config = getAuth0Config();

  return (
    <BrowserRouter>
      <Auth0Provider
        domain={auth0Config.domain}
        clientId={auth0Config.clientId}
        authorizationParams={{
          redirect_uri: window.location.origin,
          audience: auth0Config.audience,
        }}
        useRefreshTokens={true}
        cacheLocation="localstorage"
        onRedirectCallback={(appState) => {
          window.history.replaceState({}, document.title, appState?.returnTo || '/dashboard');
        }}
      >
        <AuthProvider>
          <CookieConsentBanner />
          <AppRoutes />
        </AuthProvider>
      </Auth0Provider>
    </BrowserRouter>
  );
};

export default App;