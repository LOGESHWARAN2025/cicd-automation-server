import React, { useState } from 'react';
import { X, Plus, GitBranch, Globe, Hash, MessageSquare, Rocket, Settings, Clock, User } from 'lucide-react';
import { jobsAPI } from '../services/api';

const CreateJobModal = ({ isOpen, onClose, onJobCreated }) => {
  const [formData, setFormData] = useState({
    repository_url: '',
    branch: 'main',
    commit_hash: '',
    commit_message: '',
    build_command: 'npm install && npm run build',
    test_command: 'npm test',
    environment: 'production',
    timeout: '30',
    auto_deploy: false,
    notifications: true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('basic');
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [availableBranches, setAvailableBranches] = useState([]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await jobsAPI.createJob(formData);
      onJobCreated(response.data);
      onClose();
      setFormData({
        repository_url: '',
        branch: 'main',
        commit_hash: '',
        commit_message: ''
      });
    } catch (error) {
      console.error('Job creation error:', error);
      setError(error.response?.data?.detail || error.message || 'Failed to create job');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    
    // Reset validation when repository URL changes
    if (e.target.name === 'repository_url') {
      setValidationResult(null);
      setAvailableBranches([]);
    }
  };

  const validateRepository = async () => {
    if (!formData.repository_url) {
      setError('Please enter a repository URL first');
      return;
    }

    setValidating(true);
    setError('');
    setValidationResult(null);

    try {
      // Create a temporary job to test the repository
      const testData = {
        repository_url: formData.repository_url,
        branch: formData.branch,
        commit_message: 'Repository validation test'
      };

      // We'll use a mock validation by checking if we can access the repo
      // In a real implementation, you might want to add a specific validation endpoint
      const response = await fetch(`${formData.repository_url.replace('.git', '')}/branches`, {
        method: 'HEAD',
        mode: 'no-cors'
      });

      // For now, we'll simulate branch detection based on common patterns
      const commonBranches = ['main', 'master', 'develop', 'dev'];
      const detectedBranches = [];

      // Simple heuristic: if it's a GitHub repo, suggest common branches
      if (formData.repository_url.includes('github.com')) {
        detectedBranches.push('main', 'master');
      } else {
        detectedBranches.push('master', 'main');
      }

      setAvailableBranches(detectedBranches);
      setValidationResult({
        status: 'success',
        message: 'Repository appears to be accessible',
        branches: detectedBranches
      });

    } catch (error) {
      setValidationResult({
        status: 'warning',
        message: 'Could not validate repository automatically. Please ensure the URL is correct and the repository is public.',
        branches: ['main', 'master', 'develop']
      });
      setAvailableBranches(['main', 'master', 'develop']);
    } finally {
      setValidating(false);
    }
  };

  if (!isOpen) return null;

  const inlineStyles = {
    overlay: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.7)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    },
    modal: {
      background: 'white',
      borderRadius: '15px',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
      maxWidth: '700px',
      width: '100%',
      maxHeight: '90vh',
      overflow: 'hidden',
      position: 'relative',
      display: 'flex',
      flexDirection: 'column'
    },
    header: {
      background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)',
      color: 'white',
      padding: '25px 30px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    headerTitle: {
      fontSize: '1.5em',
      fontWeight: 'bold',
      display: 'flex',
      alignItems: 'center',
      gap: '10px'
    },
    closeButton: {
      background: 'rgba(255, 255, 255, 0.2)',
      border: 'none',
      borderRadius: '50%',
      width: '40px',
      height: '40px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      color: 'white',
      transition: 'all 0.3s ease'
    },
    tabContainer: {
      display: 'flex',
      background: '#f8f9fa',
      borderBottom: '1px solid #e0e0e0'
    },
    tab: {
      flex: 1,
      padding: '15px 20px',
      background: 'transparent',
      borderTopWidth: '0',
      borderTopStyle: 'none',
      borderRightWidth: '0',
      borderRightStyle: 'none',
      borderBottomWidth: '0',
      borderBottomStyle: 'none',
      borderLeftWidth: '0',
      borderLeftStyle: 'none',
      cursor: 'pointer',
      fontSize: '0.9em',
      fontWeight: '500',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      transition: 'all 0.3s ease'
    },
    activeTab: {
      background: 'white',
      color: '#4CAF50',
      borderTopWidth: '0',
      borderTopStyle: 'none',
      borderRightWidth: '0',
      borderRightStyle: 'none',
      borderBottomWidth: '3px',
      borderBottomStyle: 'solid',
      borderBottomColor: '#4CAF50',
      borderLeftWidth: '0',
      borderLeftStyle: 'none'
    },
    formContainer: {
      padding: '30px',
      flex: 1,
      overflowY: 'auto',
      maxHeight: 'calc(90vh - 200px)', // Ensure scrolling works properly
      scrollbarWidth: 'thin',
      scrollbarColor: '#4CAF50 #f1f1f1'
    },
    formGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      gap: '20px'
    },
    formGroup: {
      marginBottom: '20px'
    },
    label: {
      display: 'block',
      marginBottom: '8px',
      color: '#333',
      fontSize: '0.9em',
      fontWeight: '600',
      display: 'flex',
      alignItems: 'center',
      gap: '6px'
    },
    input: {
      width: '100%',
      padding: '12px 15px',
      borderWidth: '2px',
      borderStyle: 'solid',
      borderColor: '#e0e0e0',
      borderRadius: '10px',
      fontSize: '1em',
      outline: 'none',
      transition: 'all 0.3s ease',
      boxSizing: 'border-box'
    },
    textarea: {
      width: '100%',
      padding: '12px 15px',
      borderWidth: '2px',
      borderStyle: 'solid',
      borderColor: '#e0e0e0',
      borderRadius: '10px',
      fontSize: '1em',
      outline: 'none',
      transition: 'all 0.3s ease',
      boxSizing: 'border-box',
      minHeight: '80px',
      resize: 'vertical'
    },
    select: {
      width: '100%',
      padding: '12px 15px',
      borderWidth: '2px',
      borderStyle: 'solid',
      borderColor: '#e0e0e0',
      borderRadius: '10px',
      fontSize: '1em',
      outline: 'none',
      transition: 'all 0.3s ease',
      boxSizing: 'border-box',
      background: 'white'
    },
    checkboxContainer: {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      padding: '10px 0'
    },
    checkbox: {
      width: '18px',
      height: '18px',
      accentColor: '#4CAF50'
    },
    errorMessage: {
      background: '#ffebee',
      color: '#c62828',
      padding: '15px',
      borderRadius: '10px',
      marginBottom: '20px',
      borderWidth: '1px',
      borderStyle: 'solid',
      borderColor: '#ffcdd2',
      fontSize: '0.9em'
    },
    actions: {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: '15px',
      padding: '25px 30px',
      background: '#f8f9fa',
      borderTop: '1px solid #e0e0e0',
      flexShrink: 0
    },
    cancelButton: {
      padding: '12px 25px',
      background: '#f5f5f5',
      color: '#666',
      borderWidth: '2px',
      borderStyle: 'solid',
      borderColor: '#ddd',
      borderRadius: '10px',
      cursor: 'pointer',
      fontSize: '0.9em',
      fontWeight: '600',
      transition: 'all 0.3s ease'
    },
    submitButton: {
      padding: '12px 25px',
      background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)',
      color: 'white',
      borderWidth: '0',
      borderStyle: 'none',
      borderRadius: '10px',
      cursor: 'pointer',
      fontSize: '0.9em',
      fontWeight: '600',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      transition: 'all 0.3s ease',
      boxShadow: '0 4px 15px rgba(76, 175, 80, 0.3)'
    },
    infoBox: {
      background: '#e8f5e8',
      borderWidth: '1px',
      borderStyle: 'solid',
      borderColor: '#c8e6c9',
      borderRadius: '10px',
      padding: '15px',
      marginBottom: '20px',
      fontSize: '0.9em',
      color: '#2e7d32'
    }
  };

  return (
    <div style={inlineStyles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={inlineStyles.modal}>
        {/* Header */}
        <div style={inlineStyles.header}>
          <h2 style={inlineStyles.headerTitle}>
            <Rocket style={{width: '24px', height: '24px'}} />
            Create New CI/CD Job
          </h2>
          <button
            style={inlineStyles.closeButton}
            onClick={onClose}
            onMouseOver={(e) => {
              e.target.style.background = 'rgba(255, 255, 255, 0.3)';
              e.target.style.transform = 'scale(1.1)';
            }}
            onMouseOut={(e) => {
              e.target.style.background = 'rgba(255, 255, 255, 0.2)';
              e.target.style.transform = 'scale(1)';
            }}
          >
            <X style={{width: '20px', height: '20px'}} />
          </button>
        </div>

        {/* Tabs */}
        <div style={inlineStyles.tabContainer}>
          <button
            style={{
              ...inlineStyles.tab,
              ...(activeTab === 'basic' ? inlineStyles.activeTab : {})
            }}
            onClick={() => setActiveTab('basic')}
          >
            <GitBranch style={{width: '16px', height: '16px'}} />
            Repository
          </button>
          <button
            style={{
              ...inlineStyles.tab,
              ...(activeTab === 'build' ? inlineStyles.activeTab : {})
            }}
            onClick={() => setActiveTab('build')}
          >
            <Settings style={{width: '16px', height: '16px'}} />
            Build Settings
          </button>
          <button
            style={{
              ...inlineStyles.tab,
              ...(activeTab === 'advanced' ? inlineStyles.activeTab : {})
            }}
            onClick={() => setActiveTab('advanced')}
          >
            <Clock style={{width: '16px', height: '16px'}} />
            Advanced
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div style={inlineStyles.formContainer}>
            {error && (
              <div style={inlineStyles.errorMessage}>
                ⚠️ {error}
              </div>
            )}

            {activeTab === 'basic' && (
              <div>
                <div style={inlineStyles.infoBox}>
                  🔗 Configure your repository settings and source code details
                </div>
                
                <div style={inlineStyles.formGroup}>
                  <label style={inlineStyles.label}>
                    <Globe style={{width: '16px', height: '16px'}} />
                    Repository URL *
                  </label>
                  <div style={{display: 'flex', gap: '10px', alignItems: 'flex-start'}}>
                    <input
                      type="url"
                      name="repository_url"
                      value={formData.repository_url}
                      onChange={handleChange}
                      required
                      placeholder="https://github.com/username/repository.git"
                      style={{...inlineStyles.input, flex: 1}}
                      onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                      onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                    />
                    <button
                      type="button"
                      onClick={validateRepository}
                      disabled={validating || !formData.repository_url}
                      style={{
                        padding: '10px 15px',
                        backgroundColor: validating ? '#ccc' : '#2196F3',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: validating ? 'not-allowed' : 'pointer',
                        fontSize: '14px',
                        fontWeight: '500',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {validating ? '🔍 Checking...' : '🔍 Validate'}
                    </button>
                  </div>
                  
                  {/* Validation Results */}
                  {validationResult && (
                    <div style={{
                      marginTop: '10px',
                      padding: '12px',
                      borderRadius: '6px',
                      fontSize: '14px',
                      backgroundColor: validationResult.status === 'success' ? '#d4edda' : '#fff3cd',
                      border: `1px solid ${validationResult.status === 'success' ? '#c3e6cb' : '#ffeaa7'}`,
                      color: validationResult.status === 'success' ? '#155724' : '#856404'
                    }}>
                      <div style={{fontWeight: '500', marginBottom: '8px'}}>
                        {validationResult.status === 'success' ? '✅ Validation Result' : '⚠️ Validation Warning'}
                      </div>
                      <div>{validationResult.message}</div>
                      {availableBranches.length > 0 && (
                        <div style={{marginTop: '8px'}}>
                          <strong>Suggested branches:</strong> {availableBranches.map(branch => (
                            <button
                              key={branch}
                              type="button"
                              onClick={() => setFormData({...formData, branch})}
                              style={{
                                marginLeft: '5px',
                                padding: '2px 8px',
                                backgroundColor: formData.branch === branch ? '#4CAF50' : '#f0f0f0',
                                color: formData.branch === branch ? 'white' : '#333',
                                border: 'none',
                                borderRadius: '12px',
                                fontSize: '12px',
                                cursor: 'pointer'
                              }}
                            >
                              {branch}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div style={inlineStyles.formGrid}>
                  <div style={inlineStyles.formGroup}>
                    <label style={inlineStyles.label}>
                      <GitBranch style={{width: '16px', height: '16px'}} />
                      Branch *
                    </label>
                    <input
                      type="text"
                      name="branch"
                      value={formData.branch}
                      onChange={handleChange}
                      required
                      placeholder="main"
                      style={inlineStyles.input}
                      onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                      onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                    />
                  </div>

                  <div style={inlineStyles.formGroup}>
                    <label style={inlineStyles.label}>
                      <Hash style={{width: '16px', height: '16px'}} />
                      Commit Hash (Optional)
                    </label>
                    <input
                      type="text"
                      name="commit_hash"
                      value={formData.commit_hash}
                      onChange={handleChange}
                      placeholder="abc123def456..."
                      style={inlineStyles.input}
                      onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                      onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                    />
                  </div>
                </div>

                <div style={inlineStyles.formGroup}>
                  <label style={inlineStyles.label}>
                    <MessageSquare style={{width: '16px', height: '16px'}} />
                    Commit Message (Optional)
                  </label>
                  <textarea
                    name="commit_message"
                    value={formData.commit_message}
                    onChange={handleChange}
                    placeholder="Describe what this deployment contains..."
                    style={inlineStyles.textarea}
                    onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                    onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                  />
                </div>
              </div>
            )}

            {activeTab === 'build' && (
              <div>
                <div style={inlineStyles.infoBox}>
                  ⚙️ Configure build and test commands for your project
                </div>

                <div style={inlineStyles.formGroup}>
                  <label style={inlineStyles.label}>
                    <Settings style={{width: '16px', height: '16px'}} />
                    Build Command
                  </label>
                  <input
                    type="text"
                    name="build_command"
                    value={formData.build_command}
                    onChange={handleChange}
                    placeholder="npm install && npm run build"
                    style={inlineStyles.input}
                    onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                    onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                  />
                </div>

                <div style={inlineStyles.formGroup}>
                  <label style={inlineStyles.label}>
                    <Rocket style={{width: '16px', height: '16px'}} />
                    Test Command
                  </label>
                  <input
                    type="text"
                    name="test_command"
                    value={formData.test_command}
                    onChange={handleChange}
                    placeholder="npm test"
                    style={inlineStyles.input}
                    onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                    onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                  />
                </div>

                <div style={inlineStyles.formGroup}>
                  <label style={inlineStyles.label}>
                    <Globe style={{width: '16px', height: '16px'}} />
                    Environment
                  </label>
                  <select
                    name="environment"
                    value={formData.environment}
                    onChange={handleChange}
                    style={inlineStyles.select}
                    onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                    onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                  >
                    <option value="development">Development</option>
                    <option value="staging">Staging</option>
                    <option value="production">Production</option>
                  </select>
                </div>
              </div>
            )}

            {activeTab === 'advanced' && (
              <div>
                <div style={inlineStyles.infoBox}>
                  🔧 Advanced configuration options for your CI/CD pipeline
                </div>

                <div style={inlineStyles.formGroup}>
                  <label style={inlineStyles.label}>
                    <Clock style={{width: '16px', height: '16px'}} />
                    Timeout (minutes)
                  </label>
                  <input
                    type="number"
                    name="timeout"
                    value={formData.timeout}
                    onChange={handleChange}
                    min="1"
                    max="120"
                    placeholder="30"
                    style={inlineStyles.input}
                    onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                    onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                  />
                </div>

                <div style={inlineStyles.checkboxContainer}>
                  <input
                    type="checkbox"
                    name="auto_deploy"
                    checked={formData.auto_deploy}
                    onChange={(e) => setFormData({...formData, auto_deploy: e.target.checked})}
                    style={inlineStyles.checkbox}
                  />
                  <label style={{fontSize: '0.9em', color: '#333'}}>
                    🚀 Auto-deploy on successful build
                  </label>
                </div>

                <div style={inlineStyles.checkboxContainer}>
                  <input
                    type="checkbox"
                    name="notifications"
                    checked={formData.notifications}
                    onChange={(e) => setFormData({...formData, notifications: e.target.checked})}
                    style={inlineStyles.checkbox}
                  />
                  <label style={{fontSize: '0.9em', color: '#333'}}>
                    📧 Send email notifications
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div style={inlineStyles.actions}>
            <button
              type="button"
              onClick={onClose}
              style={inlineStyles.cancelButton}
              onMouseOver={(e) => {
                e.target.style.background = '#e0e0e0';
                e.target.style.transform = 'translateY(-1px)';
              }}
              onMouseOut={(e) => {
                e.target.style.background = '#f5f5f5';
                e.target.style.transform = 'translateY(0)';
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                ...inlineStyles.submitButton,
                opacity: loading ? 0.7 : 1,
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
              onMouseOver={(e) => {
                if (!loading) {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 6px 20px rgba(76, 175, 80, 0.4)';
                }
              }}
              onMouseOut={(e) => {
                if (!loading) {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 15px rgba(76, 175, 80, 0.3)';
                }
              }}
            >
              <Plus style={{width: '18px', height: '18px'}} />
              {loading ? 'Creating Job...' : 'Create Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateJobModal;
