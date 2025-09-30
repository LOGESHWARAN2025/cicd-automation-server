import React, { useState, useEffect, useCallback } from 'react';
import { X, Download, RefreshCw } from 'lucide-react';
import { jobsAPI } from '../services/api';

const LogsModal = ({ job, isOpen, onClose }) => {
  const [logs, setLogs] = useState('');
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const fetchLogs = useCallback(async () => {
    if (!job) return;
    
    setLoading(true);
    try {
      const response = await jobsAPI.getJobLogs(job.id);
      setLogs(response.data.logs || 'No logs available');
    } catch (error) {
      console.error('Error fetching logs:', error);
      setLogs('Error fetching logs');
    } finally {
      setLoading(false);
    }
  }, [job]);

  useEffect(() => {
    if (isOpen && job) {
      fetchLogs();
    }
  }, [isOpen, job, fetchLogs]);

  useEffect(() => {
    let interval;
    if (autoRefresh && job && (job.status === 'running' || job.status === 'queued')) {
      interval = setInterval(fetchLogs, 2000); // Refresh every 2 seconds
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh, job, fetchLogs]);

  const downloadLogs = () => {
    const element = document.createElement('a');
    const file = new Blob([logs], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `job-${job.id}-logs.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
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
      maxWidth: '900px',
      width: '100%',
      maxHeight: '90vh',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '25px 30px',
      borderBottom: '1px solid #e0e0e0',
      background: '#f8f9fa'
    },
    headerLeft: {
      display: 'flex',
      flexDirection: 'column'
    },
    title: {
      fontSize: '1.3em',
      fontWeight: 'bold',
      color: '#333',
      marginBottom: '5px'
    },
    subtitle: {
      fontSize: '0.9em',
      color: '#666'
    },
    headerRight: {
      display: 'flex',
      alignItems: 'center',
      gap: '10px'
    },
    button: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      padding: '8px 15px',
      borderRadius: '8px',
      fontSize: '0.85em',
      fontWeight: '500',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      border: '1px solid #ddd'
    },
    refreshButton: {
      background: '#4CAF50',
      color: 'white',
      border: 'none'
    },
    downloadButton: {
      background: '#2196F3',
      color: 'white',
      border: 'none'
    },
    closeButton: {
      background: 'transparent',
      border: 'none',
      padding: '8px',
      borderRadius: '50%',
      cursor: 'pointer',
      color: '#666'
    },
    content: {
      flex: 1,
      padding: '20px',
      overflow: 'auto',
      background: '#1a1a1a',
      color: '#00ff00',
      fontFamily: 'monospace',
      fontSize: '0.9em',
      lineHeight: '1.4'
    },
    loadingText: {
      textAlign: 'center',
      color: '#666',
      fontStyle: 'italic',
      padding: '40px'
    }
  };

  return (
    <div style={inlineStyles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={inlineStyles.modal}>
        {/* Header */}
        <div style={inlineStyles.header}>
          <div style={inlineStyles.headerLeft}>
            <h2 style={inlineStyles.title}>📋 Job Logs</h2>
            <p style={inlineStyles.subtitle}>
              {job?.repository_url?.split('/').pop()?.replace('.git', '') || 'Unknown Repository'} - {job?.branch}
            </p>
          </div>
          <div style={inlineStyles.headerRight}>
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              style={{
                ...inlineStyles.button,
                background: autoRefresh ? '#e3f2fd' : '#f5f5f5',
                color: autoRefresh ? '#1976d2' : '#666',
                borderColor: autoRefresh ? '#90caf9' : '#ddd'
              }}
            >
              <RefreshCw style={{
                width: '16px', 
                height: '16px',
                animation: autoRefresh ? 'spin 1s linear infinite' : 'none'
              }} />
              <span>Auto Refresh</span>
            </button>
            <button
              onClick={fetchLogs}
              disabled={loading}
              style={{
                ...inlineStyles.button,
                ...inlineStyles.refreshButton,
                opacity: loading ? 0.5 : 1,
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              <RefreshCw style={{
                width: '16px', 
                height: '16px',
                animation: loading ? 'spin 1s linear infinite' : 'none'
              }} />
              <span>Refresh</span>
            </button>
            <button
              onClick={downloadLogs}
              style={{
                ...inlineStyles.button,
                ...inlineStyles.downloadButton
              }}
            >
              <Download style={{width: '16px', height: '16px'}} />
              <span>Download</span>
            </button>
            <button
              onClick={onClose}
              style={inlineStyles.closeButton}
            >
              <X style={{width: '20px', height: '20px'}} />
            </button>
          </div>
        </div>

        {/* Job Info */}
        <div style={{
          padding: '20px 30px',
          background: '#f8f9fa',
          borderBottom: '1px solid #e0e0e0'
        }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '15px',
            fontSize: '0.9em'
          }}>
            <div>
              <span style={{fontWeight: '500', color: '#333'}}>Status:</span>
              <span style={{
                marginLeft: '8px',
                padding: '4px 8px',
                borderRadius: '4px',
                fontSize: '0.8em',
                fontWeight: '500',
                background: job?.status === 'success' ? '#d4edda' : 
                           job?.status === 'failed' ? '#f8d7da' :
                           job?.status === 'running' ? '#d1ecf1' : '#fff3cd',
                color: job?.status === 'success' ? '#155724' :
                       job?.status === 'failed' ? '#721c24' :
                       job?.status === 'running' ? '#0c5460' : '#856404'
              }}>
                {job?.status?.toUpperCase()}
              </span>
            </div>
            <div>
              <span style={{fontWeight: '500', color: '#333'}}>Job ID:</span>
              <code style={{
                marginLeft: '8px',
                fontSize: '0.8em',
                background: '#e9ecef',
                padding: '2px 6px',
                borderRadius: '3px'
              }}>
                {job?.id?.substring(0, 8)}...
              </code>
            </div>
            <div>
              <span style={{fontWeight: '500', color: '#333'}}>Branch:</span>
              <span style={{marginLeft: '8px'}}>{job?.branch}</span>
            </div>
            <div>
              <span style={{fontWeight: '500', color: '#333'}}>Author:</span>
              <span style={{marginLeft: '8px'}}>{job?.author || 'Unknown'}</span>
            </div>
          </div>
        </div>

        {/* Logs Content */}
        <div style={{
          flex: 1,
          padding: '20px',
          overflow: 'hidden'
        }}>
          <div style={{
            height: '100%',
            background: '#1a1a1a',
            borderRadius: '8px',
            padding: '15px',
            overflow: 'auto'
          }}>
            <pre style={{
              color: '#00ff00',
              fontSize: '0.85em',
              fontFamily: 'monospace',
              whiteSpace: 'pre-wrap',
              margin: 0
            }}>
              {loading ? (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: '#666'
                }}>
                  <RefreshCw style={{
                    width: '16px', 
                    height: '16px',
                    animation: 'spin 1s linear infinite'
                  }} />
                  <span>Loading logs...</span>
                </div>
              ) : (
                logs || 'No logs available'
              )}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '15px 30px',
          borderTop: '1px solid #e0e0e0',
          background: '#f8f9fa'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.85em',
            color: '#666'
          }}>
            <div>
              {job?.error_message && (
                <span style={{color: '#dc3545', fontWeight: '500'}}>
                  ⚠️ Error: {job.error_message}
                </span>
              )}
            </div>
            <div>
              Last updated: {new Date().toLocaleTimeString()}
            </div>
          </div>
        </div>
      </div>
      
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default LogsModal;
