import React, { useState, useEffect } from 'react';
import AuthPage from './AuthPage';
import WelcomePage from './WelcomePage';
import AdminDashboard from './AdminDashboard';
import UserDashboard from './UserDashboard';
import { jobsAPI } from '../services/api';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [showAuthPage, setShowAuthPage] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps


  const checkAuthStatus = () => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchUserProfile();
    } else {
      setLoading(false);
    }
  };

  const fetchUserProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        setIsAuthenticated(true);
      } else {
        handleLogout();
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      handleLogout();
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (authData) => {
    setIsAuthenticated(true);
    setShowAuthPage(false);
    fetchUserProfile();
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('tokenType');
    setUser(null);
    setIsAuthenticated(false);
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Show AuthPage if requested
  if (showAuthPage) {
    return (
      <AuthPage 
        onLogin={handleLogin}
        onBack={() => setShowAuthPage(false)}
      />
    );
  }

  // Show appropriate dashboard based on authentication and role
  if (isAuthenticated && user) {
    if (user.is_admin) {
      return <AdminDashboard user={user} onLogout={handleLogout} />;
    } else {
      return <UserDashboard user={user} onLogout={handleLogout} />;
    }
  }

  // Show welcome page for non-authenticated users
  return <WelcomePage onShowAuth={() => setShowAuthPage(true)} />;
};

export default Dashboard;
                    <option value="queued">⏳ Queued</option>
                    <option value="running">🔄 Running</option>
                    <option value="success">✅ Success</option>
                    <option value="failed">❌ Failed</option>
                    <option value="cancelled">⏹️ Cancelled</option>
                  </select>
                </div>
                
                {user && (
                  <div className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold shadow-lg ${
                    user.is_admin 
                      ? 'bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-800 border-2 border-purple-200' 
                      : 'bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-800 border-2 border-blue-200'
                  }`}>
                    <div className={`w-3 h-3 rounded-full ${user.is_admin ? 'bg-purple-500' : 'bg-blue-500'}`}></div>
                    <span>{user.is_admin ? '👑 Admin View (All Jobs)' : '👤 My Jobs Only'}</span>
                  </div>
                )}
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg">
                  <Search className="w-5 h-5 text-white" />
                </div>
                <input
                  type="text"
                  placeholder="🔍 Search jobs, branches, authors..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-white border-2 border-gray-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-lg hover:shadow-xl transition-all w-64"
                />
              </div>
            </div>
          </div>
        )}

        {/* Landing Page for Non-Authenticated Users */}
        {!isAuthenticated ? (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-8">

            {/* Hero Section */}
            <div className="text-center mb-8 pb-6 border-b border-white/20 rounded-xl p-8" style={{background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)'}}>
              <h1 className="text-4xl lg:text-6xl font-bold mb-6 leading-tight text-white">
                Enterprise CI/CD Platform
              </h1>
              <p className="text-xl text-white mb-10 leading-relaxed max-w-2xl mx-auto">
                🚀 Professional automation tools for modern development teams. 
                Streamline deployments, monitor performance, and scale with confidence.
              </p>
            </div>

            {/* Features and Stats Section - Side by Side */}
            <div className="mb-8">
              <div className="grid lg:grid-cols-2 gap-8">
                {/* Platform Features - Left Side */}
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Platform Features</h2>
                  <div className="space-y-4">
                    <div className="bg-white rounded-xl border border-gray-200 p-6 text-center shadow-md hover:shadow-lg transition-shadow">
                      <div className="text-3xl font-bold mb-2" style={{color: '#28a745'}}>🔗</div>
                      <div className="text-sm text-gray-600 font-medium">Version Control</div>
                      <div className="text-xs text-gray-500 mt-2 leading-relaxed">
                        Seamlessly integrate with GitHub, GitLab, and Bitbucket. Automatic triggers on commits and pull requests.
                      </div>
                    </div>
                    
                    <div className="bg-white rounded-xl border border-gray-200 p-6 text-center shadow-md hover:shadow-lg transition-shadow">
                      <div className="text-3xl font-bold mb-2" style={{color: '#28a745'}}>⚡</div>
                      <div className="text-sm text-gray-600 font-medium">Automation</div>
                      <div className="text-xs text-gray-500 mt-2 leading-relaxed">
                        Deploy to multiple environments with zero downtime. Support for Docker, Kubernetes, and cloud platforms.
                      </div>
                    </div>
                    
                    <div className="bg-white rounded-xl border border-gray-200 p-6 text-center shadow-md hover:shadow-lg transition-shadow">
                      <div className="text-3xl font-bold mb-2" style={{color: '#28a745'}}>📊</div>
                      <div className="text-sm text-gray-600 font-medium">Monitoring</div>
                      <div className="text-xs text-gray-500 mt-2 leading-relaxed">
                        Track build status, performance metrics, and deployment health with comprehensive dashboards.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Platform Statistics - Right Side */}
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Platform Statistics</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white rounded-xl border border-gray-200 p-6 text-center shadow-md hover:shadow-lg transition-shadow">
                      <div className="text-3xl font-bold mb-2 text-indigo-600">10K+</div>
                      <div className="text-sm text-gray-600 font-medium">Active Projects</div>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 p-6 text-center shadow-md hover:shadow-lg transition-shadow">
                      <div className="text-3xl font-bold mb-2 text-emerald-600">50K+</div>
                      <div className="text-sm text-gray-600 font-medium">Deployments</div>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 p-6 text-center shadow-md hover:shadow-lg transition-shadow">
                      <div className="text-3xl font-bold mb-2 text-blue-600">99.9%</div>
                      <div className="text-sm text-gray-600 font-medium">Uptime</div>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 p-6 text-center shadow-md hover:shadow-lg transition-shadow">
                      <div className="text-3xl font-bold mb-2 text-purple-600">24/7</div>
                      <div className="text-sm text-gray-600 font-medium">Support</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Authentication Section */}
            <div className="mt-8 text-center p-8 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 min-h-[200px] flex flex-col justify-center">
              <h2 className="text-xl font-bold text-gray-900 mb-3">Welcome to CI/CD Automation Server</h2>
              <p className="text-gray-600 mb-6 max-w-lg mx-auto">
                Please sign in to access your dashboard and manage your CI/CD jobs.
              </p>
              <div className="mb-4">
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="inline-flex items-center justify-center px-10 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-lg rounded-lg shadow-xl hover:shadow-2xl transition-all duration-200 transform hover:scale-105 cursor-pointer border-2 border-blue-700 min-w-[200px]"
                >
                  <User className="w-5 h-5 mr-2" />
                  Sign In
                </button>
              </div>
              <p className="text-sm text-gray-500">Use demo credentials: admin/admin123 or user/user123</p>
            </div>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
            <span className="ml-2 text-gray-600">Loading jobs...</span>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <div className="text-gray-400 mb-4">
              <Plus className="w-16 h-16 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No jobs found</h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || filter !== 'all' 
                ? 'Try adjusting your search or filter criteria.'
                : 'Get started by creating your first CI/CD job or setting up a webhook.'
              }
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Job</span>
            </button>
          </div>
        ) : (
          <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl border border-gray-200 p-8 shadow-xl">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">Recent Jobs</h2>
              <div className="flex items-center space-x-2 text-sm text-gray-500">
                <Monitor className="w-4 h-4" />
                <span>{filteredJobs.length} jobs found</span>
              </div>
            </div>
            
            <div className="grid gap-6">
              {filteredJobs.map((job, index) => (
                <div key={job.id} className="group bg-gradient-to-r from-white via-gray-50 to-white rounded-2xl p-6 border border-gray-200 hover:border-gray-300 hover:shadow-2xl transition-all duration-300 transform hover:scale-[1.02] relative overflow-hidden">
                  {/* Background decoration */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-gray-100/50 to-transparent rounded-full -translate-y-16 translate-x-16 group-hover:scale-110 transition-transform duration-500"></div>
                  
                  <div className="relative z-10">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-6 flex-1">
                        {/* Status Indicator */}
                        <div className="flex-shrink-0">
                          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg group-hover:scale-110 transition-transform duration-300 ${
                            job.status.toLowerCase() === 'success' ? 'bg-gradient-to-br from-emerald-500 to-green-600' :
                            job.status.toLowerCase() === 'failed' ? 'bg-gradient-to-br from-red-500 to-rose-600' :
                            job.status.toLowerCase() === 'running' ? 'bg-gradient-to-br from-blue-500 to-cyan-600' :
                            job.status.toLowerCase() === 'queued' ? 'bg-gradient-to-br from-amber-500 to-orange-600' :
                            'bg-gradient-to-br from-gray-500 to-slate-600'
                          }`}>
                            #{index + 1}
                          </div>
                        </div>
                        
                        {/* Job Information */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-4 mb-4">
                            <h3 className="text-xl font-bold text-gray-900 truncate group-hover:text-indigo-600 transition-colors">
                              {job.repository_url.split('/').pop() || 'Unknown Repository'}
                            </h3>
                            <div className={`px-4 py-2 rounded-xl text-sm font-bold uppercase tracking-wide shadow-sm ${
                              job.status.toLowerCase() === 'success' ? 'bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-800 border border-emerald-200' :
                              job.status.toLowerCase() === 'failed' ? 'bg-gradient-to-r from-red-100 to-rose-100 text-red-800 border border-red-200' :
                              job.status.toLowerCase() === 'running' ? 'bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-800 border border-blue-200' :
                              job.status.toLowerCase() === 'queued' ? 'bg-gradient-to-r from-amber-100 to-orange-100 text-amber-800 border border-amber-200' :
                              'bg-gradient-to-r from-gray-100 to-slate-100 text-gray-800 border border-gray-200'
                            }`}>
                              {job.status}
                            </div>
                          </div>
                          
                          {/* Job Details Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div className="flex items-center space-x-3 bg-white/60 rounded-lg p-3 border border-gray-100">
                              <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
                                <GitBranch className="w-4 h-4 text-white" />
                              </div>
                              <div>
                                <div className="text-xs text-gray-500 font-medium">Branch</div>
                                <div className="text-sm font-semibold text-gray-900">{job.branch}</div>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-3 bg-white/60 rounded-lg p-3 border border-gray-100">
                              <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-cyan-500 rounded-lg flex items-center justify-center">
                                <User className="w-4 h-4 text-white" />
                              </div>
                              <div>
                                <div className="text-xs text-gray-500 font-medium">Author</div>
                                <div className="text-sm font-semibold text-gray-900">{job.author || 'Unknown'}</div>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-3 bg-white/60 rounded-lg p-3 border border-gray-100">
                              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-pink-500 rounded-lg flex items-center justify-center">
                                <Monitor className="w-4 h-4 text-white" />
                              </div>
                              <div>
                                <div className="text-xs text-gray-500 font-medium">Created</div>
                                <div className="text-sm font-semibold text-gray-900">{new Date(job.created_at).toLocaleDateString()}</div>
                              </div>
                            </div>
                          </div>
                          
                          {/* Commit Message */}
                          {job.commit_message && (
                            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl px-4 py-3 border border-indigo-100 mt-4">
                              <div className="flex items-start space-x-3">
                                <div className="w-6 h-6 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                                  <span className="text-white text-xs">💬</span>
                                </div>
                                <div>
                                  <div className="text-xs text-indigo-600 font-medium mb-1">Commit Message</div>
                                  <div className="text-sm text-gray-700 font-medium">{job.commit_message}</div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="flex flex-col space-y-3 ml-6">
                        <button
                          onClick={() => handleViewLogs(job)}
                          className="px-6 py-3 bg-gradient-to-r from-slate-600 to-gray-700 hover:from-slate-700 hover:to-gray-800 text-white rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105 min-w-[120px]"
                        >
                          📋 View Logs
                        </button>
                        {job.status === 'RUNNING' && (
                          <button
                            onClick={() => handleCancelJob(job.id)}
                            className="px-6 py-3 bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105 min-w-[120px]"
                          >
                            ⏹️ Cancel
                          </button>
                        )}
                        {(job.status === 'FAILED' || job.status === 'CANCELLED') && (
                          <button
                            onClick={() => handleRerunJob(job.id)}
                            className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105 min-w-[120px]"
                          >
                            🔄 Rerun
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onLogin={handleLogin}
      />
      <LogsModal
        isOpen={showLogsModal}
        onClose={() => setShowLogsModal(false)}
        job={selectedJob}
      />
      <CreateJobModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onJobCreated={handleJobCreated}
      />
      <DeploymentSettings
        isOpen={showDeploymentSettings}
        onClose={() => setShowDeploymentSettings(false)}
        user={user}
      />
    </div>
  );
};

export default Dashboard;
