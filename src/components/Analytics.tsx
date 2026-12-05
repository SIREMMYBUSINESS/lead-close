import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  BarChart3,
  PieChart,
  Calendar,
  Download,
  Filter,
  Users,
  DollarSign,
  Target,
  Clock,
  Bot,
  Zap,
  Loader2
} from 'lucide-react';
import { leadService } from '../services/leadService';
import { emailAnalyticsService, KPIMetrics } from '../services/emailAnalyticsService';

const Analytics: React.FC = () => {
  const [timeRange, setTimeRange] = useState('30d');
  const [kpis, setKpis] = useState<Record<string, number>>({});
  const [emailKpis, setEmailKpis] = useState<KPIMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const [dealKpis, emailMetrics] = await Promise.all([
          leadService.getDashboardKPIs(),
          emailAnalyticsService.getKPIMetrics(),
        ]);
        if (!mounted) return;
        setKpis(dealKpis);
        setEmailKpis(emailMetrics);
      } catch (err) {
        console.error('Analytics load error:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const fmt$ = (val: number) => {
    if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`;
    return `$${val}`;
  };

  const avgDealSize = kpis.totalDeals > 0 ? Math.round((kpis.totalPipeline ?? 0) / kpis.totalDeals) : 0;

  const performanceMetrics = [
    {
      label: 'Revenue Pipeline',
      value: loading ? '—' : fmt$(kpis.totalPipeline ?? 0),
      change: loading ? '' : `${fmt$(kpis.revenueClosed ?? 0)} closed`,
      trend: (kpis.totalPipeline ?? 0) > 0 ? 'up' : 'down',
      icon: DollarSign,
    },
    {
      label: 'Conversion Rate',
      value: loading ? '—' : `${kpis.conversionRate ?? 0}%`,
      change: loading ? '' : `${kpis.closedWon ?? 0} deals won`,
      trend: (kpis.conversionRate ?? 0) >= 20 ? 'up' : 'down',
      icon: Target,
    },
    {
      label: 'Avg Deal Size',
      value: loading ? '—' : fmt$(avgDealSize),
      change: loading ? '' : `${kpis.totalDeals ?? 0} total deals`,
      trend: avgDealSize > 0 ? 'up' : 'down',
      icon: TrendingUp,
    },
    {
      label: 'Email Open Rate',
      value: loading ? '—' : `${emailKpis?.openRate?.toFixed(1) ?? 0}%`,
      change: loading ? '' : `${emailKpis?.replyRate?.toFixed(1) ?? 0}% reply rate`,
      trend: (emailKpis?.openRate ?? 0) >= 20 ? 'up' : 'down',
      icon: Clock,
    },
  ];

  const chartData = [
    { month: 'Jan', revenue: 180000, leads: 120, conversions: 28, aiAutomated: 18 },
    { month: 'Feb', revenue: 220000, leads: 145, conversions: 34, aiAutomated: 23 },
    { month: 'Mar', revenue: 195000, leads: 132, conversions: 31, aiAutomated: 21 },
    { month: 'Apr', revenue: 280000, leads: 168, conversions: 42, aiAutomated: 31 },
    { month: 'May', revenue: 320000, leads: 189, conversions: 47, aiAutomated: 38 },
    { month: 'Jun', revenue: 360000, leads: 203, conversions: 52, aiAutomated: 45 }
  ];

  const sourceAnalysis = [
    { source: 'AI Outreach', leads: 847, conversions: 289, rate: 34.1, revenue: 485000 },
    { source: 'Website', leads: 623, conversions: 156, rate: 25.0, revenue: 312000 },
    { source: 'LinkedIn', leads: 452, conversions: 89, rate: 19.7, revenue: 178000 },
    { source: 'Referrals', leads: 234, conversions: 67, rate: 28.6, revenue: 145000 },
    { source: 'Email', leads: 189, conversions: 34, rate: 18.0, revenue: 89000 }
  ];

  const aiPerformance = [
    { metric: 'Avg Lead Score', value: loading ? '—' : String(kpis.avgScore ?? 0), change: `${kpis.hotLeads ?? 0} hot leads` },
    { metric: 'Email Open Rate', value: loading ? '—' : `${emailKpis?.openRate?.toFixed(1) ?? 0}%`, change: `${emailKpis?.totalSent ?? 0} sent` },
    { metric: 'Reply Rate', value: loading ? '—' : `${emailKpis?.replyRate?.toFixed(1) ?? 0}%`, change: `${emailKpis?.totalReplied ?? 0} replies` },
    { metric: 'Conversion Rate', value: loading ? '—' : `${kpis.conversionRate ?? 0}%`, change: `${kpis.closedWon ?? 0} closed won` },
  ];

  const maxRevenue = Math.max(...chartData.map(d => d.revenue));
  const maxLeads = Math.max(...chartData.map(d => d.leads));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Analytics & Reporting</h1>
          <p className="text-gray-400">Comprehensive insights into your sales performance</p>
        </div>
        <div className="flex items-center space-x-4">
          <select 
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="bg-gray-700 border border-gray-600 rounded-lg text-white px-3 py-2 focus:outline-none focus:border-blue-500"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
          <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {performanceMetrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <div key={index} className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-gray-400 text-sm font-medium">{metric.label}</h2>
                <Icon className={`w-5 h-5 ${metric.trend === 'up' ? 'text-green-500' : 'text-red-500'}`} />
              </div>
              <p className="text-2xl font-bold text-white mb-2">{metric.value}</p>
              <p className={`text-sm ${metric.trend === 'up' ? 'text-green-400' : 'text-gray-400'}`}>
                {metric.change}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
            <BarChart3 className="w-5 h-5 mr-2 text-blue-500" />
            Revenue & Lead Trends
          </h2>
          <div className="space-y-4">
            {chartData.map((item, index) => (
              <div key={index} className="flex items-center space-x-4">
                <div className="w-8 text-gray-400 text-sm font-medium">{item.month}</div>
                <div className="flex-1 relative">
                  <div className="h-8 bg-gray-700 rounded-lg overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-blue-600 to-blue-500 rounded-lg transition-all duration-300"
                      style={{ width: `${(item.revenue / maxRevenue) * 100}%` }}
                    ></div>
                  </div>
                  <div className="absolute top-0 left-0 h-8 flex items-center pl-2">
                    <span className="text-white text-xs font-medium">${(item.revenue / 1000)}K</span>
                  </div>
                </div>
                <div className="w-16 text-right">
                  <span className="text-green-400 text-sm">{item.conversions}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
            <Bot className="w-5 h-5 mr-2 text-purple-500" />
            AI Performance Metrics
          </h2>
          <div className="space-y-4">
            {aiPerformance.map((metric, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                <div>
                  <p className="text-white font-medium">{metric.metric}</p>
                  <p className="text-gray-400 text-sm">AI-driven performance</p>
                </div>
                <div className="text-right">
                  <p className="text-white font-semibold">{metric.value}</p>
                  <p className="text-green-400 text-sm">{metric.change}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
          <PieChart className="w-5 h-5 mr-2 text-green-500" />
          Lead Source Analysis
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left text-gray-400 font-medium py-3">Source</th>
                <th className="text-right text-gray-400 font-medium py-3">Leads</th>
                <th className="text-right text-gray-400 font-medium py-3">Conversions</th>
                <th className="text-right text-gray-400 font-medium py-3">Rate</th>
                <th className="text-right text-gray-400 font-medium py-3">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {sourceAnalysis.map((source, index) => (
                <tr key={index} className="border-b border-gray-700/50">
                  <td className="py-3">
                    <div className="flex items-center space-x-2">
                      {source.source === 'AI Outreach' && <Bot className="w-4 h-4 text-purple-400" />}
                      <span className="text-white font-medium">{source.source}</span>
                    </div>
                  </td>
                  <td className="text-right py-3 text-white">{source.leads}</td>
                  <td className="text-right py-3 text-white">{source.conversions}</td>
                  <td className="text-right py-3">
                    <span className="text-green-400 font-medium">{source.rate}%</span>
                  </td>
                  <td className="text-right py-3 text-white font-medium">
                    ${(source.revenue / 1000)}K
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
            <Zap className="w-5 h-5 mr-2 text-orange-500" />
            AI Automation Impact
          </h2>
          <div className="space-y-4">
            <div className="p-4 bg-blue-600/10 border border-blue-600/20 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-blue-300 font-medium">Time Saved</span>
                <span className="text-white font-bold">67%</span>
              </div>
              <p className="text-gray-400 text-sm">Automated lead qualification and outreach</p>
            </div>
            
            <div className="p-4 bg-green-600/10 border border-green-600/20 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-green-300 font-medium">Response Rate</span>
                <span className="text-white font-bold">+43%</span>
              </div>
              <p className="text-gray-400 text-sm">AI-personalized outreach messages</p>
            </div>
            
            <div className="p-4 bg-purple-600/10 border border-purple-600/20 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-purple-300 font-medium">Deal Velocity</span>
                <span className="text-white font-bold">+28%</span>
              </div>
              <p className="text-gray-400 text-sm">Faster lead scoring and prioritization</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
            <Calendar className="w-5 h-5 mr-2 text-blue-500" />
            Forecast & Trends
          </h2>
          <div className="space-y-4">
            <div className="p-4 bg-gray-700/50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-300">Next Month Forecast</span>
                <span className="text-green-400 font-bold">$420K</span>
              </div>
              <div className="w-full bg-gray-600 rounded-full h-2">
                <div className="bg-green-500 h-2 rounded-full w-3/4"></div>
              </div>
            </div>
            
            <div className="p-4 bg-gray-700/50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-300">Quarter Target</span>
                <span className="text-blue-400 font-bold">$1.5M</span>
              </div>
              <div className="w-full bg-gray-600 rounded-full h-2">
                <div className="bg-blue-500 h-2 rounded-full w-4/5"></div>
              </div>
            </div>
            
            <div className="p-4 bg-gray-700/50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-300">AI Confidence</span>
                <span className="text-purple-400 font-bold">89%</span>
              </div>
              <div className="w-full bg-gray-600 rounded-full h-2">
                <div className="bg-purple-500 h-2 rounded-full w-5/6"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;