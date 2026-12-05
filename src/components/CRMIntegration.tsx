import React, { useState } from 'react';
import { Database, CheckCircle, AlertCircle, Settings, FolderSync as Sync, Plus, Trash2, CreditCard as Edit, ExternalLink, Zap, Users, TrendingUp, Clock, Shield, Loader2, X, Link as LinkIcon, Key, RefreshCw } from 'lucide-react';
import { Modal } from './Modal';
import { sprint4Service } from '../services/sprint4Service';

const CRMIntegration: React.FC = () => {
  const [activeIntegration, setActiveIntegration] = useState<string | null>(null);
  const [isSyncAllModalOpen, setIsSyncAllModalOpen] = useState(false);
  const [isAddIntegrationModalOpen, setIsAddIntegrationModalOpen] = useState(false);
  const [selectedCRM, setSelectedCRM] = useState<string | null>(null);
  const [modalType, setModalType] = useState<'sync' | 'config' | 'connect' | 'settings' | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [connectionData, setConnectionData] = useState({
    apiKey: '',
    apiSecret: '',
    domain: '',
    email: ''
  });

  const integrations = [
    {
      id: 'salesforce',
      name: 'Salesforce',
      logo: '/api/placeholder/48/48',
      status: 'connected',
      lastSync: '2 minutes ago',
      records: 12847,
      leads: 3241,
      opportunities: 189,
      accounts: 856,
      settings: {
        autoSync: true,
        syncFrequency: '5 minutes',
        leadAssignment: 'round-robin',
        duplicateHandling: 'merge'
      }
    },
    {
      id: 'hubspot',
      name: 'HubSpot',
      logo: '/api/placeholder/48/48',
      status: 'connected',
      lastSync: '5 minutes ago',
      records: 8924,
      leads: 2156,
      opportunities: 94,
      accounts: 542,
      settings: {
        autoSync: true,
        syncFrequency: '10 minutes',
        leadAssignment: 'owner-based',
        duplicateHandling: 'skip'
      }
    },
    {
      id: 'pipedrive',
      name: 'Pipedrive',
      logo: '/api/placeholder/48/48',
      status: 'disconnected',
      lastSync: 'Never',
      records: 0,
      leads: 0,
      opportunities: 0,
      accounts: 0,
      settings: {
        autoSync: false,
        syncFrequency: '15 minutes',
        leadAssignment: 'manual',
        duplicateHandling: 'create'
      }
    },
    {
      id: 'zoho',
      name: 'Zoho CRM',
      logo: '/api/placeholder/48/48',
      status: 'error',
      lastSync: '2 hours ago',
      records: 5632,
      leads: 1890,
      opportunities: 67,
      accounts: 298,
      settings: {
        autoSync: true,
        syncFrequency: '30 minutes',
        leadAssignment: 'territory-based',
        duplicateHandling: 'merge'
      }
    }
  ];

  const syncHistory = [
    { timestamp: '2024-01-25 14:30', crm: 'Salesforce', action: 'Lead sync', status: 'success', records: 47 },
    { timestamp: '2024-01-25 14:25', crm: 'HubSpot', action: 'Opportunity update', status: 'success', records: 12 },
    { timestamp: '2024-01-25 14:20', crm: 'Salesforce', action: 'Account sync', status: 'success', records: 23 },
    { timestamp: '2024-01-25 14:15', crm: 'Zoho CRM', action: 'Lead enrichment', status: 'error', records: 0 },
    { timestamp: '2024-01-25 14:10', crm: 'HubSpot', action: 'Contact sync', status: 'success', records: 89 }
  ];

  const dataMapping = [
    { field: 'Lead Name', salesforce: 'Name', hubspot: 'firstname + lastname', pipedrive: 'name', status: 'mapped' },
    { field: 'Company', salesforce: 'Company', hubspot: 'company', pipedrive: 'org_name', status: 'mapped' },
    { field: 'Email', salesforce: 'Email', hubspot: 'email', pipedrive: 'email', status: 'mapped' },
    { field: 'Phone', salesforce: 'Phone', hubspot: 'phone', pipedrive: 'phone', status: 'mapped' },
    { field: 'Lead Score', salesforce: 'Lead_Score__c', hubspot: 'hubspotscore', pipedrive: 'custom_score', status: 'partial' },
    { field: 'Deal Value', salesforce: 'Amount', hubspot: 'amount', pipedrive: 'value', status: 'mapped' }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected': return 'text-green-400';
      case 'disconnected': return 'text-gray-400';
      case 'error': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected': return CheckCircle;
      case 'disconnected': return AlertCircle;
      case 'error': return AlertCircle;
      default: return AlertCircle;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">CRM Integration</h1>
          <p className="text-sm sm:text-base text-gray-400">Connect and sync with your favorite CRM systems</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4 w-full sm:w-auto">
          <button
            onClick={() => setIsSyncAllModalOpen(true)}
            className="flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors touch-manipulation min-h-[44px]"
          >
            <Sync className="w-4 h-4" />
            <span>Sync All</span>
          </button>
          <button
            onClick={() => setIsAddIntegrationModalOpen(true)}
            className="flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors touch-manipulation min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Integration</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
        {integrations.map((integration) => {
          const StatusIcon = getStatusIcon(integration.status);
          return (
            <div key={integration.id} className="bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                    <Database className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-white font-semibold">{integration.name}</h2>
                    <div className="flex items-center space-x-2">
                      <StatusIcon className={`w-4 h-4 ${getStatusColor(integration.status)}`} />
                      <span className={`text-sm capitalize ${getStatusColor(integration.status)}`}>
                        {integration.status}
                      </span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveIntegration(integration.id)}
                  className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <Settings className="w-4 h-4 text-gray-400" />
                </button>
              </div>

              {integration.status === 'connected' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-400">Records</p>
                      <p className="text-white font-medium">{integration.records.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">Leads</p>
                      <p className="text-white font-medium">{integration.leads.toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Last sync</span>
                    <span className="text-green-400">{integration.lastSync}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 mt-4">
                {integration.status === 'connected' ? (
                  <>
                    <button
                      onClick={() => {
                        setSelectedCRM(integration.id);
                        setModalType('sync');
                      }}
                      className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 sm:py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors touch-manipulation min-h-[44px] text-sm"
                    >
                      <Sync className="w-4 h-4" />
                      <span>Sync</span>
                    </button>
                    <button
                      onClick={() => {
                        setSelectedCRM(integration.id);
                        setModalType('config');
                      }}
                      className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 sm:py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors touch-manipulation min-h-[44px] text-sm"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Config</span>
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      setSelectedCRM(integration.id);
                      setModalType('connect');
                    }}
                    className="w-full flex items-center justify-center space-x-2 px-3 py-2 sm:py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors touch-manipulation min-h-[44px] text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Connect</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6 border border-gray-700">
          <h2 className="text-base sm:text-lg font-semibold text-white mb-4 flex items-center">
            <Clock className="w-5 h-5 mr-2 text-blue-500" />
            Sync History
          </h2>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {syncHistory.map((sync, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${
                    sync.status === 'success' ? 'bg-green-500' : 'bg-red-500'
                  }`}></div>
                  <div>
                    <p className="text-white text-sm font-medium">{sync.action}</p>
                    <p className="text-gray-400 text-xs">{sync.crm}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white text-sm">{sync.records} records</p>
                  <p className="text-gray-400 text-xs">{new Date(sync.timestamp).toLocaleTimeString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6 border border-gray-700">
          <h2 className="text-base sm:text-lg font-semibold text-white mb-4 flex items-center">
            <Shield className="w-5 h-5 mr-2 text-green-500" />
            Data Mapping
          </h2>
          <div className="space-y-3">
            {dataMapping.map((mapping, index) => (
              <div key={index} className="p-3 bg-gray-700/50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-medium">{mapping.field}</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    mapping.status === 'mapped' 
                      ? 'bg-green-600/20 text-green-400' 
                      : 'bg-orange-600/20 text-orange-400'
                  }`}>
                    {mapping.status}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-gray-400">Salesforce</p>
                    <p className="text-gray-300">{mapping.salesforce}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">HubSpot</p>
                    <p className="text-gray-300">{mapping.hubspot}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Pipedrive</p>
                    <p className="text-gray-300">{mapping.pipedrive}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Zap className="w-5 h-5 mr-2 text-purple-500" />
          Automation Rules
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-gray-700/50 rounded-lg border border-gray-600">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-white font-medium">Auto Lead Assignment</h3>
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            </div>
            <p className="text-gray-400 text-sm mb-3">Automatically assign new leads to sales reps based on territory</p>
            <div className="flex items-center space-x-2">
              <span className="text-blue-400 text-sm">Rule: Territory-based</span>
              <button className="text-blue-400 hover:text-blue-300 text-sm">
                <Edit className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="p-4 bg-gray-700/50 rounded-lg border border-gray-600">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-white font-medium">Lead Scoring Sync</h3>
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            </div>
            <p className="text-gray-400 text-sm mb-3">Sync AI-generated lead scores back to CRM systems</p>
            <div className="flex items-center space-x-2">
              <span className="text-blue-400 text-sm">Frequency: Real-time</span>
              <button className="text-blue-400 hover:text-blue-300 text-sm">
                <Edit className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="p-4 bg-gray-700/50 rounded-lg border border-gray-600">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-white font-medium">Duplicate Prevention</h3>
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            </div>
            <p className="text-gray-400 text-sm mb-3">Prevent duplicate leads across different CRM systems</p>
            <div className="flex items-center space-x-2">
              <span className="text-blue-400 text-sm">Method: Email + Company</span>
              <button className="text-blue-400 hover:text-blue-300 text-sm">
                <Edit className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="p-4 bg-gray-700/50 rounded-lg border border-gray-600">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-white font-medium">Activity Tracking</h3>
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            </div>
            <p className="text-gray-400 text-sm mb-3">Track AI agent activities and sync to CRM timeline</p>
            <div className="flex items-center space-x-2">
              <span className="text-blue-400 text-sm">Types: All activities</span>
              <button className="text-blue-400 hover:text-blue-300 text-sm">
                <Edit className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sync All Modal */}
      <Modal
        isOpen={isSyncAllModalOpen}
        onClose={() => setIsSyncAllModalOpen(false)}
        title="Sync All CRM Systems"
        maxWidth="lg"
      >
        <div className="p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4">
          <div className="p-3 sm:p-4 bg-blue-600/20 border border-blue-500/30 rounded-xl">
            <div className="flex items-center space-x-3">
              <Sync className="w-5 h-5 text-blue-400" />
              <div>
                <p className="text-white font-medium text-sm">Bulk Synchronization</p>
                <p className="text-gray-400 text-xs">Sync all connected CRM systems at once</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {integrations.filter(i => i.status === 'connected').map(integration => (
              <div key={integration.id} className="p-3 sm:p-4 bg-gray-700/50 rounded-lg border border-gray-600">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Database className="w-5 h-5 text-blue-400" />
                    <div>
                      <p className="text-white font-medium text-sm">{integration.name}</p>
                      <p className="text-gray-400 text-xs">{integration.records.toLocaleString()} records</p>
                    </div>
                  </div>
                  <CheckCircle className="w-5 h-5 text-green-400" />
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 sm:p-4 bg-yellow-600/20 border border-yellow-500/30 rounded-xl">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
              <div className="text-xs sm:text-sm">
                <p className="font-medium text-yellow-300 mb-1">Important</p>
                <p className="text-yellow-400">
                  This will sync all connected CRM systems. The process may take several minutes depending on the amount of data.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4 border-t border-gray-700">
            <button
              onClick={() => setIsSyncAllModalOpen(false)}
              className="w-full sm:w-auto px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-all duration-300 touch-manipulation min-h-[44px]"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                console.log('Syncing all CRMs');
                setIsSyncAllModalOpen(false);
              }}
              className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white rounded-xl transition-all duration-300 shadow-lg touch-manipulation min-h-[44px]"
            >
              <Sync className="w-5 h-5" />
              <span className="font-medium">Sync All Now</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Add Integration Modal */}
      <Modal
        isOpen={isAddIntegrationModalOpen}
        onClose={() => setIsAddIntegrationModalOpen(false)}
        title="Add CRM Integration"
        maxWidth="lg"
      >
        <div className="p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4">
          <div className="p-3 sm:p-4 bg-green-600/20 border border-green-500/30 rounded-xl">
            <div className="flex items-center space-x-3">
              <Plus className="w-5 h-5 text-green-400" />
              <div>
                <p className="text-white font-medium text-sm">Connect New CRM</p>
                <p className="text-gray-400 text-xs">Choose a CRM system to integrate with</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {['Salesforce', 'HubSpot', 'Pipedrive', 'Zoho CRM', 'Microsoft Dynamics', 'Copper'].map(crm => (
              <button
                key={crm}
                onClick={() => {
                  setIsAddIntegrationModalOpen(false);
                  setSelectedCRM(crm.toLowerCase().replace(' ', '-'));
                  setModalType('connect');
                }}
                className="p-4 bg-gray-700/50 hover:bg-gray-700 border border-gray-600 hover:border-blue-500 rounded-lg transition-all text-left group"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                    <Database className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-medium text-sm group-hover:text-blue-400 transition-colors">{crm}</p>
                    <p className="text-gray-400 text-xs">Connect your account</p>
                  </div>
                  <Plus className="w-4 h-4 text-gray-400 group-hover:text-blue-400 transition-colors" />
                </div>
              </button>
            ))}
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-700">
            <button
              onClick={() => setIsAddIntegrationModalOpen(false)}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-all duration-300 touch-manipulation min-h-[44px]"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>

      {/* Individual CRM Modals (Sync, Config, Connect, Settings) */}
      {selectedCRM && modalType && (
        <Modal
          isOpen={!!selectedCRM && !!modalType}
          onClose={() => {
            setSelectedCRM(null);
            setModalType(null);
            setConnectionData({ apiKey: '', apiSecret: '', domain: '', email: '' });
          }}
          title={`${integrations.find(i => i.id === selectedCRM)?.name || selectedCRM} - ${modalType.charAt(0).toUpperCase() + modalType.slice(1)}`}
          maxWidth="lg"
        >
          <div className="p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4">
            {/* Sync Modal Content */}
            {modalType === 'sync' && (
              <>
                <div className="p-3 sm:p-4 bg-blue-600/20 border border-blue-500/30 rounded-xl">
                  <div className="flex items-center space-x-3">
                    <Sync className="w-5 h-5 text-blue-400" />
                    <div>
                      <p className="text-white font-medium text-sm">Manual Synchronization</p>
                      <p className="text-gray-400 text-xs">Force sync data with {integrations.find(i => i.id === selectedCRM)?.name}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">
                      Sync Direction
                    </label>
                    <select className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20">
                      <option value="bidirectional">Bidirectional (Both ways)</option>
                      <option value="to-crm">To CRM only</option>
                      <option value="from-crm">From CRM only</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">
                      Data Types to Sync
                    </label>
                    <div className="space-y-2">
                      {['Leads', 'Contacts', 'Opportunities', 'Accounts', 'Activities'].map(type => (
                        <label key={type} className="flex items-center space-x-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700">
                          <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500" />
                          <span className="text-white text-sm">{type}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4 border-t border-gray-700">
                  <button
                    onClick={() => {
                      setSelectedCRM(null);
                      setModalType(null);
                    }}
                    className="w-full sm:w-auto px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-all duration-300 touch-manipulation min-h-[44px]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      setIsSyncing(true);
                      try {
                        await sprint4Service.crmSyncLead({
                          lead_data: { source: 'leadclose' },
                          crm_type: selectedCRM || 'salesforce',
                          operation: 'upsert',
                        });
                      } catch (e) {
                        console.error('CRM sync error:', e);
                      } finally {
                        setIsSyncing(false);
                        setSelectedCRM(null);
                        setModalType(null);
                      }
                    }}
                    disabled={isSyncing}
                    className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 disabled:opacity-50 text-white rounded-xl transition-all duration-300 shadow-lg touch-manipulation min-h-[44px]"
                  >
                    {isSyncing ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="font-medium">Syncing...</span>
                      </>
                    ) : (
                      <>
                        <Sync className="w-5 h-5" />
                        <span className="font-medium">Start Sync</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}

            {/* Config Modal Content */}
            {modalType === 'config' && (
              <>
                <div className="p-3 sm:p-4 bg-purple-600/20 border border-purple-500/30 rounded-xl">
                  <div className="flex items-center space-x-3">
                    <Settings className="w-5 h-5 text-purple-400" />
                    <div>
                      <p className="text-white font-medium text-sm">Configuration Settings</p>
                      <p className="text-gray-400 text-xs">Customize sync behavior and preferences</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">
                      Auto Sync
                    </label>
                    <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                      <span className="text-gray-300 text-sm">Enable automatic synchronization</span>
                      <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-blue-600">
                        <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-6 transition" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">
                      Sync Frequency
                    </label>
                    <select className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20">
                      <option value="5">Every 5 minutes</option>
                      <option value="10">Every 10 minutes</option>
                      <option value="15">Every 15 minutes</option>
                      <option value="30">Every 30 minutes</option>
                      <option value="60">Every hour</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">
                      Duplicate Handling
                    </label>
                    <select className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20">
                      <option value="merge">Merge duplicates</option>
                      <option value="skip">Skip duplicates</option>
                      <option value="create">Create new records</option>
                      <option value="update">Update existing</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">
                      Lead Assignment
                    </label>
                    <select className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20">
                      <option value="round-robin">Round Robin</option>
                      <option value="owner-based">Owner Based</option>
                      <option value="territory-based">Territory Based</option>
                      <option value="manual">Manual Assignment</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4 border-t border-gray-700">
                  <button
                    onClick={() => {
                      setSelectedCRM(null);
                      setModalType(null);
                    }}
                    className="w-full sm:w-auto px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-all duration-300 touch-manipulation min-h-[44px]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      console.log('Saving config');
                      setSelectedCRM(null);
                      setModalType(null);
                    }}
                    className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-700 hover:to-purple-600 text-white rounded-xl transition-all duration-300 shadow-lg touch-manipulation min-h-[44px]"
                  >
                    <Settings className="w-5 h-5" />
                    <span className="font-medium">Save Settings</span>
                  </button>
                </div>
              </>
            )}

            {/* Connect Modal Content */}
            {modalType === 'connect' && (
              <>
                <div className="p-3 sm:p-4 bg-green-600/20 border border-green-500/30 rounded-xl">
                  <div className="flex items-center space-x-3">
                    <LinkIcon className="w-5 h-5 text-green-400" />
                    <div>
                      <p className="text-white font-medium text-sm">Connect Account</p>
                      <p className="text-gray-400 text-xs">Enter your credentials to connect</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 sm:space-y-4">
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">
                      API Key <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Key className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type="password"
                        value={connectionData.apiKey}
                        onChange={(e) => setConnectionData({ ...connectionData, apiKey: e.target.value })}
                        placeholder="Enter your API key"
                        className="w-full pl-12 pr-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">
                      API Secret
                    </label>
                    <input
                      type="password"
                      value={connectionData.apiSecret}
                      onChange={(e) => setConnectionData({ ...connectionData, apiSecret: e.target.value })}
                      placeholder="Enter your API secret (if required)"
                      className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">
                      Domain/Instance URL
                    </label>
                    <input
                      type="text"
                      value={connectionData.domain}
                      onChange={(e) => setConnectionData({ ...connectionData, domain: e.target.value })}
                      placeholder="e.g., mycompany.salesforce.com"
                      className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={connectionData.email}
                      onChange={(e) => setConnectionData({ ...connectionData, email: e.target.value })}
                      placeholder="your.email@company.com"
                      className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20"
                    />
                  </div>
                </div>

                <div className="p-3 sm:p-4 bg-blue-600/20 border border-blue-500/30 rounded-xl">
                  <div className="flex items-start space-x-3">
                    <Shield className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs sm:text-sm">
                      <p className="font-medium text-blue-300 mb-1">Secure Connection</p>
                      <p className="text-blue-400">
                        Your credentials are encrypted and stored securely. We never share your data with third parties.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4 border-t border-gray-700">
                  <button
                    onClick={() => {
                      setSelectedCRM(null);
                      setModalType(null);
                      setConnectionData({ apiKey: '', apiSecret: '', domain: '', email: '' });
                    }}
                    className="w-full sm:w-auto px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-all duration-300 touch-manipulation min-h-[44px]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      console.log('Connecting:', connectionData);
                      setSelectedCRM(null);
                      setModalType(null);
                      setConnectionData({ apiKey: '', apiSecret: '', domain: '', email: '' });
                    }}
                    disabled={!connectionData.apiKey}
                    className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all duration-300 shadow-lg touch-manipulation min-h-[44px]"
                  >
                    <LinkIcon className="w-5 h-5" />
                    <span className="font-medium">Connect Now</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default CRMIntegration;