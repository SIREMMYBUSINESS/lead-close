import React, { useState } from 'react';
import { X, DollarSign, TrendingUp, Building, Calendar, Check } from 'lucide-react';

interface PriceOptimizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (data: PriceOptimizationData) => void;
  dealData?: {
    company?: string;
    currentPrice?: number;
    industry?: string;
  };
}

export interface PriceOptimizationData {
  targetPrice: number;
  discountPercentage: number;
  paymentTerms: string;
  validUntil: string;
  justification: string;
}

export const PriceOptimizationModal: React.FC<PriceOptimizationModalProps> = ({
  isOpen,
  onClose,
  onApply,
  dealData
}) => {
  const suggestedPrice = dealData?.currentPrice ? Math.round(dealData.currentPrice * 0.92) : 50000;
  const suggestedDiscount = dealData?.currentPrice
    ? Math.round(((dealData.currentPrice - suggestedPrice) / dealData.currentPrice) * 100)
    : 8;

  const [formData, setFormData] = useState<PriceOptimizationData>({
    targetPrice: suggestedPrice,
    discountPercentage: suggestedDiscount,
    paymentTerms: 'annual',
    validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    justification: 'AI-optimized pricing based on company size, industry benchmarks, and historical conversion data.'
  });

  const [applied, setApplied] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setApplied(true);
    setTimeout(() => {
      onApply(formData);
      onClose();
      setApplied(false);
    }, 1000);
  };

  const handleClose = () => {
    setApplied(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gray-800 border-b border-gray-700 p-4 sm:p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-600/20 rounded-lg">
                <DollarSign className="w-5 h-5 sm:w-6 sm:h-6 text-green-400" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-white">Price Optimization</h2>
                <p className="text-xs sm:text-sm text-gray-400">AI-powered pricing strategy</p>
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
          <div className="bg-gradient-to-r from-green-600/10 to-blue-600/10 border border-green-600/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-start space-x-2 sm:space-x-3">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-green-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm">
                <p className="font-medium text-green-300 mb-1">AI Recommendation</p>
                <p className="text-green-400">
                  Based on {dealData?.industry || 'industry'} benchmarks and company size,
                  we recommend a ${suggestedPrice.toLocaleString()} pricing with {suggestedDiscount}% strategic discount.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Target Price ($)
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="number"
                  value={formData.targetPrice}
                  onChange={(e) => setFormData({ ...formData, targetPrice: Number(e.target.value) })}
                  className="w-full pl-10 pr-3 sm:pr-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-green-500 text-sm sm:text-base"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Discount (%)
              </label>
              <input
                type="number"
                value={formData.discountPercentage}
                onChange={(e) => setFormData({ ...formData, discountPercentage: Number(e.target.value) })}
                min="0"
                max="50"
                className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-green-500 text-sm sm:text-base"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Payment Terms
              </label>
              <select
                value={formData.paymentTerms}
                onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-green-500 text-sm sm:text-base"
              >
                <option value="annual">Annual Payment</option>
                <option value="quarterly">Quarterly Payment</option>
                <option value="monthly">Monthly Payment</option>
                <option value="upfront">Upfront Payment</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Offer Valid Until
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="date"
                  value={formData.validUntil}
                  onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                  className="w-full pl-10 pr-3 sm:pr-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-green-500 text-sm sm:text-base"
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Justification
            </label>
            <textarea
              value={formData.justification}
              onChange={(e) => setFormData({ ...formData, justification: e.target.value })}
              rows={3}
              className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 resize-none text-sm sm:text-base"
              placeholder="Explain why this pricing is optimal..."
            />
          </div>

          {dealData?.company && (
            <div className="bg-gray-700/50 rounded-lg p-3 sm:p-4">
              <div className="flex items-center space-x-2 text-gray-300 text-xs sm:text-sm">
                <Building className="w-4 h-4" />
                <span>Optimizing for: <strong className="text-white">{dealData.company}</strong></span>
              </div>
            </div>
          )}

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
              disabled={applied}
              className="flex-1 flex items-center justify-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
            >
              {applied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Applied!</span>
                </>
              ) : (
                <>
                  <DollarSign className="w-4 h-4" />
                  <span>Apply Strategy</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
