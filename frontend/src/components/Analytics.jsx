import React from 'react';

const Analytics = () => {
  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold text-gray-900">Financial Analytics</h2>

      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl shadow-lg p-8 text-white">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          <div>
            <p className="text-blue-100 text-sm mb-2">Average Monthly Spend</p>
            <p className="text-4xl md:text-5xl font-bold">GH₵ 9,026</p>
          </div>
          <div>
            <p className="text-blue-100 text-sm mb-2">Highest Spending Category</p>
            <p className="text-4xl md:text-5xl font-bold">Events</p>
          </div>
          <div>
            <p className="text-blue-100 text-sm mb-2">Budget Efficiency</p>
            <p className="text-4xl md:text-5xl font-bold">78%</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow p-6 border border-gray-100">
        <h3 className="text-xl font-semibold mb-6">Note</h3>
        <p className="text-gray-600">
          This section provides an overview of financial performance and spending patterns (Backend is still in development).
        </p>
      </div>
    </div>
  );
};

export default Analytics;