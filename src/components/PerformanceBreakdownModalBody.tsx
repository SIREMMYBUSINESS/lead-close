// PerformanceBreakdownModalBody.tsx
import React from "react";

interface SegmentationData {
  segment: string;
  sent: number;
  opened: number;
  clicked: number;
  replied: number;
}

interface PerformanceBreakdownModalBodyProps {
  open: boolean;
  onClose: () => void;
  sent: number;
  opened: number;
  clicked: number;
  replied: number;
  segmentation: SegmentationData[];
  historicalData: Array<{ date: string; openRate: number; clickRate: number; replyRate: number }>;
}

export const PerformanceBreakdownModalBody: React.FC<PerformanceBreakdownModalBodyProps> = ({
  open,
  onClose,
  sent,
  opened,
  clicked,
  replied,
  segmentation,
  historicalData,
}) => {
  if (!open) return null;

  const openRate = ((opened / sent) * 100).toFixed(2);
  const clickRate = ((clicked / sent) * 100).toFixed(2);
  const replyRate = ((replied / sent) * 100).toFixed(2);

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-gray-900 rounded-lg shadow-lg w-full max-w-3xl p-6 space-y-6 border border-gray-700">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">Performance Breakdown</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-200">✕</button>
        </div>

        {/* Metrics Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400 text-sm">Sent</p>
            <p className="text-xl font-bold text-blue-400">{sent.toLocaleString()}</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400 text-sm">Opened</p>
            <p className="text-xl font-bold text-green-400">{opened.toLocaleString()} ({openRate}%)</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400 text-sm">Clicked</p>
            <p className="text-xl font-bold text-indigo-400">{clicked.toLocaleString()} ({clickRate}%)</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400 text-sm">Replied</p>
            <p className="text-xl font-bold text-yellow-400">{replied.toLocaleString()} ({replyRate}%)</p>
          </div>
        </div>

        {/* Segmentation Data */}
        <div>
          <h3 className="text-lg font-semibold text-white mb-2">Segmentation Performance</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-gray-300 border border-gray-700 rounded-lg">
              <thead className="bg-gray-800 text-gray-400">
                <tr>
                  <th className="px-4 py-2 text-left">Segment</th>
                  <th className="px-4 py-2 text-left">Sent</th>
                  <th className="px-4 py-2 text-left">Opened</th>
                  <th className="px-4 py-2 text-left">Clicked</th>
                  <th className="px-4 py-2 text-left">Replied</th>
                </tr>
              </thead>
              <tbody>
                {segmentation.map((seg, idx) => (
                  <tr key={idx} className="border-t border-gray-700">
                    <td className="px-4 py-2">{seg.segment}</td>
                    <td className="px-4 py-2">{seg.sent}</td>
                    <td className="px-4 py-2">{seg.opened}</td>
                    <td className="px-4 py-2">{seg.clicked}</td>
                    <td className="px-4 py-2">{seg.replied}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Historical Trends */}
        <div>
          <h3 className="text-lg font-semibold text-white mb-2">Historical Trends</h3>
          <div className="h-56 flex items-center justify-center bg-gray-800 rounded-lg border border-gray-700 text-gray-500">
            Chart placeholder (open/click/reply rates over time)
          </div>
        </div>
      </div>
    </div>
  );
};