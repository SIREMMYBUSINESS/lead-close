import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Users,
  DollarSign,
  Target,
  Bot,
  Zap,
  Clock,
  CheckCircle,
  Headphones,
  Loader2
} from 'lucide-react';
import MetricCard from './MetricCard';
import RecentActivity from './RecentActivity';
import ConversionChart from './ConversionChart';
import LeadScoreDistribution from './LeadScoreDistribution';
import AIInsights from './AIInsights';
import PredictiveAnalytics from './PredictiveAnalytics';
import CoachingInsights from './CoachingInsights';
import { leadService } from '../services/leadService';

const Dashboard: React.FC = () => {
  const [kpis, setKpis] = useState<Record<string, number>>({});
  const [kpisLoading, setKpisLoading] = useState(true);
  const [lastSync, setLastSync] = useState<Date>(new Date());

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setKpisLoading(true);
      try {
        const data = await leadService.getDashboardKPIs();
        if (mounted) {
          setKpis(data);
          setLastSync(new Date());
        }
      } catch (err) {
        console.error('Failed to load KPIs:', err);
      } finally {
        if (mounted) setKpisLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const formatPipeline = (val: number) => {
    if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`;
    return `$${val}`;
  };

  const syncAgo = () => {
    const secs = Math.floor((Date.now() - lastSync.getTime()) / 1000);
    if (secs < 60) return `${secs} seconds ago`;
    return `${Math.floor(secs / 60)} minutes ago`;
  };

  const metrics = [
    {
      title: 'Total Leads',
      value: kpisLoading ? '—' : String(kpis.totalLeads ?? 0),
      change: `${kpis.hotLeads ?? 0} hot`,
      trend: 'up' as const,
      icon: Users,
      color: 'blue',
    },
    {
      title: 'Conversion Rate',
      value: kpisLoading ? '—' : `${kpis.conversionRate ?? 0}%`,
      change: `${kpis.closedWon ?? 0} won`,
      trend: (kpis.conversionRate ?? 0) > 0 ? 'up' as const : 'down' as const,
      icon: Target,
      color: 'green',
    },
    {
      title: 'Revenue Pipeline',
      value: kpisLoading ? '—' : formatPipeline(kpis.totalPipeline ?? 0),
      change: `${formatPipeline(kpis.revenueClosed ?? 0)} closed`,
      trend: (kpis.totalPipeline ?? 0) > 0 ? 'up' as const : 'down' as const,
      icon: DollarSign,
      color: 'orange',
    },
    {
      title: 'Avg Lead Score',
      value: kpisLoading ? '—' : String(kpis.avgScore ?? 0),
      change: `${kpis.avgOpenRate ?? 0}% open rate`,
      trend: (kpis.avgScore ?? 0) >= 50 ? 'up' as const : 'down' as const,
      icon: TrendingUp,
      color: 'purple',
    },
  ];

  const automationStats = [
    { label: 'Total Leads', value: kpis.totalLeads ?? 0, status: 'active' },
    { label: 'Hot Leads', value: kpis.hotLeads ?? 0, status: 'active' },
    { label: 'Total Deals', value: kpis.totalDeals ?? 0, status: 'active' },
    { label: 'Email Reply Rate', value: `${kpis.avgReplyRate ?? 0}%`, status: kpis.avgReplyRate > 0 ? 'active' : 'warning' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Autonomous Agent Dashboard</h1>
          <p className="text-gray-400">AI-powered lead-to-close automation with real-time coaching</p>
        </div>
        <div className="flex items-center space-x-4">
          {kpisLoading ? (
            <div className="flex items-center space-x-2 text-sm text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading metrics...</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2 text-sm text-green-400">
              <CheckCircle className="w-4 h-4" />
              <span>All systems operational</span>
            </div>
          )}
          <div className="flex items-center space-x-2 text-sm text-gray-400">
            <Clock className="w-4 h-4" />
            <span>Last sync: {syncAgo()}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((metric, index) => (
          <MetricCard key={index} {...metric} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Zap className="w-5 h-5 mr-2 text-blue-500" />
            Pipeline Summary
          </h2>
          <div className="space-y-4">
            {automationStats.map((stat, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${
                    stat.status === 'active' ? 'bg-green-500' : 'bg-orange-500'
                  }`}></div>
                  <span className="text-gray-300 text-sm">{stat.label}</span>
                </div>
                <span className="text-white font-medium">
                  {kpisLoading ? <Loader2 className="w-3 h-3 animate-spin inline" /> : stat.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          <PredictiveAnalytics />
        </div>

        <div>
          <LeadScoreDistribution />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <ConversionChart />
        </div>
        <div>
          <AIInsights />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <RecentActivity />
        <CoachingInsights />
      </div>

      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Bot className="w-5 h-5 mr-2 text-purple-500" />
          Autonomous Actions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-blue-600/10 border border-blue-600/20 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <p className="text-blue-300 text-sm font-medium">Lead Enrichment</p>
              <span className="text-blue-400 text-xs">2 min ago</span>
            </div>
            <p className="text-white text-sm">Enriched 15 leads with company and contact data</p>
          </div>
          <div className="p-4 bg-green-600/10 border border-green-600/20 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <p className="text-green-300 text-sm font-medium">Outreach Sent</p>
              <span className="text-green-400 text-xs">5 min ago</span>
            </div>
            <p className="text-white text-sm">Personalized emails sent to 23 high-score prospects</p>
          </div>
          <div className="p-4 bg-purple-600/10 border border-purple-600/20 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <p className="text-purple-300 text-sm font-medium">AI Coaching</p>
              <span className="text-purple-400 text-xs">8 min ago</span>
            </div>
            <p className="text-white text-sm">Provided real-time coaching during TechCorp call</p>
          </div>
          <div className="p-4 bg-orange-600/10 border border-orange-600/20 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <p className="text-orange-300 text-sm font-medium">Deal Negotiation</p>
              <span className="text-orange-400 text-xs">12 min ago</span>
            </div>
            <p className="text-white text-sm">Automated counter-proposal sent to Enterprise Solutions</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
