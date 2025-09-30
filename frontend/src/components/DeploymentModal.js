import React, { useState, useEffect } from 'react';

const DeploymentModal = ({ job, onClose, onDeploy, user }) => {
  const [selectedTarget, setSelectedTarget] = useState('');
  const [environment, setEnvironment] = useState('production');
  const [autoDeploy, setAutoDeploy] = useState(true);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentTargets, setDeploymentTargets] = useState([]);
  const [showSettings, setShowSettings] = useState(false);

  // Load deployment targets when modal opens
  useEffect(() => {
    const fetchDeploymentTargets = async () => {
      if (user) {
        try {
          const token = localStorage.getItem('token');
          const response = await fetch('http://localhost:8000/deployment-settings', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            setDeploymentTargets(data.settings || []);
            if (data.settings && data.settings.length > 0) {
              setSelectedTarget(data.settings[0].id);
            }
          } else {
            console.error('Failed to fetch deployment settings');
            // Fallback to localStorage
            const configs = JSON.parse(localStorage.getItem(`deployment_configs_${user.username}`) || '[]');
            setDeploymentTargets(configs);
            if (configs.length > 0) {
              setSelectedTarget(configs[0].id);
            }
          }
        } catch (error) {
          console.error('Error fetching deployment targets:', error);
          // Fallback to localStorage
          const configs = JSON.parse(localStorage.getItem(`deployment_configs_${user.username}`) || '[]');
          setDeploymentTargets(configs);
          if (configs.length > 0) {
            setSelectedTarget(configs[0].id);
          }
        }
      }
    };
    
    fetchDeploymentTargets();
  }, [user]);

  const handleDeploy = async () => {
    if (!selectedTarget && deploymentTargets.length > 0) {
      alert('Please select a deployment target.');
      return;
    }

    // Prevent double-clicking
    if (isDeploying) {
      return;
    }

    setIsDeploying(true);
    try {
      const selectedConfig = deploymentTargets.find(target => target.id === selectedTarget);
      await onDeploy(job.id, {
        environment,
        auto_deploy: autoDeploy,
        deployment_target: selectedConfig,
        target_id: selectedTarget
      });
      
      // Only close modal on successful deployment
      onClose();
    } catch (error) {
      console.error('Deployment failed:', error);
      // Don't close modal on error - let user see the error and try again
    } finally {
      setIsDeploying(false);
    }
  };

  const getDeploymentTypeIcon = (type) => {
    const icons = {
      'Docker': '🐳',
      'Kubernetes': '☸️',
      'AWS': '☁️',
      'Azure': '🌐',
      'GCP': '🌍',
      'SSH': '🔐',
      'FTP': '📁',
      'Netlify': '🌐',
      'Vercel': '▲'
    };
    return icons[type] || '🚀';
  };

  const getEnvironmentColor = (env) => {
    const colors = {
      'production': '#dc3545',
      'staging': '#ffc107',
      'development': '#28a745',
      'testing': '#17a2b8'
    };
    return colors[env] || '#6c757d';
  };

  const modalStyles = {
    overlay: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    },
    modal: {
      backgroundColor: 'white',
      borderRadius: '12px',
      padding: '24px',
      maxWidth: '500px',
      width: '90%',
      boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)'
    },
    header: {
      marginBottom: '20px'
    },
    title: {
      fontSize: '1.5em',
      fontWeight: 'bold',
      color: '#333',
      marginBottom: '8px'
    },
    subtitle: {
      color: '#666',
      fontSize: '0.9em'
    },
    section: {
      marginBottom: '20px'
    },
    label: {
      display: 'block',
      marginBottom: '8px',
      fontWeight: '500',
      color: '#333'
    },
    select: {
      width: '100%',
      padding: '10px',
      border: '2px solid #ddd',
      borderRadius: '8px',
      fontSize: '0.9em'
    },
    checkbox: {
      marginRight: '8px'
    },
    checkboxLabel: {
      display: 'flex',
      alignItems: 'center',
      color: '#333',
      cursor: 'pointer'
    },
    jobInfo: {
      backgroundColor: '#f8f9fa',
      padding: '15px',
      borderRadius: '8px',
      marginBottom: '20px',
      border: '1px solid #e9ecef'
    },
    jobInfoTitle: {
      fontWeight: '500',
      marginBottom: '8px',
      color: '#333'
    },
    jobInfoItem: {
      fontSize: '0.85em',
      color: '#666',
      marginBottom: '4px'
    },
    actions: {
      display: 'flex',
      gap: '12px',
      justifyContent: 'flex-end'
    },
    button: {
      padding: '10px 20px',
      border: 'none',
      borderRadius: '8px',
      fontSize: '0.9em',
      fontWeight: '500',
      cursor: 'pointer',
      transition: 'all 0.3s ease'
    },
    cancelButton: {
      backgroundColor: '#f8f9fa',
      color: '#666',
      border: '1px solid #ddd'
    },
    deployButton: {
      backgroundColor: '#28a745',
      color: 'white',
      boxShadow: '0 2px 8px rgba(40, 167, 69, 0.3)'
    },
    targetCard: {
      border: '2px solid #e9ecef',
      borderRadius: '8px',
      padding: '12px',
      marginBottom: '8px',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      backgroundColor: '#f8f9fa'
    },
    targetCardSelected: {
      border: '2px solid #007bff',
      backgroundColor: '#e3f2fd'
    },
    targetHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '8px'
    },
    targetName: {
      fontWeight: '600',
      color: '#333',
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    },
    targetDetails: {
      fontSize: '0.85em',
      color: '#666',
      display: 'flex',
      gap: '15px',
      flexWrap: 'wrap'
    },
    environmentBadge: {
      padding: '2px 8px',
      borderRadius: '12px',
      fontSize: '0.75em',
      fontWeight: '500',
      color: 'white'
    },
    noTargetsMessage: {
      textAlign: 'center',
      padding: '30px',
      color: '#666',
      backgroundColor: '#f8f9fa',
      borderRadius: '8px',
      border: '2px dashed #ddd'
    },
    settingsButton: {
      backgroundColor: '#6c757d',
      color: 'white',
      padding: '8px 16px',
      borderRadius: '6px',
      fontSize: '0.85em',
      textDecoration: 'none',
      display: 'inline-block',
      marginTop: '10px'
    }
  };

  return (
    <div style={modalStyles.overlay} onClick={onClose}>
      <div style={modalStyles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={modalStyles.header}>
          <h2 style={modalStyles.title}>🚀 Deploy Job</h2>
          <p style={modalStyles.subtitle}>Configure deployment settings for this job</p>
        </div>

        <div style={modalStyles.jobInfo}>
          <div style={modalStyles.jobInfoTitle}>Job Information</div>
          <div style={modalStyles.jobInfoItem}>
            <strong>Repository:</strong> {job.repository_url}
          </div>
          <div style={modalStyles.jobInfoItem}>
            <strong>Branch:</strong> {job.branch}
          </div>
          <div style={modalStyles.jobInfoItem}>
            <strong>Status:</strong> {job.status}
          </div>
          {job.commit_message && (
            <div style={modalStyles.jobInfoItem}>
              <strong>Commit:</strong> {job.commit_message}
            </div>
          )}
        </div>

        {/* Deployment Target Selection */}
        <div style={modalStyles.section}>
          <label style={modalStyles.label}>🎯 Select Deployment Target</label>
          {deploymentTargets.length === 0 ? (
            <div style={modalStyles.noTargetsMessage}>
              <div style={{fontSize: '1.2em', marginBottom: '10px'}}>⚙️ No Deployment Targets Configured</div>
              <div style={{marginBottom: '15px'}}>
                You need to configure at least one deployment target before deploying jobs.
              </div>
              <div style={{fontSize: '0.9em', color: '#888'}}>
                Click "⚙️ Deploy Settings" in the dashboard header to add deployment targets like AWS, Docker, SSH, etc.
              </div>
            </div>
          ) : (
            <div>
              {deploymentTargets.map((target) => (
                <div
                  key={target.id}
                  style={{
                    ...modalStyles.targetCard,
                    ...(selectedTarget === target.id ? modalStyles.targetCardSelected : {})
                  }}
                  onClick={() => setSelectedTarget(target.id)}
                >
                  <div style={modalStyles.targetHeader}>
                    <div style={modalStyles.targetName}>
                      <span>{getDeploymentTypeIcon(target.type)}</span>
                      <span>{target.name}</span>
                      <input
                        type="radio"
                        checked={selectedTarget === target.id}
                        onChange={() => setSelectedTarget(target.id)}
                        style={{marginLeft: 'auto'}}
                      />
                    </div>
                    <span 
                      style={{
                        ...modalStyles.environmentBadge,
                        backgroundColor: getEnvironmentColor(target.environment)
                      }}
                    >
                      {target.environment?.toUpperCase() || 'PROD'}
                    </span>
                  </div>
                  <div style={modalStyles.targetDetails}>
                    <span><strong>Type:</strong> {target.type}</span>
                    <span><strong>Host:</strong> {target.host}</span>
                    {target.port && <span><strong>Port:</strong> {target.port}</span>}
                    {target.username && <span><strong>User:</strong> {target.username}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={modalStyles.section}>
          <label style={modalStyles.label}>Deployment Environment</label>
          <select 
            style={modalStyles.select}
            value={environment}
            onChange={(e) => setEnvironment(e.target.value)}
          >
            <option value="production">🏭 Production</option>
            <option value="staging">🧪 Staging</option>
            <option value="development">🔧 Development</option>
          </select>
        </div>

        <div style={modalStyles.section}>
          <label style={modalStyles.checkboxLabel}>
            <input
              type="checkbox"
              style={modalStyles.checkbox}
              checked={autoDeploy}
              onChange={(e) => setAutoDeploy(e.target.checked)}
            />
            Auto-deploy after build completion
          </label>
        </div>

        <div style={modalStyles.actions}>
          <button
            style={{...modalStyles.button, ...modalStyles.cancelButton}}
            onClick={onClose}
            disabled={isDeploying}
          >
            Cancel
          </button>
          <button
            style={{
              ...modalStyles.button, 
              ...modalStyles.deployButton,
              opacity: (deploymentTargets.length === 0 || isDeploying) ? 0.6 : 1,
              cursor: (deploymentTargets.length === 0 || isDeploying) ? 'not-allowed' : 'pointer'
            }}
            onClick={handleDeploy}
            disabled={isDeploying || deploymentTargets.length === 0}
            title={deploymentTargets.length === 0 ? 'Configure deployment targets first' : 'Deploy to selected target'}
          >
            {isDeploying ? '🔄 Deploying...' : 
             deploymentTargets.length === 0 ? '⚙️ Configure Targets First' : 
             '🚀 Deploy'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeploymentModal;
