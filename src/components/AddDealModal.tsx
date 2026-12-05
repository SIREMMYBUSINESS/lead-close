import React, { useState } from 'react';
import { DollarSign, Calendar, TrendingUp, CheckCircle, Loader2 } from 'lucide-react';
import { Modal } from './Modal';

interface AddDealModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (dealData: DealData) => void | Promise<void>;
}

export interface DealData {
  dealName: string;
  dealValue: number;
  stage: string;
  closeDate: string;
}

const STAGES = [
  'Prospect',
  'Qualified',
  'Negotiation',
  'Closed Won',
  'Closed Lost'
];

export const AddDealModal: React.FC<AddDealModalProps> = ({
  isOpen,
  onClose,
  onSubmit
}) => {
  const [formData, setFormData] = useState<DealData>({
    dealName: '',
    dealValue: 0,
    stage: 'Prospect',
    closeDate: ''
  });
  const [errors, setErrors] = useState<Partial<Record<keyof DealData, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof DealData, string>> = {};

    if (!formData.dealName.trim()) {
      newErrors.dealName = 'Deal name is required';
    }

    if (formData.dealValue <= 0) {
      newErrors.dealValue = 'Deal value must be greater than 0';
    }

    if (!formData.stage) {
      newErrors.stage = 'Stage is required';
    }

    if (!formData.closeDate) {
      newErrors.closeDate = 'Close date is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      await onSubmit(formData);

      setIsSuccess(true);

      setTimeout(() => {
        setIsSuccess(false);
        onClose();
        setFormData({ dealName: '', dealValue: 0, stage: 'Prospect', closeDate: '' });
        setErrors({});
      }, 1500);
    } catch (error) {
      console.error('Error submitting deal:', error);
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
      setFormData({ dealName: '', dealValue: 0, stage: 'Prospect', closeDate: '' });
      setErrors({});
    }
  };

  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add New Deal" maxWidth="lg">
      <div className="p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4">
        {!isSuccess ? (
          <>
            <div className="p-4 bg-blue-600/20 border border-blue-500/30 rounded-xl">
              <div className="flex items-center space-x-3">
                <TrendingUp className="w-5 h-5 text-blue-400" />
                <div>
                  <p className="text-white font-medium text-sm">Create New Deal</p>
                  <p className="text-gray-400 text-xs">Add a new opportunity to your sales pipeline</p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Deal Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={formData.dealName}
                onChange={(e) => {
                  setFormData({ ...formData, dealName: e.target.value });
                  if (errors.dealName) setErrors({ ...errors, dealName: undefined });
                }}
                placeholder="Enter deal name"
                className={`w-full px-4 py-3 bg-gray-700/50 border ${
                  errors.dealName ? 'border-red-500' : 'border-gray-600'
                } rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20`}
              />
              {errors.dealName && (
                <p className="text-red-400 text-xs mt-1">{errors.dealName}</p>
              )}
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Deal Value <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <DollarSign className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="number"
                  value={formData.dealValue || ''}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    setFormData({ ...formData, dealValue: value });
                    if (errors.dealValue) setErrors({ ...errors, dealValue: undefined });
                  }}
                  placeholder="0"
                  min="0"
                  step="1000"
                  className={`w-full pl-12 pr-4 py-3 bg-gray-700/50 border ${
                    errors.dealValue ? 'border-red-500' : 'border-gray-600'
                  } rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20`}
                />
              </div>
              {errors.dealValue && (
                <p className="text-red-400 text-xs mt-1">{errors.dealValue}</p>
              )}
              {formData.dealValue > 0 && (
                <p className="text-green-400 text-xs mt-1">
                  Deal Value: {formatCurrency(formData.dealValue)}
                </p>
              )}
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Stage <span className="text-red-400">*</span>
              </label>
              <select
                value={formData.stage}
                onChange={(e) => {
                  setFormData({ ...formData, stage: e.target.value });
                  if (errors.stage) setErrors({ ...errors, stage: undefined });
                }}
                className={`w-full px-4 py-3 bg-gray-700/50 border ${
                  errors.stage ? 'border-red-500' : 'border-gray-600'
                } rounded-xl text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20`}
              >
                {STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
              {errors.stage && (
                <p className="text-red-400 text-xs mt-1">{errors.stage}</p>
              )}
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Close Date <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input
                  type="date"
                  value={formData.closeDate}
                  min={getTodayDate()}
                  onChange={(e) => {
                    setFormData({ ...formData, closeDate: e.target.value });
                    if (errors.closeDate) setErrors({ ...errors, closeDate: undefined });
                  }}
                  className={`w-full pl-12 pr-4 py-3 bg-gray-700/50 border ${
                    errors.closeDate ? 'border-red-500' : 'border-gray-600'
                  } rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20`}
                />
              </div>
              {errors.closeDate && (
                <p className="text-red-400 text-xs mt-1">{errors.closeDate}</p>
              )}
            </div>

            <div className="p-4 bg-gray-700/30 rounded-xl">
              <h4 className="text-white font-medium text-sm mb-2">Deal Summary</h4>
              <div className="space-y-1 text-sm">
                <p className="text-gray-300">
                  <span className="text-gray-400">Name:</span>{' '}
                  {formData.dealName || <span className="text-gray-500">Not set</span>}
                </p>
                <p className="text-gray-300">
                  <span className="text-gray-400">Value:</span>{' '}
                  {formData.dealValue > 0 ? (
                    <span className="text-green-400 font-medium">{formatCurrency(formData.dealValue)}</span>
                  ) : (
                    <span className="text-gray-500">Not set</span>
                  )}
                </p>
                <p className="text-gray-300">
                  <span className="text-gray-400">Stage:</span> {formData.stage}
                </p>
                <p className="text-gray-300">
                  <span className="text-gray-400">Close Date:</span>{' '}
                  {formData.closeDate ? (
                    new Date(formData.closeDate).toLocaleDateString('en-US', {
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
                className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all duration-300 shadow-lg"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-medium">Adding Deal...</span>
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-5 h-5" />
                    <span className="font-medium">Add Deal</span>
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
            <h4 className="text-xl font-bold text-white mb-2">Deal Added!</h4>
            <p className="text-gray-400 text-sm">
              {formData.dealName} has been added to your pipeline
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};
