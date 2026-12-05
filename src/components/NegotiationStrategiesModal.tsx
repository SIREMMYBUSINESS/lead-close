import React, { useState } from 'react';
import { Zap, Clock, TrendingUp } from 'lucide-react';
import { StrategyModal, Strategy } from './StrategyModal';

interface StrategyCard {
  id: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  confidence: number;
  actionText: string;
  icon: React.ReactNode;
}

export const NegotiationStrategiesModal: React.FC = () => {
  const [selectedStrategy, setSelectedStrategy] = useState<Strategy | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const strategies: StrategyCard[] = [
    {
      id: 'price-optimization',
      name: 'Price Optimization',
      shortDescription: 'AI suggests optimal pricing based on client, industry, and market data',
      fullDescription:
        'Our AI analyzes market trends, competitor pricing, client budget cycles, and historical deal data to recommend the optimal price point. This strategy maximizes revenue while maintaining deal closure probability. The system learns from each negotiation to continuously improve recommendations.',
      confidence: 89,
      actionText: 'Apply Strategy',
      icon: <TrendingUp size={24} />,
    },
    {
      id: 'urgency-creation',
      name: 'Urgency Creation',
      shortDescription: 'Create time-sensitive offers based on budget cycles and decision patterns',
      fullDescription:
        'Generate compelling time-limited offers synchronized with prospect budget cycles and decision-making patterns. The AI identifies optimal windows for urgency tactics based on seasonal trends, fiscal calendars, and individual prospect behavior to maximize conversion rates.',
      confidence: 76,
      actionText: 'Enable Strategy',
      icon: <Clock size={24} />,
    },
    {
      id: 'value-reinforcement',
      name: 'Value Reinforcement',
      shortDescription: 'Highlight ROI and business value specific to each prospect',
      fullDescription:
        'Automatically craft value propositions emphasizing measurable ROI and business outcomes tailored to each prospect\'s industry and use case. The AI reinforces key value points during negotiations, addressing specific pain points and quantifying business impact.',
      confidence: 92,
      actionText: 'Activate',
      icon: <Zap size={24} />,
    },
  ];

  const handleOpenModal = (strategy: StrategyCard) => {
    setSelectedStrategy({
      id: strategy.id,
      name: strategy.name,
      description: strategy.fullDescription,
      confidence: strategy.confidence,
      actionText: strategy.actionText,
      icon: strategy.icon,
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setTimeout(() => setSelectedStrategy(null), 300);
  };

  const handleConfirmStrategy = async (strategyId: string) => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Here you would integrate with your backend
      console.log(`Strategy applied: ${strategyId}`);

      handleCloseModal();
    } catch (error) {
      console.error('Error applying strategy:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full">
      {/* Strategies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {strategies.map(strategy => (
          <button
            key={strategy.id}
            onClick={() => handleOpenModal(strategy)}
            className="group relative bg-gradient-to-br from-[#1A1F28] to-[#0C0F14] border border-white/10 rounded-xl p-6 transition-all duration-300 hover:border-[#4A9EFF]/50 hover:shadow-lg hover:shadow-[#4A9EFF]/10 focus:outline-none focus:ring-2 focus:ring-[#4A9EFF] text-left"
          >
            {/* Background Gradient on Hover */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#4A9EFF]/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            {/* Content */}
            <div className="relative space-y-4">
              {/* Icon */}
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#4A9EFF] to-[#6BB6FF] flex items-center justify-center text-white transform group-hover:scale-110 transition-transform duration-300">
                {strategy.icon}
              </div>

              {/* Title */}
              <h4 className="text-xl font-bold text-white group-hover:text-[#4A9EFF] transition-colors duration-300">
                {strategy.name}
              </h4>

              {/* Description */}
              <p className="text-gray-400 text-sm leading-relaxed">
                {strategy.shortDescription}
              </p>

              {/* Confidence Badge */}
              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">
                  Confidence
                </span>
                <span className="text-lg font-bold text-[#4A9EFF]">
                  {strategy.confidence}%
                </span>
              </div>

              {/* Mini Progress Bar */}
              <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#4A9EFF] to-[#6BB6FF] transition-all duration-700"
                  style={{ width: `${strategy.confidence}%` }}
                />
              </div>

              {/* Hover Indicator */}
              <div className="text-xs text-[#4A9EFF] font-semibold opacity-0 group-hover:opacity-100 transition-opacity duration-300 pt-2">
                Click to configure →
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Strategy Modal */}
      <StrategyModal
        isOpen={isModalOpen}
        strategy={selectedStrategy}
        onClose={handleCloseModal}
        onConfirm={handleConfirmStrategy}
        isLoading={isLoading}
      />
    </div>
  );
};
