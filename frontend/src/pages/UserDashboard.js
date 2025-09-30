import React, { useState, useEffect } from 'react';
import { Plus, RefreshCw, Filter, Search, LogOut, GitBranch, Monitor, User, Briefcase, Clock } from 'lucide-react';
import LogsModal from '../components/LogsModal';
import CreateJobModal from '../components/CreateJobModal';
import { jobsAPI } from '../services/api';
import '../styles/JobGrid.css';

const UserDashboard = ({ user, onLogout }) => {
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

  useEffect(() => {
    fetchJobs();
    fetchStats();
  }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let interval;
    if (autoRefresh) {
      interval = setInterval(() => {
        fetchJobs();
        fetchStats();
      }, 5000); // Refresh every 5 seconds
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh, filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchJobs = async () => {
    try {
      const response = await jobsAPI.getJobs();
      let jobsData = response.data;
      
      // Apply filter
      if (filter !== 'all') {
        jobsData = jobsData.filter(job => job.status === filter);
      }
      
      setJobs(jobsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching jobs:', error);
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

  const handleViewLogs = (job) => {
    setSelectedJob(job);
    setShowLogsModal(true);
  };

  const handleCancelJob = async (jobId) => {
    try {
      await jobsAPI.cancelJob(jobId);
      fetchJobs();
      fetchStats();
    } catch (error) {
      console.error('Error cancelling job:', error);
    }
  };

  const handleRerunJob = async (jobId) => {
    try {
      console.log('Attempting to rerun job:', jobId);
      const response = await jobsAPI.rerunJob(jobId);
      console.log('Rerun response:', response);
      fetchJobs();
      fetchStats();
      alert('Job rerun started successfully!');
    } catch (error) {
      console.error('Error rerunning job:', error);
      console.error('Error details:', error.response?.data);
      alert(`Failed to rerun job: ${error.response?.data?.detail || error.message}`);
    }
  };

  const handleJobCreated = () => {
    fetchJobs();
    fetchStats();
  };

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.repository_url.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.branch.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (job.author && job.author.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesSearch;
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

  return (
    <div className="min-h-screen bg-gray-100">
      <main className="min-h-screen bg-gray-100 pt-8 pb-8 max-w-7xl mx-auto px-6 py-6">
        {/* User Welcome Section */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-600 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
            {/* Background Pattern */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent"></div>
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-32 translate-x-32"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-24 -translate-x-24"></div>
            
            <div className="relative z-10">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">🚀 Your CI/CD Workspace</h2>
                  <p className="text-blue-100 text-lg mb-4">
                    Welcome back, {user?.username}! Manage your personal projects and deployments.
                  </p>
                  <div className="flex items-center space-x-6 text-blue-100">
                    <div className="flex items-center space-x-2">
                      <User className="w-5 h-5" />
                      <span>Personal Account</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Briefcase className="w-5 h-5" />
                      <span>My Projects</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="w-5 h-5" />
                      <span>Recent Activity</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  {/* User Info */}
                  <div className="text-right">
                    <div className="text-white font-semibold">{user?.username}</div>
                    <div className="text-sm font-medium text-blue-200">👤 User Account</div>
                  </div>
                  {/* Logout Button */}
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

        {/* User Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-8">
          <div className="bg-gradient-to-br from-slate-50 to-gray-100 rounded-xl border border-gray-200 p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
            <div className="text-3xl font-bold bg-gradient-to-r from-slate-600 to-gray-700 bg-clip-text text-transparent mb-2">{stats.total_jobs}</div>
            <div className="text-sm text-gray-600 font-medium">My Jobs</div>
          </div>
          <div className="bg-gradient-to-br from-amber-50 to-orange-100 rounded-xl border border-amber-200 p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
            <div className="text-3xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent mb-2">{stats.queued_jobs}</div>
            <div className="text-sm text-amber-700 font-medium">Queued</div>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-cyan-100 rounded-xl border border-blue-200 p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
            <div className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-2">{stats.running_jobs}</div>
            <div className="text-sm text-blue-700 font-medium">Running</div>
          </div>
          <div className="bg-gradient-to-br from-emerald-50 to-green-100 rounded-xl border border-emerald-200 p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
            <div className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent mb-2">{stats.success_jobs}</div>
            <div className="text-sm text-emerald-700 font-medium">Success</div>
          </div>
          <div className="bg-gradient-to-br from-red-50 to-rose-100 rounded-xl border border-red-200 p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
            <div className="text-3xl font-bold bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent mb-2">{stats.failed_jobs}</div>
            <div className="text-sm text-red-700 font-medium">Failed</div>
          </div>
        </div>

        {/* User Controls and Filters */}
        <div className="bg-gradient-to-r from-white via-gray-50 to-white rounded-2xl border border-gray-200 p-6 mb-8 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg">
                  <Filter className="w-5 h-5 text-white" />
                </div>
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="bg-white border-2 border-gray-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-lg hover:shadow-xl transition-all min-w-[140px]"
                >
                  <option value="all">🔍 All Jobs</option>
                  <option value="queued">⏳ Queued</option>
                  <option value="running">🔄 Running</option>
                  <option value="success">✅ Success</option>
                  <option value="failed">❌ Failed</option>
                  <option value="cancelled">⏹️ Cancelled</option>
                </select>
              </div>
              
              <div className="flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold shadow-lg bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-800 border-2 border-blue-200">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                <span>👤 My Jobs Only</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white px-6 py-3 rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
              >
                <Plus className="w-4 h-4" />
                <span>New Job</span>
              </button>
              
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg">
                <Search className="w-5 h-5 text-white" />
              </div>
              <input
                type="text"
                placeholder="🔍 Search my jobs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-white border-2 border-gray-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-lg hover:shadow-xl transition-all w-64"
              />
            </div>
          </div>
        </div>

        {/* Jobs Grid */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="job-grid">
            {filteredJobs.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <div className="text-gray-400 text-lg mb-4">No jobs found</div>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="inline-flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white px-6 py-3 rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Your First Job</span>
                </button>
              </div>
            ) : (
              filteredJobs.map((job) => (
                <div key={job.id} className="job-card bg-white rounded-xl border border-gray-200 p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                        <GitBranch className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 text-sm">{job.repository_url.split('/').pop()}</h3>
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
                    <div className="flex items-center text-xs text-gray-600">
                      <span className="font-medium">Created:</span>
                      <span className="ml-2">{new Date(job.created_at).toLocaleString()}</span>
                    </div>
                    {job.updated_at && (
                      <div className="flex items-center text-xs text-gray-600">
                        <span className="font-medium">Updated:</span>
                        <span className="ml-2">{new Date(job.updated_at).toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex space-x-2 mt-auto">
                    <button
                      onClick={() => handleViewLogs(job)}
                      className="flex-1 flex items-center justify-center space-x-1 bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg text-xs font-medium transition-all"
                    >
                      <Monitor className="w-3 h-3" />
                      <span>Logs</span>
                    </button>
                    
                    {job.status === 'running' && (
                      <button
                        onClick={() => handleCancelJob(job.id)}
                        className="flex-1 flex items-center justify-center space-x-1 bg-red-100 hover:bg-red-200 text-red-700 px-3 py-2 rounded-lg text-xs font-medium transition-all"
                      >
                        <span>Cancel</span>
                      </button>
                    )}
                    
                    {(job.status === 'failed' || job.status === 'success' || job.status === 'cancelled') && (
                      <button
                        onClick={() => handleRerunJob(job.id)}
                        className="flex-1 flex items-center justify-center space-x-1 bg-blue-100 hover:bg-blue-200 text-blue-700 px-3 py-2 rounded-lg text-xs font-medium transition-all"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Rerun</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      {showLogsModal && selectedJob && (
        <LogsModal
          job={selectedJob}
          onClose={() => setShowLogsModal(false)}
        />
      )}

      {showCreateModal && (
        <CreateJobModal
          onClose={() => setShowCreateModal(false)}
          onJobCreated={handleJobCreated}
        />
      )}
    </div>
  );
};

export default UserDashboard;
