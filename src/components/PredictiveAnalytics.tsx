import React from 'react';
import { TrendingUp, Calendar, DollarSign } from 'lucide-react';

const PredictiveAnalytics: React.FC = () => {
  const predictions = [
    { metric: 'Revenue (Next 30 days)', current: '$247K', predicted: '$312K', confidence: 89 },
    { metric: 'Deals to Close', current: '23', predicted: '31', confidence: 76 },
    { metric: 'Conversion Rate', current: '31.7%', predicted: '36.2%', confidence: 92 }
  ];

  const weeklyForecast = [
    { week: 'Week 1', deals: 8, revenue: 78 },
    { week: 'Week 2', deals: 12, revenue: 95 },
    { week: 'Week 3', deals: 15, revenue: 112 },
    { week: 'Week 4', deals: 18, revenue: 127 }
  ];

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h2 className="text-lg font-semibold text-white mb-6 flex items-center">
        <TrendingUp className="w-5 h-5 mr-2 text-blue-500" />
        Predictive Analytics
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {predictions.map((pred, index) => (
          <div key={index} className="bg-gray-700/50 rounded-lg p-4">
            <p className="text-gray-400 text-xs mb-2">{pred.metric}</p>
            <div className="flex items-center justify-between mb-2">
              <span className="text-white font-semibold">{pred.current}</span>
              <span className="text-green-400 font-semibold">→ {pred.predicted}</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="flex-1 bg-gray-600 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${pred.confidence}%` }}
                ></div>
              </div>
              <span className="text-xs text-gray-400">{pred.confidence}%</span>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h3 className="text-white font-medium flex items-center mb-3">
          <Calendar className="w-4 h-4 mr-2" />
          4-Week Forecast
        </h3>
        {weeklyForecast.map((week, index) => (
          <div key={index} className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
            <span className="text-gray-300 text-sm">{week.week}</span>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-white font-medium">{week.deals} deals</p>
                <p className="text-green-400 text-sm">${week.revenue}K</p>
              </div>
              <div className="w-16 h-2 bg-gray-600 rounded-full">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${(week.revenue / 127) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PredictiveAnalytics;