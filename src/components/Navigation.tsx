import React from 'react';
import { 
  BarChart3, 
  Users, 
  GitBranch, 
  TrendingUp, 
  Settings,
  Bot,
  MessageSquare,
  Handshake,
  Database,
  Headphones,
  Brain,
  Heart,
  Mail,
  Shield,
  FileSearch,
  Briefcase,
  User,
  TestTube
} from 'lucide-react';

interface NavigationProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab }) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'agents', label: 'Agent Orchestra', icon: Bot },
    { id: 'leads', label: 'Lead Manager', icon: Users },
    { id: 'pipeline', label: 'Pipeline', icon: GitBranch },
    { id: 'outreach', label: 'Outreach AI', icon: MessageSquare },
    { id: 'coaching', label: 'AI Coaching', icon: Headphones },
    { id: 'negotiation', label: 'Deal Negotiation', icon: Handshake },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'crm', label: 'CRM Integration', icon: Database },
    { id: 'resume-screening', label: 'Resume Screening', icon: FileSearch },
    { id: 'candidates', label: 'Candidates', icon: User },
    { id: 'role-recommendations', label: 'Role Matching', icon: Briefcase },
    { id: 'architecture', label: 'AI Architecture', icon: Brain },
    { id: 'sentiment', label: 'Sentiment Analysis', icon: Heart },
    { id: 'twilio', label: 'Email Automation', icon: Mail },
    { id: 'ml-models', label: 'ML Models & Privacy', icon: Shield },
    { id: 'config-test', label: 'Configuration Test', icon: TestTube },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <nav className="fixed left-0 top-0 h-full w-64 bg-gray-900 border-r border-gray-800 overflow-y-auto">
      <div className="p-6">
        <div className="flex items-center space-x-3 mb-8">
          <div className="p-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-bold text-white" role="img" aria-label="LeadClose AI">LeadClose AI</span>
            <p className="text-sm text-gray-400">Autonomous Agent</p>
          </div>
        </div>
        
        {/* System Status */}
        <div className="mb-6 p-4 bg-gradient-to-r from-green-600/20 to-blue-600/20 rounded-lg border border-green-600/30">
          <div className="flex items-center space-x-3 mb-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-white text-sm font-medium">System Active</p>
              <p className="text-gray-400 text-xs">All agents operational</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-green-400 text-sm font-medium">AI Models Ready</span>
          </div>
        </div>
        
        <ul className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <button
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                    activeTab === item.id
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-600/30'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* System Info */}
        <div className="mt-8 p-3 bg-purple-600/10 border border-purple-600/20 rounded-lg">
          <h4 className="text-purple-300 text-sm font-medium mb-2">System Info</h4>
          <p className="text-purple-400 text-xs">
            AI-powered lead-to-close automation with differential privacy protection
          </p>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;