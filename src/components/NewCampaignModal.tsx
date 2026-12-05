import React, { useState } from 'react';
import { Zap, Users, Calendar, FileText, CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import { Modal } from './Modal';

interface NewCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (campaignData: CampaignData) => void | Promise<void>;
}

export interface CampaignData {
  campaignName: string;
  channel: string;
  audienceSize: number;
  startDate: string;
  notes: string;
}

const CHANNELS = ['Email', 'LinkedIn', 'Multi-touch'];

export const NewCampaignModal: React.FC<NewCampaignModalProps> = ({
  isOpen,
  onClose,
  onSubmit
}) => {
  const [formData, setFormData] = useState<CampaignData>({
    campaignName: '',
    channel: 'Email',
    audienceSize: 0,
    startDate: '',
    notes: ''
  });
  const [errors, setErrors] = useState<Partial<Record<keyof CampaignData, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof CampaignData, string>> = {};

    if (!formData.campaignName.trim()) {
      newErrors.campaignName = 'Campaign name is required';
    }

    if (!formData.channel) {
      newErrors.channel = 'Channel is required';
    }

    if (formData.audienceSize <= 0) {
      newErrors.audienceSize = 'Audience size must be greater than 0';
    }

    if (!formData.startDate) {
      newErrors.startDate = 'Start date is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await onSubmit(formData);

      setIsSuccess(true);

      setTimeout(() => {
        setIsSuccess(false);
        onClose();
        resetForm();
      }, 2000);
    } catch (error) {
      console.error('Error submitting campaign:', error);
      setSubmitError('Failed to create campaign. Please try again.');
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      campaignName: '',
      channel: 'Email',
      audienceSize: 0,
      startDate: '',
      notes: ''
    });
    setErrors({});
    setSubmitError(null);
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
      resetForm();
    }
  };

  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'LinkedIn':
        return '💼';
      case 'Multi-touch':
        return '🎯';
      default:
        return '📧';
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create New Campaign" maxWidth="lg">
      <div className="p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4">
        {!isSuccess ? (
          <>
            {submitError && (
              <div className="p-4 bg-red-600/20 border border-red-500/30 rounded-xl flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-red-400 mt-0.5" />
                <div>
                  <p className="text-red-400 text-sm font-medium">Error</p>
                  <p className="text-red-300 text-xs">{submitError}</p>
                </div>
              </div>
            )}

            <div className="p-4 bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30 rounded-xl">
              <div className="flex items-center space-x-3">
                <Zap className="w-5 h-5 text-blue-400" />
                <div>
                  <p className="text-white font-medium text-sm">AI-Powered Outreach</p>
                  <p className="text-gray-400 text-xs">Launch automated campaigns with intelligent targeting</p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Campaign Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={formData.campaignName}
                onChange={(e) => {
                  setFormData({ ...formData, campaignName: e.target.value });
                  if (errors.campaignName) setErrors({ ...errors, campaignName: undefined });
                }}
                placeholder="e.g., Q1 Enterprise Outreach"
                className={`w-full px-4 py-3 bg-gray-700/50 border ${
                  errors.campaignName ? 'border-red-500' : 'border-gray-600'
                } rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20`}
              />
              {errors.campaignName && (
                <p className="text-red-400 text-xs mt-1">{errors.campaignName}</p>
              )}
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Channel <span className="text-red-400">*</span>
              </label>
              <select
                value={formData.channel}
                onChange={(e) => {
                  setFormData({ ...formData, channel: e.target.value });
                  if (errors.channel) setErrors({ ...errors, channel: undefined });
                }}
                className={`w-full px-4 py-3 bg-gray-700/50 border ${
                  errors.channel ? 'border-red-500' : 'border-gray-600'
                } rounded-xl text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20`}
              >
                {CHANNELS.map((channel) => (
                  <option key={channel} value={channel}>
                    {getChannelIcon(channel)} {channel}
                  </option>
                ))}
              </select>
              {errors.channel && (
                <p className="text-red-400 text-xs mt-1">{errors.channel}</p>
              )}
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Audience Size <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Users className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="number"
                  value={formData.audienceSize || ''}
                  onChange={(e) => {
                    const value = parseInt(e.target.value) || 0;
                    setFormData({ ...formData, audienceSize: value });
                    if (errors.audienceSize) setErrors({ ...errors, audienceSize: undefined });
                  }}
                  placeholder="Number of contacts"
                  min="0"
                  step="1"
                  className={`w-full pl-12 pr-4 py-3 bg-gray-700/50 border ${
                    errors.audienceSize ? 'border-red-500' : 'border-gray-600'
                  } rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20`}
                />
              </div>
              {errors.audienceSize && (
                <p className="text-red-400 text-xs mt-1">{errors.audienceSize}</p>
              )}
              {formData.audienceSize > 0 && (
                <p className="text-purple-400 text-xs mt-1">
                  {formData.audienceSize.toLocaleString()} contacts will be reached
                </p>
              )}
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Start Date <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input
                  type="date"
                  value={formData.startDate}
                  min={getTodayDate()}
                  onChange={(e) => {
                    setFormData({ ...formData, startDate: e.target.value });
                    if (errors.startDate) setErrors({ ...errors, startDate: undefined });
                  }}
                  className={`w-full pl-12 pr-4 py-3 bg-gray-700/50 border ${
                    errors.startDate ? 'border-red-500' : 'border-gray-600'
                  } rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20`}
                />
              </div>
              {errors.startDate && (
                <p className="text-red-400 text-xs mt-1">{errors.startDate}</p>
              )}
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Notes
              </label>
              <div className="relative">
                <FileText className="w-5 h-5 absolute left-4 top-4 text-gray-400" />
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Campaign objectives, target personas, key messaging..."
                  rows={4}
                  className="w-full pl-12 pr-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
                />
              </div>
            </div>

            <div className="p-4 bg-gray-700/30 rounded-xl">
              <h4 className="text-white font-medium text-sm mb-2">Campaign Summary</h4>
              <div className="space-y-1 text-sm">
                <p className="text-gray-300">
                  <span className="text-gray-400">Name:</span>{' '}
                  {formData.campaignName || <span className="text-gray-500">Not set</span>}
                </p>
                <p className="text-gray-300">
                  <span className="text-gray-400">Channel:</span>{' '}
                  <span className="inline-flex items-center space-x-1">
                    <span>{getChannelIcon(formData.channel)}</span>
                    <span>{formData.channel}</span>
                  </span>
                </p>
                <p className="text-gray-300">
                  <span className="text-gray-400">Audience:</span>{' '}
                  {formData.audienceSize > 0 ? (
                    <span className="text-purple-400 font-medium">
                      {formData.audienceSize.toLocaleString()} contacts
                    </span>
                  ) : (
                    <span className="text-gray-500">Not set</span>
                  )}
                </p>
                <p className="text-gray-300">
                  <span className="text-gray-400">Start Date:</span>{' '}
                  {formData.startDate ? (
                    new Date(formData.startDate).toLocaleDateString('en-US', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })
                  ) : (
                    <span className="text-gray-500">Not set</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all duration-300 shadow-lg"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-medium">Creating Campaign...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5" />
                    <span className="font-medium">Launch Campaign</span>
                  </>
                )}
              </button>
              <button
                onClick={handleClose}
                disabled={isSubmitting}
                className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white rounded-xl transition-all duration-300"
              >
                Cancel
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
            <h4 className="text-xl font-bold text-white mb-2">Campaign Created!</h4>
            <p className="text-gray-400 text-sm">
              {formData.campaignName} is ready to launch
            </p>
            <p className="text-purple-400 text-xs mt-2">
              Targeting {formData.audienceSize.toLocaleString()} contacts via {formData.channel}
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};
