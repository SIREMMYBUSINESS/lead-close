import React from 'react';
import { TrendingUp } from 'lucide-react';

const ConversionChart: React.FC = () => {
  const data = [
    { month: 'Jan', leads: 120, conversions: 28 },
    { month: 'Feb', leads: 145, conversions: 34 },
    { month: 'Mar', leads: 132, conversions: 31 },
    { month: 'Apr', leads: 168, conversions: 42 },
    { month: 'May', leads: 189, conversions: 47 },
    { month: 'Jun', leads: 203, conversions: 52 }
  ];

  const maxValue = Math.max(...data.map(d => d.leads));

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-white flex items-center">
          <TrendingUp className="w-5 h-5 mr-2 text-blue-500" />
          Lead Conversion Trends
        </h2>
        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
            <span className="text-gray-300">Leads</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-gray-300">Conversions</span>
          </div>
        </div>
      </div>
      
      <div className="space-y-4">
        {data.map((item, index) => (
          <div key={index} className="flex items-center space-x-4">
            <div className="w-8 text-gray-400 text-sm font-medium">{item.month}</div>
            <div className="flex-1 relative">
              <div className="h-8 bg-gray-700 rounded-lg overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-600 to-blue-500 rounded-lg transition-all duration-300"
                  style={{ width: `${(item.leads / maxValue) * 100}%` }}
                ></div>
                <div 
                  className="absolute top-0 h-full bg-gradient-to-r from-green-600 to-green-500 rounded-lg transition-all duration-300"
                  style={{ width: `${(item.conversions / maxValue) * 100}%` }}
                ></div>
              </div>
            </div>
            <div className="flex space-x-4 text-sm">
              <span className="text-blue-400 w-8">{item.leads}</span>
              <span className="text-green-400 w-8">{item.conversions}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ConversionChart;