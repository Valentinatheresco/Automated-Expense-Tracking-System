// src/components/Header.jsx
import React from 'react';
import { Menu } from 'lucide-react';
import { useLocation } from 'react-router-dom';

const Header = ({ setSidebarOpen }) => {
  const location = useLocation();
  
  // Get page name from current path
  const getPageName = (pathname) => {
    const pageName = pathname.replace('/', '') || 'dashboard';
    return pageName.charAt(0).toUpperCase() + pageName.slice(1);
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="px-4 sm:px-6 lg:px-8 py-4 flex items-center">
        <button
          onClick={() => setSidebarOpen(true)}
          className="lg:hidden text-gray-600 mr-4 focus:outline-none"
        >
          <Menu className="w-7 h-7" />
        </button>
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">
          {getPageName(location.pathname)}
        </h1>
      </div>
    </header>
  );
};

export default Header;