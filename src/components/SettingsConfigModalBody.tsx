// SettingsConfigModalBody.tsx
import React, { useState } from "react";

interface SettingsConfigModalBodyProps {
  open: boolean;
  onClose: () => void;
  initialAutomation: boolean;
  initialPrivacy: boolean;
  initialNotifications: boolean;
  onSave: (settings: {
    automation: boolean;
    privacy: boolean;
    notifications: boolean;
  }) => void;
}

export const SettingsConfigModalBody: React.FC<SettingsConfigModalBodyProps> = ({
  open,
  onClose,
  initialAutomation,
  initialPrivacy,
  initialNotifications,
  onSave,
}) => {
  const [automation, setAutomation] = useState(initialAutomation);
  const [privacy, setPrivacy] = useState(initialPrivacy);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [error, setError] = useState<string | null>(null);

  const handleSave = () => {
    // Example validation: at least one setting must be enabled
    if (!automation && !privacy && !notifications) {
      setError("At least one setting must be enabled.");
      return;
    }
    onSave({ automation, privacy, notifications });
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-gray-900 rounded-lg shadow-lg w-full max-w-lg p-6 space-y-6 border border-gray-700">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">Settings & Configuration</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-200">✕</button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-700 text-white text-sm p-2 rounded">
            {error}
          </div>
        )}

        {/* Automation Settings */}
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-2">Automation</h3>
          <label className="flex items-center gap-2 text-gray-300">
            <input
              type="checkbox"
              checked={automation}
              onChange={(e) => setAutomation(e.target.checked)}
              className="form-checkbox h-4 w-4 text-indigo-500"
            />
            Enable automation workflows
          </label>
        </div>

        {/* Privacy Settings */}
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-2">Privacy</h3>
          <label className="flex items-center gap-2 text-gray-300">
            <input
              type="checkbox"
              checked={privacy}
              onChange={(e) => setPrivacy(e.target.checked)}
              className="form-checkbox h-4 w-4 text-indigo-500"
            />
            Enforce strict privacy controls
          </label>
        </div>

        {/* Notification Settings */}
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-2">Notifications</h3>
          <label className="flex items-center gap-2 text-gray-300">
            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
              className="form-checkbox h-4 w-4 text-indigo-500"
            />
            Enable email & dashboard notifications
          </label>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded bg-gray-700 text-gray-300 hover:bg-gray-600"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-500"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};
