import React, { useState } from 'react';
import { X, Clock, Zap, Calendar, TrendingUp, Check } from 'lucide-react';

interface UrgencyCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEnable: (data: UrgencyCreationData) => void;
  dealData?: {
    company?: string;
    stage?: string;
  };
}

export interface UrgencyCreationData {
  urgencyType: string;
  deadline: string;
  incentive: string;
  trigger: string;
  message: string;
}

export const UrgencyCreationModal: React.FC<UrgencyCreationModalProps> = ({
  isOpen,
  onClose,
  onEnable,
  dealData
}) => {
  const [formData, setFormData] = useState<UrgencyCreationData>({
    urgencyType: 'limited-time',
    deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    incentive: 'Additional 5% discount for early commitment',
    trigger: 'quarter-end',
    message: 'We have a limited-time offer expiring soon that could save you significant costs.'
  });

  const [enabled, setEnabled] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEnabled(true);
    setTimeout(() => {
      onEnable(formData);
      onClose();
      setEnabled(false);
    }, 1000);
  };

  const handleClose = () => {
    setEnabled(false);
    onClose();
  };

  const urgencyTypes = [
    { value: 'limited-time', label: 'Limited-Time Offer', icon: Clock },
    { value: 'budget-cycle', label: 'Budget Cycle Deadline', icon: Calendar },
    { value: 'competitive', label: 'Competitive Pressure', icon: TrendingUp },
    { value: 'capacity', label: 'Limited Capacity', icon: Zap }
  ];

  const triggers = [
    { value: 'quarter-end', label: 'Quarter End' },
    { value: 'month-end', label: 'Month End' },
    { value: 'fiscal-year', label: 'Fiscal Year End' },
    { value: 'custom', label: 'Custom Date' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gray-800 border-b border-gray-700 p-4 sm:p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-orange-600/20 rounded-lg">
                <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-orange-400" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-white">Urgency Creation</h2>
                <p className="text-xs sm:text-sm text-gray-400">Time-sensitive offer strategy</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors flex-shrink-0 ml-2"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-6">
          <div className="bg-gradient-to-r from-orange-600/10 to-red-600/10 border border-orange-600/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-start space-x-2 sm:space-x-3">
              <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-orange-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm">
                <p className="font-medium text-orange-300 mb-1">AI Insight</p>
                <p className="text-orange-400">
                  Based on decision patterns, creating urgency around budget cycles increases
                  conversion probability by 34% in this deal stage.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Urgency Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {urgencyTypes.map((type) => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, urgencyType: type.value })}
                    className={`flex items-center space-x-3 p-3 rounded-lg border transition-all ${
                      formData.urgencyType === type.value
                        ? 'bg-orange-600/20 border-orange-500 text-white'
                        : 'bg-gray-700/50 border-gray-600 text-gray-300 hover:border-gray-500'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm font-medium">{type.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Trigger Event
              </label>
              <select
                value={formData.trigger}
                onChange={(e) => setFormData({ ...formData, trigger: e.target.value })}
                className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm sm:text-base"
              >
                {triggers.map((trigger) => (
                  <option key={trigger.value} value={trigger.value}>
                    {trigger.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Deadline
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  className="w-full pl-10 pr-3 sm:pr-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm sm:text-base"
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Incentive/Benefit
            </label>
            <input
              type="text"
              value={formData.incentive}
              onChange={(e) => setFormData({ ...formData, incentive: e.target.value })}
              placeholder="e.g., 5% additional discount, Priority onboarding"
              className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm sm:text-base"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Urgency Message
            </label>
            <textarea
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              rows={3}
              className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none text-sm sm:text-base"
              placeholder="Craft your urgency message..."
              required
            />
          </div>

          <div className="bg-gray-700/50 rounded-lg p-3 sm:p-4">
            <p className="text-gray-300 text-xs sm:text-sm">
              <strong className="text-white">Preview:</strong> "{formData.message}"
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 pt-4 border-t border-gray-700">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 sm:px-6 py-2 sm:py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm sm:text-base"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={enabled}
              className="flex-1 flex items-center justify-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-700 hover:to-orange-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
            >
              {enabled ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Enabled!</span>
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4" />
                  <span>Enable Strategy</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
