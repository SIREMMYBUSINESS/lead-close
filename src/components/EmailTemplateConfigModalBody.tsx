// EmailTemplateConfigModalBody.tsx
import React, { useState } from "react";

interface PerformanceHistory {
  date: string;
  sent: number;
  opened: number;
  clicked: number;
  conversionRate: number;
}

interface EmailTemplateConfigModalBodyProps {
  open: boolean;
  onClose: () => void;
  initialName: string;
  initialContent: string;
  performanceHistory: PerformanceHistory[];
  onSave: (updatedName: string, updatedContent: string) => void;
}

export const EmailTemplateConfigModalBody: React.FC<EmailTemplateConfigModalBodyProps> = ({
  open,
  onClose,
  initialName,
  initialContent,
  performanceHistory,
  onSave,
}) => {
  const [templateName, setTemplateName] = useState(initialName);
  const [templateContent, setTemplateContent] = useState(initialContent);

  const handleSave = () => {
    onSave(templateName, templateContent);
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-gray-900 rounded-lg shadow-lg w-full max-w-2xl p-6 space-y-6 border border-gray-700">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">Email Template Configuration</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Editable Fields */}
        <div className="space-y-4">
          <div>
            <label className="block text-gray-400 text-sm mb-1">Template Name</label>
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-gray-400 text-sm mb-1">Template Content</label>
            <textarea
              value={templateContent}
              onChange={(e) => setTemplateContent(e.target.value)}
              rows={6}
              className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Performance History */}
        <div>
          <h3 className="text-lg font-semibold text-white mb-2">Performance History</h3>
          <pre className="bg-gray-800 text-green-300 text-xs sm:text-sm p-3 rounded border border-gray-700 overflow-x-auto">
            {JSON.stringify(performanceHistory, null, 2)}
          </pre>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-500 transition-colors"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};
