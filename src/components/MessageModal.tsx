import React, { useState } from 'react';
import { Modal } from './Modal';
import { Send, Mail, User } from 'lucide-react';

interface DealInfo {
  company: string;
  contact: string;
  dealValue: number;
  probability: number;
}

interface MessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  dealInfo: DealInfo;
  onSend?: (data: MessageData) => void | Promise<void>;
}

export interface MessageData {
  to: string;
  subject: string;
  message: string;
  dealInfo: DealInfo;
}

export const MessageModal: React.FC<MessageModalProps> = ({
  isOpen,
  onClose,
  dealInfo,
  onSend
}) => {
  const [formData, setFormData] = useState<Omit<MessageData, 'dealInfo'>>({
    to: dealInfo.contact,
    subject: `Regarding ${dealInfo.company} Partnership`,
    message: ''
  });
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const messageData: MessageData = {
      ...formData,
      dealInfo
    };

    console.log('Message Data:', messageData);

    if (onSend) {
      setIsSending(true);
      try {
        await onSend(messageData);
        setFormData({
          to: dealInfo.contact,
          subject: `Regarding ${dealInfo.company} Partnership`,
          message: ''
        });
        onClose();
      } catch (error) {
        console.error('Error sending message:', error);
      } finally {
        setIsSending(false);
      }
    } else {
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Send Message" maxWidth="lg">
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="bg-gradient-to-br from-blue-600/10 to-purple-600/10 border border-blue-500/30 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Company</p>
              <p className="text-lg font-semibold text-white">{dealInfo.company}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-400">Deal Value</p>
              <p className="text-lg font-semibold text-green-400">
                ${dealInfo.dealValue.toLocaleString()}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Contact</p>
              <p className="text-white">{dealInfo.contact}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-400">Probability</p>
              <p className="text-green-400 font-medium">{dealInfo.probability}%</p>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="to" className="block text-white text-sm font-medium mb-2">
            <div className="flex items-center space-x-2">
              <User className="w-4 h-4" />
              <span>To</span>
            </div>
          </label>
          <input
            id="to"
            type="text"
            value={formData.to}
            onChange={(e) => setFormData({ ...formData, to: e.target.value })}
            className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            required
          />
        </div>

        <div>
          <label htmlFor="subject" className="block text-white text-sm font-medium mb-2">
            <div className="flex items-center space-x-2">
              <Mail className="w-4 h-4" />
              <span>Subject</span>
            </div>
          </label>
          <input
            id="subject"
            type="text"
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            required
          />
        </div>

        <div>
          <label htmlFor="message" className="block text-white text-sm font-medium mb-2">
            Message
          </label>
          <textarea
            id="message"
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            rows={8}
            placeholder="Type your message here..."
            className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
            required
          />
        </div>

        <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-700">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSending}
            className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-colors font-medium"
          >
            <Send className="w-4 h-4" />
            <span>{isSending ? 'Sending...' : 'Send Message'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
