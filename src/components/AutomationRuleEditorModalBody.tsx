// AutomationRuleEditorModalBody.tsx
import React, { useState } from "react";

interface AutomationRuleEditorModalBodyProps {
  open: boolean;
  onClose: () => void;
  initialTrigger: string;
  initialAction: string;
  initialStatus: "active" | "inactive";
  triggeredCount: number;
  successRate: number; // percentage
  onSave: (trigger: string, action: string, status: string) => void;
}

export const AutomationRuleEditorModalBody: React.FC<AutomationRuleEditorModalBodyProps> = ({
  open,
  onClose,
  initialTrigger,
  initialAction,
  initialStatus,
  triggeredCount,
  successRate,
  onSave,
}) => {
  const [trigger, setTrigger] = useState(initialTrigger);
  const [action, setAction] = useState(initialAction);
  const [status, setStatus] = useState(initialStatus);

  const handleSave = () => {
    onSave(trigger, action, status);
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-gray-900 rounded-lg shadow-lg w-full max-w-lg p-6 space-y-6 border border-gray-700">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">Automation Rule Editor</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-200">✕</button>
        </div>

        {/* Editable Fields */}
        <div className="space-y-4">
          <div>
            <label className="block text-gray-400 text-sm mb-1">Trigger</label>
            <input
              type="text"
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
              className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-700 focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-gray-400 text-sm mb-1">Action</label>
            <input
              type="text"
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-700 focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-gray-400 text-sm mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
              className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-700 focus:ring-2 focus:ring-indigo-500"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400 text-sm">Triggered Count</p>
          <p className="text-xl font-bold text-blue-400">{triggeredCount}</p>
          <p className="text-gray-400 text-sm mt-2">Success Rate</p>
          <p className="text-xl font-bold text-green-400">{successRate}%</p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded bg-gray-700 text-gray-300 hover:bg-gray-600">Cancel</button>
          <button onClick={handleSave} className="px-4 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-500">Save Rule</button>
        </div>
      </div>
    </div>
  );
};
