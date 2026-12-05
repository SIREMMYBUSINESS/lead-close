import React, { useState } from 'react';
import { UniversalModal } from './UniversalModal';
import { Campaign } from '../lib/supabase';
import {
  TrendingUp,
  Users,
  Mail,
  Calendar,
  Target,
  Activity,
  Save,
  Trash2,
  Play,
  Pause,
  BarChart3,
  MessageSquare
} from 'lucide-react';

export type CampaignModalMode = 'view' | 'edit' | 'settings';

interface CampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: CampaignModalMode;
  campaign: Campaign | null;
  onSave?: (campaign: Campaign) => void | Promise<void>;
  onDelete?: (campaignId: string) => void | Promise<void>;
  onStatusChange?: (campaignId: string, status: string) => void | Promise<void>;
}

export const CampaignModal: React.FC<CampaignModalProps> = ({
  isOpen,
  onClose,
  mode,
  campaign,
  onSave,
  onDelete,
  onStatusChange
}) => {
  const [editedCampaign, setEditedCampaign] = useState<Campaign | null>(campaign);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  React.useEffect(() => {
    setEditedCampaign(campaign);
  }, [campaign]);

  if (!campaign) return null;

  const getModalTitle = () => {
    switch (mode) {
      case 'view':
        return campaign.campaign_name;
      case 'edit':
        return `Edit ${campaign.campaign_name}`;
      case 'settings':
        return `${campaign.campaign_name} Settings`;
      default:
        return 'Campaign Details';
    }
  };

  const handleSave = async () => {
    if (!editedCampaign || !onSave) return;

    setIsSaving(true);
    try {
      await onSave(editedCampaign);
      onClose();
    } catch (error) {
      console.error('Error saving campaign:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!campaign.id || !onDelete) return;

    if (!confirm(`Are you sure you want to delete "${campaign.campaign_name}"? This action cannot be undone.`)) {
      return;
    }

    setIsDeleting(true);
    try {
      await onDelete(campaign.id);
      onClose();
    } catch (error) {
      console.error('Error deleting campaign:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStatusToggle = async () => {
    if (!campaign.id || !onStatusChange) return;

    const newStatus = campaign.status === 'active' ? 'paused' : 'active';
    try {
      await onStatusChange(campaign.id, newStatus);
    } catch (error) {
      console.error('Error changing status:', error);
    }
  };

  const renderViewMode = () => (
    <div className="p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30 rounded-xl">
        <div className="flex items-center space-x-3">
          <Activity className="w-6 h-6 text-blue-400" />
          <div>
            <p className="text-sm text-gray-400">Campaign Status</p>
            <p className="text-lg font-semibold text-white capitalize">{campaign.status}</p>
          </div>
        </div>
        <button
          onClick={handleStatusToggle}
          className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
            campaign.status === 'active'
              ? 'bg-orange-600 hover:bg-orange-700'
              : 'bg-green-600 hover:bg-green-700'
          } text-white`}
        >
          {campaign.status === 'active' ? (
            <>
              <Pause className="w-4 h-4" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>Resume</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="p-4 bg-gray-700/50 rounded-xl border border-gray-600">
          <div className="flex items-center space-x-2 mb-2">
            <Users className="w-4 h-4 text-purple-400" />
            <p className="text-sm text-gray-400">Audience Size</p>
          </div>
          <p className="text-2xl font-bold text-white">{campaign.audience_size.toLocaleString()}</p>
        </div>

        <div className="p-4 bg-gray-700/50 rounded-xl border border-gray-600">
          <div className="flex items-center space-x-2 mb-2">
            <Mail className="w-4 h-4 text-blue-400" />
            <p className="text-sm text-gray-400">Messages Sent</p>
          </div>
          <p className="text-2xl font-bold text-white">{campaign.sent.toLocaleString()}</p>
        </div>

        <div className="p-4 bg-gray-700/50 rounded-xl border border-gray-600">
          <div className="flex items-center space-x-2 mb-2">
            <TrendingUp className="w-4 h-4 text-green-400" />
            <p className="text-sm text-gray-400">Open Rate</p>
          </div>
          <p className="text-2xl font-bold text-green-400">{campaign.open_rate}%</p>
        </div>

        <div className="p-4 bg-gray-700/50 rounded-xl border border-gray-600">
          <div className="flex items-center space-x-2 mb-2">
            <MessageSquare className="w-4 h-4 text-blue-400" />
            <p className="text-sm text-gray-400">Reply Rate</p>
          </div>
          <p className="text-2xl font-bold text-blue-400">{campaign.reply_rate}%</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
          <span className="text-gray-400">Channel</span>
          <span className="text-white font-medium">{campaign.channel}</span>
        </div>
        <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
          <span className="text-gray-400">Start Date</span>
          <span className="text-white font-medium">
            {new Date(campaign.start_date).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            })}
          </span>
        </div>
        <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
          <span className="text-gray-400">Leads Generated</span>
          <span className="text-white font-medium">{campaign.leads}</span>
        </div>
        <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
          <span className="text-gray-400">Opened</span>
          <span className="text-white font-medium">{campaign.opened}</span>
        </div>
        <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
          <span className="text-gray-400">Replied</span>
          <span className="text-white font-medium">{campaign.replied}</span>
        </div>
      </div>

      {campaign.notes && (
        <div className="p-4 bg-gray-700/30 rounded-xl border border-gray-600">
          <p className="text-sm text-gray-400 mb-2">Campaign Notes</p>
          <p className="text-white">{campaign.notes}</p>
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-between gap-3 pt-4 border-t border-gray-700">
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="flex items-center justify-center space-x-2 px-4 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg transition-colors touch-manipulation min-h-[44px]"
        >
          <Trash2 className="w-4 h-4" />
          <span>{isDeleting ? 'Deleting...' : 'Delete Campaign'}</span>
        </button>
        <button
          onClick={onClose}
          className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors touch-manipulation min-h-[44px]"
        >
          Close
        </button>
      </div>
    </div>
  );

  const renderEditMode = () => (
    <div className="p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4">
      <div>
        <label className="block text-white text-sm font-medium mb-2">Campaign Name</label>
        <input
          type="text"
          value={editedCampaign?.campaign_name || ''}
          onChange={(e) =>
            setEditedCampaign((prev) => prev ? { ...prev, campaign_name: e.target.value } : null)
          }
          className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
      </div>

      <div>
        <label className="block text-white text-sm font-medium mb-2">Channel</label>
        <select
          value={editedCampaign?.channel || 'Email'}
          onChange={(e) =>
            setEditedCampaign((prev) => prev ? { ...prev, channel: e.target.value } : null)
          }
          className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="Email">Email</option>
          <option value="LinkedIn">LinkedIn</option>
          <option value="Multi-touch">Multi-touch</option>
        </select>
      </div>

      <div>
        <label className="block text-white text-sm font-medium mb-2">Audience Size</label>
        <input
          type="number"
          value={editedCampaign?.audience_size || 0}
          onChange={(e) =>
            setEditedCampaign((prev) =>
              prev ? { ...prev, audience_size: parseInt(e.target.value) || 0 } : null
            )
          }
          className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
      </div>

      <div>
        <label className="block text-white text-sm font-medium mb-2">Start Date</label>
        <input
          type="date"
          value={editedCampaign?.start_date || ''}
          onChange={(e) =>
            setEditedCampaign((prev) => prev ? { ...prev, start_date: e.target.value } : null)
          }
          className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
      </div>

      <div>
        <label className="block text-white text-sm font-medium mb-2">Notes</label>
        <textarea
          value={editedCampaign?.notes || ''}
          onChange={(e) =>
            setEditedCampaign((prev) => prev ? { ...prev, notes: e.target.value } : null)
          }
          rows={4}
          className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
        />
      </div>

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-3 pt-4 border-t border-gray-700">
        <button
          onClick={onClose}
          className="w-full sm:w-auto px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors touch-manipulation min-h-[44px]"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full sm:w-auto flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg transition-colors touch-manipulation min-h-[44px]"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>
    </div>
  );

  const renderSettingsMode = () => (
    <div className="p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
      <div className="space-y-4">
        <h4 className="text-lg font-semibold text-white flex items-center">
          <Target className="w-5 h-5 mr-2 text-purple-400" />
          Campaign Settings
        </h4>

        <div className="p-4 bg-gray-700/30 rounded-xl border border-gray-600">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-white font-medium">Campaign Status</p>
              <p className="text-sm text-gray-400">Enable or pause this campaign</p>
            </div>
            <button
              onClick={handleStatusToggle}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                campaign.status === 'active' ? 'bg-blue-600' : 'bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  campaign.status === 'active' ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="p-4 bg-gray-700/30 rounded-xl border border-gray-600">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-white font-medium">Auto-responder</p>
              <p className="text-sm text-gray-400">Automatically respond to replies</p>
            </div>
            <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-gray-600">
              <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-1" />
            </button>
          </div>
        </div>

        <div className="p-4 bg-gray-700/30 rounded-xl border border-gray-600">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-white font-medium">AI Optimization</p>
              <p className="text-sm text-gray-400">Use AI to optimize send times</p>
            </div>
            <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-blue-600">
              <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-6" />
            </button>
          </div>
        </div>

        <div className="p-4 bg-gray-700/30 rounded-xl border border-gray-600">
          <p className="text-white font-medium mb-2">Daily Send Limit</p>
          <input
            type="number"
            defaultValue={100}
            className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="p-4 bg-gray-700/30 rounded-xl border border-gray-600">
          <p className="text-white font-medium mb-2">Follow-up Delay (hours)</p>
          <input
            type="number"
            defaultValue={48}
            className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-3 pt-4 border-t border-gray-700">
        <button
          onClick={onClose}
          className="w-full sm:w-auto px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors touch-manipulation min-h-[44px]"
        >
          Close
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full sm:w-auto flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg transition-colors touch-manipulation min-h-[44px]"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <UniversalModal isOpen={isOpen} onClose={onClose} title={getModalTitle()} maxWidth="xl">
      {mode === 'view' && renderViewMode()}
      {mode === 'edit' && renderEditMode()}
      {mode === 'settings' && renderSettingsMode()}
    </UniversalModal>
  );
};
