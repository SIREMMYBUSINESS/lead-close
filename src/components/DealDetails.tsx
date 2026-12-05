import React, { useState } from 'react';
import { MessageSquare, FileText } from 'lucide-react';
import { MessageModal, MessageData } from './MessageModal';
import { ProposalModal } from './ProposalModal';

interface NegotiationPoint {
  name: string;
  status: 'negotiating' | 'agreed' | 'pending';
}

interface DealDetailsProps {
  company?: string;
  contact?: string;
  dealValue?: number;
  probability?: number;
  negotiationPoints?: NegotiationPoint[];
}

const statusConfig = {
  negotiating: {
    label: 'negotiating',
    color: 'text-orange-400 bg-orange-600/20'
  },
  agreed: {
    label: 'agreed',
    color: 'text-green-400 bg-green-600/20'
  },
  pending: {
    label: 'pending',
    color: 'text-gray-400 bg-gray-600/20'
  }
};

export const DealDetails: React.FC<DealDetailsProps> = ({
  company = 'TechCorp Inc.',
  contact = 'Sarah Johnson',
  dealValue = 250000,
  probability = 85,
  negotiationPoints = [
    { name: 'Price', status: 'negotiating' },
    { name: 'Terms', status: 'agreed' },
    { name: 'Implementation', status: 'pending' }
  ]
}) => {
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showProposalModal, setShowProposalModal] = useState(false);

  const dealInfo = {
    company,
    contact,
    dealValue,
    probability,
    negotiationPoints
  };

  const handleSendMessage = (data: MessageData) => {
    console.log('Message sent successfully:', data);
  };

  const handleSendProposal = (dealInfo: any) => {
    console.log('Proposal sent successfully:', dealInfo);
  };

  return (
    <>
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-6 border border-gray-700 shadow-xl max-w-sm">
        <h2 className="text-2xl font-bold text-white mb-6">Deal Details</h2>

        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-bold text-white mb-1">{company}</h3>
            <p className="text-gray-400">{contact}</p>
          </div>

          <div>
            <p className="text-sm text-gray-400 mb-1">Deal Value</p>
            <p className="text-2xl font-bold text-white">
              ${dealValue.toLocaleString()}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-400 mb-1">Probability</p>
            <p className="text-2xl font-bold text-green-400">{probability}%</p>
          </div>

          <div>
            <h4 className="text-lg font-semibold text-white mb-3">Negotiation Points</h4>
            <div className="space-y-3">
              {negotiationPoints.map((point, index) => {
                const config = statusConfig[point.status];
                return (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg border border-gray-600"
                  >
                    <span className="text-white font-medium">{point.name}</span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${config.color}`}
                    >
                      {config.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center space-x-3 pt-4">
            <button
              onClick={() => setShowMessageModal(true)}
              className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors font-medium shadow-lg shadow-blue-600/30"
            >
              <MessageSquare className="w-5 h-5" />
              <span>Message</span>
            </button>
            <button
              onClick={() => setShowProposalModal(true)}
              className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl transition-colors font-medium shadow-lg shadow-green-600/30"
            >
              <FileText className="w-5 h-5" />
              <span>Proposal</span>
            </button>
          </div>
        </div>
      </div>

      <MessageModal
        isOpen={showMessageModal}
        onClose={() => setShowMessageModal(false)}
        dealInfo={dealInfo}
        onSend={handleSendMessage}
      />

      <ProposalModal
        isOpen={showProposalModal}
        onClose={() => setShowProposalModal(false)}
        dealInfo={dealInfo}
        onSendProposal={handleSendProposal}
      />
    </>
  );
};
