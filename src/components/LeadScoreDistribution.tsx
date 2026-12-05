import React, { useState, useEffect } from 'react';
import { Target, Loader2 } from 'lucide-react';
import { leadService } from '../services/leadService';

const COLOR_MAP: Record<string, string> = {
  '#ef4444': 'bg-red-500',
  '#f97316': 'bg-orange-500',
  '#eab308': 'bg-yellow-500',
  '#22c55e': 'bg-green-500',
  '#06b6d4': 'bg-cyan-500',
};

const LeadScoreDistribution: React.FC = () => {
  const [scoreRanges, setScoreRanges] = useState<Array<{ range: string; count: number; color: string; label: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    leadService.getLeadsByScoreDistribution().then(data => {
      if (!mounted) return;
      const labels: Record<string, string> = {
        '90-100': 'Hot',
        '75-89': 'Warm',
        '50-74': 'Medium',
        '25-49': 'Cold',
        '0-24': 'Very Cold',
      };
      setScoreRanges(
        data.map(d => ({
          range: d.range,
          count: d.count,
          color: COLOR_MAP[d.color] || 'bg-gray-500',
          label: labels[d.range] || d.range,
        }))
      );
      setLoading(false);
    }).catch(() => setLoading(false));
    return () => { mounted = false; };
  }, []);

  const total = scoreRanges.reduce((sum, r) => sum + r.count, 0);

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
        <Target className="w-5 h-5 mr-2 text-green-500" />
        Lead Score Distribution
      </h2>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-green-400 animate-spin" />
        </div>
      ) : total === 0 ? (
        <div className="text-center py-8 text-gray-500 text-sm">No lead data yet</div>
      ) : (
        <div className="space-y-4">
          {scoreRanges.map((range, index) => {
            const percentage = (range.count / total) * 100;
            return (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${range.color}`}></div>
                    <span className="text-gray-300">{range.label} ({range.range})</span>
                  </div>
                  <span className="text-white font-medium">{range.count}</span>
                </div>
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${range.color} transition-all duration-500 ease-out`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-6 pt-6 border-t border-gray-700">
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Total Leads</span>
          <span className="text-white font-semibold">{loading ? '—' : total}</span>
        </div>
      </div>
    </div>
  );
};

export default LeadScoreDistribution;
