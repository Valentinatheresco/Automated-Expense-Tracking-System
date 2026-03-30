// src/components/Budgets.jsx
import React, { useState, useEffect } from 'react';
import { RefreshCw, Loader, Wallet, TrendingUp, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../utils/helpers';

const Budgets = () => {
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch budgets from database
  const fetchBudgets = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    setError(null);

    const token = localStorage.getItem('token');
    if (!token) {
      setError('You need to be logged in');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/budgets', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      });

      const data = await response.json();

      if (response.ok) {
        // Format the data to match component expectations
        const formattedBudgets = data.map(b => ({
          category: b.category,
          allocated: Number(b.allocated_amount || b.allocated || 0),
          spent: Number(b.spent_amount || b.spent || 0),
          remaining: Number(b.remaining || (b.allocated_amount - b.spent_amount) || 0)
        }));
        setBudgets(formattedBudgets);
        setError(null);
      } else {
        setError(data.message || 'Failed to fetch budgets');
      }
    } catch (err) {
      console.error('Fetch budgets error:', err);
      setError('Cannot connect to server. Make sure backend is running on port 5000.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Fetch on component mount
  useEffect(() => {
    fetchBudgets();
  }, []);

  // Refresh budgets
  const handleRefresh = () => {
    setRefreshing(true);
    fetchBudgets(false);
  };

  // Calculate totals
  const totalAllocated = budgets.reduce((sum, b) => sum + b.allocated, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const totalRemaining = budgets.reduce((sum, b) => sum + b.remaining, 0);
  const overallPercentage = totalAllocated > 0 ? (totalSpent / totalAllocated) * 100 : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading budgets...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-red-800 font-semibold mb-2">Error Loading Budgets</h3>
            <p className="text-red-700">{error}</p>
          </div>
          <button
            onClick={handleRefresh}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Budget Tracking</h2>
          <p className="text-sm text-gray-600 mt-1">
            Monitor your budget allocation and spending across categories
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center space-x-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors border border-gray-300 disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          <span className="font-medium">Refresh</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">Total Allocated</p>
              <p className="text-3xl font-bold">{formatCurrency(totalAllocated)}</p>
            </div>
            <Wallet className="w-12 h-12 text-blue-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm mb-1">Total Spent</p>
              <p className="text-3xl font-bold">{formatCurrency(totalSpent)}</p>
              <p className="text-green-100 text-xs mt-1">{overallPercentage.toFixed(1)}% utilized</p>
            </div>
            <TrendingUp className="w-12 h-12 text-green-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm mb-1">Total Remaining</p>
              <p className="text-3xl font-bold">{formatCurrency(totalRemaining)}</p>
            </div>
            <AlertCircle className="w-12 h-12 text-purple-200" />
          </div>
        </div>
      </div>

      {/* Budget Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-6">
        {budgets.map((budget, index) => {
          const percentage = budget.allocated > 0 ? (budget.spent / budget.allocated) * 100 : 0;
          let barColor = 'bg-green-500';
          let statusText = 'On Track';
          let statusColor = 'text-green-700';

          if (percentage >= 90) {
            barColor = 'bg-red-500';
            statusText = 'Critical';
            statusColor = 'text-red-700';
          } else if (percentage >= 75) {
            barColor = 'bg-orange-500';
            statusText = 'Warning';
            statusColor = 'text-orange-700';
          }

          return (
            <div key={index} className="bg-white rounded-xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{budget.category}</h3>
                  <p className={`text-xs font-medium mt-1 ${statusColor}`}>{statusText}</p>
                </div>
                <p className="text-xl font-bold text-gray-800">{formatCurrency(budget.allocated)}</p>
              </div>

              <div className="w-full bg-gray-200 rounded-full h-3 mb-5 overflow-hidden">
                <div
                  className={`h-3 rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-xs text-gray-600 mb-1">Spent</p>
                  <p className="text-base font-semibold text-gray-900">{formatCurrency(budget.spent)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 mb-1">Remaining</p>
                  <p className="text-base font-semibold text-green-700">{formatCurrency(budget.remaining)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 mb-1">Used</p>
                  <p className="text-base font-semibold text-gray-900">{percentage.toFixed(1)}%</p>
                </div>
              </div>
            </div>
          );
        })}

        {budgets.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-12">
            <Wallet className="w-16 h-16 text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium mb-2">No budgets configured yet</p>
            <p className="text-gray-400 text-sm">Contact your treasurer to set up budget categories</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Budgets;