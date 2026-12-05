import React from 'react';
import { Activity, User, Phone, Mail, Calendar, Bot, Zap, MessageSquare, DollarSign } from 'lucide-react';

const RecentActivity: React.FC = () => {
  const activities = [
    {
      type: 'ai_action',
      icon: Bot,
      description: 'AI enriched lead data for TechCorp Inc.',
      time: '2 minutes ago',
      color: 'text-purple-500',
      automated: true
    },
    {
      type: 'outreach_sent',
      icon: Mail,
      description: 'Personalized email sent to Sarah Johnson',
      time: '15 minutes ago',
      color: 'text-blue-500',
      automated: true
    },
    {
      type: 'lead_scored',
      icon: Zap,
      description: 'Lead score updated: Michael Chen (87 → 92)',
      time: '32 minutes ago',
      color: 'text-green-500',
      automated: true
    },
    {
      type: 'call_completed',
      icon: Phone,
      description: 'Discovery call completed with DataFlow Corp',
      time: '1 hour ago',
      color: 'text-orange-500',
      automated: false
    },
    {
      type: 'deal_negotiation',
      icon: DollarSign,
      description: 'AI sent counter-proposal to Enterprise Solutions',
      time: '2 hours ago',
      color: 'text-green-500',
      automated: true
    },
    {
      type: 'meeting_scheduled',
      icon: Calendar,
      description: 'Demo scheduled with StartupCo for next week',
      time: '3 hours ago',
      color: 'text-blue-500',
      automated: true
    },
    {
      type: 'lead_created',
      icon: User,
      description: 'New lead added: Jennifer Walsh from InnovateTech',
      time: '4 hours ago',
      color: 'text-indigo-500',
      automated: false
    },
    {
      type: 'follow_up',
      icon: MessageSquare,
      description: 'Follow-up sequence triggered for 12 prospects',
      time: '5 hours ago',
      color: 'text-purple-500',
      automated: true
    }
  ];

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
        <Activity className="w-5 h-5 mr-2 text-blue-500" />
        Recent Activity
      </h2>
      
      <div className="space-y-4 max-h-96 overflow-y-auto">
        {activities.map((activity, index) => {
          const Icon = activity.icon;
          return (
            <div key={index} className="flex items-start space-x-3 p-3 bg-gray-700/30 rounded-lg hover:bg-gray-700/50 transition-colors">
              <div className={`p-2 rounded-lg ${activity.automated ? 'bg-purple-600/20' : 'bg-gray-600/50'}`}>
                <Icon className={`w-4 h-4 ${activity.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium">{activity.description}</p>
                <div className="flex items-center space-x-2 mt-1">
                  <p className="text-gray-400 text-xs">{activity.time}</p>
                  {activity.automated && (
                    <span className="px-2 py-1 bg-purple-600/20 text-purple-400 text-xs rounded-full flex items-center">
                      <Bot className="w-2 h-2 mr-1" />
                      AI
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="mt-4 pt-4 border-t border-gray-700">
        <button className="w-full text-center text-blue-400 hover:text-blue-300 text-sm font-medium transition-colors">
          View All Activity
        </button>
      </div>
    </div>
  );
};

export default RecentActivity;