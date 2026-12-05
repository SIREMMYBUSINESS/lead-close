import React from 'react';
import { DealDetails } from './DealDetails';

/**
 * DealDetailsDemo - Example usage of the Deal Details modal system
 *
 * This demonstrates a complete implementation of:
 * - Deal Details panel with company info and negotiation points
 * - Message modal with pre-filled contact information
 * - Proposal modal with deal summary and confirmation
 *
 * Features:
 * ✅ Fully accessible modals (ARIA attributes, focus trapping)
 * ✅ ESC key to close, click outside to close
 * ✅ Smooth animations (fade-in/slide-up)
 * ✅ Responsive design (mobile, tablet, desktop)
 * ✅ TypeScript interfaces for type safety
 * ✅ Form validation and submission handling
 * ✅ Loading states and error handling
 */

export const DealDetailsDemo: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Deal Management System</h1>
          <p className="text-gray-400">
            Click "Message" or "Proposal" buttons to see the modal system in action
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Example 1: Default deal */}
          <DealDetails />

          {/* Example 2: High-value enterprise deal */}
          <DealDetails
            company="Global Enterprises Ltd."
            contact="Michael Chen"
            dealValue={750000}
            probability={92}
            negotiationPoints={[
              { name: 'Pricing', status: 'agreed' },
              { name: 'Contract Terms', status: 'agreed' },
              { name: 'Implementation Timeline', status: 'agreed' },
              { name: 'Support Package', status: 'negotiating' }
            ]}
          />

          {/* Example 3: Early-stage deal */}
          <DealDetails
            company="StartupXYZ"
            contact="Emily Rodriguez"
            dealValue={125000}
            probability={45}
            negotiationPoints={[
              { name: 'Budget Approval', status: 'pending' },
              { name: 'Scope Definition', status: 'negotiating' },
              { name: 'Timeline', status: 'pending' }
            ]}
          />

          {/* Example 4: Complex negotiation */}
          <DealDetails
            company="MegaCorp International"
            contact="David Thompson"
            dealValue={1250000}
            probability={78}
            negotiationPoints={[
              { name: 'Master Service Agreement', status: 'agreed' },
              { name: 'Data Security Terms', status: 'negotiating' },
              { name: 'SLA Requirements', status: 'negotiating' },
              { name: 'Payment Terms', status: 'agreed' },
              { name: 'Integration Support', status: 'pending' }
            ]}
          />

          {/* Example 5: Nearly closed deal */}
          <DealDetails
            company="TechVentures Inc."
            contact="Lisa Anderson"
            dealValue={450000}
            probability={95}
            negotiationPoints={[
              { name: 'Final Pricing', status: 'agreed' },
              { name: 'Contract Review', status: 'agreed' },
              { name: 'Implementation Plan', status: 'agreed' },
              { name: 'Training Schedule', status: 'negotiating' }
            ]}
          />

          {/* Example 6: Challenging deal */}
          <DealDetails
            company="Industry Leaders Co."
            contact="Robert Martinez"
            dealValue={325000}
            probability={60}
            negotiationPoints={[
              { name: 'Competitive Pricing', status: 'negotiating' },
              { name: 'Feature Requirements', status: 'negotiating' },
              { name: 'Delivery Timeline', status: 'pending' },
              { name: 'Support Terms', status: 'pending' }
            ]}
          />
        </div>

        <div className="mt-12 bg-gray-800/50 border border-gray-700 rounded-2xl p-6">
          <h2 className="text-2xl font-bold text-white mb-4">Component Features</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold text-green-400 mb-2">Message Modal</h3>
              <ul className="space-y-2 text-gray-300 text-sm">
                <li>✓ Pre-filled recipient from deal contact</li>
                <li>✓ Auto-generated subject line</li>
                <li>✓ Rich text message area</li>
                <li>✓ Form validation</li>
                <li>✓ Loading states during send</li>
                <li>✓ Deal context displayed at top</li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-blue-400 mb-2">Proposal Modal</h3>
              <ul className="space-y-2 text-gray-300 text-sm">
                <li>✓ Complete deal summary with formatted values</li>
                <li>✓ Negotiation points with status badges</li>
                <li>✓ Completion rate calculation</li>
                <li>✓ Warning for incomplete negotiations</li>
                <li>✓ Confirmation before sending</li>
                <li>✓ Loading states during send</li>
              </ul>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-700">
            <h3 className="text-lg font-semibold text-purple-400 mb-2">Accessibility Features</h3>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-4 text-gray-300 text-sm">
              <li>✓ ARIA attributes (role, aria-modal, aria-labelledby)</li>
              <li>✓ Focus trapping inside modals</li>
              <li>✓ Tab key navigation support</li>
              <li>✓ ESC key to close modals</li>
              <li>✓ Click outside to close</li>
              <li>✓ Focus restoration after close</li>
              <li>✓ Keyboard-friendly form inputs</li>
              <li>✓ Screen reader compatible</li>
              <li>✓ Semantic HTML structure</li>
            </ul>
          </div>
        </div>

        <div className="mt-6 bg-blue-600/10 border border-blue-500/30 rounded-xl p-4">
          <p className="text-sm text-gray-300">
            <strong className="text-blue-400">💡 Try it:</strong> Click any "Message" or "Proposal" button above.
            Check the browser console to see the logged form data when you submit.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DealDetailsDemo;
