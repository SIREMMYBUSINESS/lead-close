import React, { useState } from 'react';
import { Mail, Send, Loader2 } from 'lucide-react';
import { Modal } from './Modal';

interface SendEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipientEmail: string;
  recipientName: string;
}

export const SendEmailModal: React.FC<SendEmailModalProps> = ({
  isOpen,
  onClose,
  recipientEmail,
  recipientName
}) => {
  const [formData, setFormData] = useState({
    to: recipientEmail,
    subject: '',
    message: ''
  });
  const [isSending, setIsSending] = useState(false);

  const handleSend = async () => {
    if (!formData.subject || !formData.message) return;

    setIsSending(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 1500));

      console.log('Sending email:', formData);

      onClose();
      setFormData({ to: recipientEmail, subject: '', message: '' });
    } catch (error) {
      console.error('Error sending email:', error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Send Email" maxWidth="2xl">
      <div className="p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4">
        <div className="flex items-center space-x-3 p-4 bg-blue-600/20 border border-blue-500/30 rounded-xl">
          <Mail className="w-5 h-5 text-blue-400" />
          <div>
            <p className="text-white font-medium">{recipientName}</p>
            <p className="text-gray-400 text-sm">{recipientEmail}</p>
          </div>
        </div>

        <div>
          <label className="block text-white text-sm font-medium mb-2">
            To <span className="text-red-400">*</span>
          </label>
          <input
            type="email"
            value={formData.to}
            onChange={(e) => setFormData({ ...formData, to: e.target.value })}
            className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            disabled
          />
        </div>

        <div>
          <label className="block text-white text-sm font-medium mb-2">
            Subject <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            placeholder="Enter email subject"
            className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label className="block text-white text-sm font-medium mb-2">
            Message <span className="text-red-400">*</span>
          </label>
          <textarea
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            placeholder="Write your message here..."
            rows={8}
            className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
          <button
            onClick={handleSend}
            disabled={!formData.subject || !formData.message || isSending}
            className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all duration-300 shadow-lg"
          >
            {isSending ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="font-medium">Sending...</span>
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                <span className="font-medium">Send Email</span>
              </>
            )}
          </button>
          <button
            onClick={onClose}
            disabled={isSending}
            className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white rounded-xl transition-all duration-300"
          >
            Cancel
          </button>
        </div>
      </div>
    </Modal>
  );
};
