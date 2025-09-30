import React, { useState, useEffect } from 'react';
import { Plus, RefreshCw, Filter, Search, LogOut, GitBranch, Monitor, Settings, Shield, BarChart3 } from 'lucide-react';
import LogsModal from '../components/LogsModal';
import CreateJobModal from '../components/CreateJobModal';
import DeploymentSettings from '../components/DeploymentSettings';
import { jobsAPI, userAPI } from '../services/api';

const AdminDashboard = ({ user, onLogout }) => {
  const [jobs, setJobs] = useState([]);
  const [stats, setStats] = useState({
    total_jobs: 0,
    queued_jobs: 0,
    running_jobs: 0,
    success_jobs: 0,
    failed_jobs: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [autoRefresh] = useState(true);
  const [activeTab, setActiveTab] = useState('jobs'); // 'jobs' or 'users'
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [showDeploymentSettings, setShowDeploymentSettings] = useState(false);

  useEffect(() => {
    fetchJobs();
    fetchStats();
    if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab]);

  useEffect(() => {
    let interval;
    if (autoRefresh) {
      interval = setInterval(() => {
        fetchJobs();
        fetchStats();
      }, 5000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  const fetchJobs = async () => {
    try {
      const response = await jobsAPI.getJobs();
      let jobsData = response.data;
      
      if (filter !== 'all') {
        jobsData = jobsData.filter(job => job.status === filter);
      }
      
      setJobs(jobsData);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await jobsAPI.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchUsers = async () => {
    setUsersLoading(true);
    try {
      const response = await userAPI.getUsers();
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setUsersLoading(false);
    }
  };

  const handleCreateJob = async (jobData) => {
    try {
      await jobsAPI.createJob(jobData);
      setShowCreateModal(false);
      fetchJobs();
      fetchStats();
    } catch (error) {
      console.error('Error creating job:', error);
    }
  };

  const handleRerunJob = async (jobId) => {
    try {
      await jobsAPI.rerunJob(jobId);
      fetchJobs();
      fetchStats();
    } catch (error) {
      console.error('Error rerunning job:', error);
    }
  };

  const filteredJobs = jobs.filter(job => {
    const matchesFilter = filter === 'all' || job.status === filter;
    const matchesSearch = job.repository_url.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.branch.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (job.author && job.author.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return 'text-green-600 bg-green-50 border-green-200';
      case 'failed': return 'text-red-600 bg-red-50 border-red-200';
      case 'running': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'queued': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'cancelled': return 'text-gray-600 bg-gray-50 border-gray-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success': return '✅';
      case 'failed': return '❌';
      case 'running': return '🔄';
      case 'queued': return '⏳';
      case 'cancelled': return '⏹️';
      default: return '❓';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <main className="min-h-screen bg-gray-100 pt-8 pb-8 max-w-7xl mx-auto px-6 py-6">
        {/* Header */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent"></div>
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-32 translate-x-32"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-24 -translate-x-24"></div>
            
            <div className="relative z-10">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">👑 Administrator Dashboard</h2>
                  <p className="text-purple-100 text-lg mb-4">Welcome back, admin! Full system access and management controls.</p>
                  <div className="flex items-center space-x-6 text-purple-100">
                    <div className="flex items-center space-x-2">
                      <Shield className="w-5 h-5" />
                      <span>System Admin</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <GitBranch className="w-5 h-5" />
                      <span>All Repositories</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <BarChart3 className="w-5 h-5" />
                      <span>Full Analytics</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <button 
                    onClick={() => setShowDeploymentSettings(true)}
                    className="flex items-center space-x-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white px-4 py-2 rounded-lg text-sm font-medium border border-white/30 hover:border-white/50 transition-all duration-200 transform hover:scale-105"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Settings</span>
                  </button>
                  <button 
                    onClick={onLogout}
                    className="flex items-center space-x-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white px-4 py-2 rounded-lg text-sm font-medium border border-white/30 hover:border-white/50 transition-all duration-200 transform hover:scale-105"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-8">
          <div className="bg-gradient-to-br from-slate-50 to-gray-100 rounded-xl border border-gray-200 p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
            <div className="text-3xl font-bold bg-gradient-to-r from-slate-600 to-gray-700 bg-clip-text text-transparent mb-2">
              {stats.total_jobs}
            </div>
            <div className="text-sm text-gray-600 font-medium">Total Jobs</div>
          </div>
          <div className="bg-gradient-to-br from-amber-50 to-orange-100 rounded-xl border border-amber-200 p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
            <div className="text-3xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent mb-2">
              {stats.queued_jobs}
            </div>
            <div className="text-sm text-amber-700 font-medium">Queued</div>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-cyan-100 rounded-xl border border-blue-200 p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
            <div className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-2">
              {stats.running_jobs}
            </div>
            <div className="text-sm text-blue-700 font-medium">Running</div>
          </div>
          <div className="bg-gradient-to-br from-emerald-50 to-green-100 rounded-xl border border-emerald-200 p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
            <div className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent mb-2">
              {stats.success_jobs}
            </div>
            <div className="text-sm text-emerald-700 font-medium">Success</div>
          </div>
          <div className="bg-gradient-to-br from-red-50 to-rose-100 rounded-xl border border-red-200 p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
            <div className="text-3xl font-bold bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent mb-2">
              {stats.failed_jobs}
            </div>
            <div className="text-sm text-red-700 font-medium">Failed</div>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-gradient-to-r from-white via-gray-50 to-white rounded-2xl border border-gray-200 p-6 mb-8 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                  <Filter className="w-5 h-5 text-white" />
                </div>
                <select 
                  value={filter} 
                  onChange={(e) => setFilter(e.target.value)}
                  className="bg-white border-2 border-gray-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 shadow-lg hover:shadow-xl transition-all min-w-[140px]"
                >
                  <option value="all">🔍 All Jobs</option>
                  <option value="queued">⏳ Queued</option>
                  <option value="running">🔄 Running</option>
                  <option value="success">✅ Success</option>
                  <option value="failed">❌ Failed</option>
                  <option value="cancelled">⏹️ Cancelled</option>
                </select>
              </div>
              <div className="flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold shadow-lg bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-800 border-2 border-purple-200">
                <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                <span>👑 Admin View (All Jobs)</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => setShowCreateModal(true)}
                className="flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-6 py-3 rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
              >
                <Plus className="w-4 h-4" />
                <span>Create Job</span>
              </button>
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

        {/* Jobs Grid */}
        <div className="job-grid">
          {filteredJobs.map((job) => (
            <div key={job.id} className="job-card bg-white rounded-xl border border-gray-200 p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-lg flex items-center justify-center">
                    <GitBranch className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-sm">
                      {job.repository_url.split('/').pop()}
                    </h3>
                    <p className="text-xs text-gray-500">#{job.id}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(job.status)}`}>
                  {getStatusIcon(job.status)} {job.status}
                </span>
              </div>
              
              <div className="space-y-2 mb-4">
                <div className="flex items-center text-xs text-gray-600">
                  <span className="font-medium">Branch:</span>
                  <span className="ml-2 bg-gray-100 px-2 py-1 rounded">{job.branch}</span>
                </div>
                {job.author && (
                  <div className="flex items-center text-xs text-gray-600">
                    <span className="font-medium">Author:</span>
                    <span className="ml-2 bg-purple-100 text-purple-700 px-2 py-1 rounded">{job.author}</span>
                  </div>
                )}
                <div className="flex items-center text-xs text-gray-600">
                  <span className="font-medium">Created:</span>
                  <span className="ml-2">{new Date(job.created_at).toLocaleString()}</span>
                </div>
              </div>
              
              <div className="flex space-x-2 mt-auto">
                <button 
                  onClick={() => {
                    setSelectedJob(job);
                    setShowLogsModal(true);
                  }}
                  className="flex-1 flex items-center justify-center space-x-1 bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg text-xs font-medium transition-all"
                >
                  <Monitor className="w-3 h-3" />
                  <span>Logs</span>
                </button>
                <button 
                  onClick={() => handleRerunJob(job.id)}
                  className="flex-1 flex items-center justify-center space-x-1 bg-blue-100 hover:bg-blue-200 text-blue-700 px-3 py-2 rounded-lg text-xs font-medium transition-all"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Rerun</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredJobs.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📋</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No jobs found</h3>
            <p className="text-gray-500">
              {searchTerm || filter !== 'all' 
                ? 'Try adjusting your search or filter criteria.' 
                : 'Create your first CI/CD job to get started.'}
            </p>
          </div>
        )}

        {/* Modals */}
        {showLogsModal && selectedJob && (
          <LogsModal 
            job={selectedJob} 
            onClose={() => {
              setShowLogsModal(false);
              setSelectedJob(null);
            }} 
          />
        )}

        {showCreateModal && (
          <CreateJobModal 
            onClose={() => setShowCreateModal(false)}
            onSubmit={handleCreateJob}
          />
        )}

        {showDeploymentSettings && (
          <DeploymentSettings 
            onClose={() => setShowDeploymentSettings(false)}
          />
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
