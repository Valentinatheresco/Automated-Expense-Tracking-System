import React from 'react';
import { FileText, Users, Download } from 'lucide-react';

const Reports = () => {
  const reports = [
    { title: 'Monthly Financial Report', icon: FileText, color: 'bg-blue-600' },
    { title: 'Quarterly Summary', icon: FileText, color: 'bg-emerald-600' },
    { title: 'Annual Financial Statement', icon: FileText, color: 'bg-violet-600' },
    { title: 'Handover Report', icon: Users, color: 'bg-amber-600' },
    { title: 'Audit Trail', icon: FileText, color: 'bg-rose-600' },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Reports & Documents</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {reports.map((report, i) => (
          <div
            key={i}
            className="bg-white rounded-xl shadow p-6 border border-gray-100 hover:shadow-md transition-shadow cursor-pointer group"
          >
            <div className={`w-14 h-14 rounded-xl ${report.color} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform`}>
              <report.icon className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-lg font-semibold mb-3">{report.title}</h3>
            <button className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 font-medium text-sm">
              <Download className="w-4 h-4" />
              <span>Generate PDF</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Reports;