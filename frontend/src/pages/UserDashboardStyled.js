import React, { useState, useEffect } from 'react';
import LogsModal from '../components/LogsModal';
import CreateJobModal from '../components/CreateJobModal';
import DeploymentModal from '../components/DeploymentModal';
import DeploymentSettings from '../components/DeploymentSettings';
import { jobsAPI } from '../services/api';

const API_BASE_URL = 'http://localhost:8000';

const UserDashboardStyled = ({ user, onLogout }) => {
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
  const [showDeploymentSettings, setShowDeploymentSettings] = useState(false);
  const [deployJob, setDeployJob] = useState(null);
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
      }, 5000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh, filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchJobs = async () => {
    try {
      console.log('Fetching jobs...');
      const response = await jobsAPI.getJobs();
      console.log('Jobs response:', response);
      let jobsData = response.data;
      
      if (filter !== 'all') {
        jobsData = jobsData.filter(job => job.status === filter);
      }
      
      console.log('Filtered jobs:', jobsData);
      setJobs(jobsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      console.error('Error details:', error.response?.data || error.message);
      setLoading(false);
      
      // Show user-friendly error message
      if (error.response?.status === 401) {
        alert('Session expired. Please login again.');
        // Could redirect to login here
      } else if (error.response?.status === 403) {
        alert('Access denied. Please check your permissions.');
      } else {
        alert('Failed to load jobs. Please refresh the page.');
      }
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
      // eslint-disable-next-line no-unused-vars
      const response = await jobsAPI.rerunJob(jobId);
      fetchJobs();
      fetchStats();
      alert('Job rerun started successfully!');
    } catch (error) {
      console.error('Error rerunning job:', error);
      alert(`Failed to rerun job: ${error.response?.data?.detail || error.message}`);
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (window.confirm('Are you sure you want to delete this job? This action cannot be undone.')) {
      try {
        await jobsAPI.deleteJob(jobId);
        fetchJobs();
        fetchStats();
        alert('Job deleted successfully!');
      } catch (error) {
        console.error('Error deleting job:', error);
        const errorMessage = error.response?.data?.detail || error.message;
        if (errorMessage.includes('Cannot delete running or queued jobs')) {
          alert('Cannot delete this job: Only completed, failed, or cancelled jobs can be deleted. Please wait for the job to finish or cancel it first.');
        } else {
          alert(`Failed to delete job: ${errorMessage}`);
        }
      }
    }
  };

  const handleDeployJob = (job) => {
    // Open deployment modal instead of direct deployment
    setDeployJob(job);
    setShowDeployModal(true);
  };

  const handleDeployConfirm = async (deploymentConfig) => {
    try {
      console.log('Starting deployment for job:', deployJob?.id);
      console.log('Deployment config:', deploymentConfig);
      
      // Get auth token
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please login again.');
      }

      // Call the deployment endpoint
      const response = await fetch(`${API_BASE_URL}/jobs/${deployJob?.id}/deploy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(deploymentConfig)
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log('Deploy response:', result);
        
        // Refresh the jobs list to show the new deployment job
        fetchJobs();
        fetchStats();
        
        // Close the modal
        setShowDeployModal(false);
        setDeployJob(null);
        
        // Show success message with deployment job ID
        const deploymentJobId = result.deployment_job_id;
        alert(`✅ Deployment initiated successfully!\n\n` +
              `🆔 Deployment Job ID: ${deploymentJobId}\n` +
              `📊 Status: ${result.status}\n\n` +
              `Check the jobs list for the new deployment job progress.`);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Deployment failed');
      }
      
    } catch (error) {
      console.error('Error deploying job:', error);
      const errorMessage = error.message || 'Unknown error occurred';
      
      // Provide more specific error messages based on the actual error
      if (error.message.includes('Can only deploy successful jobs')) {
        alert(`❌ Deployment Failed: Only successful jobs can be deployed.\n\n` +
              `Current job status: ${deployJob?.status || 'unknown'}\n\n` +
              `To deploy this job:\n` +
              `1. First ensure the job runs successfully\n` +
              `2. Fix any repository or build issues\n` +
              `3. Rerun the job until it succeeds\n` +
              `4. Then try deploying again`);
      } else if (error.message.includes('already a deployment job')) {
        alert(`❌ Deployment Failed: Cannot deploy a deployment job.\n\n` +
              `This job is already a deployment job created from another job.\n` +
              `You can only deploy original successful build jobs.`);
      } else if (error.message.includes('Rate limited')) {
        alert(`⏰ Deployment Rate Limited: Too many deployments.\n\n` +
              `You can only create 3 deployments per minute.\n` +
              `Please wait a moment before trying again.\n\n` +
              `This prevents cascading deployment issues and server overload.`);
      } else if (error.message.includes('not found')) {
        alert(`❌ Deployment Failed: Job not found.\n\n` +
              `The job may have been deleted or the ID is incorrect.`);
      } else if (error.message.includes('Permission denied')) {
        alert(`❌ Deployment Failed: Permission denied.\n\n` +
              `You don't have permission to deploy this job.`);
      } else {
        alert(`❌ Deployment Failed: ${errorMessage}\n\n` +
              `Please check the job status and try again.`);
      }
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
      background: 'rgba(0, 123, 255, 0.1)',
      color: '#007bff',
      border: '2px solid rgba(0, 123, 255, 0.3)',
      padding: '8px 15px',
      borderRadius: '8px',
      fontSize: '0.85em',
      fontWeight: 'bold',
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    },
    jobsSection: {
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
    jobHeader: {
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
    jobDetails: {
      color: '#666',
      fontSize: '0.9em',
      marginBottom: '10px'
    },
    jobActions: {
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
    noJobs: {
      textAlign: 'center',
      color: '#666',
      fontStyle: 'italic',
      padding: '40px'
    },
    loadingState: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '60px 20px',
      textAlign: 'center'
    },
    spinner: {
      width: '40px',
      height: '40px',
      border: '4px solid #f3f3f3',
      borderTop: '4px solid #007bff',
      borderRadius: '50%',
      animation: 'spin 1s linear infinite',
      marginBottom: '20px'
    },
    loadingText: {
      color: '#666',
      fontSize: '1.1em',
      fontWeight: '500'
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
      background: '#007bff',
      color: 'white',
      border: 'none',
      padding: '15px 20px',
      borderRadius: '50px',
      cursor: 'pointer',
      boxShadow: '0 4px 15px rgba(0,123,255,0.3)',
      fontWeight: 'bold',
      fontSize: '0.9em',
      transition: 'all 0.3s ease'
    }
  };

  if (loading) {
    return (
      <div style={inlineStyles.body}>
        <div style={{...inlineStyles.container, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '400px'}}>
          <div style={{fontSize: '1.2em', color: '#666'}}>Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
      <div style={inlineStyles.body}>
      <div style={inlineStyles.container}>
        {/* Header */}
        <div style={inlineStyles.header}>
          <div style={inlineStyles.headerContent}>
            <div style={inlineStyles.headerLeft}>
              <h1 style={inlineStyles.headerTitle}>👤 Personal Workspace</h1>
              <p style={inlineStyles.headerSubtitle}>
                Welcome back, {user?.username}! Your personal CI/CD automation dashboard.
              </p>
              <div style={inlineStyles.headerFeatures}>
                <span>👤 Personal Projects</span>
                <span>💼 My Jobs</span>
                <span>⏰ Activity Timeline</span>
              </div>
            </div>
            <div style={inlineStyles.headerRight}>
              <div style={inlineStyles.userInfo}>
                <div style={inlineStyles.userName}>{user?.username}</div>
                <div style={inlineStyles.userRole}>👤 User</div>
              </div>
              {/* Deployment Settings Button */}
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
              {/* Logout Button */}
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
            <div style={inlineStyles.statLabel}>My Jobs</div>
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

        {/* Controls */}
        <div style={inlineStyles.controlsSection}>
          <div style={inlineStyles.controls}>
            <div style={inlineStyles.controlsLeft}>
              <select
                style={inlineStyles.select}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">🔍 All Jobs</option>
                <option value="queued">⏳ Queued</option>
                <option value="running">🔄 Running</option>
                <option value="success">✅ Success</option>
                <option value="failed">❌ Failed</option>
                <option value="cancelled">⏹️ Cancelled</option>
              </select>
              
              <div style={inlineStyles.badge}>
                <div style={{width: '8px', height: '8px', borderRadius: '50%', background: '#007bff'}}></div>
                <span>👤 My Jobs Only</span>
              </div>
            </div>
            
            <div style={inlineStyles.controlsRight}>
              <button
                style={inlineStyles.primaryButton}
                onClick={() => setShowCreateModal(true)}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 4px 15px rgba(76, 175, 80, 0.4)';
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 2px 10px rgba(76, 175, 80, 0.3)';
                }}
              >
                ➕ Create Job
              </button>
              <input
                style={inlineStyles.input}
                type="text"
                placeholder="🔍 Search my jobs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Jobs Section */}
        <div style={inlineStyles.jobsSection}>
          <h2 style={inlineStyles.sectionTitle}>My Recent Jobs</h2>
          
          {loading ? (
            <div style={inlineStyles.loadingState}>
              <div style={inlineStyles.spinner}></div>
              <div style={inlineStyles.loadingText}>Loading your jobs...</div>
            </div>
          ) : filteredJobs.length === 0 ? (
            jobs.length === 0 ? (
              <div style={inlineStyles.emptyState}>
                <div style={inlineStyles.emptyStateTitle}>🚀 Ready to get started?</div>
                <div style={inlineStyles.emptyStateDescription}>
                  Create your first CI/CD job to automate your development workflow.<br/>
                  Connect your repository and let our platform handle the rest!
                </div>
                <button
                  style={inlineStyles.primaryButton}
                  onClick={() => setShowCreateModal(true)}
                  onMouseOver={(e) => {
                    e.target.style.transform = 'translateY(-2px)';
                    e.target.style.boxShadow = '0 4px 15px rgba(76, 175, 80, 0.4)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.transform = 'translateY(0)';
                    e.target.style.boxShadow = '0 2px 10px rgba(76, 175, 80, 0.3)';
                  }}
                >
                  ➕ Create Your First Job
                </button>
              </div>
            ) : (
              <div style={inlineStyles.noJobs}>
                No jobs found matching your search criteria
              </div>
            )
          ) : (
            filteredJobs.map((job) => (
              <div 
                key={job.id} 
                style={inlineStyles.jobCard}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.15)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 5px rgba(0,0,0,0.1)';
                }}
              >
                <div style={inlineStyles.jobHeader}>
                  <div>
                    <span style={inlineStyles.jobId}>{job.id.toString().substring(0, 8)}...</span>
                    <span style={inlineStyles.jobUrl}>{job.repository_url}</span>
                  </div>
                  <span style={{...inlineStyles.status, ...getStatusColor(job.status)}}>
                    {job.status.toUpperCase()}
                  </span>
                </div>
                <div style={inlineStyles.jobDetails}>
                  <strong>Branch:</strong> {job.branch} | 
                  {job.author && <span> <strong>Author:</strong> {job.author} | </span>}
                  <strong>Created:</strong> {new Date(job.created_at).toLocaleString()}
                </div>
                {job.commit_message && (
                  <div style={{marginTop: '10px'}}>
                    <strong>Commit:</strong> {job.commit_message}
                  </div>
                )}
                
                <div style={inlineStyles.jobActions}>
                  {/* View Logs Button - Always available */}
                  <button
                    style={inlineStyles.actionButton}
                    onClick={() => handleViewLogs(job)}
                    onMouseOver={(e) => {
                      e.target.style.background = '#e3f2fd';
                      e.target.style.borderColor = '#90caf9';
                    }}
                    onMouseOut={(e) => {
                      e.target.style.background = '#f8f9fa';
                      e.target.style.borderColor = '#ddd';
                    }}
                  >
                    📋 View Logs
                  </button>
                  
                  {/* Deploy Button - Visual indicator based on job status */}
                  <button
                    style={{
                      ...inlineStyles.actionButton, 
                      color: job.status === 'success' ? '#28a745' : '#6c757d',
                      opacity: job.status === 'success' ? 1 : 0.7
                    }}
                    onClick={() => handleDeployJob(job)}
                    onMouseOver={(e) => {
                      if (job.status === 'success') {
                        e.target.style.background = '#d4edda';
                        e.target.style.borderColor = '#c3e6cb';
                      } else {
                        e.target.style.background = '#fff3cd';
                        e.target.style.borderColor = '#ffeaa7';
                      }
                    }}
                    onMouseOut={(e) => {
                      e.target.style.background = '#f8f9fa';
                      e.target.style.borderColor = '#ddd';
                    }}
                    title={job.status === 'success' ? 'Deploy this successful job' : `Cannot deploy ${job.status} job - only successful jobs can be deployed`}
                  >
                    {job.status === 'success' ? '🚀 Deploy' : '⚠️ Deploy'}
                  </button>
                  
                  {/* Delete Button - Always available */}
                  <button
                    style={{...inlineStyles.actionButton, color: '#dc3545'}}
                    onClick={() => handleDeleteJob(job.id)}
                    onMouseOver={(e) => {
                      e.target.style.background = '#f8d7da';
                      e.target.style.borderColor = '#f5c6cb';
                    }}
                    onMouseOut={(e) => {
                      e.target.style.background = '#f8f9fa';
                      e.target.style.borderColor = '#ddd';
                    }}
                  >
                    🗑️ Delete
                  </button>
                  
                  {/* Conditional Buttons */}
                  {job.status === 'running' && (
                    <button
                      style={{...inlineStyles.actionButton, color: '#ffc107'}}
                      onClick={() => handleCancelJob(job.id)}
                      onMouseOver={(e) => {
                        e.target.style.background = '#fff3cd';
                        e.target.style.borderColor = '#ffeaa7';
                      }}
                      onMouseOut={(e) => {
                        e.target.style.background = '#f8f9fa';
                        e.target.style.borderColor = '#ddd';
                      }}
                    >
                      ⏹️ Cancel
                    </button>
                  )}
                  
                  {(job.status === 'failed' || job.status === 'success' || job.status === 'cancelled') && (
                    <button
                      style={{...inlineStyles.actionButton, color: '#007bff'}}
                      onClick={() => handleRerunJob(job.id)}
                      onMouseOver={(e) => {
                        e.target.style.background = '#cce7ff';
                        e.target.style.borderColor = '#99d6ff';
                      }}
                      onMouseOut={(e) => {
                        e.target.style.background = '#f8f9fa';
                        e.target.style.borderColor = '#ddd';
                      }}
                    >
                      🔄 Rerun
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Refresh Button */}
      <button 
        style={inlineStyles.refreshBtn}
        onClick={() => {
          fetchJobs();
          fetchStats();
        }}
        onMouseOver={(e) => {
          e.target.style.background = '#0056b3';
          e.target.style.transform = 'translateY(-2px)';
        }}
        onMouseOut={(e) => {
          e.target.style.background = '#007bff';
          e.target.style.transform = 'translateY(0)';
        }}
      >
        🔄 Refresh
      </button>

      {/* Modals */}
      {showLogsModal && selectedJob && (
        <LogsModal
          job={selectedJob}
          isOpen={showLogsModal}
          onClose={() => setShowLogsModal(false)}
        />
      )}

      {showCreateModal && (
        <CreateJobModal
          isOpen={showCreateModal}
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
    </div>
    </>
  );
};

export default UserDashboardStyled;
