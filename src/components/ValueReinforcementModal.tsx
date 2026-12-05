import React, { useState } from 'react';
import { X, Award, BarChart3, Target, TrendingUp, Check } from 'lucide-react';

interface ValueReinforcementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onActivate: (data: ValueReinforcementData) => void;
  dealData?: {
    company?: string;
    industry?: string;
    value?: number;
  };
}

export interface ValueReinforcementData {
  roiPercentage: number;
  paybackMonths: number;
  annualSavings: number;
  productivityGain: number;
  caseStudy: string;
  valueProposition: string;
}

export const ValueReinforcementModal: React.FC<ValueReinforcementModalProps> = ({
  isOpen,
  onClose,
  onActivate,
  dealData
}) => {
  const calculatedROI = dealData?.value ? Math.round((dealData.value * 2.5 - dealData.value) / dealData.value * 100) : 250;
  const calculatedSavings = dealData?.value ? Math.round(dealData.value * 2.5) : 125000;

  const [formData, setFormData] = useState<ValueReinforcementData>({
    roiPercentage: calculatedROI,
    paybackMonths: 8,
    annualSavings: calculatedSavings,
    productivityGain: 40,
    caseStudy: 'similar-company',
    valueProposition: 'Our solution delivers measurable ROI through automation, efficiency gains, and cost reduction.'
  });

  const [activated, setActivated] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActivated(true);
    setTimeout(() => {
      onActivate(formData);
      onClose();
      setActivated(false);
    }, 1000);
  };

  const handleClose = () => {
    setActivated(false);
    onClose();
  };

  const caseStudies = [
    { value: 'similar-company', label: 'Similar Company Success Story', roi: '250%' },
    { value: 'industry-leader', label: 'Industry Leader Case', roi: '180%' },
    { value: 'enterprise', label: 'Enterprise Implementation', roi: '320%' },
    { value: 'custom', label: 'Custom Case Study', roi: 'Custom' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gray-800 border-b border-gray-700 p-4 sm:p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-600/20 rounded-lg">
                <Award className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-white">Value Reinforcement</h2>
                <p className="text-xs sm:text-sm text-gray-400">ROI and business value strategy</p>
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
          <div className="bg-gradient-to-r from-blue-600/10 to-purple-600/10 border border-blue-600/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-start space-x-2 sm:space-x-3">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm">
                <p className="font-medium text-blue-300 mb-1">AI Value Analysis</p>
                <p className="text-blue-400">
                  Based on {dealData?.company || 'similar companies'} data, your solution
                  typically delivers {calculatedROI}% ROI with ${calculatedSavings.toLocaleString()}
                  in annual value.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-green-600/10 to-green-500/5 border border-green-600/30 rounded-lg p-3 sm:p-4">
              <div className="flex items-center space-x-2 mb-1">
                <BarChart3 className="w-4 h-4 text-green-400" />
                <span className="text-xs text-gray-400">Expected ROI</span>
              </div>
              <div className="flex items-baseline space-x-1">
                <input
                  type="number"
                  value={formData.roiPercentage}
                  onChange={(e) => setFormData({ ...formData, roiPercentage: Number(e.target.value) })}
                  className="w-16 bg-transparent text-2xl font-bold text-green-400 focus:outline-none"
                  min="0"
                />
                <span className="text-xl text-green-400">%</span>
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-600/10 to-blue-500/5 border border-blue-600/30 rounded-lg p-3 sm:p-4">
              <div className="flex items-center space-x-2 mb-1">
                <Target className="w-4 h-4 text-blue-400" />
                <span className="text-xs text-gray-400">Payback Period</span>
              </div>
              <div className="flex items-baseline space-x-1">
                <input
                  type="number"
                  value={formData.paybackMonths}
                  onChange={(e) => setFormData({ ...formData, paybackMonths: Number(e.target.value) })}
                  className="w-12 bg-transparent text-2xl font-bold text-blue-400 focus:outline-none"
                  min="1"
                />
                <span className="text-sm text-blue-400">months</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Annual Savings ($)
              </label>
              <input
                type="number"
                value={formData.annualSavings}
                onChange={(e) => setFormData({ ...formData, annualSavings: Number(e.target.value) })}
                className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Productivity Gain (%)
              </label>
              <input
                type="number"
                value={formData.productivityGain}
                onChange={(e) => setFormData({ ...formData, productivityGain: Number(e.target.value) })}
                min="0"
                max="100"
                className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Case Study Reference
            </label>
            <div className="grid grid-cols-1 gap-2">
              {caseStudies.map((study) => (
                <button
                  key={study.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, caseStudy: study.value })}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-all text-left ${
                    formData.caseStudy === study.value
                      ? 'bg-blue-600/20 border-blue-500 text-white'
                      : 'bg-gray-700/50 border-gray-600 text-gray-300 hover:border-gray-500'
                  }`}
                >
                  <span className="text-sm font-medium">{study.label}</span>
                  <span className="text-xs text-green-400 font-semibold">{study.roi} ROI</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Value Proposition
            </label>
            <textarea
              value={formData.valueProposition}
              onChange={(e) => setFormData({ ...formData, valueProposition: e.target.value })}
              rows={3}
              className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-sm sm:text-base"
              placeholder="Explain the business value and benefits..."
              required
            />
          </div>

          <div className="bg-gradient-to-r from-gray-700 to-gray-800 rounded-lg p-4 space-y-2">
            <p className="text-white font-medium text-sm">Value Summary:</p>
            <ul className="space-y-1 text-xs sm:text-sm text-gray-300">
              <li>• <strong className="text-green-400">{formData.roiPercentage}%</strong> return on investment</li>
              <li>• <strong className="text-blue-400">${formData.annualSavings.toLocaleString()}</strong> in annual savings</li>
              <li>• <strong className="text-purple-400">{formData.productivityGain}%</strong> productivity improvement</li>
              <li>• Payback in <strong className="text-orange-400">{formData.paybackMonths} months</strong></li>
            </ul>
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
              disabled={activated}
              className="flex-1 flex items-center justify-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
            >
              {activated ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Activated!</span>
                </>
              ) : (
                <>
                  <Award className="w-4 h-4" />
                  <span>Activate Strategy</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
