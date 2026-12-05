import React from 'react';
import { Brain, TrendingUp, AlertTriangle, CheckCircle, Lightbulb, Target } from 'lucide-react';

const CoachingInsights: React.FC = () => {
  const insights = [
    {
      type: 'performance',
      icon: TrendingUp,
      title: 'Call Performance Boost',
      description: 'Your close rate improved 34% with AI coaching assistance',
      metric: '+34%',
      color: 'green'
    },
    {
      type: 'technique',
      icon: Lightbulb,
      title: 'Objection Handling',
      description: 'AI detected 3 objections and provided real-time responses',
      metric: '3 handled',
      color: 'blue'
    },
    {
      type: 'warning',
      icon: AlertTriangle,
      title: 'Speaking Pace Alert',
      description: 'You spoke 20% faster than optimal during price discussion',
      metric: '20% fast',
      color: 'orange'
    },
    {
      type: 'success',
      icon: CheckCircle,
      title: 'Rapport Building',
      description: 'Excellent rapport established - customer engagement at 89%',
      metric: '89%',
      color: 'green'
    }
  ];

  const colorClasses = {
    green: 'bg-green-600/10 border-green-600/20 text-green-300',
    blue: 'bg-blue-600/10 border-blue-600/20 text-blue-300',
    orange: 'bg-orange-600/10 border-orange-600/20 text-orange-300',
    purple: 'bg-purple-600/10 border-purple-600/20 text-purple-300'
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
        <Brain className="w-5 h-5 mr-2 text-purple-500" />
        Post-Call Coaching Insights
      </h2>
      
      <div className="space-y-4">
        {insights.map((insight, index) => {
          const Icon = insight.icon;
          return (
            <div key={index} className={`p-4 rounded-lg border transition-all duration-200 hover:scale-105 ${colorClasses[insight.color as keyof typeof colorClasses]}`}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Icon className="w-4 h-4" />
                  <span className="font-medium text-sm">{insight.title}</span>
                </div>
                <span className="text-white font-bold text-sm">{insight.metric}</span>
              </div>
              <p className="text-white text-sm">{insight.description}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 pt-6 border-t border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white font-medium">Overall Coaching Score</p>
            <p className="text-gray-400 text-sm">Based on this call performance</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-green-400">8.7/10</p>
            <p className="text-green-400 text-sm">Excellent</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CoachingInsights;