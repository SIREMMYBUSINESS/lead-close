import React, { useState, useEffect, useCallback } from 'react';
import {
  Handshake,
  Bot,
  DollarSign,
  Calendar,
  Clock,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  MessageSquare,
  FileText,
  Zap,
  Target,
  Users,
  Settings,
  Loader2,
  RefreshCw,
  Send,
  X,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { dealService } from '../services/dealService';
import { AddDealModal, DealData } from './AddDealModal';
import { Deal, DealNegotiationPoint, DealActivity, NegotiationStrategy } from '../lib/supabaseClient';
import { Plus, Search } from 'lucide-react';

interface StrategyDef {
  type: string;
  title: string;
  description: string;
  baseConfidence: number;
  action: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

const STRATEGIES: StrategyDef[] = [
  {
    type: 'price_optimization',
    title: 'Price Optimization',
    description: 'AI suggests optimal pricing based on company size, industry, and historical data',
    baseConfidence: 89,
    action: 'Apply Strategy',
    icon: DollarSign,
    color: 'text-blue-400',
  },
  {
    type: 'urgency_creation',
    title: 'Urgency Creation',
    description: 'Create time-sensitive offers based on budget cycles and decision patterns',
    baseConfidence: 76,
    action: 'Enable',
    icon: Zap,
    color: 'text-yellow-400',
  },
  {
    type: 'value_reinforcement',
    title: 'Value Reinforcement',
    description: 'Highlight ROI and business value based on client\'s specific use case',
    baseConfidence: 92,
    action: 'Activate',
    icon: Sparkles,
    color: 'text-green-400',
  },
];

const stageColors: Record<string, string> = {
  negotiation: 'bg-orange-500',
  proposal: 'bg-blue-500',
  contract: 'bg-green-500',
  closed: 'bg-purple-500',
};

const statusColors: Record<string, string> = {
  negotiating: 'text-orange-400',
  agreed: 'text-green-400',
  pending: 'text-gray-400',
};

const MessageModal: React.FC<{
  deal: Deal;
  onClose: () => void;
  onSend: (message: string) => void;
  sending: boolean;
}> = ({ deal, onClose, onSend, sending }) => {
  const [message, setMessage] = useState('');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="message-modal-title"
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative bg-gray-800 rounded-xl border border-gray-700 shadow-2xl w-full max-w-lg overflow-hidden animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-gray-700 px-6 py-4 flex items-center justify-between">
          <h2 id="message-modal-title" className="text-lg font-bold text-white">
            Message {deal.contact} at {deal.company}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Close modal"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <label htmlFor="message-body" className="block text-sm font-medium text-gray-300">
            Message
          </label>
          <textarea
            id="message-body"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type your message to the lead..."
            rows={6}
            className="w-full bg-gray-700 border border-gray-600 rounded-lg text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors min-h-[44px]"
            >
              Cancel
            </button>
            <button
              onClick={() => onSend(message)}
              disabled={sending || !message.trim()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors min-h-[44px] flex items-center gap-2 disabled:opacity-50"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {sending ? 'Sending...' : 'Send Message'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ProposalModal: React.FC<{
  deal: Deal;
  onClose: () => void;
  onGenerate: (proposalNotes: string) => void;
  generating: boolean;
}> = ({ deal, onClose, onGenerate, generating }) => {
  const [notes, setNotes] = useState('');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="proposal-modal-title"
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative bg-gray-800 rounded-xl border border-gray-700 shadow-2xl w-full max-w-lg overflow-hidden animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-gray-700 px-6 py-4 flex items-center justify-between">
          <h2 id="proposal-modal-title" className="text-lg font-bold text-white">
            Generate Proposal for {deal.company}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Close modal"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="p-3 bg-blue-900/20 border border-blue-500/20 rounded-lg">
            <p className="text-blue-300 text-sm">
              The AI agent will generate a personalized proposal based on the deal details, negotiation points, and your notes below.
            </p>
          </div>
          <div>
            <label htmlFor="proposal-notes" className="block text-sm font-medium text-gray-300 mb-1">
              Proposal Notes (optional)
            </label>
            <textarea
              id="proposal-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any specific requirements, terms, or context for the proposal..."
              rows={4}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors min-h-[44px]"
            >
              Cancel
            </button>
            <button
              onClick={() => onGenerate(notes)}
              disabled={generating}
              className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg transition-colors min-h-[44px] flex items-center gap-2 disabled:opacity-50"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              {generating ? 'Generating...' : 'Generate Proposal'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const DealNegotiation: React.FC = () => {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [negotiationPoints, setNegotiationPoints] = useState<DealNegotiationPoint[]>([]);
  const [activity, setActivity] = useState<DealActivity[]>([]);
  const [appliedStrategies, setAppliedStrategies] = useState<NegotiationStrategy[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<'message' | 'proposal' | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [strategyLoading, setStrategyLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [showAddDealModal, setShowAddDealModal] = useState(false);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadDeals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await dealService.getAllDeals();
      setDeals(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load deals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDeals();
  }, [loadDeals]);

  const loadDealDetails = useCallback(async (deal: Deal) => {
    setLoadingDetails(true);
    try {
      const [points, activities, strategies] = await Promise.all([
        dealService.getNegotiationPoints(deal.id),
        dealService.getDealActivity(deal.id),
        dealService.getStrategiesForDeal(deal.id),
      ]);
      setNegotiationPoints(points);
      setActivity(activities);
      setAppliedStrategies(strategies);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load deal details', 'error');
    } finally {
      setLoadingDetails(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedDeal) return;
    loadDealDetails(selectedDeal);

    const subscription = dealService.subscribeToDealActivity(selectedDeal.id, (newActivity) => {
      setActivity((prev) => [newActivity, ...prev]);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [selectedDeal, loadDealDetails]);

  const handleSelectDeal = (deal: Deal) => {
    setSelectedDeal(deal);
  };

  const handleSendMessage = async (message: string) => {
    if (!selectedDeal) return;
    setActionLoading(true);
    try {
      await dealService.logDealActivity(
        selectedDeal.id,
        `Message sent to ${selectedDeal.contact}: "${message.slice(0, 80)}${message.length > 80 ? '...' : ''}"`,
        'Sales Rep',
        { message }
      );
      setActivity((prev) => prev);
      const freshActivity = await dealService.getDealActivity(selectedDeal.id);
      setActivity(freshActivity);
      showToast('Message sent successfully', 'success');
      setActiveModal(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send message', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleGenerateProposal = async (notes: string) => {
    if (!selectedDeal) return;
    setActionLoading(true);
    try {
      await dealService.logDealActivity(
        selectedDeal.id,
        `AI-generated proposal created${notes ? ` with notes: ${notes.slice(0, 80)}${notes.length > 80 ? '...' : ''}` : ''}`,
        'AI Agent',
        { proposal_notes: notes }
      );
      const freshActivity = await dealService.getDealActivity(selectedDeal.id);
      setActivity(freshActivity);
      showToast('Proposal generated and logged', 'success');
      setActiveModal(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to generate proposal', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApplyStrategy = async (strategy: StrategyDef) => {
    if (!selectedDeal) return;
    setStrategyLoading(strategy.type);
    try {
      await dealService.applyStrategy(
        selectedDeal.id,
        strategy.type,
        strategy.baseConfidence,
        { title: strategy.title, description: strategy.description }
      );
      await dealService.logDealActivity(
        selectedDeal.id,
        `AI strategy "${strategy.title}" applied`,
        'AI Agent',
        { strategy_type: strategy.type, confidence: strategy.baseConfidence }
      );
      const [freshStrategies, freshActivity] = await Promise.all([
        dealService.getStrategiesForDeal(selectedDeal.id),
        dealService.getDealActivity(selectedDeal.id),
      ]);
      setAppliedStrategies(freshStrategies);
      setActivity(freshActivity);
      showToast(`${strategy.title} applied successfully`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to apply strategy', 'error');
    } finally {
      setStrategyLoading(null);
    }
  };

  const handleUpdatePointStatus = async (pointId: string, newStatus: 'pending' | 'negotiating' | 'agreed') => {
    try {
      await dealService.updateNegotiationPoint(pointId, { status: newStatus });
      setNegotiationPoints((prev) =>
        prev.map((p) => (p.id === pointId ? { ...p, status: newStatus } : p))
      );
      if (selectedDeal) {
        const point = negotiationPoints.find((p) => p.id === pointId);
        if (point) {
          await dealService.logDealActivity(
            selectedDeal.id,
            `Negotiation point "${point.point_name}" marked as ${newStatus}`,
            'Sales Rep',
            { point_name: point.point_name, new_status: newStatus }
          );
          const freshActivity = await dealService.getDealActivity(selectedDeal.id);
          setActivity(freshActivity);
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update point', 'error');
    }
  };

  const formatCurrency = (value: number) => `$${Number(value).toLocaleString()}`;
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString();
  };
  const formatTimeAgo = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return date.toLocaleDateString();
  };

  const ACTIVE_STAGES = ['negotiation', 'proposal', 'contract', 'prospecting', 'qualification', 'qualified', 'closed-won'];
  const activeNegotiationDeals = deals.filter((d) => {
    const stageLower = d.stage.toLowerCase();
    const isActive = ACTIVE_STAGES.includes(stageLower) && !stageLower.includes('closed-lost');
    if (!isActive) return false;
    if (stageFilter !== 'all' && stageLower !== stageFilter.toLowerCase()) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matches =
        (d.company || '').toLowerCase().includes(q) ||
        (d.deal_name || '').toLowerCase().includes(q) ||
        (d.contact || '').toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });
  const aiEngagedCount = deals.filter((d) => d.ai_managed).length;

  const isStrategyApplied = (strategyType: string) => {
    return appliedStrategies.some((s) => s.strategy_type === strategyType && s.status === 'applied');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Deal Negotiation</h1>
          <p className="text-gray-400">AI-powered negotiation assistance and automation</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={loadDeals}
            disabled={loading}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors min-h-[44px]"
            aria-label="Refresh deals"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setShowAddDealModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>New Deal</span>
          </button>
          {aiEngagedCount > 0 && (
            <div className="flex items-center space-x-2 px-3 py-2 bg-green-600/20 text-green-400 rounded-lg">
              <Bot className="w-4 h-4" />
              <span>AI actively negotiating {aiEngagedCount} deal{aiEngagedCount !== 1 ? 's' : ''}</span>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start space-x-2 p-4 bg-red-900/20 border border-red-500/20 rounded-lg" role="alert">
          <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-red-400 font-medium">Error loading deals</p>
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        </div>
      )}

      {/* Deals and Detail Panel */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Negotiations */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
              <h2 className="text-lg font-semibold text-white">Active Negotiations</h2>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search deals..."
                    aria-label="Search deals by company, name, or contact"
                    className="pl-9 pr-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
                  />
                </div>
                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                  className="bg-gray-700 border border-gray-600 rounded-lg text-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  aria-label="Filter deals by stage"
                >
                  <option value="all">All Stages</option>
                  <option value="prospecting">Prospecting</option>
                  <option value="qualification">Qualification</option>
                  <option value="negotiation">Negotiation</option>
                  <option value="proposal">Proposal</option>
                  <option value="contract">Contract</option>
                  <option value="closed-won">Closed Won</option>
                </select>
              </div>
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
              </div>
            ) : activeNegotiationDeals.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Handshake className="w-12 h-12 mx-auto mb-3 text-gray-600" />
                <p>No deals found</p>
                <p className="text-sm text-gray-600 mt-1">
                  {searchQuery || stageFilter !== 'all'
                    ? 'Try adjusting your search or filter'
                    : 'Create a new deal to start negotiating'}
                </p>
                {!searchQuery && stageFilter === 'all' && (
                  <button
                    onClick={() => setShowAddDealModal(true)}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors min-h-[44px]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create New Deal</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {activeNegotiationDeals.map((deal) => (
                  <div
                    key={deal.id}
                    onClick={() => handleSelectDeal(deal)}
                    className={`p-4 bg-gray-700/50 rounded-lg border cursor-pointer transition-all duration-200 ${
                      selectedDeal?.id === deal.id
                        ? 'border-blue-500 ring-1 ring-blue-500/30'
                        : 'border-gray-600 hover:border-blue-500'
                    }`}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectDeal(deal);
                      }
                    }}
                    aria-pressed={selectedDeal?.id === deal.id}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="text-white font-semibold">{deal.company || deal.deal_name}</h3>
                        <p className="text-gray-400 text-sm">{deal.contact}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {deal.ai_managed && (
                          <div className="p-1 bg-purple-600/20 rounded-full">
                            <Bot className="w-3 h-3 text-purple-400" />
                          </div>
                        )}
                        <span className={`px-2 py-1 rounded-full text-xs font-medium text-white ${stageColors[deal.stage] || 'bg-gray-500'}`}>
                          {deal.stage.toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4 mb-3">
                      <div>
                        <p className="text-gray-400 text-xs">Value</p>
                        <p className="text-white font-medium">{formatCurrency(deal.deal_value)}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs">Probability</p>
                        <p className="text-green-400 font-medium">{deal.probability}%</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs">Close Date</p>
                        <p className="text-white font-medium">{formatDate(deal.close_date)}</p>
                      </div>
                    </div>
                    {activity.length > 0 && selectedDeal?.id === deal.id && (
                      <div className="flex items-center justify-between">
                        <p className="text-gray-400 text-sm">{activity[0]?.action}</p>
                        <p className="text-gray-400 text-sm">{formatTimeAgo(activity[0]?.created_at)}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Deal Details Panel */}
          <div className="lg:col-span-1">
            {selectedDeal ? (
              <div className="space-y-6">
                <div className="bg-gray-700/50 rounded-lg p-6 border border-gray-600">
                  <h2 className="text-lg font-semibold text-white mb-4">Deal Details</h2>
                  {loadingDetails ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-white font-medium mb-1">{selectedDeal.company || selectedDeal.deal_name}</h3>
                        <p className="text-gray-400 text-sm">{selectedDeal.contact}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-gray-400 text-sm">Deal Value</p>
                          <p className="text-white font-semibold">{formatCurrency(selectedDeal.deal_value)}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-sm">Probability</p>
                          <p className="text-green-400 font-semibold">{selectedDeal.probability}%</p>
                        </div>
                      </div>

                      {/* Negotiation Points */}
                      <div>
                        <h4 className="text-white font-medium mb-2">Negotiation Points</h4>
                        {negotiationPoints.length === 0 ? (
                          <p className="text-gray-500 text-sm">No negotiation points tracked yet</p>
                        ) : (
                          <div className="space-y-2">
                            {negotiationPoints.map((point) => (
                              <div key={point.id} className="p-2 bg-gray-600/50 rounded">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-gray-300 text-sm">{point.point_name}</span>
                                  <select
                                    value={point.status}
                                    onChange={(e) => handleUpdatePointStatus(point.id, e.target.value as 'pending' | 'negotiating' | 'agreed')}
                                    className={`text-xs font-medium bg-gray-700 border border-gray-600 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500 ${statusColors[point.status] || 'text-gray-400'}`}
                                    aria-label={`Update status for ${point.point_name}`}
                                  >
                                    <option value="pending">pending</option>
                                    <option value="negotiating">negotiating</option>
                                    <option value="agreed">agreed</option>
                                  </select>
                                </div>
                                {point.ai_suggestion && (
                                  <p className="text-purple-400 text-xs mt-1 flex items-start gap-1">
                                    <Sparkles className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                    <span>{point.ai_suggestion}</span>
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setActiveModal('message')}
                          className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors min-h-[44px]"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>Message</span>
                        </button>
                        <button
                          onClick={() => setActiveModal('proposal')}
                          className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors min-h-[44px]"
                        >
                          <FileText className="w-4 h-4" />
                          <span>Proposal</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Recent Activity */}
                <div className="bg-gray-700/50 rounded-lg p-6 border border-gray-600">
                  <h3 className="text-white font-medium mb-3">Recent Activity</h3>
                  {loadingDetails ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
                    </div>
                  ) : activity.length === 0 ? (
                    <p className="text-gray-500 text-sm">No activity recorded yet</p>
                  ) : (
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {activity.map((item) => (
                        <div key={item.id} className="p-3 bg-gray-600/50 rounded text-sm">
                          <p className="text-white">{item.action}</p>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-gray-400">{item.actor}</span>
                            <span className="text-gray-400">{formatTimeAgo(item.created_at)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-gray-700/50 rounded-lg p-6 border border-gray-600 text-center">
                <Handshake className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-400">Select a deal to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Negotiation Strategies */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
          <Bot className="w-5 h-5 mr-2 text-purple-500" />
          AI Negotiation Strategies
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STRATEGIES.map((strategy) => {
            const Icon = strategy.icon;
            const isApplied = selectedDeal && isStrategyApplied(strategy.type);
            return (
              <div key={strategy.type} className="p-4 bg-gray-700/50 rounded-lg border border-gray-600">
                <div className="flex items-center gap-2 mb-2">
                  <Icon className={`w-5 h-5 ${strategy.color}`} />
                  <h3 className="text-white font-medium">{strategy.title}</h3>
                </div>
                <p className="text-gray-400 text-sm mb-3">{strategy.description}</p>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gray-400 text-sm">Confidence</span>
                  <span className="text-white font-medium">{strategy.baseConfidence}%</span>
                </div>
                <div className="w-full bg-gray-600 rounded-full h-2 mb-3">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${strategy.baseConfidence}%` }}
                  ></div>
                </div>
                <button
                  onClick={() => handleApplyStrategy(strategy)}
                  disabled={!selectedDeal || strategyLoading === strategy.type}
                  className="w-full px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] flex items-center justify-center gap-2"
                  aria-label={`${isApplied ? 'Re-apply' : strategy.action} for ${strategy.title}`}
                >
                  {strategyLoading === strategy.type ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isApplied ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : null}
                  <span>{isApplied ? 'Applied - Re-apply' : strategy.action}</span>
                </button>
                {!selectedDeal && (
                  <p className="text-gray-500 text-xs mt-2 text-center">Select a deal first</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Modals */}
      {activeModal === 'message' && selectedDeal && (
        <MessageModal
          deal={selectedDeal}
          onClose={() => setActiveModal(null)}
          onSend={handleSendMessage}
          sending={actionLoading}
        />
      )}
      {activeModal === 'proposal' && selectedDeal && (
        <ProposalModal
          deal={selectedDeal}
          onClose={() => setActiveModal(null)}
          onGenerate={handleGenerateProposal}
          generating={actionLoading}
        />
      )}

      {/* Add Deal Modal */}
      <AddDealModal
        isOpen={showAddDealModal}
        onClose={() => setShowAddDealModal(false)}
        onSubmit={async (dealData: DealData) => {
          await dealService.createDeal({
            deal_name: dealData.dealName,
            deal_value: dealData.dealValue,
            stage: dealData.stage,
            close_date: dealData.closeDate,
            probability: 50,
            ai_managed: true,
            owner: 'AI Agent',
          });
          await loadDeals();
          showToast('Deal created successfully', 'success');
        }}
      />

      {/* Toast */}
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

export default DealNegotiation;
