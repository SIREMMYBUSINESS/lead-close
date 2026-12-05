import React from 'react';
import { Brain, TrendingUp, AlertTriangle, Target, Zap } from 'lucide-react';

const AIInsights: React.FC = () => {
  const insights = [
    {
      type: 'opportunity',
      icon: Target,
      title: 'High-Value Opportunity',
      description: 'Enterprise lead "DataFlow Corp" shows 94% conversion probability',
      action: 'Schedule executive demo',
      priority: 'high',
      color: 'green'
    },
    {
      type: 'optimization',
      icon: TrendingUp,
      title: 'Outreach Optimization',
      description: 'Tuesday 2PM emails show 43% higher open rates',
      action: 'Adjust send times',
      priority: 'medium',
      color: 'blue'
    },
    {
      type: 'risk',
      icon: AlertTriangle,
      title: 'Deal Risk Alert',
      description: 'TechStart Inc. shows declining engagement (-23%)',
      action: 'Urgent follow-up needed',
      priority: 'high',
      color: 'orange'
    },
    {
      type: 'automation',
      icon: Zap,
      title: 'Process Improvement',
      description: 'Lead qualification can be 67% faster with new AI model',
      action: 'Enable advanced AI',
      priority: 'low',
      color: 'purple'
    }
  ];

  const colorClasses = {
    green: 'bg-green-600/10 border-green-600/20 text-green-300',
    blue: 'bg-blue-600/10 border-blue-600/20 text-blue-300',
    orange: 'bg-orange-600/10 border-orange-600/20 text-orange-300',
    purple: 'bg-purple-600/10 border-purple-600/20 text-purple-300'
  };

  const priorityDots = {
    high: 'bg-red-500',
    medium: 'bg-yellow-500',
    low: 'bg-green-500'
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
        <Brain className="w-5 h-5 mr-2 text-purple-500" />
        AI Insights & Recommendations
      </h2>
      
      <div className="space-y-4 max-h-96 overflow-y-auto">
        {insights.map((insight, index) => {
          const Icon = insight.icon;
          return (
            <div key={index} className={`p-4 rounded-lg border transition-all duration-200 hover:scale-105 ${colorClasses[insight.color as keyof typeof colorClasses]}`}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Icon className="w-4 h-4" />
                  <span className="font-medium text-sm">{insight.title}</span>
                </div>
                <div className={`w-2 h-2 rounded-full ${priorityDots[insight.priority as keyof typeof priorityDots]}`}></div>
              </div>
              <p className="text-white text-sm mb-3">{insight.description}</p>
              <button className="text-xs font-medium px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors">
                {insight.action}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AIInsights;