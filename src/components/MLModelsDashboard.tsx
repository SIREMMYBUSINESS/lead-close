import React, { useState, useEffect, useCallback } from 'react';
import {
  Brain,
  Shield,
  Target,
  Play,
  BarChart3,
  Eye,
  Lock,
  Cpu,
  Database,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { useMLModels } from '../ml/hooks/useMLModels';
import { LeadData } from '../ml/models/LeadScoringModel';

const MLModelsDashboard: React.FC = () => {
  const {
    isInitialized,
    isLoading,
    error,
    privacyReport,
    scoreLeads,
    getModelMetrics,
    resetPrivacyBudget,
  } = useMLModels();

  const [activeModel, setActiveModel] = useState<string>('lead-scoring');
  const [metrics, setMetrics] = useState<any>(null);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [runningTest, setRunningTest] = useState(false);
  const [sessionPredictions, setSessionPredictions] = useState(0);

  const refreshMetrics = useCallback(async () => {
    try {
      const m = await getModelMetrics();
      setMetrics(m);
    } catch {
      setMetrics(null);
    }
  }, [getModelMetrics]);

  useEffect(() => {
    if (isInitialized) {
      refreshMetrics();
    }
  }, [isInitialized, refreshMetrics]);

  // Real test: run the actual lead-scoring model on sample data and show its
  // genuine output. The model is untrained until a training run happens, so
  // scores reflect the real network weights, not a demo number.
  const runRealPrediction = async () => {
    setRunningTest(true);
    setTestResult(null);
    try {
      const sampleLead: LeadData = {
        companySize: 250,
        industry: 'technology',
        engagementScore: 0.7,
        emailOpens: 4,
        websiteVisits: 6,
        socialMediaActivity: 3,
        budgetRange: 50000,
        decisionMakerLevel: 3,
        timeToDecision: 30,
        competitorEvaluation: true,
      };
      const [score] = await scoreLeads([sampleLead]);
      setTestResult(
        `Lead scoring model output — score: ${score.score.toFixed(3)}, ` +
        `confidence: ${(score.confidence * 100).toFixed(1)}% (real model, untrained weights)`
      );
      setSessionPredictions(n => n + 1);
      refreshMetrics();
    } catch (err) {
      setTestResult(`Prediction failed: ${err instanceof Error ? err.message : 'unknown error'}`);
    } finally {
      setRunningTest(false);
    }
  };

  const handleResetBudget = async () => {
    await resetPrivacyBudget();
    refreshMetrics();
  };

  const trainingHistory = metrics?.leadScoring?.trainingHistory ?? [];
  const hasTrained = trainingHistory.length > 0;

  const privacyFeatures = privacyReport
    ? [
        {
          name: 'Differential Privacy',
          description: 'Mathematical privacy guarantee applied to training and aggregation',
          status: 'active',
          detail: `ε = ${privacyReport.config?.epsilon}, δ = ${privacyReport.config?.delta}`,
        },
        {
          name: 'Gradient Clipping',
          description: 'Bounds gradient sensitivity before noise is added during training',
          status: 'active',
          detail: `clip norm = ${privacyReport.config?.clipNorm}`,
        },
        {
          name: 'Noise Multiplier',
          description: 'Scale of Gaussian noise added to protect individual records',
          status: 'active',
          detail: `multiplier = ${privacyReport.config?.noiseMultiplier}`,
        },
        {
          name: 'Data Anonymization',
          description: 'Removes names, emails, and phones before data reaches any model',
          status: 'active',
          detail: 'applied automatically on every scoring/training call',
        },
      ]
    : [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-400';
      case 'training': return 'text-blue-400';
      case 'error': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return CheckCircle;
      case 'training': return RefreshCw;
      case 'error': return AlertTriangle;
      default: return Play;
    }
  };

  const modelCards = [
    {
      id: 'lead-scoring',
      label: 'Lead Scoring Model',
      status: isInitialized ? 'active' : 'loading',
      engine: 'TensorFlow.js neural network',
      detail: hasTrained
        ? `${trainingHistory.length} training run${trainingHistory.length > 1 ? 's' : ''} completed`
        : 'Ready — no training run yet',
    },
    {
      id: 'sentiment-analysis',
      label: 'Sentiment Analysis Model',
      status: isInitialized ? 'active' : 'loading',
      engine: 'TensorFlow.js model',
      detail: 'Ready for text analysis via the Sentiment Analysis page',
    },
    {
      id: 'privacy-engine',
      label: 'Differential Privacy Engine',
      status: privacyReport ? 'active' : 'loading',
      engine: 'Laplace + Gaussian noise, budget accounting',
      detail: privacyReport
        ? `${((privacyReport.budgetRemaining / privacyReport.totalBudget) * 100).toFixed(1)}% budget remaining`
        : 'Initializing…',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">ML Models &amp; Privacy</h1>
          <p className="text-gray-400">Real TensorFlow.js models with differential privacy, running in your browser</p>
        </div>
        <div className="flex items-center space-x-4">
          {error ? (
            <div className="flex items-center space-x-2 px-3 py-2 bg-red-600/20 text-red-400 rounded-lg">
              <AlertTriangle className="w-4 h-4" />
              <span>Model error — see below</span>
            </div>
          ) : isInitialized ? (
            <div className="flex items-center space-x-2 px-3 py-2 bg-green-600/20 text-green-400 rounded-lg">
              <CheckCircle className="w-4 h-4" />
              <span>Models Ready</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2 px-3 py-2 bg-blue-600/20 text-blue-400 rounded-lg">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Initializing…</span>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-600/10 border border-red-500/30 rounded-xl p-4 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Real privacy budget */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <p className="text-gray-400 text-sm font-medium">Privacy Budget Remaining</p>
            <Shield className="w-4 h-4 text-green-500" />
          </div>
          <p className="text-2xl font-bold text-green-500">
            {privacyReport
              ? `${((privacyReport.budgetRemaining / privacyReport.totalBudget) * 100).toFixed(1)}%`
              : '—'}
          </p>
          <div className="w-full bg-gray-600 rounded-full h-2 mt-2">
            <div
              className="bg-green-500 h-2 rounded-full transition-all duration-500"
              style={{
                width: privacyReport
                  ? `${(privacyReport.budgetRemaining / privacyReport.totalBudget) * 100}%`
                  : '0%',
              }}
            />
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <p className="text-gray-400 text-sm font-medium">Privacy Level</p>
            <Lock className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-blue-500">{privacyReport?.privacyLevel ?? '—'}</p>
          <p className="text-gray-400 text-sm">Total budget ε = {privacyReport?.totalBudget ?? '—'}</p>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <p className="text-gray-400 text-sm font-medium">Predictions This Session</p>
            <Cpu className="w-4 h-4 text-orange-500" />
          </div>
          <p className="text-2xl font-bold text-orange-500">{sessionPredictions}</p>
          <p className="text-gray-400 text-sm">Run a test prediction below</p>
        </div>
      </div>

      {/* Model cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {modelCards.map((model) => {
          const StatusIcon = getStatusIcon(model.status);
          return (
            <div
              key={model.id}
              onClick={() => setActiveModel(model.id)}
              className={`p-6 bg-gray-800 rounded-xl border cursor-pointer transition-all duration-200 ${
                activeModel === model.id ? 'border-blue-500 bg-blue-600/10' : 'border-gray-700 hover:border-gray-600'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-white font-semibold">{model.label}</h2>
                <div className="flex items-center space-x-2">
                  <StatusIcon className={`w-4 h-4 ${getStatusColor(model.status)}`} />
                  <span className={`text-sm ${getStatusColor(model.status)}`}>{model.status}</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Engine</span>
                  <span className="text-white font-medium text-right">{model.engine}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Status</span>
                  <span className="text-gray-300 text-sm text-right">{model.detail}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live model test */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Brain className="w-5 h-5 mr-2 text-blue-500" />
          Live Model Test
        </h2>
        <p className="text-gray-400 text-sm mb-4">
          Runs the actual lead-scoring neural network on sample inputs and shows its real output.
          Until a training run happens, scores reflect untrained weights — this is the model's
          genuine behavior, not a placeholder.
        </p>
        <button
          onClick={runRealPrediction}
          disabled={runningTest || !isInitialized}
          className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white rounded-xl transition-all duration-300"
        >
          {runningTest ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
          <span>{runningTest ? 'Running…' : 'Run Test Prediction'}</span>
        </button>
        {testResult && (
          <div className="mt-4 p-4 bg-blue-600/10 border border-blue-500/30 rounded-xl">
            <p className="text-blue-200 text-sm">{testResult}</p>
          </div>
        )}
      </div>

      {/* Training history (real) */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
          <BarChart3 className="w-5 h-5 mr-2 text-green-500" />
          Training History
        </h2>
        {!hasTrained ? (
          <p className="text-gray-400 text-sm">
            No training has run yet in this session. Training happens through the app's scoring
            workflow and uses the privacy-protected optimizer (clipped gradients plus noise).
          </p>
        ) : (
          <div className="space-y-2">
            {trainingHistory.slice(-6).map((entry: any, index: number) => (
              <div key={index} className="flex items-center space-x-4 p-2 bg-gray-700/30 rounded">
                <span className="text-gray-400 text-sm w-16">Run {index + 1}</span>
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-blue-400">Loss: {Number(entry.loss ?? 0).toFixed(3)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Privacy features (real config) */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white flex items-center">
            <Shield className="w-5 h-5 mr-2 text-green-500" />
            Active Privacy Mechanisms
          </h2>
          <button
            onClick={handleResetBudget}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reset Privacy Budget</span>
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {privacyFeatures.map((feature) => {
            const StatusIcon = getStatusIcon(feature.status);
            return (
              <div key={feature.name} className="p-4 bg-gray-700/50 rounded-lg border border-gray-600">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-white font-medium">{feature.name}</h3>
                  <div className="flex items-center space-x-2">
                    <StatusIcon className={`w-4 h-4 ${getStatusColor(feature.status)}`} />
                    <span className={`text-sm ${getStatusColor(feature.status)}`}>{feature.status}</span>
                  </div>
                </div>
                <p className="text-gray-300 text-sm mb-3">{feature.description}</p>
                <div className="text-sm">
                  <span className="text-blue-400">{feature.detail}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center space-x-2 text-gray-500 text-xs">
        <Database className="w-3 h-3" />
        <span>
          All numbers on this page come from the real models and privacy engine in this browser
          session. Accuracy figures appear here only after a real evaluation has been run.
        </span>
      </div>
    </div>
  );
};

export default MLModelsDashboard;
