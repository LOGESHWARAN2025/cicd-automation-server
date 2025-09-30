import React, { useState } from 'react';
import { X, User, Lock, Mail, Eye, EyeOff, Monitor, Cpu, GitBranch } from 'lucide-react';

const AuthModal = ({ isOpen, onClose, onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const payload = isLogin 
        ? { username: formData.username, password: formData.password }
        : formData;

      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Authentication failed');
      }

      if (isLogin) {
        // Store token and user info
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('tokenType', data.token_type);
        onLogin(data);
      } else {
        // Registration successful, switch to login
        setIsLogin(true);
        setFormData({ username: '', email: '', password: '' });
        setError('Registration successful! Please login.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setFormData({ username: '', email: '', password: '' });
    setError('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 overflow-hidden border border-gray-200">
        <div className="flex min-h-[500px]">
          {/* Left Side - Form */}
          <div className="w-full lg:w-1/2 p-6 lg:p-8 bg-white">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-1">
                  {isLogin ? 'Welcome Back' : 'Create Account'}
                </h2>
                <p className="text-gray-600 text-sm">
                  {isLogin ? 'Access your CI/CD dashboard' : 'Join our automation platform'}
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 transition-colors p-2 rounded-md hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Tab Switcher */}
            <div className="flex bg-gray-100 rounded-md p-1 mb-5">
              <button
                onClick={() => {
                  setIsLogin(true);
                  setFormData({ username: '', email: '', password: '' });
                  setError('');
                }}
                className={`flex-1 py-2 px-3 rounded-sm text-sm font-medium transition-all ${
                  isLogin 
                    ? 'bg-white text-gray-900 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setIsLogin(false);
                  setFormData({ username: '', email: '', password: '' });
                  setError('');
                }}
                className={`flex-1 py-2 px-3 rounded-sm text-sm font-medium transition-all ${
                  !isLogin 
                    ? 'bg-white text-gray-900 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Register
              </button>
            </div>

            {error && (
              <div className="mb-5 p-3 bg-red-50 border border-red-200 text-red-800 rounded-md text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Username
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleInputChange}
                    className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white text-gray-900"
                    placeholder="Enter username"
                    required
                  />
                </div>
              </div>

              {!isLogin && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white text-gray-900"
                      placeholder="Enter email address"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className="w-full pl-9 pr-10 py-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white text-gray-900"
                    placeholder="Enter password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-6 rounded-md font-medium transition-colors focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Processing...
                  </div>
                ) : (
                  isLogin ? 'Sign In' : 'Create Account'
                )}
              </button>
            </form>

            {isLogin && (
              <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-sm text-slate-700 font-medium mb-2">Demo Credentials</p>
                <div className="space-y-1">
                  <p className="text-xs text-slate-600">Admin: <code className="bg-white px-2 py-1 rounded border text-slate-800">admin / admin123</code></p>
                  <p className="text-xs text-slate-600">User: <code className="bg-white px-2 py-1 rounded border text-slate-800">user / user123</code></p>
                </div>
              </div>
            )}
          </div>

          {/* Right Side - Professional Illustration */}
          <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 items-center justify-center p-12 relative overflow-hidden">
            {/* Subtle Background Pattern */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-20 right-20 w-32 h-32 border border-slate-400 rounded-full"></div>
              <div className="absolute bottom-20 left-20 w-24 h-24 border border-slate-400 rounded-full"></div>
              <div className="absolute top-1/2 left-1/4 w-16 h-16 border border-slate-400 rounded-full"></div>
            </div>
            
            {/* Main Content */}
            <div className="relative z-10 text-center text-white">
              <div className="mb-8">
                {/* Professional Monitor Illustration */}
                <div className="relative mx-auto w-72 h-44 bg-slate-900 rounded-lg shadow-2xl border border-slate-600">
                  {/* Screen */}
                  <div className="absolute inset-2 bg-slate-800 rounded-md overflow-hidden border border-slate-600">
                    <div className="p-3">
                      <div className="flex items-center space-x-1 mb-3">
                        <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                        <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                        <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <GitBranch size={12} className="text-slate-400" />
                          <div className="h-1.5 bg-slate-600 rounded w-20"></div>
                          <div className="h-1.5 bg-green-500 rounded w-8"></div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Cpu size={12} className="text-slate-400" />
                          <div className="h-1.5 bg-slate-600 rounded w-24"></div>
                          <div className="h-1.5 bg-blue-500 rounded w-6"></div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Monitor size={12} className="text-slate-400" />
                          <div className="h-1.5 bg-slate-600 rounded w-16"></div>
                          <div className="h-1.5 bg-orange-500 rounded w-10"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  {/* Monitor Stand */}
                  <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-16 h-3 bg-slate-700 rounded-b-lg"></div>
                  <div className="absolute -bottom-5 left-1/2 transform -translate-x-1/2 w-24 h-2 bg-slate-600 rounded-full"></div>
                </div>
              </div>
              
              <h3 className="text-xl font-semibold text-white mb-3">
                Enterprise CI/CD Platform
              </h3>
              <p className="text-slate-300 leading-relaxed text-sm mb-8">
                Professional automation tools for modern development teams. 
                Streamline deployments, monitor performance, and scale with confidence.
              </p>
              
              {/* Feature Icons */}
              <div className="flex justify-center space-x-6">
                <div className="text-center">
                  <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center mb-2 border border-slate-600">
                    <GitBranch className="text-slate-300" size={18} />
                  </div>
                  <p className="text-xs text-slate-400">Version Control</p>
                </div>
                <div className="text-center">
                  <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center mb-2 border border-slate-600">
                    <Cpu className="text-slate-300" size={18} />
                  </div>
                  <p className="text-xs text-slate-400">Automation</p>
                </div>
                <div className="text-center">
                  <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center mb-2 border border-slate-600">
                    <Monitor className="text-slate-300" size={18} />
                  </div>
                  <p className="text-xs text-slate-400">Monitoring</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
