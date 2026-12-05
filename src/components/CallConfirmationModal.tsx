import React, { useState } from 'react';
import { Phone, CheckCircle, Loader2 } from 'lucide-react';
import { Modal } from './Modal';

interface CallConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  contactName: string;
  phoneNumber: string;
}

export const CallConfirmationModal: React.FC<CallConfirmationModalProps> = ({
  isOpen,
  onClose,
  contactName,
  phoneNumber
}) => {
  const [isCalling, setIsCalling] = useState(false);
  const [callInitiated, setCallInitiated] = useState(false);

  const handleCall = async () => {
    setIsCalling(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 1000));

      console.log('Initiating call to:', phoneNumber);

      setCallInitiated(true);

      setTimeout(() => {
        setCallInitiated(false);
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Error initiating call:', error);
      setIsCalling(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Call Contact" maxWidth="md">
      <div className="p-6 space-y-6">
        {!callInitiated ? (
          <>
            <div className="text-center">
              <div className="w-16 h-16 mx-auto bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mb-4">
                <Phone className="w-8 h-8 text-white" />
              </div>
              <h4 className="text-xl font-bold text-white mb-2">
                Call {contactName}?
              </h4>
              <p className="text-gray-400 text-sm">
                Are you sure you want to call this contact?
              </p>
            </div>

            <div className="p-4 bg-green-600/20 border border-green-500/30 rounded-xl text-center">
              <p className="text-gray-400 text-sm mb-1">Phone Number</p>
              <p className="text-white font-medium text-lg">{phoneNumber}</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleCall}
                disabled={isCalling}
                className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all duration-300 shadow-lg"
              >
                {isCalling ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-medium">Connecting...</span>
                  </>
                ) : (
                  <>
                    <Phone className="w-5 h-5" />
                    <span className="font-medium">Call Now</span>
                  </>
                )}
              </button>
              <button
                onClick={onClose}
                disabled={isCalling}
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
            <h4 className="text-xl font-bold text-white mb-2">Call Initiated!</h4>
            <p className="text-gray-400 text-sm">
              Connecting you to {contactName}...
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};
