import React, { useState, useEffect } from 'react';
import { 
  Heart, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle, 
  Brain, 
  MessageSquare, 
  Mail, 
  Phone, 
  Calendar, 
  Target, 
  Zap, 
  Eye, 
  BarChart3 
} from 'lucide-react';

const SentimentAnalysis: React.FC = () => {
  const [realTimeData, setRealTimeData] = useState({
    overallSentiment: 72,
    emotionalState: 'Cautiously Optimistic',
    engagementLevel: 84,
    stressIndicators: 23,
    buyingSignals: 67
  });

  const sentimentHistory = [
    { timestamp: '09:00', sentiment: 45, engagement: 60, context: 'Initial outreach' },
    { timestamp: '09:15', sentiment: 52, engagement: 68, context: 'Email response' },
    { timestamp: '09:30', sentiment: 61, engagement: 75, context: 'Phone conversation' },
    { timestamp: '09:45', sentiment: 58, engagement: 72, context: 'Pricing discussion' },
    { timestamp: '10:00', sentiment: 72, engagement: 84, context: 'Value proposition' },
    { timestamp: '10:15', sentiment: 78, engagement: 89, context: 'Demo scheduling' }
  ];

  const leadSentimentBreakdown = [
    {
      id: 1,
      name: 'Sarah Johnson',
      company: 'TechCorp Inc.',
      sentiment: 89,
      trend: 'up',
      lastInteraction: '2 hours ago',
      emotionalState: 'Highly Engaged',
      buyingSignals: ['Asked about pricing', 'Requested demo', 'Mentioned timeline'],
      riskFactors: []
    },
    {
      id: 2,
      name: 'Michael Chen',
      company: 'DataFlow Corp',
      sentiment: 34,
      trend: 'down',
      lastInteraction: '1 day ago',
      emotionalState: 'Skeptical',
      buyingSignals: ['Opened emails'],
      riskFactors: ['Price concerns', 'Competitor evaluation', 'Budget constraints']
    },
    {
      id: 3,
      name: 'Emily Rodriguez',
      company: 'StartupCo',
      sentiment: 76,
      trend: 'up',
      lastInteraction: '30 minutes ago',
      emotionalState: 'Interested',
      buyingSignals: ['Downloaded whitepaper', 'Visited pricing page', 'Shared with team'],
      riskFactors: ['Implementation concerns']
    }
  ];

  const sentimentTriggers = [
    {
      trigger: 'Price Mention',
      impact: -12,
      frequency: 23,
      recommendation: 'Lead with value before discussing price'
    },
    {
      trigger: 'Competitor Comparison',
      impact: -8,
      frequency: 15,
      recommendation: 'Highlight unique differentiators'
    },
    {
      trigger: 'ROI Discussion',
      impact: +18,
      frequency: 31,
      recommendation: 'Continue emphasizing ROI and business value'
    },
    {
      trigger: 'Demo Request',
      impact: +25,
      frequency: 12,
      recommendation: 'Fast-track demo scheduling'
    }
  ];

  const emotionalStates = [
    { state: 'Highly Engaged', count: 23, color: 'bg-green-500' },
    { state: 'Interested', count: 45, color: 'bg-blue-500' },
    { state: 'Neutral', count: 67, color: 'bg-gray-500' },
    { state: 'Skeptical', count: 34, color: 'bg-orange-500' },
    { state: 'Disengaged', count: 12, color: 'bg-red-500' }
  ];

  const getSentimentColor = (sentiment: number) => {
    if (sentiment >= 80) return 'text-green-500';
    if (sentiment >= 60) return 'text-blue-500';
    if (sentiment >= 40) return 'text-orange-500';
    return 'text-red-500';
  };

  const getSentimentBg = (sentiment: number) => {
    if (sentiment >= 80) return 'bg-green-500';
    if (sentiment >= 60) return 'bg-blue-500';
    if (sentiment >= 40) return 'bg-orange-500';
    return 'bg-red-500';
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setRealTimeData(prev => ({
        ...prev,
        overallSentiment: Math.max(0, Math.min(100, prev.overallSentiment + (Math.random() - 0.5) * 4)),
        engagementLevel: Math.max(0, Math.min(100, prev.engagementLevel + (Math.random() - 0.5) * 3)),
        stressIndicators: Math.max(0, Math.min(100, prev.stressIndicators + (Math.random() - 0.5) * 2))
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Real-Time Sentiment Analysis</h1>
          <p className="text-gray-400">AI-powered emotional intelligence for lead scoring and engagement</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 px-3 py-2 bg-purple-600/20 text-purple-400 rounded-lg">
            <Brain className="w-4 h-4" />
            <span>Llama 3.3 70B Active</span>
          </div>
        </div>
      </div>

      {/* Real-Time Sentiment Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <p className="text-gray-400 text-sm font-medium">Overall Sentiment</p>
            <Heart className={`w-4 h-4 ${getSentimentColor(realTimeData.overallSentiment)}`} />
          </div>
          <p className={`text-2xl font-bold ${getSentimentColor(realTimeData.overallSentiment)}`}>
            {Math.round(realTimeData.overallSentiment)}%
          </p>
          <p className="text-gray-400 text-sm">{realTimeData.emotionalState}</p>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <p className="text-gray-400 text-sm font-medium">Engagement Level</p>
            <TrendingUp className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-blue-500">{Math.round(realTimeData.engagementLevel)}%</p>
          <p className="text-green-400 text-sm">+12% vs yesterday</p>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <p className="text-gray-400 text-sm font-medium">Stress Indicators</p>
            <AlertTriangle className="w-4 h-4 text-orange-500" />
          </div>
          <p className="text-2xl font-bold text-orange-500">{Math.round(realTimeData.stressIndicators)}%</p>
          <p className="text-green-400 text-sm">-8% improvement</p>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <p className="text-gray-400 text-sm font-medium">Buying Signals</p>
            <Target className="w-4 h-4 text-green-500" />
          </div>
          <p className="text-2xl font-bold text-green-500">{realTimeData.buyingSignals}%</p>
          <p className="text-green-400 text-sm">Strong indicators</p>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <p className="text-gray-400 text-sm font-medium">AI Confidence</p>
            <Brain className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-bold text-purple-500">94%</p>
          <p className="text-purple-400 text-sm">High accuracy</p>
        </div>
      </div>

      {/* Sentiment Timeline */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
          <BarChart3 className="w-5 h-5 mr-2 text-blue-500" />
          Sentiment Timeline
        </h2>
        
        <div className="space-y-4">
          {sentimentHistory.map((entry, index) => (
            <div key={index} className="flex items-center space-x-4">
              <div className="w-16 text-gray-400 text-sm font-medium">{entry.timestamp}</div>
              <div className="flex-1 relative">
                <div className="h-8 bg-gray-700 rounded-lg overflow-hidden">
                  <div 
                    className={`h-full ${getSentimentBg(entry.sentiment)} rounded-lg transition-all duration-300`}
                    style={{ width: `${entry.sentiment}%` }}
                  ></div>
                </div>
                <div className="absolute top-0 left-0 h-8 flex items-center pl-2">
                  <span className="text-white text-xs font-medium">{entry.sentiment}%</span>
                </div>
              </div>
              <div className="w-32 text-right">
                <span className="text-blue-400 text-sm">{entry.engagement}% engaged</span>
              </div>
              <div className="w-40 text-gray-400 text-sm">{entry.context}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Lead Sentiment Breakdown */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
          <Eye className="w-5 h-5 mr-2 text-green-500" />
          Individual Lead Sentiment Analysis
        </h2>
        
        <div className="space-y-4">
          {leadSentimentBreakdown.map((lead) => (
            <div key={lead.id} className="p-4 bg-gray-700/50 rounded-lg border border-gray-600">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-white font-semibold">{lead.name}</h3>
                  <p className="text-gray-400 text-sm">{lead.company}</p>
                  <p className="text-gray-400 text-sm">{lead.lastInteraction}</p>
                </div>
                <div className="text-right">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className={`text-lg font-bold ${getSentimentColor(lead.sentiment)}`}>
                      {lead.sentiment}%
                    </span>
                    {lead.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4 text-green-500" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-red-500" />
                    )}
                  </div>
                  <p className="text-gray-400 text-sm">{lead.emotionalState}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-green-400 text-sm font-medium mb-2">Buying Signals</h4>
                  <div className="space-y-1">
                    {lead.buyingSignals.map((signal, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <CheckCircle className="w-3 h-3 text-green-400" />
                        <span className="text-gray-300 text-sm">{signal}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h4 className="text-orange-400 text-sm font-medium mb-2">Risk Factors</h4>
                  <div className="space-y-1">
                    {lead.riskFactors.length > 0 ? (
                      lead.riskFactors.map((risk, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <AlertTriangle className="w-3 h-3 text-orange-400" />
                          <span className="text-gray-300 text-sm">{risk}</span>
                        </div>
                      ))
                    ) : (
                      <span className="text-gray-400 text-sm">No significant risks detected</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sentiment Triggers & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
            <Zap className="w-5 h-5 mr-2 text-purple-500" />
            Sentiment Triggers
          </h2>
          
          <div className="space-y-4">
            {sentimentTriggers.map((trigger, index) => (
              <div key={index} className="p-4 bg-gray-700/50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-white font-medium">{trigger.trigger}</h3>
                  <div className="flex items-center space-x-2">
                    <span className={`text-sm font-medium ${
                      trigger.impact > 0 ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {trigger.impact > 0 ? '+' : ''}{trigger.impact}%
                    </span>
                    <span className="text-gray-400 text-sm">({trigger.frequency}x)</span>
                  </div>
                </div>
                <p className="text-gray-300 text-sm">{trigger.recommendation}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
            <MessageSquare className="w-5 h-5 mr-2 text-blue-500" />
            Emotional State Distribution
          </h2>
          
          <div className="space-y-4">
            {emotionalStates.map((state, index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-gray-300 text-sm">{state.state}</span>
                  <span className="text-white font-medium">{state.count}</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${state.color} transition-all duration-500`}
                    style={{ width: `${(state.count / 181) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-6 pt-6 border-t border-gray-700">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Total Leads Analyzed</span>
              <span className="text-white font-semibold">181</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SentimentAnalysis;