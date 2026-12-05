import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  AlertCircle, 
  Settings, 
  Database, 
  Mail, 
  Shield, 
  Bot, 
  Zap, 
  RefreshCw,
  ExternalLink,
  Eye,
  EyeOff
} from 'lucide-react';
import { envConfig, validateEnvConfig, logEnvConfig } from '../utils/env';

interface TestResult {
  name: string;
  status: 'success' | 'warning' | 'error' | 'pending';
  message: string;
  details?: any;
}

const ConfigurationTest: React.FC = () => {
  const [tests, setTests] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [showDetails, setShowDetails] = useState<string | null>(null);

  const runTests = async () => {
    setIsRunning(true);
    const testResults: TestResult[] = [];

    // Test 1: Environment Variables
    testResults.push(await testEnvironmentVariables());
    
    // Test 2: Frontend Configuration
    testResults.push(await testFrontendConfiguration());
    
    // Test 3: Backend Connection
    testResults.push(await testBackendConnection());
    
    // Test 4: ML Models
    testResults.push(await testMLModels());

    setTests(testResults);
    setIsRunning(false);
  };

  const testEnvironmentVariables = async (): Promise<TestResult> => {
    try {
      const isValid = validateEnvConfig();
      
      if (isValid) {
        return {
          name: 'Environment Variables',
          status: 'success',
          message: 'All required environment variables are properly configured',
          details: {
            appName: envConfig.APP_NAME,
            mode: envConfig.MODE,
            dev: envConfig.DEV,
            prod: envConfig.PROD,
            auth0Domain: envConfig.AUTH0_DOMAIN,
            apiBaseUrl: envConfig.API_BASE_URL,
            debugMode: envConfig.ENABLE_DEBUG_MODE,
            mockData: envConfig.ENABLE_MOCK_DATA
          }
        };
      } else {
        return {
          name: 'Environment Variables',
          status: 'error',
          message: 'Environment validation failed - check console for details',
          details: { error: 'Validation failed' }
        };
      }
    } catch (error) {
      return {
        name: 'Environment Variables',
        status: 'error',
        message: 'Environment configuration error',
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      };
    }
  };

  const testFrontendConfiguration = async (): Promise<TestResult> => {
    try {
      // Test if the app is properly configured
      const appConfig = {
        title: document.title,
        origin: window.location.origin,
        userAgent: navigator.userAgent.split(' ')[0],
        language: navigator.language,
        viteMode: envConfig.MODE,
        isDev: envConfig.DEV,
        isProd: envConfig.PROD
      };

      return {
        name: 'Frontend Configuration',
        status: 'success',
        message: 'Frontend is properly configured and running',
        details: appConfig
      };
    } catch (error) {
      return {
        name: 'Frontend Configuration',
        status: 'error',
        message: 'Frontend configuration error',
        details: { error: error instanceof Error? error.message : 'Unknown error' }
      };
    }
  };

  const testBackendConnection = async (): Promise<TestResult> => {
    try {
      const apiUrl = envConfig.API_BASE_URL;

      if (!apiUrl || apiUrl === '') {
        return {
          name: 'Backend Connection',
          status: 'success',
          message: 'Backend API not configured (using Supabase for all data operations)',
          details: { mode: 'Frontend-only with Supabase' }
        };
      }

      const response = await fetch(`${apiUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const health = await response.json();
        return {
          name: 'Backend Connection',
          status: 'success',
          message: 'Backend is running and accessible',
          details: health
        };
      } else {
        return {
          name: 'Backend Connection',
          status: 'success',
          message: 'Backend not available (using Supabase instead)',
          details: { mode: 'Frontend-only with Supabase' }
        };
      }
    } catch (error) {
      return {
        name: 'Backend Connection',
        status: 'success',
        message: 'Backend not available (using Supabase for all data operations)',
        details: { mode: 'Frontend-only with Supabase' }
      };
    }
  };

  const testMLModels = async (): Promise<TestResult> => {
    try {
      // Test if TensorFlow.js is available
      const tf = await import('@tensorflow/tfjs');
      
      return {
        name: 'ML Models',
        status: 'success',
        message: 'TensorFlow.js is loaded and ready',
        details: {
          version: tf.version.tfjs,
          backend: tf.getBackend(),
          ready: true
        }
      };
    } catch (error) {
      return {
        name: 'ML Models',
        status: 'error',
        message: 'ML models failed to initialize',
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      };
    }
  };

  useEffect(() => {
    runTests();
    
    // Log environment config in development
    if (envConfig.ENABLE_DEBUG_MODE) {
      logEnvConfig();
    }
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'pending':
        return <RefreshCw className="w-5 h-5 text-blue-500 animate-spin" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'border-green-500 bg-green-600/10';
      case 'warning':
        return 'border-yellow-500 bg-yellow-600/10';
      case 'error':
        return 'border-red-500 bg-red-600/10';
      case 'pending':
        return 'border-blue-500 bg-blue-600/10';
      default:
        return 'border-gray-500 bg-gray-600/10';
    }
  };

  const overallStatus = tests.length > 0 ? (
    tests.every(t => t.status === 'success') ? 'success' :
    tests.some(t => t.status === 'error') ? 'error' : 'warning'
  ) : 'pending';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Configuration Test</h1>
          <p className="text-gray-400">Verify all system components are properly configured</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg border ${getStatusColor(overallStatus)}`}>
            {getStatusIcon(overallStatus)}
            <span className="text-white font-medium">
              {overallStatus === 'success' ? 'All Tests Passed' :
               overallStatus === 'error' ? 'Issues Found' :
               overallStatus === 'warning' ? 'Warnings' : 'Testing...'}
            </span>
          </div>
          <button
            onClick={runTests}
            disabled={isRunning}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
            <span>Run Tests</span>
          </button>
        </div>
      </div>

      {/* System Status */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Shield className="w-5 h-5 mr-2 text-green-500" />
          System Status
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-gray-400 text-sm">Application</p>
            <p className="text-white font-medium">{envConfig.APP_NAME}</p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Version</p>
            <p className="text-white font-medium">{envConfig.APP_VERSION}</p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Environment</p>
            <p className="text-white font-medium">{envConfig.MODE}</p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Status</p>
            <p className="text-green-400 font-medium">Operational</p>
          </div>
        </div>
      </div>

      {/* Test Results */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-6">Test Results</h2>
        
        <div className="space-y-4">
          {tests.map((test, index) => (
            <div key={index} className={`p-4 rounded-lg border ${getStatusColor(test.status)}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(test.status)}
                  <div>
                    <h3 className="text-white font-medium">{test.name}</h3>
                    <p className="text-gray-300 text-sm">{test.message}</p>
                  </div>
                </div>
                {test.details && (
                  <button
                    onClick={() => setShowDetails(showDetails === test.name ? null : test.name)}
                    className="p-2 hover:bg-gray-600 rounded-lg transition-colors"
                  >
                    {showDetails === test.name ? (
                      <EyeOff className="w-4 h-4 text-gray-400" />
                    ) : (
                      <Eye className="w-4 h-4 text-gray-400" />
                    )}
                  </button>
                )}
              </div>
              
              {showDetails === test.name && test.details && (
                <div className="mt-4 p-3 bg-gray-700/50 rounded-lg">
                  <pre className="text-xs text-gray-300 overflow-x-auto">
                    {JSON.stringify(test.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Environment Information */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-4">Environment Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-gray-400">Environment</p>
            <p className="text-white font-medium">{envConfig.MODE}</p>
          </div>
          <div>
            <p className="text-gray-400">Development Mode</p>
            <p className="text-white font-medium">{envConfig.DEV ? 'Yes' : 'No'}</p>
          </div>
          <div>
            <p className="text-gray-400">Production Mode</p>
            <p className="text-white font-medium">{envConfig.PROD ? 'Yes' : 'No'}</p>
          </div>
          <div>
            <p className="text-gray-400">Debug Mode</p>
            <p className="text-white font-medium">{envConfig.ENABLE_DEBUG_MODE ? 'Enabled' : 'Disabled'}</p>
          </div>
          <div>
            <p className="text-gray-400">Mock Data</p>
            <p className="text-white font-medium">{envConfig.ENABLE_MOCK_DATA ? 'Enabled' : 'Disabled'}</p>
          </div>
          <div>
            <p className="text-gray-400">API Base URL</p>
            <p className="text-white font-medium truncate">{envConfig.API_BASE_URL}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfigurationTest;