import React, { useState, useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import LogsModal from '../components/LogsModal';
import CreateJobModal from '../components/CreateJobModal';
import DeploymentModal from '../components/DeploymentModal';
import DeploymentSettings from '../components/DeploymentSettings';
import { jobsAPI, userAPI } from '../services/api';

const AdminDashboardStyled = ({ user, onLogout }) => {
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
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [deployJob, setDeployJob] = useState(null);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [autoRefresh] = useState(true);
  const [showDeploymentSettings, setShowDeploymentSettings] = useState(false);
  const [activeTab, setActiveTab] = useState('jobs'); // 'jobs' or 'users'
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  // eslint-disable-next-line no-unused-vars
  const [userError, setUserError] = useState('');
  // eslint-disable-next-line no-unused-vars
  const [userSuccess, setUserSuccess] = useState('');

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

  const handleDeployJob = (job) => {
    // Open deployment modal instead of direct deployment
    setDeployJob(job);
    setShowDeployModal(true);
  };

  const handleDeployConfirm = async (jobId, deploymentConfig) => {
    try {
      let response;
      let deploymentMethod = 'dedicated endpoint';
      
      try {
        // First, try the dedicated deployment endpoint
        response = await jobsAPI.deployJob(jobId, deploymentConfig);
      } catch (deployError) {
        // If deployment endpoint doesn't exist (404), fall back to rerun
        if (deployError.response?.status === 404) {
          console.log('Deployment endpoint not found, falling back to rerun method');
          response = await jobsAPI.deployJobViaRerun(jobId);
          deploymentMethod = 'rerun method';
        } else {
          throw deployError; // Re-throw other errors
        }
      }
      
      console.log('Deploy response:', response);
      fetchJobs();
      fetchStats();
      alert(`Deployment initiated successfully using ${deploymentMethod}! Check the jobs list for the new deployment job.`);
      
    } catch (error) {
      console.error('Error deploying job:', error);
      const errorMessage = error.response?.data?.detail || error.response?.data?.message || error.message;
      
      // Provide more specific error messages based on the actual error
      if (error.response?.status === 400) {
        if (errorMessage.includes('Can only deploy successful jobs')) {
          alert(`❌ Deployment Failed: Only successful jobs can be deployed.\n\n` +
                `Current job status: ${deployJob?.status || 'unknown'}\n\n` +
                `To deploy this job:\n` +
                `1. First ensure the job runs successfully\n` +
                `2. Fix any repository or build issues\n` +
                `3. Rerun the job until it succeeds\n` +
                `4. Then try deploying again`);
        } else {
          alert(`Deployment failed: ${errorMessage}`);
        }
      } else if (error.response?.status === 404) {
        alert(`Deployment failed: Job not found. The job may have been deleted.`);
      } else if (error.response?.status === 403) {
        alert(`Deployment failed: You don't have permission to deploy this job.`);
      } else if (error.response?.status === 500) {
        alert(`Deployment failed: Server error. Please try again later or contact support.`);
      } else {
        alert(`Failed to deploy job: ${errorMessage}`);
      }
      throw error; // Re-throw to let modal handle it
    }
  };

  // User Management Functions
  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const response = await userAPI.getAllUsers();
      setUsers(response.data.users);
      setUserError('');
    } catch (error) {
      console.error('Error fetching users:', error);
      setUserError('Failed to load users');
    } finally {
      setUsersLoading(false);
    }
  };

  const handleDeleteUser = async (username) => {
    try {
      await userAPI.deleteUser(username);
      setUserSuccess(`User '${username}' deleted successfully`);
      setDeleteConfirm(null);
      fetchUsers(); // Refresh the list
      
      // Clear success message after 3 seconds
      setTimeout(() => setUserSuccess(''), 3000);
    } catch (error) {
      console.error('Error deleting user:', error);
      setUserError(error.response?.data?.detail || 'Failed to delete user');
      setDeleteConfirm(null);
    }
  };

  const handleToggleAdmin = async (username) => {
    try {
      const response = await userAPI.toggleAdminStatus(username);
      setUserSuccess(response.data.message);
      fetchUsers(); // Refresh the list
      
      // Clear success message after 3 seconds
      setTimeout(() => setUserSuccess(''), 3000);
    } catch (error) {
      console.error('Error toggling admin status:', error);
      setUserError(error.response?.data?.detail || 'Failed to update user status');
    }
  };

  // Load users when switching to users tab
  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab]);

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.repository_url.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.branch.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (job.author && job.author.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesSearch;
  });

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return { background: '#d4edda', color: '#155724' };
      case 'failed': return { background: '#f8d7da', color: '#721c24' };
      case 'running': return { background: '#d1ecf1', color: '#0c5460' };
      case 'queued': return { background: '#fff3cd', color: '#856404' };
      case 'cancelled': return { background: '#f8f9fa', color: '#6c757d' };
      default: return { background: '#f8f9fa', color: '#6c757d' };
    }
  };

  const inlineStyles = {
    body: {
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      margin: 0,
      padding: '20px',
      backgroundColor: '#b2beb5',
      minHeight: '100vh'
    },
    container: {
      maxWidth: '1200px',
      margin: '0 auto',
      background: 'white',
      borderRadius: '10px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
      overflow: 'hidden'
    },
    header: {
      background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)',
      color: 'white',
      padding: '20px',
      textAlign: 'left',
      position: 'relative'
    },
    headerContent: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      maxWidth: '1160px',
      margin: '0 auto'
    },
    headerLeft: {
      textAlign: 'left'
    },
    headerTitle: {
      fontSize: '2em',
      margin: '0 0 5px 0',
      fontWeight: 'bold'
    },
    headerSubtitle: {
      fontSize: '1.1em',
      margin: '0 0 10px 0',
      opacity: 0.9
    },
    headerFeatures: {
      display: 'flex',
      gap: '20px',
      fontSize: '0.9em',
      opacity: 0.8
    },
    headerRight: {
      display: 'flex',
      alignItems: 'center',
      gap: '15px'
    },
    userInfo: {
      textAlign: 'right'
    },
    userName: {
      fontWeight: 'bold',
      marginBottom: '5px'
    },
    userRole: {
      fontSize: '0.9em',
      opacity: 0.8
    },
    button: {
      background: 'rgba(255,255,255,0.2)',
      color: 'white',
      border: '1px solid rgba(255,255,255,0.3)',
      padding: '10px 15px',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '0.9em',
      fontWeight: '500',
      transition: 'all 0.3s ease'
    },
    primaryButton: {
      background: '#4CAF50',
      color: 'white',
      border: 'none',
      padding: '10px 20px',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '0.9em',
      fontWeight: 'bold',
      transition: 'all 0.3s ease',
      boxShadow: '0 2px 10px rgba(76, 175, 80, 0.3)'
    },
    tabButton: {
      background: 'rgba(255,255,255,0.1)',
      color: 'white',
      border: '1px solid rgba(255,255,255,0.2)',
      padding: '8px 16px',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: '0.85em',
      fontWeight: '500',
      transition: 'all 0.3s ease',
      marginRight: '10px'
    },
    activeTab: {
      background: 'rgba(255,255,255,0.3)',
      border: '1px solid rgba(255,255,255,0.5)'
    },
    stats: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '20px',
      padding: '20px',
      background: '#f8f9fa'
    },
    statCard: {
      background: 'white',
      padding: '20px',
      borderRadius: '8px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      textAlign: 'center',
      transition: 'transform 0.3s ease'
    },
    statNumber: {
      fontSize: '2em',
      fontWeight: 'bold',
      marginBottom: '5px'
    },
    statLabel: {
      color: '#666',
      fontSize: '0.9em'
    },
    controlsSection: {
      padding: '20px',
      background: '#f8f9fa',
      borderTop: '1px solid #e0e0e0'
    },
    controls: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '15px'
    },
    controlsLeft: {
      display: 'flex',
      alignItems: 'center',
      gap: '15px',
      flexWrap: 'wrap'
    },
    controlsRight: {
      display: 'flex',
      alignItems: 'center',
      gap: '10px'
    },
    select: {
      background: 'white',
      border: '2px solid #ddd',
      borderRadius: '8px',
      padding: '8px 12px',
      fontSize: '0.9em',
      fontWeight: '500'
    },
    input: {
      background: 'white',
      border: '2px solid #ddd',
      borderRadius: '8px',
      padding: '8px 12px',
      fontSize: '0.9em',
      width: '200px'
    },
    badge: {
      background: 'rgba(76, 175, 80, 0.1)',
      color: '#4CAF50',
      border: '2px solid rgba(76, 175, 80, 0.3)',
      padding: '8px 15px',
      borderRadius: '8px',
      fontSize: '0.85em',
      fontWeight: 'bold',
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    },
    contentSection: {
      padding: '20px'
    },
    sectionTitle: {
      fontSize: '1.5em',
      marginBottom: '20px',
      color: '#333'
    },
    jobCard: {
      background: 'white',
      border: '1px solid #ddd',
      borderRadius: '8px',
      padding: '15px',
      marginBottom: '10px',
      boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease'
    },
    userCard: {
      background: 'white',
      border: '1px solid #ddd',
      borderRadius: '8px',
      padding: '15px',
      marginBottom: '10px',
      boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease'
    },
    cardHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '10px'
    },
    jobId: {
      fontFamily: 'monospace',
      background: '#f0f0f0',
      padding: '2px 6px',
      borderRadius: '3px',
      fontSize: '0.9em',
      marginRight: '10px'
    },
    jobUrl: {
      fontWeight: 'bold',
      color: '#333'
    },
    status: {
      padding: '4px 12px',
      borderRadius: '20px',
      fontSize: '0.8em',
      fontWeight: 'bold',
      textTransform: 'uppercase'
    },
    details: {
      color: '#666',
      fontSize: '0.9em',
      marginBottom: '10px'
    },
    actions: {
      display: 'flex',
      gap: '8px',
      marginTop: '10px'
    },
    actionButton: {
      background: '#f8f9fa',
      border: '1px solid #ddd',
      padding: '6px 12px',
      borderRadius: '6px',
      fontSize: '0.8em',
      cursor: 'pointer',
      transition: 'all 0.2s ease'
    },
    deleteButton: {
      background: '#dc3545',
      color: 'white',
      border: 'none'
    },
    noItems: {
      textAlign: 'center',
      color: '#666',
      fontStyle: 'italic',
      padding: '40px'
    },
    emptyState: {
      textAlign: 'center',
      padding: '60px 20px',
      color: '#666'
    },
    emptyStateTitle: {
      fontSize: '1.5em',
      marginBottom: '15px',
      color: '#333'
    },
    emptyStateDescription: {
      fontSize: '1.1em',
      marginBottom: '25px',
      lineHeight: '1.6'
    },
    refreshBtn: {
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      background: '#4CAF50',
      color: 'white',
      border: 'none',
      padding: '15px 20px',
      borderRadius: '50px',
      cursor: 'pointer',
      boxShadow: '0 4px 15px rgba(76,175,80,0.3)',
      fontWeight: 'bold',
      fontSize: '0.9em',
      transition: 'all 0.3s ease'
    },
    modal: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    },
    modalContent: {
      background: 'white',
      borderRadius: '12px',
      padding: '24px',
      maxWidth: '400px',
      width: '90%',
      boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
    },
    enhancedControlsSection: {
      background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
      borderRadius: '20px',
      padding: '25px',
      marginBottom: '25px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
      border: '1px solid rgba(76, 175, 80, 0.1)'
    },
    controlsContainer: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '20px'
    },
    enhancedControlsLeft: {
      display: 'flex',
      alignItems: 'center',
      gap: '20px',
      flexWrap: 'wrap'
    },
    enhancedControlsRight: {
      display: 'flex',
      alignItems: 'center',
      gap: '15px',
      flexWrap: 'wrap'
    },
    filterGroup: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px'
    },
    filterIcon: {
      width: '45px',
      height: '45px',
      background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)',
      borderRadius: '12px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 4px 15px rgba(76, 175, 80, 0.3)',
      color: 'white'
    },
    filterSelect: {
      background: 'white',
      border: '2px solid #ddd',
      borderRadius: '12px',
      padding: '12px 16px',
      fontSize: '0.95em',
      fontWeight: '500',
      minWidth: '160px',
      cursor: 'pointer',
      boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
      transition: 'all 0.3s ease',
      outline: 'none'
    },
    adminBadge: {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      background: 'linear-gradient(135deg, rgba(76, 175, 80, 0.1) 0%, rgba(69, 160, 73, 0.1) 100%)',
      border: '2px solid rgba(76, 175, 80, 0.3)',
      borderRadius: '12px',
      padding: '12px 18px',
      boxShadow: '0 4px 15px rgba(76, 175, 80, 0.1)'
    },
    adminBadgeIcon: {
      width: '12px',
      height: '12px',
      borderRadius: '50%',
      background: '#4CAF50'
    },
    adminBadgeText: {
      fontSize: '0.9em',
      fontWeight: '600',
      color: '#2e7d32'
    },
    createButton: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '12px',
      padding: '12px 20px',
      fontSize: '0.95em',
      fontWeight: '600',
      cursor: 'pointer',
      boxShadow: '0 4px 15px rgba(76, 175, 80, 0.3)',
      transition: 'all 0.3s ease',
      outline: 'none'
    },
    searchGroup: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px'
    },
    searchIcon: {
      width: '45px',
      height: '45px',
      background: 'linear-gradient(135deg, #17a2b8 0%, #138496 100%)',
      borderRadius: '12px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 4px 15px rgba(23, 162, 184, 0.3)',
      color: 'white'
    },
    searchInput: {
      background: 'white',
      border: '2px solid #ddd',
      borderRadius: '12px',
      padding: '12px 16px',
      fontSize: '0.95em',
      fontWeight: '400',
      width: '280px',
      boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
      transition: 'all 0.3s ease',
      outline: 'none'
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
    <div style={inlineStyles.body}>
      <div style={inlineStyles.container}>
        {/* Header */}
        <div style={inlineStyles.header}>
          <div style={inlineStyles.headerContent}>
            <div style={inlineStyles.headerLeft}>
              <h1 style={inlineStyles.headerTitle}>👑 Administrator Dashboard</h1>
              <p style={inlineStyles.headerSubtitle}>
                Welcome back, {user?.username}! Full system access and management controls.
              </p>
              <div style={inlineStyles.headerFeatures}>
                <span>👑 System Admin</span>
                <span>👥 All Users</span>
                <span>📊 Full Analytics</span>
              </div>
              
              {/* Tab Navigation */}
              <div style={{marginTop: '15px'}}>
                <button
                  style={{...inlineStyles.tabButton, ...(activeTab === 'jobs' ? inlineStyles.activeTab : {})}}
                  onClick={() => setActiveTab('jobs')}
                  onMouseOver={(e) => {
                    e.target.style.background = 'rgba(255,255,255,0.2)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.background = activeTab === 'jobs' ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)';
                  }}
                >
                  💼 Jobs Management
                </button>
                <button
                  style={{...inlineStyles.tabButton, ...(activeTab === 'users' ? inlineStyles.activeTab : {})}}
                  onClick={() => setActiveTab('users')}
                  onMouseOver={(e) => {
                    e.target.style.background = 'rgba(255,255,255,0.2)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.background = activeTab === 'users' ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)';
                  }}
                >
                  👥 User Management
                </button>
              </div>
            </div>
            <div style={inlineStyles.headerRight}>
              <div style={inlineStyles.userInfo}>
                <div style={inlineStyles.userName}>{user?.username}</div>
                <div style={inlineStyles.userRole}>👑 Administrator</div>
              </div>
              <button
                style={inlineStyles.button}
                onClick={() => setShowDeploymentSettings(true)}
                onMouseOver={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.3)';
                  e.target.style.transform = 'translateY(-1px)';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.2)';
                  e.target.style.transform = 'translateY(0)';
                }}
              >
                ⚙️ Deploy Settings
              </button>
              <button
                style={inlineStyles.button}
                onClick={onLogout}
                onMouseOver={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.3)';
                  e.target.style.transform = 'translateY(-1px)';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.2)';
                  e.target.style.transform = 'translateY(0)';
                }}
              >
                🚪 Logout
              </button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div style={inlineStyles.stats}>
          <div 
            style={inlineStyles.statCard}
            onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-3px)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <div style={{...inlineStyles.statNumber, color: '#28a745'}}>{stats.total_jobs}</div>
            <div style={inlineStyles.statLabel}>Total Jobs</div>
          </div>
          <div 
            style={inlineStyles.statCard}
            onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-3px)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <div style={{...inlineStyles.statNumber, color: '#ffc107'}}>{stats.queued_jobs}</div>
            <div style={inlineStyles.statLabel}>Queued</div>
          </div>
          <div 
            style={inlineStyles.statCard}
            onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-3px)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <div style={{...inlineStyles.statNumber, color: '#17a2b8'}}>{stats.running_jobs}</div>
            <div style={inlineStyles.statLabel}>Running</div>
          </div>
          <div 
            style={inlineStyles.statCard}
            onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-3px)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <div style={{...inlineStyles.statNumber, color: '#28a745'}}>{stats.success_jobs}</div>
            <div style={inlineStyles.statLabel}>Success</div>
          </div>
          <div 
            style={inlineStyles.statCard}
            onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-3px)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <div style={{...inlineStyles.statNumber, color: '#dc3545'}}>{stats.failed_jobs}</div>
            <div style={inlineStyles.statLabel}>Failed</div>
          </div>
        </div>


        {/* Professional Admin Controls */}
        <div style={inlineStyles.enhancedControlsSection}>
          <div style={inlineStyles.controlsContainer}>
            {/* Left Side - Filters and Status */}
            <div style={inlineStyles.enhancedControlsLeft}>
              {/* Filter Dropdown */}
              <div style={inlineStyles.filterGroup}>
                <div style={inlineStyles.filterIcon}>
                  <span style={{fontSize: '1.2em'}}>🔍</span>
                </div>
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  style={inlineStyles.filterSelect}
                  onMouseOver={(e) => e.target.style.boxShadow = '0 8px 25px rgba(76, 175, 80, 0.2)'}
                  onMouseOut={(e) => e.target.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)'}
                >
                  <option value="all">🔍 All Jobs</option>
                  <option value="queued">⏳ Queued</option>
                  <option value="running">🔄 Running</option>
                  <option value="success">✅ Success</option>
                  <option value="failed">❌ Failed</option>
                  <option value="cancelled">⏹️ Cancelled</option>
                </select>
              </div>
              
              {/* Admin Badge */}
              <div style={inlineStyles.adminBadge}>
                <div style={inlineStyles.adminBadgeIcon}></div>
                <span style={inlineStyles.adminBadgeText}>👑 Admin View (All Jobs & Users)</span>
              </div>
            </div>
            
            {/* Right Side - Actions and Search */}
            <div style={inlineStyles.enhancedControlsRight}>
              {/* Create Job Button */}
              <button
                onClick={() => setShowCreateModal(true)}
                style={inlineStyles.createButton}
                onMouseOver={(e) => {
                  e.target.style.background = 'linear-gradient(135deg, #45a049 0%, #3d8b40 100%)';
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 8px 25px rgba(76, 175, 80, 0.4)';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)';
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 15px rgba(76, 175, 80, 0.3)';
                }}
              >
                <span style={{fontSize: '1.1em'}}>➕</span>
                <span>Create Job</span>
              </button>
              
              {/* Search Section */}
              <div style={inlineStyles.searchGroup}>
                <div style={inlineStyles.searchIcon}>
                  <span style={{fontSize: '1.1em'}}>🔍</span>
                </div>
                <input
                  type="text"
                  placeholder="🔍 Search jobs, branches, authors..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={inlineStyles.searchInput}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#4CAF50';
                    e.target.style.boxShadow = '0 0 0 3px rgba(76, 175, 80, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#ddd';
                    e.target.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)';
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Conditional Content based on active tab */}
        {activeTab === 'jobs' && (
          <>
            {/* Jobs Grid */}
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
              </div>
            ) : (
              <div className="job-grid">
                {filteredJobs.length === 0 ? (
                  <div className="col-span-full text-center py-12">
                    <div className="text-gray-400 text-lg">No jobs found matching your criteria</div>
                  </div>
                ) : (
                  filteredJobs.map((job) => (
                    <div key={job.id} className="job-card bg-white rounded-xl border border-gray-200 p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-lg flex items-center justify-center">
                            <span>🌿</span>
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
                          onClick={() => handleViewLogs(job)}
                          className="flex-1 flex items-center justify-center space-x-1 bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg text-xs font-medium transition-all"
                        >
                          <span>📋</span>
                          <span>Logs</span>
                        </button>
                        
                        {/* Deploy Button - Visual indicator based on job status */}
                        <button
                          onClick={() => handleDeployJob(job)}
                          className={`flex-1 flex items-center justify-center space-x-1 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                            job.status === 'success' 
                              ? 'bg-green-100 hover:bg-green-200 text-green-700' 
                              : 'bg-gray-100 hover:bg-yellow-100 text-gray-600 opacity-70'
                          }`}
                          title={job.status === 'success' ? 'Deploy this successful job' : `Cannot deploy ${job.status} job - only successful jobs can be deployed`}
                        >
                          <span>{job.status === 'success' ? '🚀' : '⚠️'}</span>
                          <span>Deploy</span>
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
                            <span>🔄</span>
                            <span>Rerun</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'users' && (
          <>
            {/* Users Grid */}
            {usersLoading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredUsers.length === 0 ? (
                  <div className="col-span-full text-center py-12">
                    <div className="text-6xl mb-4">👥</div>
                    <div className="text-gray-400 text-lg">No users found matching your criteria</div>
                  </div>
                ) : (
                  filteredUsers.map((userItem) => (
                    <div
                      key={userItem.username}
                      className="bg-white border border-gray-200 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                    >
                      {/* User Header */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-xl flex items-center justify-center">
                            {userItem.is_admin ? (
                              <span className="text-white text-xl">👑</span>
                            ) : (
                              <span className="text-white text-xl">👤</span>
                            )}
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{userItem.username}</h3>
                            <div className="flex items-center space-x-1 text-sm text-gray-600">
                              <span>📧</span>
                              <span>{userItem.email}</span>
                            </div>
                          </div>
                        </div>
                        {userItem.is_admin ? (
                          <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200">
                            👑 Admin
                          </span>
                        ) : (
                          <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                            👤 User
                          </span>
                        )}
                      </div>

                      {/* User Actions */}
                      <div className="flex space-x-2">
                        {/* Toggle Admin Status */}
                        <button
                          onClick={() => handleToggleAdmin(userItem.username)}
                          className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            userItem.is_admin
                              ? 'bg-orange-100 hover:bg-orange-200 text-orange-700'
                              : 'bg-purple-100 hover:bg-purple-200 text-purple-700'
                          }`}
                        >
                          {userItem.is_admin ? (
                            <>
                              <span>🛡️❌</span>
                              <span>Remove Admin</span>
                            </>
                          ) : (
                            <>
                              <span>🛡️</span>
                              <span>Make Admin</span>
                            </>
                          )}
                        </button>

                        {/* Delete User */}
                        <button
                          onClick={() => setDeleteConfirm(userItem.username)}
                          className="flex items-center justify-center space-x-2 bg-red-100 hover:bg-red-200 text-red-700 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                        >
                          <span>🗑️</span>
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>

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

      {showDeployModal && deployJob && (
        <DeploymentModal
          job={deployJob}
          user={user}
          onClose={() => {
            setShowDeployModal(false);
            setDeployJob(null);
          }}
          onDeploy={handleDeployConfirm}
        />
      )}

      {showDeploymentSettings && (
        <DeploymentSettings
          isOpen={showDeploymentSettings}
          onClose={() => setShowDeploymentSettings(false)}
          user={user}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Confirm Deletion</h3>
                <p className="text-sm text-gray-600">This action cannot be undone</p>
              </div>
            </div>
            
            <p className="text-gray-700 mb-6">
              Are you sure you want to delete user <strong>"{deleteConfirm}"</strong>? 
              This will permanently remove their account and all associated data.
            </p>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteUser(deleteConfirm)}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-all"
              >
                Delete User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardStyled;
