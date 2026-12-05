import React, { useState } from 'react';
import { Info, TrendingUp } from 'lucide-react';

interface TooltipProps {
  text: string;
  children: React.ReactNode;
}

const Tooltip: React.FC<TooltipProps> = ({ text, children }) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="relative inline-block">
      <div
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        className="cursor-help"
      >
        {children}
      </div>
      {isVisible && (
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-gray-300 text-xs rounded border border-gray-700 whitespace-nowrap z-10 pointer-events-none">
          {text}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
        </div>
      )}
    </div>
  );
};

interface AnalyticsData {
  testId: string;
  testName: string;
  confidenceScore: number;
  sampleSize: number;
  statisticalSignificance: number;
  variantA: {
    name: string;
    conversionRate: number;
    sent: number;
    converted: number;
  };
  variantB: {
    name: string;
    conversionRate: number;
    sent: number;
    converted:  number;
  };
  historicalData: Array<{
    date: string;
    confidenceA: number;
    confidenceB: number;
  }>;
  winner: 'A' | 'B' | null;
  testStatus: 'running' | 'completed' | 'paused';
}

export const PerformanceAnalyticsModalBody: React.FC<{ data: AnalyticsData }> = ({ data }) => {
  const [expandedSection, setExpandedSection] = useState<string | null>('formula');

  const calculateLift = () => {
    const lift = ((data.variantB.conversionRate - data.variantA.conversionRate) / data.variantA.conversionRate) * 100;
    return lift. toFixed(2);
  };

  const statusColor = {
    running: 'text-amber-400',
    completed: 'text-green-400',
    paused: 'text-gray-400'
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header with Test Info */}
      <div className="bg-gradient-to-r from-gray-800 to-gray-900 rounded-lg p-4 border border-gray-700">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-lg sm:text-xl font-bold text-white">{data.testName}</h4>
          <span className={`text-sm font-semibold ${statusColor[data. testStatus]}`}>
            {data.testStatus. charAt(0).toUpperCase() + data.testStatus.slice(1)}
          </span>
        </div>
        <p className="text-gray-400 text-sm">ID: {data.testId}</p>
      </div>

      {/* Confidence Score Display */}
      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-gray-400 font-semibold">Overall Confidence</span>
          <Tooltip text="Statistical confidence that this result is not due to chance">
            <Info className="w-4 h-4 text-gray-500 hover:text-gray-300" />
          </Tooltip>
        </div>
        <div className="text-4xl sm:text-5xl font-bold text-green-400">{data.confidenceScore}%</div>
        <div className="mt-3 w-full bg-gray-900 rounded-full h-2">
          <div
            className="bg-gradient-to-r from-green-500 to-green-400 h-2 rounded-full transition-all duration-300"
            style={{ width: `${data.confidenceScore}%` }}
          />
        </div>
        {data.confidenceScore >= 95 && (
          <div className="mt-2 text-green-400 text-sm">✓ Statistically significant result</div>
        )}
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-gray-800 rounded-lg p-3 border border-gray-700">
          <div className="flex items-center gap-1 mb-1">
            <span className="text-gray-400 text-sm">Sample Size</span>
            <Tooltip text="Total number of emails sent in this test">
              <Info className="w-3 h-3 text-gray-600 hover:text-gray-400" />
            </Tooltip>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-blue-400">{data.sampleSize. toLocaleString()}</div>
        </div>

        <div className="bg-gray-800 rounded-lg p-3 border border-gray-700">
          <div className="flex items-center gap-1 mb-1">
            <span className="text-gray-400 text-sm">Statistical Significance</span>
            <Tooltip text="P-value indicating strength of evidence against null hypothesis">
              <Info className="w-3 h-3 text-gray-600 hover:text-gray-400" />
            </Tooltip>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-indigo-400">{(data.statisticalSignificance * 100).toFixed(2)}%</div>
        </div>
      </div>

      {/* Confidence Formula Section */}
      <div className="border border-gray-700 rounded-lg overflow-hidden">
        <button
          onClick={() => setExpandedSection(expandedSection === 'formula' ? null : 'formula')}
          className="w-full px-4 py-3 bg-gray-800 hover:bg-gray-750 transition-colors flex items-center justify-between text-left"
        >
          <span className="font-semibold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            How We Calculate Confidence
          </span>
          <span className={`transform transition-transform ${expandedSection === 'formula' ? 'rotate-180' : ''}`}>▼</span>
        </button>

        {expandedSection === 'formula' && (
          <div className="px-4 py-4 bg-gray-900 space-y-4">
            <div>
              <p className="text-gray-300 text-sm mb-2">We use a Bayesian statistical approach to calculate confidence:</p>
              <div className="bg-gray-800 rounded p-3 border border-gray-700 font-mono text-xs sm:text-sm text-green-300 overflow-x-auto">
                <pre>{`Confidence = P(Variant B > Variant A | Data)