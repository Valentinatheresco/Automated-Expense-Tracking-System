// src/components/Sidebar.jsx
import React from 'react';
import { Home, Receipt, Wallet, FileText, BarChart3, LogOut, X } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

const Sidebar = ({ sidebarOpen, setSidebarOpen, currentUser, handleLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { id: 'dashboard', path: '/dashboard', icon: Home, label: 'Dashboard' },
    { id: 'expenses', path: '/expenses', icon: Receipt, label: 'Expenses' },
    { id: 'budgets', path: '/budgets', icon: Wallet, label: 'Budgets' },
    { id: 'reports', path: '/reports', icon: FileText, label: 'Reports' },
    { id: 'analytics', path: '/analytics', icon: BarChart3, label: 'Analytics' },
  ];

  // Determine active page from current location
  const currentPath = location.pathname;

  const handleNavigation = (path) => {
    navigate(path);
    setSidebarOpen(false);
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 w-64 bg-gradient-to-b from-blue-600 to-blue-800 text-white transform transition-transform ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0 lg:static`}
    >
      <div className="p-6 flex flex-col h-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">AETRS</h1>
            <p className="text-xs text-blue-200 mt-1">Expense Tracking</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="space-y-1.5 flex-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavigation(item.path)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                currentPath === item.path
                  ? 'bg-white/95 text-blue-700 font-semibold shadow-sm'
                  : 'hover:bg-blue-700/80'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {currentUser && (
          <div className="pt-6 border-t border-blue-500 mt-auto">
            <div className="bg-blue-700/80 rounded-lg p-4 mb-4">
              <p className="text-sm font-medium">{currentUser.name}</p>
              <p className="text-xs text-blue-200">
                {currentUser.role} • {currentUser.association || currentUser.association_id}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center space-x-3 px-4 py-3 hover:bg-blue-700/80 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;