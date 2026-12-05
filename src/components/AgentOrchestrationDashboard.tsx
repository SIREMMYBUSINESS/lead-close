import React, { useState, useEffect, useCallback } from 'react';
import {
  Bot,
  Activity,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Play,
  Pause,
  Square,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Zap,
  Calendar,
  Mail,
  Phone,
  Target,
  TrendingUp,
  Settings,
  Bell,
  AlertCircle,
  X,
  Send,
  UserPlus,
} from 'lucide-react';
import { agentOrchestrationService, AgentRun, AgentRunStep, AgentSystemStatus, NewLeadPipelineRequest, ReplyPipelineRequest, CallAnalysisRequest, OptimizationCycleRequest } from '../services/agentOrchestrationService';
import { useAnnounceChange } from '../hooks/useAccessibility';

type PipelineType = 'new_lead' | 'reply_processing' | 'call_analysis' | 'optimization_cycle';

interface PipelineTriggerModalProps {
  pipelineType: PipelineType;
  isOpen: boolean;
  onClose: () => void;
  onTrigger: (pipelineType: PipelineType) => void;
}

const PipelineTriggerModal: React.FC<PipelineTriggerModalProps> = ({ pipelineType, isOpen, onClose, onTrigger }) => {
  const [form, setForm] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const fields: Record<PipelineType, Array<{ key: string; label: string; placeholder: string; required?: boolean; textarea?: boolean }>> = {
    new_lead: [
      { key: 'lead_id', label: 'Lead ID', placeholder: 'e.g., lead_abc123', required: true },
      { key: 'lead_name', label: 'Lead Name', placeholder: 'e.g., John Smith', required: true },
      { key: 'email', label: 'Email', placeholder: 'e.g., john@company.com', required: true },
      { key: 'company', label: 'Company', placeholder: 'e.g., TechCorp Inc', required: true },
      { key: 'industry', label: 'Industry', placeholder: 'e.g., SaaS, FinTech' },
      { key: 'job_title', label: 'Job Title', placeholder: 'e.g., VP of Sales' },
      { key: 'priority', label: 'Priority', placeholder: 'normal, high, or urgent' },
    ],
    reply_processing: [
      { key: 'lead_id', label: 'Lead ID', placeholder: 'e.g., lead_abc123', required: true },
      { key: 'lead_name', label: 'Lead Name', placeholder: 'e.g., John Smith', required: true },
      { key: 'email', label: 'Email', placeholder: 'e.g., john@company.com', required: true },
      { key: 'company', label: 'Company', placeholder: 'e.g., TechCorp Inc', required: true },
      { key: 'reply_text', label: 'Reply Text', placeholder: 'Paste the lead\'s reply here...', required: true, textarea: true },
      { key: 'original_subject', label: 'Original Subject', placeholder: 'e.g., AI Sales Automation Demo' },
    ],
    call_analysis: [
      { key: 'lead_id', label: 'Lead ID', placeholder: 'e.g., lead_abc123', required: true },
      { key: 'lead_name', label: 'Lead Name', placeholder: 'e.g., John Smith', required: true },
      { key: 'company', label: 'Company', placeholder: 'e.g., TechCorp Inc', required: true },
      { key: 'transcript', label: 'Call Transcript (JSON)', placeholder: '[{"speaker":"agent","text":"Hello..."},{"speaker":"lead","text":"Hi..."}]', required: true, textarea: true },
      { key: 'duration_seconds', label: 'Duration (seconds)', placeholder: 'e.g., 180' },
    ],
    optimization_cycle: [
      { key: 'lead_ids', label: 'Lead IDs (comma-separated)', placeholder: 'e.g., lead_1,lead_2,lead_3', required: true, textarea: true },
    ],
  };

  const pipelineFields = fields[pipelineType];

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const missing = pipelineFields.filter((f) => f.required && !form[f.key]);
      if (missing.length > 0) {
        setError(`Missing required fields: ${missing.map((f) => f.label).join(', ')}`);
        setSubmitting(false);
        return;
      }

      let result: AgentRun;
      if (pipelineType === 'new_lead') {
        const req: NewLeadPipelineRequest = {
          lead_id: form.lead_id,
          lead_name: form.lead_name,
          email: form.email,
          company: form.company,
          industry: form.industry,
          job_title: form.job_title,
          priority: form.priority as 'normal' | 'high' | 'urgent' | undefined,
        };
        result = await agentOrchestrationService.runNewLeadPipeline(req);
      } else if (pipelineType === 'reply_processing') {
        const req: ReplyPipelineRequest = {
          lead_id: form.lead_id,
          lead_name: form.lead_name,
          email: form.email,
          company: form.company,
          reply_text: form.reply_text,
          original_subject: form.original_subject,
        };
        result = await agentOrchestrationService.runReplyPipeline(req);
      } else if (pipelineType === 'call_analysis') {
        let transcript: Array<{ speaker: string; text: string }> = [];
        try {
          transcript = JSON.parse(form.transcript);
        } catch {
          setError('Transcript must be valid JSON array');
          setSubmitting(false);
          return;
        }
        const req: CallAnalysisRequest = {
          lead_id: form.lead_id,
          lead_name: form.lead_name,
          company: form.company,
          transcript,
          duration_seconds: form.duration_seconds ? parseInt(form.duration_seconds) : undefined,
        };
        result = await agentOrchestrationService.runCallAnalysisPipeline(req);
      } else {
        const lead_ids = form.lead_ids.split(',').map((s) => s.trim()).filter(Boolean);
        if (lead_ids.length === 0) {
          setError('At least one lead ID is required');
          setSubmitting(false);
          return;
        }
        const req: OptimizationCycleRequest = { lead_ids };
        result = await agentOrchestrationService.runOptimizationCycle(req);
      }

      onTrigger(pipelineType);
      onClose();
      setForm({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to trigger pipeline');
    } finally {
      setSubmitting(false);
    }
  };

  const titles: Record<PipelineType, string> = {
    new_lead: 'Trigger New Lead Pipeline',
    reply_processing: 'Trigger Reply Pipeline',
    call_analysis: 'Trigger Call Analysis Pipeline',
    optimization_cycle: 'Trigger Optimization Cycle',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="trigger-modal-title"
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative bg-gray-800 rounded-xl border border-gray-700 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-gray-800/95 backdrop-blur-sm border-b border-gray-700 px-6 py-4 flex items-center justify-between z-10">
          <h2 id="trigger-modal-title" className="text-lg font-bold text-white">{titles[pipelineType]}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Close modal"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
        <div className="overflow-y-auto p-6 space-y-4">
          {pipelineFields.map((field) => (
            <div key={field.key}>
              <label htmlFor={`field-${field.key}`} className="block text-sm font-medium text-gray-300 mb-1">
                {field.label}
                {field.required && <span className="text-red-400 ml-1">*</span>}
              </label>
              {field.textarea ? (
                <textarea
                  id={`field-${field.key}`}
                  value={form[field.key] || ''}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  rows={4}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <input
                  id={`field-${field.key}`}
                  type="text"
                  value={form[field.key] || ''}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              )}
            </div>
          ))}
          {error && (
            <div className="flex items-start space-x-2 p-3 bg-red-900/20 border border-red-500/20 rounded-lg" role="alert">
              <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
              <p className="text-red-300 text-sm">{error}</p>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors min-h-[44px]"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors min-h-[44px] flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              {submitting ? 'Triggering...' : 'Trigger Pipeline'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const StepTimeline: React.FC<{ steps: AgentRunStep[] }> = ({ steps }) => {
  if (!steps || steps.length === 0) return null;

  const getStepStatusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />;
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'failed':
      case 'timeout':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'paused':
        return <Pause className="w-4 h-4 text-yellow-400" />;
      case 'cancelled':
        return <Square className="w-4 h-4 text-gray-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="mt-4">
      <h4 className="text-white font-medium text-sm mb-3">Execution Steps</h4>
      <ol className="space-y-2">
        {steps.map((step, index) => (
          <li key={`${step.step_name}-${index}`} className="flex items-start gap-3">
            <div className="flex flex-col items-center">
              {getStepStatusIcon(step.status)}
              {index < steps.length - 1 && (
                <div className={`w-0.5 h-6 ${step.status === 'success' ? 'bg-green-500/50' : 'bg-gray-700'}`} />
              )}
            </div>
            <div className="flex-1 pb-2">
              <div className="flex items-center justify-between">
                <span className="text-white text-sm font-medium">{step.step_name}</span>
                <span className="text-gray-500 text-xs">{step.duration_ms ? `${(step.duration_ms / 1000).toFixed(1)}s` : '—'}</span>
              </div>
              <p className="text-gray-500 text-xs">Agent: {step.agent_name}</p>
              {step.error && (
                <p className="text-red-400 text-xs mt-1">{step.error}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};

const AgentOrchestrationDashboard: React.FC = () => {
  const [systemStatus, setSystemStatus] = useState<AgentSystemStatus | null>(null);
  const [activeRuns, setActiveRuns] = useState<AgentRun[]>([]);
  const [runHistory, setRunHistory] = useState<AgentRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedRun, setExpandedRun] = useState<string | null>(null);
  const [selectedPipeline, setSelectedPipeline] = useState<string>('all');
  const [triggerModal, setTriggerModal] = useState<PipelineType | null>(null);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [historyOffset, setHistoryOffset] = useState(0);
  const [historyTotal, setHistoryTotal] = useState(0);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const announcement = useAnnounceChange(activeRuns.length, `Active runs: ${activeRuns.length}`);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [status, actives, history] = await Promise.all([
        agentOrchestrationService.getAgentStatus(),
        agentOrchestrationService.getActiveRuns(),
        agentOrchestrationService.getRunHistory(20, historyOffset),
      ]);
      setSystemStatus(status);
      setActiveRuns(actives.active_runs);
      setRunHistory(history.runs);
      setHistoryTotal(history.total);
    } catch (err) {
      console.error('Failed to load agent data:', err);
    } finally {
      setLoading(false);
    }
  }, [historyOffset]);

  useEffect(() => {
    loadData();
    const subscription = agentOrchestrationService.subscribeToAgentRuns((run) => {
      setActiveRuns((prev) => {
        const exists = prev.find((r) => r.run_id === run.run_id);
        if (exists) {
          return prev.map((r) => (r.run_id === run.run_id ? run : r));
        }
        if (run.status === 'running' || run.status === 'paused') {
          return [run, ...prev];
        }
        return prev;
      });
      setRunHistory((prev) => {
        const exists = prev.find((r) => r.run_id === run.run_id);
        if (exists) {
          return prev.map((r) => (r.r_id === run.run_id ? run : r));
        }
        if (run.status !== 'running' && run.status !== 'paused') {
          return [run, ...prev];
        }
        return prev;
      });
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [loadData]);

  const handleRunAction = async (runId: string, action: 'cancel' | 'pause' | 'resume' | 'retry') => {
    setActionLoading((prev) => ({ ...prev, [`${runId}-${action}`]: true }));
    try {
      let result: AgentRun;
      if (action === 'cancel') {
        result = await agentOrchestrationService.cancelRun(runId);
      } else if (action === 'pause') {
        result = await agentOrchestrationService.pauseRun(runId);
      } else if (action === 'resume') {
        result = await agentOrchestrationService.resumeRun(runId);
      } else {
        result = await agentOrchestrationService.retryRun(runId);
      }
      setActiveRuns((prev) => prev.map((r) => (r.run_id === result.run_id ? result : r)));
      setRunHistory((prev) => prev.map((r) => (r.run_id === result.run_id ? result : r)));
      showToast(`Run ${action} successful`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : `Failed to ${action} run`, 'error');
    } finally {
      setActionLoading((prev) => ({ ...prev, [`${runId}-${action}`]: false }));
    }
  };

  const handlePipelineTriggered = (pipelineType: PipelineType) => {
    showToast(`${pipelineType.replace('_', ' ')} pipeline triggered successfully`, 'success');
    loadData();
  };

  const formatDuration = (ms?: number) => {
    if (!ms) return '—';
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}min`;
  };

  const formatTime = (ts: string) => {
    const date = new Date(ts);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return date.toLocaleDateString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running':
        return 'text-blue-400 bg-blue-400/10 border-blue-400/30';
      case 'paused':
        return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30';
      case 'success':
        return 'text-green-400 bg-green-400/10 border-green-400/30';
      case 'failed':
        return 'text-red-400 bg-red-400/10 border-red-400/30';
      case 'timeout':
        return 'text-orange-400 bg-orange-400/10 border-orange-400/30';
      case 'cancelled':
        return 'text-gray-400 bg-gray-400/10 border-gray-400/30';
      default:
        return 'text-gray-400 bg-gray-400/10 border-gray-400/30';
    }
  };

  const getPipelineIcon = (type: string) => {
    switch (type) {
      case 'new_lead':
        return <UserPlus className="w-4 h-4" />;
      case 'reply_processing':
        return <Mail className="w-4 h-4" />;
      case 'call_analysis':
        return <Phone className="w-4 h-4" />;
      case 'optimization_cycle':
        return <TrendingUp className="w-4 h-4" />;
      default:
        return <Bot className="w-4 h-4" />;
    }
  };

  const filteredHistory = runHistory.filter(
    (run) => selectedPipeline === 'all' || run.pipeline_type === selectedPipeline
  );

  const pipelineCards: Array<{ type: PipelineType; icon: React.ReactNode; title: string; description: string; avgTime: string; colors: string }> = [
    { type: 'new_lead', icon: <UserPlus className="w-5 h-5" />, title: 'New Lead Pipeline', description: 'Enrich, score, draft email, sync CRM', avgTime: '~2.5s avg', colors: 'from-blue-600/20 to-blue-800/20 border-blue-500/30 hover:border-blue-400 text-blue-400 bg-blue-500/20 group-hover:bg-blue-500/30' },
    { type: 'reply_processing', icon: <Mail className="w-5 h-5" />, title: 'Reply Pipeline', description: 'Classify intent, predict conversion', avgTime: '~0.8s avg', colors: 'from-purple-600/20 to-purple-800/20 border-purple-500/30 hover:border-purple-400 text-purple-400 bg-purple-500/20 group-hover:bg-purple-500/30' },
    { type: 'call_analysis', icon: <Phone className="w-5 h-5" />, title: 'Call Analysis', description: 'Transcribe, analyze, coaching recs', avgTime: '~1.5s avg', colors: 'from-green-600/20 to-green-800/20 border-green-500/30 hover:border-green-400 text-green-400 bg-green-500/20 group-hover:bg-green-500/30' },
    { type: 'optimization_cycle', icon: <TrendingUp className="w-5 h-5" />, title: 'Optimization Cycle', description: 'Predict send time, evaluate A/B tests', avgTime: '~10s avg for batch', colors: 'from-orange-600/20 to-orange-800/20 border-orange-500/30 hover:border-orange-400 text-orange-400 bg-orange-500/20 group-hover:bg-orange-500/30' },
  ];

  const renderRunControls = (run: AgentRun) => {
    if (run.status === 'running') {
      return (
        <>
          <button
            onClick={() => handleRunAction(run.run_id, 'pause')}
            disabled={actionLoading[`${run.run_id}-pause`]}
            className="p-2 hover:bg-gray-600 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label={`Pause run ${run.run_id}`}
          >
            {actionLoading[`${run.run_id}-pause`] ? <Loader2 className="w-4 h-4 animate-spin" /> : <Pause className="w-4 h-4 text-yellow-400" />}
          </button>
          <button
            onClick={() => handleRunAction(run.run_id, 'cancel')}
            disabled={actionLoading[`${run.run_id}-cancel`]}
            className="p-2 hover:bg-gray-600 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label={`Cancel run ${run.run_id}`}
          >
            {actionLoading[`${run.run_id}-cancel`] ? <Loader2 className="w-4 h-4 animate-spin" /> : <Square className="w-4 h-4 text-red-400" />}
          </button>
        </>
      );
    }
    if (run.status === 'paused') {
      return (
        <>
          <button
            onClick={() => handleRunAction(run.run_id, 'resume')}
            disabled={actionLoading[`${run.run_id}-resume`]}
            className="p-2 hover:bg-gray-600 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label={`Resume run ${run.run_id}`}
          >
            {actionLoading[`${run.run_id}-resume`] ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 text-green-400" />}
          </button>
          <button
            onClick={() => handleRunAction(run.run_id, 'cancel')}
            disabled={actionLoading[`${run.run_id}-cancel`]}
            className="p-2 hover:bg-gray-600 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label={`Cancel run ${run.run_id}`}
          >
            {actionLoading[`${run.run_id}-cancel`] ? <Loader2 className="w-4 h-4 animate-spin" /> : <Square className="w-4 h-4 text-red-400" />}
          </button>
        </>
      );
    }
    if (run.status === 'failed' || run.status === 'timeout') {
      return (
        <button
          onClick={() => handleRunAction(run.run_id, 'retry')}
          disabled={actionLoading[`${run.run_id}-retry`]}
          className="p-2 hover:bg-gray-600 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={`Retry run ${run.run_id}`}
        >
          {actionLoading[`${run.run_id}-retry`] ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4 text-blue-400" />}
        </button>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {announcement}
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Agent Orchestration</h1>
          <p className="text-gray-400 text-sm">Monitor and control autonomous AI agents</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors min-h-[44px]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg border ${
            systemStatus?.status === 'operational'
              ? 'bg-green-900/30 border-green-500/30 text-green-400'
              : 'bg-red-900/30 border-red-500/30 text-red-400'
          }`}>
            <Activity className="w-4 h-4" />
            <span className="font-medium">{systemStatus?.status || 'Unknown'}</span>
          </div>
        </div>
      </div>

      {/* Agent Status Grid */}
      {systemStatus && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {systemStatus.agents.map((agent) => (
            <div
              key={agent.name}
              className="bg-gray-800/50 border border-gray-700 rounded-xl p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-white font-medium text-sm truncate">{agent.name.replace('_', ' ')}</span>
                <div className={`w-2 h-2 rounded-full ${
                  agent.status === 'active' ? 'bg-green-500' : 'bg-gray-500'
                }`}></div>
              </div>
              <p className="text-gray-500 text-xs truncate">{agent.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* Active Runs */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center">
            <Loader2 className="w-5 h-5 mr-2 text-blue-400" />
            Active Runs ({activeRuns.length})
          </h2>
        </div>

        {activeRuns.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <CheckCircle className="w-12 h-12 mx-auto mb-3 text-gray-600" />
            <p>No active agent runs</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeRuns.map((run) => (
              <div
                key={run.run_id}
                className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg"
              >
                <div className="flex items-center space-x-4">
                  <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                    {getPipelineIcon(run.pipeline_type)}
                  </div>
                  <div>
                    <p className="text-white font-medium">{run.run_id}</p>
                    <p className="text-gray-400 text-sm">{run.pipeline_type.replace('_', ' ')}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <p className="text-gray-400 text-sm">{formatTime(run.started_at)}</p>
                    <p className="text-blue-400 text-sm">{run.agent_count} agents</p>
                  </div>
                  <div className={`px-3 py-1 rounded-lg text-xs font-medium border ${getStatusColor(run.status)}`}>
                    {run.status}
                  </div>
                  {renderRunControls(run)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Run History */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center">
            <Clock className="w-5 h-5 mr-2 text-purple-400" />
            Execution History
          </h2>
          <select
            value={selectedPipeline}
            onChange={(e) => setSelectedPipeline(e.target.value)}
            className="bg-gray-700 border border-gray-600 rounded-lg text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Filter by pipeline type"
          >
            <option value="all">All Pipelines</option>
            <option value="new_lead">New Lead</option>
            <option value="reply_processing">Reply Processing</option>
            <option value="call_analysis">Call Analysis</option>
            <option value="optimization_cycle">Optimization Cycle</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Bot className="w-12 h-12 mx-auto mb-3 text-gray-600" />
            <p>No execution history yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredHistory.map((run) => (
              <div key={run.run_id}>
                <div className="flex items-center justify-between p-4 bg-gray-700/30 hover:bg-gray-700/50 rounded-lg transition-colors">
                  <button
                    onClick={() => setExpandedRun(expandedRun === run.run_id ? null : run.run_id)}
                    className="flex items-center space-x-4 flex-1 text-left"
                    aria-expanded={expandedRun === run.run_id}
                    aria-label={`Toggle details for run ${run.run_id}`}
                  >
                    {expandedRun === run.run_id ? (
                      <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    )}
                    <div className="p-2 bg-gray-600/50 rounded-lg text-gray-300">
                      {getPipelineIcon(run.pipeline_type)}
                    </div>
                    <div className="text-left">
                      <p className="text-white font-medium">{run.run_id}</p>
                      <p className="text-gray-500 text-xs">{run.pipeline_type.replace('_', ' ')}</p>
                    </div>
                  </button>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-gray-400 text-sm">{formatTime(run.started_at)}</p>
                      <p className="text-gray-500 text-xs">{formatDuration(run.total_duration_ms)}</p>
                    </div>
                    <div className={`px-3 py-1 rounded-lg text-xs font-medium border ${getStatusColor(run.status)}`}>
                      {run.status}
                    </div>
                    {renderRunControls(run)}
                  </div>
                </div>

                {expandedRun === run.run_id && (
                  <div className="mt-2 p-4 bg-gray-900/50 rounded-lg border border-gray-700/50">
                    {run.error && (
                      <div className="flex items-start space-x-2 p-3 bg-red-900/20 border border-red-500/20 rounded-lg mb-4" role="alert">
                        <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-red-400 font-medium text-sm">Error</p>
                          <p className="text-red-300 text-xs">{run.error}</p>
                        </div>
                      </div>
                    )}
                    {run.steps && run.steps.length > 0 && (
                      <StepTimeline steps={run.steps} />
                    )}
                    {run.final_output && (
                      <div className="mt-4">
                        <h4 className="text-white font-medium mb-2 text-sm">Output</h4>
                        <pre className="text-gray-300 text-xs bg-gray-800 p-3 rounded-lg overflow-auto max-h-48">
                          {JSON.stringify(run.final_output, null, 2)}
                        </pre>
                      </div>
                    )}
                    <div className="flex items-center justify-between mt-4 text-xs text-gray-500">
                      <span>Started: {new Date(run.started_at).toLocaleString()}</span>
                      {run.completed_at && (
                        <span>Completed: {new Date(run.completed_at).toLocaleString()}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Pagination */}
            {historyTotal > 20 && (
              <div className="flex items-center justify-center gap-4 pt-4">
                <button
                  onClick={() => setHistoryOffset(Math.max(0, historyOffset - 20))}
                  disabled={historyOffset === 0}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
                >
                  Previous
                </button>
                <span className="text-gray-400 text-sm">
                  {historyOffset + 1}–{Math.min(historyOffset + 20, historyTotal)} of {historyTotal}
                </span>
                <button
                  onClick={() => setHistoryOffset(historyOffset + 20)}
                  disabled={historyOffset + 20 >= historyTotal}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pipeline Actions */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Zap className="w-5 h-5 mr-2 text-yellow-400" />
          Pipeline Actions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {pipelineCards.map((card) => {
            const [gradient, border, hover, iconText, iconBg] = card.colors.split(' ').reduce(
              (acc: string[], part: string) => {
                if (part.startsWith('from-')) acc[0] += ' ' + part;
                else if (part.startsWith('to-')) acc[0] += ' ' + part;
                else if (part.startsWith('border-')) acc[1] += ' ' + part;
                else if (part.startsWith('hover:')) acc[2] += ' ' + part;
                else if (part.startsWith('text-')) acc[3] += ' ' + part;
                else if (part.startsWith('bg-') || part.includes('group-hover:')) acc[4] += ' ' + part;
                return acc;
              },
              ['', '', '', '', '']
            );
            return (
              <button
                key={card.type}
                onClick={() => setTriggerModal(card.type)}
                className={`p-6 bg-gradient-to-br ${gradient} ${border} ${hover} border rounded-xl transition-colors group text-left`}
              >
                <div className="flex items-center space-x-3 mb-3">
                  <div className={`p-2 ${iconBg} rounded-lg ${iconText} transition-colors`}>
                    {card.icon}
                  </div>
                  <h3 className="text-white font-medium">{card.title}</h3>
                </div>
                <p className="text-gray-400 text-sm mb-2">{card.description}</p>
                <p className={`${iconText} text-xs`}>{card.avgTime}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Trigger Modal */}
      {triggerModal && (
        <PipelineTriggerModal
          pipelineType={triggerModal}
          isOpen={true}
          onClose={() => setTriggerModal(null)}
          onTrigger={handlePipelineTriggered}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-6 py-4 rounded-lg shadow-2xl border ${
            toast.type === 'success'
              ? 'bg-green-900/90 border-green-500/50 text-green-300'
              : 'bg-red-900/90 border-red-500/50 text-red-300'
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center space-x-3">
            {toast.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            )}
            <p className="text-sm font-medium">{toast.message}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentOrchestrationDashboard;
