import React, { useState } from 'react';
import { X, Play, CheckCircle, AlertCircle, Loader2, Database, Server, Zap, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface CreateTestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TestConfig {
  name: string;
  description: string;
  testType: 'database' | 'api' | 'auth' | 'integration';
  endpoint?: string;
  query?: string;
}

interface TestResult {
  testName: string;
  status: 'success' | 'error' | 'running';
  message: string;
  duration?: number;
  timestamp: string;
}

export const CreateTestModal: React.FC<CreateTestModalProps> = ({ isOpen, onClose }) => {
  const [testConfig, setTestConfig] = useState<TestConfig>({
    name: '',
    description: '',
    testType: 'database',
    endpoint: '',
    query: ''
  });

  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [selectedTests, setSelectedTests] = useState<string[]>(['database', 'api']);

  if (!isOpen) return null;

  const predefinedTests = [
    {
      id: 'database',
      name: 'Database Connection',
      description: 'Test Supabase database connectivity',
      icon: Database,
      color: 'text-blue-400'
    },
    {
      id: 'api',
      name: 'API Health Check',
      description: 'Test backend API endpoints',
      icon: Server,
      color: 'text-green-400'
    },
    {
      id: 'auth',
      name: 'Authentication',
      description: 'Test auth flow and sessions',
      icon: Shield,
      color: 'text-purple-400'
    },
    {
      id: 'integration',
      name: 'Full Integration',
      description: 'End-to-end system test',
      icon: Zap,
      color: 'text-orange-400'
    }
  ];

  const runDatabaseTest = async (): Promise<TestResult> => {
    const startTime = Date.now();
    try {
      const { data, error } = await supabase
        .from('deals')
        .select('id')
        .limit(1);

      const duration = Date.now() - startTime;

      if (error) throw error;

      return {
        testName: 'Database Connection',
        status: 'success',
        message: `Database connection successful. Query executed in ${duration}ms`,
        duration,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        testName: 'Database Connection',
        status: 'error',
        message: error instanceof Error ? error.message : 'Database connection failed',
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      };
    }
  };

  const runApiTest = async (): Promise<TestResult> => {
    const startTime = Date.now();
    const apiUrl = import.meta.env.VITE_API_BASE_URL;

    if (!apiUrl) {
      return {
        testName: 'API Health Check',
        status: 'success',
        message: 'API not configured - using Supabase directly',
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      };
    }

    try {
      const response = await fetch(`${apiUrl}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });

      const duration = Date.now() - startTime;

      if (response.ok) {
        const data = await response.json();
        return {
          testName: 'API Health Check',
          status: 'success',
          message: `API is healthy. Response time: ${duration}ms. Status: ${data.status}`,
          duration,
          timestamp: new Date().toISOString()
        };
      } else {
        throw new Error(`API returned status ${response.status}`);
      }
    } catch (error) {
      return {
        testName: 'API Health Check',
        status: 'error',
        message: error instanceof Error ? error.message : 'API health check failed',
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      };
    }
  };

  const runAuthTest = async (): Promise<TestResult> => {
    const startTime = Date.now();
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      const duration = Date.now() - startTime;

      if (error) throw error;

      if (session) {
        return {
          testName: 'Authentication',
          status: 'success',
          message: `User authenticated. Session valid. Response time: ${duration}ms`,
          duration,
          timestamp: new Date().toISOString()
        };
      } else {
        return {
          testName: 'Authentication',
          status: 'success',
          message: `No active session. Auth system operational. Response time: ${duration}ms`,
          duration,
          timestamp: new Date().toISOString()
        };
      }
    } catch (error) {
      return {
        testName: 'Authentication',
        status: 'error',
        message: error instanceof Error ? error.message : 'Auth test failed',
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      };
    }
  };

  const runIntegrationTest = async (): Promise<TestResult> => {
    const startTime = Date.now();
    try {
      const results = await Promise.all([
        supabase.from('deals').select('count').limit(1),
        supabase.from('leads').select('count').limit(1),
        supabase.from('campaigns').select('count').limit(1)
      ]);

      const duration = Date.now() - startTime;
      const hasErrors = results.some(r => r.error !== null);

      if (hasErrors) {
        throw new Error('Some integration tests failed');
      }

      return {
        testName: 'Full Integration',
        status: 'success',
        message: `All systems operational. 3/3 tests passed in ${duration}ms`,
        duration,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        testName: 'Full Integration',
        status: 'error',
        message: error instanceof Error ? error.message : 'Integration test failed',
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      };
    }
  };

  const runTests = async () => {
    setIsRunning(true);
    setTestResults([]);
    const results: TestResult[] = [];

    for (const testId of selectedTests) {
      const runningResult: TestResult = {
        testName: predefinedTests.find(t => t.id === testId)?.name || testId,
        status: 'running',
        message: 'Running test...',
        timestamp: new Date().toISOString()
      };
      setTestResults(prev => [...prev, runningResult]);

      await new Promise(resolve => setTimeout(resolve, 300));

      let result: TestResult;
      switch (testId) {
        case 'database':
          result = await runDatabaseTest();
          break;
        case 'api':
          result = await runApiTest();
          break;
        case 'auth':
          result = await runAuthTest();
          break;
        case 'integration':
          result = await runIntegrationTest();
          break;
        default:
          result = {
            testName: testId,
            status: 'error',
            message: 'Unknown test type',
            timestamp: new Date().toISOString()
          };
      }

      results.push(result);
      setTestResults(results);
    }

    await saveTestResults(results);
    setIsRunning(false);
  };

  const saveTestResults = async (results: TestResult[]) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        await supabase.from('test_results').insert(
          results.map(result => ({
            test_name: result.testName,
            status: result.status,
            message: result.message,
            duration: result.duration,
            user_id: user.id,
            created_at: new Date().toISOString()
          }))
        );
      }
    } catch (error) {
      console.error('Error saving test results:', error);
    }
  };

  const toggleTest = (testId: string) => {
    setSelectedTests(prev =>
      prev.includes(testId)
        ? prev.filter(id => id !== testId)
        : [...prev, testId]
    );
  };

  const handleClose = () => {
    if (!isRunning) {
      setTestResults([]);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/70 backdrop-blur-sm">
      <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-3xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex-shrink-0 bg-gray-800 border-b border-gray-700 p-3 sm:p-4 md:p-6">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
              <div className="p-1.5 sm:p-2 bg-green-600/20 rounded-lg flex-shrink-0">
                <Play className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-green-400" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg md:text-xl font-bold text-white truncate">Create & Run Tests</h2>
                <p className="text-xs sm:text-sm text-gray-400 hidden sm:block">Test system components and integrations</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              disabled={isRunning}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors flex-shrink-0 disabled:opacity-50 touch-manipulation min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4 md:space-y-6">
          <div className="bg-gradient-to-r from-green-600/10 to-blue-600/10 border border-green-600/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-start space-x-2 sm:space-x-3">
              <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-green-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm">
                <p className="font-medium text-green-300 mb-1">Automated Testing</p>
                <p className="text-green-400">
                  Select tests to run and verify your system is working correctly
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-3 text-sm sm:text-base">Select Tests to Run</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {predefinedTests.map((test) => {
                const Icon = test.icon;
                const isSelected = selectedTests.includes(test.id);
                return (
                  <button
                    key={test.id}
                    onClick={() => toggleTest(test.id)}
                    disabled={isRunning}
                    className={`p-3 sm:p-4 rounded-lg border transition-all text-left disabled:opacity-50 ${
                      isSelected
                        ? 'bg-blue-600/20 border-blue-500'
                        : 'bg-gray-700/50 border-gray-600 hover:border-gray-500'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <Icon className={`w-5 h-5 ${test.color} flex-shrink-0`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium text-sm">{test.name}</p>
                        <p className="text-gray-400 text-xs mt-1">{test.description}</p>
                      </div>
                      {isSelected && (
                        <CheckCircle className="w-5 h-5 text-blue-400 flex-shrink-0" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {testResults.length > 0 && (
            <div>
              <h3 className="text-white font-semibold mb-3 text-sm sm:text-base">Test Results</h3>
              <div className="space-y-2">
                {testResults.map((result, index) => (
                  <div
                    key={index}
                    className={`p-3 sm:p-4 rounded-lg border ${
                      result.status === 'success'
                        ? 'bg-green-600/10 border-green-500/30'
                        : result.status === 'error'
                        ? 'bg-red-600/10 border-red-500/30'
                        : 'bg-blue-600/10 border-blue-500/30'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      {result.status === 'running' ? (
                        <Loader2 className="w-5 h-5 text-blue-400 animate-spin flex-shrink-0" />
                      ) : result.status === 'success' ? (
                        <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium text-sm">{result.testName}</p>
                        <p
                          className={`text-xs mt-1 ${
                            result.status === 'success'
                              ? 'text-green-300'
                              : result.status === 'error'
                              ? 'text-red-300'
                              : 'text-blue-300'
                          }`}
                        >
                          {result.message}
                        </p>
                        {result.duration && (
                          <p className="text-gray-400 text-xs mt-1">
                            Duration: {result.duration}ms
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-gray-700">
            <button
              onClick={handleClose}
              disabled={isRunning}
              className="w-full sm:w-auto px-4 sm:px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50 text-sm sm:text-base touch-manipulation min-h-[44px]"
            >
              {isRunning ? 'Testing...' : 'Close'}
            </button>
            <button
              onClick={runTests}
              disabled={isRunning || selectedTests.length === 0}
              className="flex-1 flex items-center justify-center space-x-2 px-4 sm:px-6 py-3 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base touch-manipulation min-h-[44px]"
            >
              {isRunning ? (
                <>
                  <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                  <span>Running Tests...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Run Tests ({selectedTests.length})</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
