import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Bot,
  Mail,
  Phone,
  Shield,
  Zap,
  Bell,
  User,
  Key,
  Database,
  Globe,
  Clock,
  Target,
  MessageSquare,
  Sliders
} from 'lucide-react';
import { settingsService, UserSettings } from '../services/settingsService';

const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState('ai');
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    const settings = await settingsService.getUserSettings();
    setUserSettings(settings);
    setLoading(false);
  };

  const handleToggleSetting = async (settingId: string, currentValue: boolean) => {
    const newValue = !currentValue;

    switch (settingId) {
      case 'dealNegotiation':
        await settingsService.toggleAutoDealNegotiation(newValue);
        break;
      case 'leadScoring':
        await settingsService.toggleLeadScoring(newValue);
        break;
      case 'outreachPersonalization':
        await settingsService.toggleOutreachPersonalization(newValue);
        break;
      case 'followUpAutomation':
        await settingsService.toggleFollowUpAutomation(newValue);
        break;
      case 'predictiveAnalytics':
        await settingsService.togglePredictiveAnalytics(newValue);
        break;
    }

    await loadSettings();
  };

  const aiSettings = [
    {
      id: 'leadScoring',
      label: 'AI Lead Scoring',
      enabled: userSettings?.lead_scoring_enabled ?? true,
      description: 'Automatically score leads based on behavior and data'
    },
    {
      id: 'outreachPersonalization',
      label: 'Outreach Personalization',
      enabled: userSettings?.outreach_personalization_enabled ?? true,
      description: 'AI-powered personalized messaging'
    },
    {
      id: 'dealNegotiation',
      label: 'Automated Deal Negotiation',
      enabled: userSettings?.auto_deal_negotiation ?? false,
      description: 'Let AI handle initial negotiations'
    },
    {
      id: 'followUpAutomation',
      label: 'Follow-up Automation',
      enabled: userSettings?.follow_up_automation_enabled ?? true,
      description: 'Automated follow-up sequences'
    },
    {
      id: 'predictiveAnalytics',
      label: 'Predictive Analytics',
      enabled: userSettings?.predictive_analytics_enabled ?? true,
      description: 'Forecast sales and identify trends'
    }
  ];

  const integrationSettings = [
    { id: 'salesforce', name: 'Salesforce', status: 'connected', lastSync: '2 min ago' },
    { id: 'hubspot', name: 'HubSpot', status: 'connected', lastSync: '5 min ago' },
    { id: 'pipedrive', name: 'Pipedrive', status: 'disconnected', lastSync: 'Never' },
    { id: 'gmail', name: 'Gmail', status: 'connected', lastSync: '1 min ago' },
    { id: 'linkedin', name: 'LinkedIn', status: 'connected', lastSync: '10 min ago' }
  ];

  const notificationSettings = [
    { id: 'newLeads', label: 'New Lead Notifications', enabled: true },
    { id: 'dealUpdates', label: 'Deal Status Updates', enabled: true },
    { id: 'aiActions', label: 'AI Action Notifications', enabled: false },
    { id: 'weeklyReports', label: 'Weekly Performance Reports', enabled: true },
    { id: 'systemAlerts', label: 'System Alerts', enabled: true }
  ];

  const renderAISettings = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white mb-2">AI Configuration</h2>
        <p className="text-gray-400">Configure autonomous agent behavior and capabilities</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-8">
          <p className="text-gray-400">Loading settings...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {aiSettings.map((setting) => (
            <div key={setting.id} className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg border border-gray-600">
              <div className="flex items-center space-x-3">
                <div className={`w-4 h-4 rounded-full ${setting.enabled ? 'bg-green-500' : 'bg-gray-500'}`}></div>
                <div>
                  <h3 className="text-white font-medium">{setting.label}</h3>
                  <p className="text-gray-400 text-sm">{setting.description}</p>
                </div>
              </div>
              <button
                onClick={() => handleToggleSetting(setting.id, setting.enabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  setting.enabled ? 'bg-blue-600' : 'bg-gray-600'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  setting.enabled ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="bg-gray-700/50 rounded-lg p-6 border border-gray-600">
        <h3 className="text-white font-semibold mb-4 flex items-center">
          <Sliders className="w-5 h-5 mr-2 text-blue-500" />
          Advanced AI Settings
        </h3>
        <div className="space-y-4">
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">AI Confidence Threshold</label>
            <input 
              type="range" 
              min="0" 
              max="100" 
              defaultValue="75" 
              className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>Conservative</span>
              <span>Aggressive</span>
            </div>
          </div>
          
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">Max Daily Outreach Limit</label>
            <input 
              type="number" 
              defaultValue="100" 
              className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">Response Time Window (hours)</label>
            <input 
              type="number" 
              defaultValue="24" 
              className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderIntegrations = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white mb-2">Integrations</h2>
        <p className="text-gray-400">Manage connections to external services and platforms</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {integrationSettings.map((integration) => (
          <div key={integration.id} className="p-4 bg-gray-700/50 rounded-lg border border-gray-600">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                  <Database className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-medium">{integration.name}</h3>
                  <p className="text-gray-400 text-sm">Last sync: {integration.lastSync}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  integration.status === 'connected' ? 'bg-green-500' : 'bg-gray-500'
                }`}></div>
                <span className={`text-sm capitalize ${
                  integration.status === 'connected' ? 'text-green-400' : 'text-gray-400'
                }`}>
                  {integration.status}
                </span>
              </div>
            </div>
            <div className="mt-4 flex items-center space-x-2">
              {integration.status === 'connected' ? (
                <>
                  <button className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
                    Configure
                  </button>
                  <button className="flex-1 px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors">
                    Disconnect
                  </button>
                </>
              ) : (
                <button className="w-full px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors">
                  Connect
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderNotifications = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white mb-2">Notifications</h2>
        <p className="text-gray-400">Configure when and how you receive notifications</p>
      </div>

      <div className="space-y-4">
        {notificationSettings.map((setting) => (
          <div key={setting.id} className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg border border-gray-600">
            <div className="flex items-center space-x-3">
              <Bell className="w-5 h-5 text-gray-400" />
              <span className="text-white font-medium">{setting.label}</span>
            </div>
            <button 
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                setting.enabled ? 'bg-blue-600' : 'bg-gray-600'
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                setting.enabled ? 'translate-x-6' : 'translate-x-1'
              }`} />
            </button>
          </div>
        ))}
      </div>

      <div className="bg-gray-700/50 rounded-lg p-6 border border-gray-600">
        <h3 className="text-white font-semibold mb-4">Notification Channels</h3>
        <div className="space-y-3">
          <div className="flex items-center space-x-3">
            <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600 bg-gray-600 border-gray-500 rounded" />
            <Mail className="w-4 h-4 text-gray-400" />
            <span className="text-white">Email notifications</span>
          </div>
          <div className="flex items-center space-x-3">
            <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600 bg-gray-600 border-gray-500 rounded" />
            <MessageSquare className="w-4 h-4 text-gray-400" />
            <span className="text-white">In-app notifications</span>
          </div>
          <div className="flex items-center space-x-3">
            <input type="checkbox" className="w-4 h-4 text-blue-600 bg-gray-600 border-gray-500 rounded" />
            <Phone className="w-4 h-4 text-gray-400" />
            <span className="text-white">SMS notifications</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderSecurity = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white mb-2">Security & Privacy</h2>
        <p className="text-gray-400">Manage your security settings and data privacy</p>
      </div>

      <div className="space-y-4">
        <div className="bg-gray-700/50 rounded-lg p-6 border border-gray-600">
          <h3 className="text-white font-semibold mb-4 flex items-center">
            <Key className="w-5 h-5 mr-2 text-blue-500" />
            API Keys & Authentication
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">API Key</label>
              <div className="flex items-center space-x-2">
                <input 
                  type="passwor" 
                  value="sk-••••••••••••••••••••••••••••••••" 
                  readOnly
                  className="flex-1 px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white"
                />
                <button className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
                  Regenerate
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gray-700/50 rounded-lg p-6 border border-gray-600">
          <h3 className="text-white font-semibold mb-4 flex items-center">
            <Shield className="w-5 h-5 mr-2 text-green-500" />
            Data Protection
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-white">Two-factor authentication</span>
              <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-blue-600">
                <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-6" />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white">Data encryption at rest</span>
              <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-blue-600">
                <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-6" />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white">Audit logging</span>
              <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-blue-600">
                <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-6" />
              </button>
            </div>
          </div>
        </div>

        <div className="bg-gray-700/50 rounded-lg p-6 border border-gray-600">
          <h3 className="text-white font-semibold mb-4">Data Retention</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Lead data retention (days)</label>
              <input 
                type="number" 
                defaultValue="365" 
                className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Activity logs retention (days)</label>
              <input 
                type="number" 
                defaultValue="90" 
                className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
          <p className="text-gray-400">Configure your autonomous lead-to-close agent</p>
        </div>
      </div>

      <div className="bg-gray-800 rounded-xl border border-gray-700">
        <div className="flex items-center space-x-1 p-1 bg-gray-700/50 rounded-t-xl">
          {[
            { id: 'ai', label: 'AI Settings', icon: Bot },
            { id: 'integrations', label: 'Integrations', icon: Database },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'security', label: 'Security', icon: Shield }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'text-gray-300 hover:bg-gray-600 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {activeTab === 'ai' && renderAISettings()}
          {activeTab === 'integrations' && renderIntegrations()}
          {activeTab === 'notifications' && renderNotifications()}
          {activeTab === 'security' && renderSecurity()}
        </div>
      </div>
    </div>
  );
};

export default Settings;