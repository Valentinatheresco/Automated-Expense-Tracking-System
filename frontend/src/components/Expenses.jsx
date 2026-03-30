// src/components/Expenses.jsx
import React, { useState, useEffect } from 'react';
import { Plus, RefreshCw, Loader, Receipt } from 'lucide-react';
import { formatCurrency } from '../utils/helpers';

const Expenses = ({ setShowExpenseModal }) => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch expenses from database
  const fetchExpenses = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    setError(null);

    const token = localStorage.getItem('token');
    if (!token) {
      setError('You need to be logged in');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/expenses', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      });

      const data = await response.json();

      if (response.ok) {
        setExpenses(data);
        setError(null);
      } else {
        setError(data.message || 'Failed to fetch expenses');
      }
    } catch (err) {
      console.error('Fetch expenses error:', err);
      setError('Cannot connect to server. Make sure backend is running on port 5000.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Fetch on component mount
  useEffect(() => {
    fetchExpenses();
  }, []);

  // Refresh expenses
  const handleRefresh = () => {
    setRefreshing(true);
    fetchExpenses(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading expenses...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-red-800 font-semibold mb-2">Error Loading Expenses</h3>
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
          <h2 className="text-2xl font-bold text-gray-900">All Expenses</h2>
          <p className="text-sm text-gray-600 mt-1">
            {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'} found
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center space-x-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors border border-gray-300 disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="font-medium">Refresh</span>
          </button>
          <button
            onClick={() => setShowExpenseModal(true)}
            className="flex items-center justify-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus className="w-5 h-5" />
            <span className="font-medium">Add New Expense</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow p-6 border border-gray-100 overflow-x-auto">
        <table className="w-full min-w-[700px]">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Description</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Category</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Amount</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Submitted By</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map(expense => (
              <tr key={expense.id} className="border-b hover:bg-gray-50 transition-colors">
                <td className="py-3 px-4 text-sm text-gray-600">
                  {new Date(expense.date).toLocaleDateString('en-GB')}
                </td>
                <td className="py-3 px-4 text-sm text-gray-900">{expense.description}</td>
                <td className="py-3 px-4 text-sm text-gray-700">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                    {expense.category}
                  </span>
                </td>
                <td className="py-3 px-4 text-sm font-semibold text-gray-900">
                  {formatCurrency(expense.amount)}
                </td>
                <td className="py-3 px-4">
                  <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                    expense.status === 'Approved' 
                      ? 'bg-green-100 text-green-700' 
                      : expense.status === 'Rejected'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {expense.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-sm text-gray-600">
                  {expense.created_by || 'N/A'}
                </td>
              </tr>
            ))}
            {expenses.length === 0 && (
              <tr>
                <td colSpan={6} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <Receipt className="w-16 h-16 text-gray-300 mb-4" />
                    <p className="text-gray-500 font-medium mb-2">No expenses recorded yet</p>
                    <p className="text-gray-400 text-sm mb-4">
                      Click "Add New Expense" to create your first expense entry
                    </p>
                    <button
                      onClick={() => setShowExpenseModal(true)}
                      className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Expense</span>
                    </button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Expenses;