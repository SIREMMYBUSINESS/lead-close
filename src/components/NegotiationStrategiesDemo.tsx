import React from 'react';
import { NegotiationStrategies } from './NegotiationStrategies';

/**
 * NegotiationStrategiesDemo - Example usage of the AI Negotiation Strategies component
 *
 * This demonstrates a complete implementation with:
 * - Three strategy cards with different confidence levels
 * - Individual button labels (Apply Strategy, Enable, Activate)
 * - Loading states during strategy activation
 * - Success messages after activation
 * - Disabled state for all buttons while one is processing
 * - Console logging for debugging
 *
 * Features:
 * ✅ Responsive grid layout (1 column mobile, 2 tablet, 3 desktop)
 * ✅ Gradient confidence bars with dynamic colors
 * ✅ Loading spinner on button click
 * ✅ Prevent duplicate clicks while processing
 * ✅ Success toast notification
 * ✅ Hover effects and smooth animations
 * ✅ TypeScript type safety
 */

export const NegotiationStrategiesDemo: React.FC = () => {
  const handleStrategyActivate = async (strategyId: string) => {
    console.log(`Activating strategy: ${strategyId}`);

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(`Strategy ${strategyId} activated successfully!`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">AI Negotiation System</h1>
          <p className="text-gray-400">
            Click any strategy button to activate AI-powered negotiation assistance
          </p>
        </div>

        <NegotiationStrategies onStrategyActivate={handleStrategyActivate} />

        <div className="mt-12 bg-gray-800/50 border border-gray-700 rounded-2xl p-6">
          <h2 className="text-2xl font-bold text-white mb-4">Component Features</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold text-purple-400 mb-3">Strategy Cards</h3>
              <ul className="space-y-2 text-gray-300 text-sm">
                <li>✓ Strategy name and description</li>
                <li>✓ Dynamic confidence score (0-100%)</li>
                <li>✓ Gradient progress bar with color coding</li>
                <li>✓ Custom button labels per strategy</li>
                <li>✓ Hover effects and animations</li>
                <li>✓ Card elevation on hover</li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-blue-400 mb-3">Interactions</h3>
              <ul className="space-y-2 text-gray-300 text-sm">
                <li>✓ Loading spinner during activation</li>
                <li>✓ Disabled state prevents duplicate clicks</li>
                <li>✓ All buttons disabled while one is processing</li>
                <li>✓ Success notification after activation</li>
                <li>✓ Console logging for debugging</li>
                <li>✓ Async callback support</li>
              </ul>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-700">
            <h3 className="text-lg font-semibold text-green-400 mb-3">Confidence Color Coding</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="bg-gradient-to-r from-blue-500/10 via-green-500/10 to-green-400/10 border border-green-500/30 rounded-lg p-3">
                <p className="text-green-400 font-semibold mb-1">85-100%</p>
                <p className="text-gray-300">High confidence (Blue → Green)</p>
              </div>
              <div className="bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-green-500/10 border border-purple-500/30 rounded-lg p-3">
                <p className="text-purple-400 font-semibold mb-1">70-84%</p>
                <p className="text-gray-300">Medium confidence (Blue → Purple → Green)</p>
              </div>
              <div className="bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 border border-pink-500/30 rounded-lg p-3">
                <p className="text-pink-400 font-semibold mb-1">0-69%</p>
                <p className="text-gray-300">Lower confidence (Blue → Purple → Pink)</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 bg-purple-600/10 border border-purple-500/30 rounded-xl p-4">
          <p className="text-sm text-gray-300">
            <strong className="text-purple-400">💡 Try it:</strong> Click any strategy button above.
            Watch the loading spinner, see the success message, and check the browser console for logs.
          </p>
        </div>

        <div className="mt-6 bg-gray-800/30 border border-gray-700 rounded-xl p-6">
          <h3 className="text-xl font-bold text-white mb-4">Usage Example</h3>
          <pre className="bg-gray-900 border border-gray-700 rounded-lg p-4 overflow-x-auto">
            <code className="text-sm text-gray-300">
{`import { NegotiationStrategies } from './components/NegotiationStrategies';

function MyComponent() {
  const handleStrategyActivate = async (strategyId: string) => {
    console.log('Activating:', strategyId);

    // Add your API call here
    await fetch('/api/strategies/activate', {
      method: 'POST',
      body: JSON.stringify({ strategyId })
    });
  };

  return (
    <NegotiationStrategies
      onStrategyActivate={handleStrategyActivate}
    />
  );
}`}
            </code>
          </pre>
        </div>

        <div className="mt-6 bg-gray-800/30 border border-gray-700 rounded-xl p-6">
          <h3 className="text-xl font-bold text-white mb-4">Custom Strategies</h3>
          <pre className="bg-gray-900 border border-gray-700 rounded-lg p-4 overflow-x-auto">
            <code className="text-sm text-gray-300">
{`const customStrategies = [
  {
    id: 'discount-strategy',
    name: 'Discount Strategy',
    description: 'Apply volume-based discounts',
    confidence: 95,
    buttonLabel: 'Apply Discount'
  },
  // ... more strategies
];

<NegotiationStrategies
  strategies={customStrategies}
  onStrategyActivate={handleActivate}
/>`}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
};

export default NegotiationStrategiesDemo;
