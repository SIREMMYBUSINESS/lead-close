import React, { useState, useEffect } from 'react';
import {
  GitBranch,
  DollarSign,
  Calendar,
  User,
  TrendingUp,
  Bot,
  Zap,
  Plus,
  Filter,
  Search
} from 'lucide-react';
import { AddDealModal, DealData } from './AddDealModal';
import { dealService } from '../services/dealService';
import { Deal } from '../lib/supabaseClient';

const Pipeline: React.FC = () => {
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const [showAddDealModal, setShowAddDealModal] = useState(false);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadDeals();
  }, []);

  const loadDeals = async () => {
    try {
      setLoading(true);
      const data = await dealService.getAllDeals();
      setDeals(data);
    } catch (error) {
      console.error('Error loading deals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDeal = async (dealData: DealData) => {
    try {
      await dealService.createDeal({
        deal_name: dealData.dealName,
        deal_value: dealData.dealValue,
        stage: dealData.stage,
        close_date: dealData.closeDate,
        probability: 50,
        ai_managed: true,
        owner: 'AI Agent'
      });

      await loadDeals();
    } catch (error) {
      console.error('Error creating deal:', error);
      throw error;
    }
  };

  const stageMapping: Record<string, string> = {
    'Prospect': 'prospecting',
    'Qualified': 'qualification',
    'Negotiation': 'negotiation',
    'Closed Won': 'closed-won',
    'Closed Lost': 'closed-lost'
  };

  const getDealsByStage = (stageId: string) => {
    const stageNames = Object.entries(stageMapping)
      .filter(([, id]) => id === stageId)
      .map(([name]) => name);

    return deals.filter(deal => {
      if (!stageNames.includes(deal.stage)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          (deal.deal_name || '').toLowerCase().includes(q) ||
          (deal.company || '').toLowerCase().includes(q) ||
          (deal.contact || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  };

  const calculateStageMetrics = () => {
    const stages = [
      { id: 'prospecting', name: 'Prospecting', color: 'bg-blue-500' },
      { id: 'qualification', name: 'Qualification', color: 'bg-indigo-500' },
      { id: 'negotiation', name: 'Negotiation', color: 'bg-orange-500' },
      { id: 'closed-won', name: 'Closed Won', color: 'bg-green-500' }
    ];

    return stages.map(stage => {
      const stageDeals = getDealsByStage(stage.id);
      const value = stageDeals.reduce((sum, deal) => sum + Number(deal.deal_value), 0);
      return {
        ...stage,
        deals: stageDeals.length,
        value
      };
    });
  };

  const calculatePipelineMetrics = () => {
    const totalValue = deals.reduce((sum, deal) => sum + Number(deal.deal_value), 0);
    const weightedValue = deals.reduce(
      (sum, deal) => sum + (Number(deal.deal_value) * deal.probability) / 100,
      0
    );
    const avgDealSize = deals.length > 0 ? totalValue / deals.length : 0;

    const aiManagedCount = deals.filter(d => d.ai_managed).length;
    const aiPercentage = deals.length > 0 ? (aiManagedCount / deals.length) * 100 : 0;

    return {
      totalPipelineValue: `$${(totalValue / 1000000).toFixed(1)}M`,
      weightedPipeline: `$${(weightedValue / 1000000).toFixed(1)}M`,
      averageDealSize: `$${(avgDealSize / 1000).toFixed(0)}K`,
      aiManaged: `${Math.round(aiPercentage)}%`
    };
  };

  const stages = calculateStageMetrics();
  const metrics = calculatePipelineMetrics();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Sales Pipeline</h1>
          <p className="text-gray-400">Track deals and AI-managed opportunities</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 px-3 py-2 bg-purple-600/20 text-purple-400 rounded-lg">
            <Bot className="w-4 h-4" />
            <span>AI managing {metrics.aiManaged} of pipeline</span>
          </div>
          <button
            onClick={() => setShowAddDealModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Deal</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-400 text-sm font-medium">Total Pipeline Value</p>
                <TrendingUp className="w-4 h-4 text-green-500" />
              </div>
              <p className="text-2xl font-bold text-white mb-2">{metrics.totalPipelineValue}</p>
              <p className="text-sm text-gray-400">{deals.length} total deals</p>
            </div>
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-400 text-sm font-medium">Weighted Pipeline</p>
                <TrendingUp className="w-4 h-4 text-green-500" />
              </div>
              <p className="text-2xl font-bold text-white mb-2">{metrics.weightedPipeline}</p>
              <p className="text-sm text-gray-400">By probability</p>
            </div>
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-400 text-sm font-medium">Average Deal Size</p>
                <TrendingUp className="w-4 h-4 text-green-500" />
              </div>
              <p className="text-2xl font-bold text-white mb-2">{metrics.averageDealSize}</p>
              <p className="text-sm text-gray-400">Per deal</p>
            </div>
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-400 text-sm font-medium">AI Managed</p>
                <Bot className="w-4 h-4 text-purple-400" />
              </div>
              <p className="text-2xl font-bold text-white mb-2">{metrics.aiManaged}</p>
              <p className="text-sm text-gray-400">Of total pipeline</p>
            </div>
          </div>

          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white">Pipeline Overview</h2>
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search deals..."
                    aria-label="Search deals by name, company, or contact"
                    className="pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button className="flex items-center space-x-2 px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors">
                  <Filter className="w-4 h-4" />
                  <span>Filter</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {stages.map((stage) => (
                <div key={stage.id} className="space-y-4">
                  <div className="p-4 bg-gray-700/50 rounded-lg border border-gray-600">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-white font-semibold">{stage.name}</h3>
                      <div className={`w-3 h-3 rounded-full ${stage.color}`}></div>
                    </div>
                    <div className="text-sm text-gray-400">
                      <p>{stage.deals} deals</p>
                      <p className="font-medium text-white">${(stage.value / 1000)}K</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {getDealsByStage(stage.id).map((deal) => (
                      <div key={deal.id} className="p-4 bg-gray-700/30 rounded-lg border border-gray-600 hover:border-blue-500 cursor-pointer transition-all duration-200">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="text-white font-medium text-sm">{deal.deal_name}</h4>
                            <p className="text-gray-400 text-xs">{deal.contact}</p>
                          </div>
                          {deal.ai_managed && (
                            <div className="p-1 bg-purple-600/20 rounded-full">
                              <Bot className="w-3 h-3 text-purple-400" />
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-400">Value</span>
                            <span className="text-white font-medium">${Number(deal.deal_value).toLocaleString()}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-400">Probability</span>
                            <span className="text-green-400 font-medium">{deal.probability}%</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-400">Close Date</span>
                            <span className="text-white">{new Date(deal.close_date).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-400">Owner</span>
                            <span className="text-white">{deal.owner}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
                <Zap className="w-5 h-5 mr-2 text-blue-500" />
                AI Pipeline Insights
              </h2>
              <div className="space-y-4">
                <div className="p-4 bg-blue-600/10 border border-blue-600/20 rounded-lg">
                  <p className="text-blue-300 text-sm font-medium mb-1">Opportunity Alert</p>
                  <p className="text-white text-sm">3 deals in negotiation stage need immediate attention</p>
                </div>
                <div className="p-4 bg-green-600/10 border border-green-600/20 rounded-lg">
                  <p className="text-green-300 text-sm font-medium mb-1">Forecast Update</p>
                  <p className="text-white text-sm">Pipeline value likely to increase by 15% this quarter</p>
                </div>
                <div className="p-4 bg-orange-600/10 border border-orange-600/20 rounded-lg">
                  <p className="text-orange-300 text-sm font-medium mb-1">Action Required</p>
                  <p className="text-white text-sm">5 deals approaching close date with low probability</p>
                </div>
              </div>
            </div>

            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-green-500" />
                Stage Conversion Rates
              </h2>
              <div className="space-y-4">
                {stages.slice(0, -1).map((stage, index) => {
                  const conversionRate = Math.round((stages[index + 1]?.deals / stage.deals) * 100);
                  return (
                    <div key={stage.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-300 text-sm">{stage.name} → {stages[index + 1]?.name}</span>
                        <span className="text-white font-medium">{conversionRate}%</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${stage.color} transition-all duration-500`}
                          style={{ width: `${conversionRate}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}

      <AddDealModal
        isOpen={showAddDealModal}
        onClose={() => setShowAddDealModal(false)}
        onSubmit={handleAddDeal}
      />
    </div>
  );
};

export default Pipeline;