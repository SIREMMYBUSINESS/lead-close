import React, { useState } from 'react';
import { Modal } from './Modal';
import { 
  Mail, 
  Send, 
  BarChart3, 
  Target, 
  Zap, 
  Bot, 
  MessageSquare, 
  TrendingUp, 
  Clock, 
  Users, 
  CheckCircle, 
  AlertCircle, 
  Settings, 
  Play, 
  Pause, 
  RotateCcw 
} from 'lucide-react';

const TwilioIntegration: React.FC = () => {
  const [activeTest, setActiveTest] = useState<string | null>(null);
  const [isCreateTestModalOpen, setIsCreateTestModalOpen] = useState(false);
  const [newTestData, setNewTestData] = useState({
    testName: '',
    testType: 'subject-line',
    variantA: '',
    variantB: '',
    audienceSize: 1000,
    duration: 7
  });

  const abTests = [
    {
      id: 'subject-line-test',
      name: 'Subject Line Optimization',
      status: 'running',
      variants: [
        { 
          name: 'Variant A', 
          content: 'Quick question about {{company}} growth',
          sent: 1247,
          opened: 423,
          clicked: 89,
          openRate: 33.9,
          clickRate: 7.1
        },
        { 
          name: 'Variant B', 
          content: 'How {{company}} can save 40% on operations',
          sent: 1251,
          opened: 567,
          clicked: 134,
          openRate: 45.3,
          clickRate: 10.7
        }
      ],
      winner: 'Variant B',
      confidence: 94.2,
      startDate: '2024-01-20',
      endDate: '2024-01-27'
    },
    {
      id: 'send-time-test',
      name: 'Optimal Send Time',
      status: 'completed',
      variants: [
        { 
          name: '9:00 AM', 
          content: 'Morning send',
          sent: 856,
          opened: 298,
          clicked: 67,
          openRate: 34.8,
          clickRate: 7.8
        },
        { 
          name: '2:00 PM', 
          content: 'Afternoon send',
          sent: 834,
          opened: 367,
          clicked: 89,
          openRate: 44.0,
          clickRate: 10.7
        }
      ],
      winner: '2:00 PM',
      confidence: 89.7,
      startDate: '2024-01-15',
      endDate: '2024-01-22'
    },
    {
      id: 'personalization-test',
      name: 'Personalization Level',
      status: 'running',
      variants: [
        { 
          name: 'Basic', 
          content: 'Hi {{firstName}}, I wanted to reach out...',
          sent: 623,
          opened: 187,
          clicked: 34,
          openRate: 30.0,
          clickRate: 5.5
        },
        { 
          name: 'Advanced', 
          content: 'Hi {{firstName}}, I noticed {{company}} recently {{recentActivity}}...',
          sent: 634,
          opened: 267,
          clicked: 78,
          openRate: 42.1,
          clickRate: 12.3
        }
      ],
      winner: 'Advanced',
      confidence: 91.8,
      startDate: '2024-01-22',
      endDate: '2024-01-29'
    }
  ];

  const emailTemplates = [
    {
      id: 1,
      name: 'AI-Generated Cold Outreach',
      category: 'cold',
      performance: {
        sent: 2847,
        opened: 1234,
        clicked: 289,
        replied: 67,
        openRate: 43.4,
        clickRate: 10.1,
        replyRate: 2.4
      },
      aiOptimized: true,
      lastOptimized: '2 hours ago'
    },
    {
      id: 2,
      name: 'Follow-up Sequence #1',
      category: 'follow-up',
      performance: {
        sent: 1567,
        opened: 723,
        clicked: 156,
        replied: 89,
        openRate: 46.1,
        clickRate: 10.0,
        replyRate: 5.7
      },
      aiOptimized: true,
      lastOptimized: '1 day ago'
    },
    {
      id: 3,
      name: 'Demo Request Template',
      category: 'demo',
      performance: {
        sent: 892,
        opened: 456,
        clicked: 234,
        replied: 123,
        openRate: 51.1,
        clickRate: 26.2,
        replyRate: 13.8
      },
      aiOptimized: false,
      lastOptimized: 'Never'
    }
  ];

  const twilioMetrics = {
    totalSent: '47.2K',
    deliveryRate: '98.7%',
    openRate: '43.2%',
    clickRate: '11.4%',
    replyRate: '4.8%',
    unsubscribeRate: '0.3%'
  };

  const automationRules = [
    {
      id: 1,
      name: 'High-Score Lead Outreach',
      trigger: 'Lead score > 80',
      action: 'Send personalized email within 5 minutes',
      status: 'active',
      triggered: 234,
      successRate: 67.8
    },
    {
      id: 2,
      name: 'Demo Request Follow-up',
      trigger: 'Demo request submitted',
      action: 'Send confirmation + calendar link',
      status: 'active',
      triggered: 89,
      successRate: 94.2
    },
    {
      id: 3,
      name: 'Engagement Drop Alert',
      trigger: 'No engagement for 7 days',
      action: 'Send re-engagement sequence',
      status: 'active',
      triggered: 156,
      successRate: 23.4
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'text-green-400';
      case 'completed': return 'text-blue-400';
      case 'paused': return 'text-orange-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running': return Play;
      case 'completed': return CheckCircle;
      case 'paused': return Pause;
      default: return AlertCircle;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Twilio Email Automation</h1>
          <p className="text-sm sm:text-base text-gray-400">AI-powered email drafting with continuous A/B testing</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4 w-full sm:w-auto">
          <div className="flex items-center space-x-2 px-3 py-2 bg-blue-600/20 text-blue-400 rounded-lg text-sm">
            <Zap className="w-4 h-4" />
            <span>12 tests running</span>
          </div>
          <button
            onClick={() => setIsCreateTestModalOpen(true)}
            className="flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors touch-manipulation min-h-[44px]"
          >
            <Bot className="w-4 h-4" />
            <span>Create AI Test</span>
          </button>
        </div>
      </div>

      {/* Twilio Metrics Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
        {Object.entries(twilioMetrics).map(([key, value]) => (
          <div key={key} className="bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6 border border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-400 text-sm font-medium capitalize">
                {key.replace(/([A-Z])/g, ' $1')}
              </p>
              <Mail className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-2xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      {/* Active A/B Tests */}
      <div className="bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6 border border-gray-700">
        <h2 className="text-base sm:text-lg font-semibold text-white mb-4 sm:mb-6 flex items-center">
          <BarChart3 className="w-5 h-5 mr-2 text-blue-500" />
          Active A/B Tests
        </h2>
        
        <div className="space-y-4 sm:space-y-6">
          {abTests.map((test) => {
            const StatusIcon = getStatusIcon(test.status);
            return (
              <div key={test.id} className="p-3 sm:p-4 md:p-6 bg-gray-700/50 rounded-lg border border-gray-600">
                <div className="flex flex-col sm:flex-row items-start justify-between gap-3 sm:gap-0 mb-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-white font-semibold mb-2 text-sm sm:text-base">{test.name}</h3>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm">
                      <div className="flex items-center space-x-2">
                        <StatusIcon className={`w-4 h-4 ${getStatusColor(test.status)}`} />
                        <span className={`capitalize ${getStatusColor(test.status)}`}>{test.status}</span>
                      </div>
                      <span className="text-gray-400 text-xs">{test.startDate} - {test.endDate}</span>
                      {test.winner && (
                        <span className="px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded-full">
                          Winner: {test.winner}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-white font-semibold text-sm sm:text-base">Confidence: {test.confidence}%</p>
                    <div className="w-24 bg-gray-600 rounded-full h-2 mt-1">
                      <div 
                        className="bg-green-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${test.confidence}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 md:gap-6">
                  {test.variants.map((variant, index) => (
                    <div key={index} className={`p-3 sm:p-4 rounded-lg border ${
                      test.winner === variant.name 
                        ? 'border-green-500 bg-green-600/10' 
                        : 'border-gray-600 bg-gray-600/30'
                    }`}>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-white font-medium">{variant.name}</h4>
                        {test.winner === variant.name && (
                          <CheckCircle className="w-4 h-4 text-green-400" />
                        )}
                      </div>
                      
                      <p className="text-gray-300 text-sm mb-4 italic">"{variant.content}"</p>
                      
                      <div className="grid grid-cols-2 gap-2 sm:gap-4 text-xs sm:text-sm">
                        <div>
                          <p className="text-gray-400">Sent</p>
                          <p className="text-white font-medium">{variant.sent.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Opened</p>
                          <p className="text-white font-medium">{variant.opened.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Open Rate</p>
                          <p className="text-blue-400 font-medium">{variant.openRate}%</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Click Rate</p>
                          <p className="text-green-400 font-medium">{variant.clickRate}%</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Email Template Performance */}
      <div className="bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6 border border-gray-700">
        <h2 className="text-base sm:text-lg font-semibold text-white mb-4 sm:mb-6 flex items-center">
          <Target className="w-5 h-5 mr-2 text-green-500" />
          Email Template Performance
        </h2>

        <div className="overflow-x-auto -mx-4 sm:mx-0">
          <table className="w-full text-xs sm:text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left text-gray-400 font-medium py-3">Template</th>
                <th className="text-right text-gray-400 font-medium py-3">Sent</th>
                <th className="text-right text-gray-400 font-medium py-3">Open Rate</th>
                <th className="text-right text-gray-400 font-medium py-3">Click Rate</th>
                <th className="text-right text-gray-400 font-medium py-3">Reply Rate</th>
                <th className="text-right text-gray-400 font-medium py-3">AI Status</th>
                <th className="text-right text-gray-400 font-medium py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {emailTemplates.map((template) => (
                <tr key={template.id} className="border-b border-gray-700/50">
                  <td className="py-3">
                    <div>
                      <p className="text-white font-medium">{template.name}</p>
                      <span className="px-2 py-1 bg-blue-600/20 text-blue-400 text-xs rounded-full">
                        {template.category}
                      </span>
                    </div>
                  </td>
                  <td className="text-right py-3 text-white">{template.performance.sent.toLocaleString()}</td>
                  <td className="text-right py-3">
                    <span className="text-blue-400 font-medium">{template.performance.openRate}%</span>
                  </td>
                  <td className="text-right py-3">
                    <span className="text-green-400 font-medium">{template.performance.clickRate}%</span>
                  </td>
                  <td className="text-right py-3">
                    <span className="text-purple-400 font-medium">{template.performance.replyRate}%</span>
                  </td>
                  <td className="text-right py-3">
                    {template.aiOptimized ? (
                      <div className="flex items-center justify-end space-x-1">
                        <Bot className="w-3 h-3 text-purple-400" />
                        <span className="text-purple-400 text-xs">Optimized</span>
                      </div>
                    ) : (
                      <span className="text-gray-400 text-xs">Manual</span>
                    )}
                  </td>
                  <td className="text-right py-3">
                    <div className="flex items-center justify-end space-x-2">
                      <button className="p-1 hover:bg-gray-600 rounded text-blue-400">
                        <BarChart3 className="w-3 h-3" />
                      </button>
                      <button className="p-1 hover:bg-gray-600 rounded text-green-400">
                        <Settings className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Automation Rules */}
      <div className="bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6 border border-gray-700">
        <h2 className="text-base sm:text-lg font-semibold text-white mb-4 sm:mb-6 flex items-center">
          <Zap className="w-5 h-5 mr-2 text-purple-500" />
          Automation Rules
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
          {automationRules.map((rule) => (
            <div key={rule.id} className="p-3 sm:p-4 bg-gray-700/50 rounded-lg border border-gray-600">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-white font-medium">{rule.name}</h3>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-green-400 text-sm">{rule.status}</span>
                </div>
              </div>
              
              <div className="space-y-2 mb-4">
                <div>
                  <p className="text-gray-400 text-sm">Trigger:</p>
                  <p className="text-blue-400 text-sm">{rule.trigger}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Action:</p>
                  <p className="text-green-400 text-sm">{rule.action}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-400">Triggered</p>
                  <p className="text-white font-medium">{rule.triggered}</p>
                </div>
                <div>
                  <p className="text-gray-400">Success Rate</p>
                  <p className="text-green-400 font-medium">{rule.successRate}%</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create AI Test Modal */}
      <Modal
        isOpen={isCreateTestModalOpen}
        onClose={() => setIsCreateTestModalOpen(false)}
        title="Create AI Test"
        maxWidth="lg"
      >
        <div className="p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4">
          <div className="p-3 sm:p-4 bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/30 rounded-xl">
            <div className="flex items-center space-x-3">
              <Bot className="w-5 h-5 text-purple-400" />
              <div>
                <p className="text-white font-medium text-sm">AI-Powered A/B Testing</p>
                <p className="text-gray-400 text-xs">Create and launch automated email tests</p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Test Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={newTestData.testName}
              onChange={(e) => setNewTestData({ ...newTestData, testName: e.target.value })}
              placeholder="e.g., Subject Line Optimization Q1"
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Test Type <span className="text-red-400">*</span>
            </label>
            <select
              value={newTestData.testType}
              onChange={(e) => setNewTestData({ ...newTestData, testType: e.target.value })}
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
            >
              <option value="subject-line">Subject Line</option>
              <option value="send-time">Send Time</option>
              <option value="personalization">Personalization Level</option>
              <option value="cta">Call-to-Action</option>
              <option value="content">Email Content</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Variant A <span className="text-red-400">*</span>
              </label>
              <textarea
                value={newTestData.variantA}
                onChange={(e) => setNewTestData({ ...newTestData, variantA: e.target.value })}
                placeholder="Enter variant A content..."
                rows={3}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
              />
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Variant B <span className="text-red-400">*</span>
              </label>
              <textarea
                value={newTestData.variantB}
                onChange={(e) => setNewTestData({ ...newTestData, variantB: e.target.value })}
                placeholder="Enter variant B content..."
                rows={3}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20 resize-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Audience Size
              </label>
              <div className="relative">
                <Users className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="number"
                  value={newTestData.audienceSize}
                  onChange={(e) => setNewTestData({ ...newTestData, audienceSize: parseInt(e.target.value) || 0 })}
                  min="100"
                  step="100"
                  className="w-full pl-12 pr-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
              <p className="text-gray-400 text-xs mt-1">{newTestData.audienceSize.toLocaleString()} contacts per variant</p>
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Test Duration (days)
              </label>
              <div className="relative">
                <Clock className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="number"
                  value={newTestData.duration}
                  onChange={(e) => setNewTestData({ ...newTestData, duration: parseInt(e.target.value) || 1 })}
                  min="1"
                  max="30"
                  className="w-full pl-12 pr-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
            </div>
          </div>

          <div className="p-3 sm:p-4 bg-blue-600/20 border border-blue-500/30 rounded-xl">
            <div className="flex items-start space-x-3">
              <Target className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="text-xs sm:text-sm">
                <p className="font-medium text-blue-300 mb-1">AI Optimization Enabled</p>
                <p className="text-blue-400">
                  The AI will automatically optimize send times, segment audiences, and determine statistical significance.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4 border-t border-gray-700">
            <button
              onClick={() => setIsCreateTestModalOpen(false)}
              className="w-full sm:w-auto px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-all duration-300 touch-manipulation min-h-[44px]"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                console.log('Creating test:', newTestData);
                setIsCreateTestModalOpen(false);
                setNewTestData({
                  testName: '',
                  testType: 'subject-line',
                  variantA: '',
                  variantB: '',
                  audienceSize: 1000,
                  duration: 7
                });
              }}
              disabled={!newTestData.testName || !newTestData.variantA || !newTestData.variantB}
              className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all duration-300 shadow-lg touch-manipulation min-h-[44px]"
            >
              <Zap className="w-5 h-5" />
              <span className="font-medium">Launch Test</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TwilioIntegration;