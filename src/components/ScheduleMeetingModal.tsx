import React, { useState } from 'react';
import { Calendar, Clock, FileText, CheckCircle, Loader2 } from 'lucide-react';
import { Modal } from './Modal';

interface ScheduleMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  contactName: string;
  contactEmail: string;
}

export const ScheduleMeetingModal: React.FC<ScheduleMeetingModalProps> = ({
  isOpen,
  onClose,
  contactName,
  contactEmail
}) => {
  const [formData, setFormData] = useState({
    date: '',
    time: '',
    duration: '30',
    notes: ''
  });
  const [isScheduling, setIsScheduling] = useState(false);
  const [isScheduled, setIsScheduled] = useState(false);

  const handleSchedule = async () => {
    if (!formData.date || !formData.time) return;

    setIsScheduling(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 1500));

      console.log('Scheduling meeting:', { ...formData, contact: contactName });

      setIsScheduled(true);

      setTimeout(() => {
        setIsScheduled(false);
        onClose();
        setFormData({ date: '', time: '', duration: '30', notes: '' });
      }, 2000);
    } catch (error) {
      console.error('Error scheduling meeting:', error);
      setIsScheduling(false);
    }
  };

  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Schedule Meeting" maxWidth="lg">
      <div className="p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4">
        {!isScheduled ? (
          <>
            <div className="flex items-center space-x-3 p-4 bg-purple-600/20 border border-purple-500/30 rounded-xl">
              <Calendar className="w-5 h-5 text-purple-400" />
              <div>
                <p className="text-white font-medium">{contactName}</p>
                <p className="text-gray-400 text-sm">{contactEmail}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-white text-sm font-medium mb-2">
                  Date <span className="text-red-400">*</span>
                </label>
                <input
                  type="date"
                  value={formData.date}
                  min={getTodayDate()}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label className="block text-white text-sm font-medium mb-2">
                  Time <span className="text-red-400">*</span>
                </label>
                <input
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Duration
              </label>
              <select
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
              >
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">1 hour</option>
                <option value="90">1.5 hours</option>
                <option value="120">2 hours</option>
              </select>
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Add meeting agenda, topics to discuss..."
                rows={4}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 resize-none"
              />
            </div>

            <div className="p-4 bg-blue-600/20 border border-blue-500/30 rounded-xl">
              <div className="flex items-start space-x-3">
                <Clock className="w-5 h-5 text-blue-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-white font-medium text-sm mb-1">Meeting Summary</p>
                  <div className="text-gray-300 text-sm space-y-1">
                    <p>
                      <span className="text-gray-400">With:</span> {contactName}
                    </p>
                    {formData.date && (
                      <p>
                        <span className="text-gray-400">Date:</span>{' '}
                        {new Date(formData.date).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    )}
                    {formData.time && (
                      <p>
                        <span className="text-gray-400">Time:</span> {formData.time}
                      </p>
                    )}
                    {formData.duration && (
                      <p>
                        <span className="text-gray-400">Duration:</span> {formData.duration} minutes
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
              <button
                onClick={handleSchedule}
                disabled={!formData.date || !formData.time || isScheduling}
                className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all duration-300 shadow-lg"
              >
                {isScheduling ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-medium">Scheduling...</span>
                  </>
                ) : (
                  <>
                    <Calendar className="w-5 h-5" />
                    <span className="font-medium">Schedule Meeting</span>
                  </>
                )}
              </button>
              <button
                onClick={onClose}
                disabled={isScheduling}
                className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white rounded-xl transition-all duration-300"
              >
                Cancel
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
            <h4 className="text-xl font-bold text-white mb-2">Meeting Scheduled!</h4>
            <p className="text-gray-400 text-sm">
              Calendar invite sent to {contactEmail}
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};
