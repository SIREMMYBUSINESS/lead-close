import React from 'react';
import { NegotiationStrategiesModal } from './NegotiationStrategiesModal';

export const AIStrategiesDemo: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0C0F14] via-[#1A1F28] to-[#0C0F14] p-8">
      {/* Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#4A9EFF]/10 rounded-full blur-3xl opacity-20" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#A855F7]/10 rounded-full blur-3xl opacity-20" />
      </div>

      {/* Content */}
      <div className="relative max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 bg-[#4A9EFF]/10 border border-[#4A9EFF]/20 rounded-full px-4 py-2 mb-6">
            <div className="w-2 h-2 rounded-full bg-[#4A9EFF] animate-pulse" />
            <span className="text-sm font-semibold text-[#4A9EFF]">AI-Powered Negotiation</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold text-white">
            Negotiation Strategies
          </h1>

          <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Leverage AI-driven negotiation strategies to maximize deal value, create urgency,
            and reinforce value propositions. Each strategy is backed by market data and proven tactics.
          </p>
        </div>

        {/* Features Grid - Above Strategies */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
          {[
            {
              title: 'Real-Time Analysis',
              description: 'AI analyzes market data and prospect behavior in real-time',
            },
            {
              title: 'Confidence Scoring',
              description: 'Each strategy includes an AI confidence score based on historical data',
            },
            {
              title: 'One-Click Activation',
              description: 'Apply strategies instantly to ongoing negotiations',
            },
          ].map((feature, idx) => (
            <div
              key={idx}
              className="bg-white/5 border border-white/10 rounded-lg p-4 hover:border-[#4A9EFF]/50 transition-colors duration-300"
            >
              <h2 className="font-semibold text-white mb-2">{feature.title}</h2>
              <p className="text-sm text-gray-400">{feature.description}</p>
            </div>
          ))}
        </div>

        {/* Strategies Component */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-sm">
          <NegotiationStrategiesModal />
        </div>

        {/* Footer Info */}
        <div className="mt-12 text-center text-sm text-gray-400">
          <p>
            All strategies are backed by NVIDIA AI models and proven negotiation frameworks.
            Results may vary based on industry, deal complexity, and prospect engagement level.
          </p>
        </div>

        {/* Accessibility Info */}
        <div className="mt-8 bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-blue-300 mb-2">Accessibility Features</h3>
          <ul className="text-xs text-blue-200 space-y-1">
            <li>✓ Keyboard navigation: Tab through strategies, Enter to select</li>
            <li>✓ Screen reader support with proper ARIA labels</li>
            <li>✓ Focus trapping within modals</li>
            <li>✓ Escape key to close modals</li>
            <li>✓ Responsive design (mobile, tablet, desktop)</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
