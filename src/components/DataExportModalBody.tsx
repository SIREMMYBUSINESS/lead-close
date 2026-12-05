// DataExportModalBody.tsx
import React, { useState } from "react";

interface DataExportModalBodyProps {
  open: boolean;
  onClose: () => void;
  onExport: (format: string, dataType: string, startDate: string, endDate: string) => void;
}

export const DataExportModalBody: React.FC<DataExportModalBodyProps> = ({
  open,
  onClose,
  onExport,
}) => {
  const [format, setFormat] = useState("CSV");
  const [dataType, setDataType] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const handleExport = () => {
    onExport(format, dataType, startDate, endDate);
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-gray-900 rounded-lg shadow-lg w-full max-w-lg p-6 space-y-6 border border-gray-700">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">Export Dashboard Data</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-200">✕</button>
        </div>

        {/* Format Selection */}
        <div>
          <label className="block text-gray-400 text-sm mb-1">Format</label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-700 focus:ring-2 focus:ring-indigo-500"
          >
            <option value="CSV">CSV</option>
            <option value="XLSX">XLSX</option>
            <option value="JSON">JSON</option>
          </select>
        </div>

        {/* Data Type Filtering */}
        <div>
          <label className="block text-gray-400 text-sm mb-1">Data Type</label>
          <select
            value={dataType}
            onChange={(e) => setDataType(e.target.value)}
            className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-700 focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">All</option>
            <option value="A/B Tests">A/B Tests</option>
            <option value="Templates">Templates</option>
            <option value="Rules">Rules</option>
          </select>
        </div>

        {/* Date Range Selector */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-gray-400 text-sm mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-700 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-gray-400 text-sm mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-700 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded bg-gray-700 text-gray-300 hover:bg-gray-600">Cancel</button>
          <button onClick={handleExport} className="px-4 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-500">Export</button>
        </div>
      </div>
    </div>
  );
};
