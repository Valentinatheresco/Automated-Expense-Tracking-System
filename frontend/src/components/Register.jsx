import React from 'react';
import { Receipt, User, Mail, Lock } from 'lucide-react';

const Register = ({
  registerData,
  setRegisterData,
  handleRegister,
  setShowRegister,
  associations = [],
  loadingAssociations = false
}) => {
  const handleChange = (field, value) => {
    setRegisterData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 flex items-center justify-center p-4">
      <div className="relative max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">

          {/* HEADER */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-12 text-center">
            <div className="inline-block p-4 bg-white rounded-full mb-4">
              <Receipt className="w-12 h-12 text-blue-600" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">AETRS</h1>
            <p className="text-blue-100">Automated Expense Tracking System</p>
          </div>

          {/* FORM */}
          <div className="p-8">
            <form onSubmit={handleRegister} className="space-y-5">
              <h2 className="text-2xl font-bold text-gray-900">Create Account</h2>

              {/* NAME */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                <div className="relative">
                  <User className="w-5 h-5 absolute left-3 top-3.5 text-gray-400" />
                  <input
                    type="text"
                    value={registerData.name || ''}
                    onChange={e => handleChange('name', e.target.value)}
                    placeholder="Kwame Mensah"
                    className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    required
                  />
                </div>
              </div>

              {/* EMAIL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <div className="relative">
                  <Mail className="w-5 h-5 absolute left-3 top-3.5 text-gray-400" />
                  <input
                    type="email"
                    value={registerData.email || ''}
                    onChange={e => handleChange('email', e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    required
                  />
                </div>
              </div>

              {/* ASSOCIATION */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Association</label>
                <select
                  value={registerData.association || ''}
                  onChange={e => handleChange('association', e.target.value)}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                  disabled={loadingAssociations}
                >
                  <option value="">
                    {loadingAssociations ? 'Loading associations...' : 'Select Association'}
                  </option>

                  {!loadingAssociations && associations.length > 0 && (
                    associations.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))
                  )}

                  {!loadingAssociations && associations.length === 0 && (
                    <option disabled>No associations found</option>
                  )}
                </select>
              </div>

              {/* PASSWORD */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                <div className="relative">
                  <Lock className="w-5 h-5 absolute left-3 top-3.5 text-gray-400" />
                  <input
                    type="password"
                    value={registerData.password || ''}
                    onChange={e => handleChange('password', e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    required
                  />
                </div>
              </div>

              {/* CONFIRM PASSWORD */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
                <div className="relative">
                  <Lock className="w-5 h-5 absolute left-3 top-3.5 text-gray-400" />
                  <input
                    type="password"
                    value={registerData.confirmPassword || ''}
                    onChange={e => handleChange('confirmPassword', e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    required
                  />
                </div>
              </div>

              {/* SUBMIT */}
              <button
                type="submit"
                disabled={loadingAssociations}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 shadow-lg transition-all disabled:opacity-50"
              >
                Create Account
              </button>

              <div className="text-center">
                <p className="text-sm text-gray-600">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setShowRegister(false)}
                    className="text-blue-600 hover:text-blue-800 font-semibold"
                  >
                    Sign in
                  </button>
                </p>
              </div>

            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
