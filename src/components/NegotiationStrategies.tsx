import React, { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { PriceOptimizationModal, PriceOptimizationData } from './PriceOptimizationModal';
import { UrgencyCreationModal, UrgencyCreationData } from './UrgencyCreationModal';
import { ValueReinforcementModal, ValueReinforcementData } from './ValueReinforcementModal';

interface Strategy {
  id: string;
  name: string;
  description: string;
  confidence: number;
  buttonLabel: string;
}

interface NegotiationStrategiesProps {
  onStrategyActivate?: (strategyId: string) => void | Promise<void>;
  strategies?: Strategy[];
}

const defaultStrategies: Strategy[] = [
  {
    id: 'price-optimization',
    name: 'Price Optimization',
    description: 'AI suggests optimal pricing based on company size, industry, and historical data',
    confidence: 89,
    buttonLabel: 'Apply Strategy'
  },
  {
    id: 'urgency-creation',
    name: 'Urgency Creation',
    description: 'Create time-sensitive offers based on budget cycles and decision patterns',
    confidence: 76,
    buttonLabel: 'Enable'
  },
  {
    id: 'value-reinforcement',
    name: 'Value Reinforcement',
    description: "Highlight ROI and business value based on client's specific use case",
    confidence: 92,
    buttonLabel: 'Activate'
  }
];

const getConfidenceColor = (confidence: number): string => {
  if (confidence >= 85) return 'from-blue-500 via-green-500 to-green-400';
  if (confidence >= 70) return 'from-blue-500 via-purple-500 to-green-500';
  return 'from-blue-500 via-purple-500 to-pink-500';
};

const getConfidenceBackground = (confidence: number): string => {
  if (confidence >= 85) return 'bg-gradient-to-r from-blue-500/20 via-green-500/20 to-green-400/20';
  if (confidence >= 70) return 'bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-green-500/20';
  return 'bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20';
};

export const NegotiationStrategies: React.FC<NegotiationStrategiesProps> = ({
  onStrategyActivate,
  strategies = defaultStrategies
}) => {
  const [loadingStrategy, setLoadingStrategy] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [showPriceModal, setShowPriceModal] = useState(false);
  const [showUrgencyModal, setShowUrgencyModal] = useState(false);
  const [showValueModal, setShowValueModal] = useState(false);

  const handleStrategyClick = async (strategyId: string, strategyName: string) => {
    if (strategyId === 'price-optimization') {
      setShowPriceModal(true);
    } else if (strategyId === 'urgency-creation') {
      setShowUrgencyModal(true);
    } else if (strategyId === 'value-reinforcement') {
      setShowValueModal(true);
    }
  };

  const handlePriceOptimization = async (data: PriceOptimizationData) => {
    setLoadingStrategy('price-optimization');
    setSuccessMessage(null);

    try {
      if (onStrategyActivate) {
        await onStrategyActivate('price-optimization');
      }
      console.log('Price optimization applied:', data);
      setSuccessMessage('Price Optimization strategy applied successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error('Error applying price optimization:', error);
    } finally {
      setLoadingStrategy(null);
    }
  };

  const handleUrgencyCreation = async (data: UrgencyCreationData) => {
    setLoadingStrategy('urgency-creation');
    setSuccessMessage(null);

    try {
      if (onStrategyActivate) {
        await onStrategyActivate('urgency-creation');
      }
      console.log('Urgency creation enabled:', data);
      setSuccessMessage('Urgency Creation strategy enabled successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error('Error enabling urgency creation:', error);
    } finally {
      setLoadingStrategy(null);
    }
  };

  const handleValueReinforcement = async (data: ValueReinforcementData) => {
    setLoadingStrategy('value-reinforcement');
    setSuccessMessage(null);

    try {
      if (onStrategyActivate) {
        await onStrategyActivate('value-reinforcement');
      }
      console.log('Value reinforcement activated:', data);
      setSuccessMessage('Value Reinforcement strategy activated successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error('Error activating value reinforcement:', error);
    } finally {
      setLoadingStrategy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <div className="p-2 bg-purple-600/20 rounded-lg">
          <Sparkles className="w-6 h-6 text-purple-400" />
        </div>
        <h2 className="text-2xl font-bold text-white">AI Negotiation Strategies</h2>
      </div>

      {successMessage && (
        <div className="bg-green-600/20 border border-green-500/30 rounded-xl p-4 animate-fadeIn">
          <p className="text-green-400 font-medium">{successMessage}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {strategies.map((strategy) => {
          const isLoading = loadingStrategy === strategy.id;
          const isAnyLoading = loadingStrategy !== null;

          return (
            <div
              key={strategy.id}
              className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-6 border border-gray-700 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-[1.02]"
            >
              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-bold text-white mb-2">{strategy.name}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">
                    {strategy.description}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm font-medium">Confidence</span>
                    <span className="text-white text-lg font-bold">{strategy.confidence}%</span>
                  </div>

                  <div className="relative h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${getConfidenceColor(
                        strategy.confidence
                      )}`}
                      style={{ width: `${strategy.confidence}%` }}
                    >
                      <div className="absolute inset-0 bg-white/20 animate-pulse" />
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleStrategyClick(strategy.id, strategy.name)}
                  disabled={isAnyLoading}
                  className={`w-full py-3 px-4 rounded-xl font-semibold text-white transition-all duration-200 flex items-center justify-center space-x-2 ${
                    isLoading
                      ? 'bg-purple-700 cursor-wait'
                      : isAnyLoading
                      ? 'bg-gray-700 cursor-not-allowed opacity-50'
                      : 'bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-700 hover:to-purple-600 shadow-lg shadow-purple-600/30 hover:shadow-purple-600/50 active:scale-95'
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <span>{strategy.buttonLabel}</span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <PriceOptimizationModal
        isOpen={showPriceModal}
        onClose={() => setShowPriceModal(false)}
        onApply={handlePriceOptimization}
        dealData={{
          company: 'Sample Corp',
          currentPrice: 55000,
          industry: 'Technology'
        }}
      />

      <UrgencyCreationModal
        isOpen={showUrgencyModal}
        onClose={() => setShowUrgencyModal(false)}
        onEnable={handleUrgencyCreation}
        dealData={{
          company: 'Sample Corp',
          stage: 'negotiation'
        }}
      />

      <ValueReinforcementModal
        isOpen={showValueModal}
        onClose={() => setShowValueModal(false)}
        onActivate={handleValueReinforcement}
        dealData={{
          company: 'Sample Corp',
          industry: 'Technology',
          value: 50000
        }}
      />
    </div>
  );
};

export default NegotiationStrategies;
