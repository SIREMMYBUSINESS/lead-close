import React, { useState } from 'react';
import { Modal } from './Modal';
import { FileText, DollarSign, TrendingUp, CheckCircle, AlertCircle, Clock } from 'lucide-react';

interface NegotiationPoint {
  name: string;
  status: 'negotiating' | 'agreed' | 'pending';
}

interface DealInfo {
  company: string;
  contact: string;
  dealValue: number;
  probability: number;
  negotiationPoints: NegotiationPoint[];
}

interface ProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  dealInfo: DealInfo;
  onSendProposal?: (dealInfo: DealInfo) => void | Promise<void>;
}

const statusConfig = {
  negotiating: {
    label: 'Negotiating',
    color: 'text-orange-400 bg-orange-600/20 border-orange-500/30',
    icon: AlertCircle
  },
  agreed: {
    label: 'Agreed',
    color: 'text-green-400 bg-green-600/20 border-green-500/30',
    icon: CheckCircle
  },
  pending: {
    label: 'Pending',
    color: 'text-gray-400 bg-gray-600/20 border-gray-500/30',
    icon: Clock
  }
};

export const ProposalModal: React.FC<ProposalModalProps> = ({
  isOpen,
  onClose,
  dealInfo,
  onSendProposal
}) => {
  const [isSending, setIsSending] = useState(false);

  const handleSendProposal = async () => {
    console.log('Sending Proposal:', dealInfo);

    if (onSendProposal) {
      setIsSending(true);
      try {
        await onSendProposal(dealInfo);
        onClose();
      } catch (error) {
        console.error('Error sending proposal:', error);
      } finally {
        setIsSending(false);
      }
    } else {
      onClose();
    }
  };

  const agreedPoints = dealInfo.negotiationPoints.filter(p => p.status === 'agreed').length;
  const totalPoints = dealInfo.negotiationPoints.length;
  const completionRate = Math.round((agreedPoints / totalPoints) * 100);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Send Proposal" maxWidth="xl">
      <div className="p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
        <div className="bg-gradient-to-br from-green-600/10 to-blue-600/10 border border-green-500/30 rounded-xl p-6">
          <div className="flex items-center space-x-3 mb-4">
            <FileText className="w-6 h-6 text-green-400" />
            <h4 className="text-xl font-semibold text-white">Proposal Summary</h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4">
            <div>
              <p className="text-sm text-gray-400 mb-1">Company</p>
              <p className="text-lg font-semibold text-white">{dealInfo.company}</p>
            </div>
            <div>
              <p className="text-sm text-gray-400 mb-1">Contact Person</p>
              <p className="text-lg font-semibold text-white">{dealInfo.contact}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
              <div className="flex items-center space-x-2 mb-2">
                <DollarSign className="w-4 h-4 text-green-400" />
                <p className="text-sm text-gray-400">Deal Value</p>
              </div>
              <p className="text-2xl font-bold text-green-400">
                ${dealInfo.dealValue.toLocaleString()}
              </p>
            </div>

            <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingUp className="w-4 h-4 text-blue-400" />
                <p className="text-sm text-gray-400">Success Probability</p>
              </div>
              <p className="text-2xl font-bold text-blue-400">{dealInfo.probability}%</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h5 className="text-lg font-semibold text-white">Negotiation Points</h5>
            <div className="text-sm">
              <span className="text-gray-400">Completion: </span>
              <span className={`font-semibold ${completionRate === 100 ? 'text-green-400' : 'text-orange-400'}`}>
                {completionRate}%
              </span>
              <span className="text-gray-500"> ({agreedPoints}/{totalPoints})</span>
            </div>
          </div>

          <div className="space-y-3">
            {dealInfo.negotiationPoints.map((point, index) => {
              const config = statusConfig[point.status];
              const Icon = config.icon;

              return (
                <div
                  key={index}
                  className={`flex items-center justify-between p-4 rounded-lg border ${config.color}`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{point.name}</span>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide">
                    {config.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-blue-600/10 border border-blue-500/30 rounded-xl p-4">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-blue-300 mb-1">Ready to Send</p>
              <p className="text-sm text-gray-300">
                This proposal will be sent to <strong>{dealInfo.contact}</strong> at{' '}
                <strong>{dealInfo.company}</strong>. All negotiation points and deal terms will be included.
              </p>
            </div>
          </div>
        </div>

        {completionRate < 100 && (
          <div className="bg-orange-600/10 border border-orange-500/30 rounded-xl p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-orange-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-orange-300 mb-1">Incomplete Negotiations</p>
                <p className="text-sm text-gray-300">
                  Some negotiation points are still pending or under negotiation. You can still send the proposal,
                  but consider finalizing all points for a stronger agreement.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-3 pt-4 border-t border-gray-700">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-colors font-medium touch-manipulation min-h-[44px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSendProposal}
            disabled={isSending}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 px-6 py-3 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-colors font-medium touch-manipulation min-h-[44px]"
          >
            <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>{isSending ? 'Sending...' : 'Send Proposal'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
