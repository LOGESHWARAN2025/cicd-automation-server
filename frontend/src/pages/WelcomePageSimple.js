import React from 'react';

const WelcomePageSimple = ({ onShowAuth }) => {
  const inlineStyles = {
    body: {
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      margin: 0,
      padding: '20px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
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
      textAlign: 'center'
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
      textAlign: 'center'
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
    jobsSection: {
      padding: '20px'
    },
    jobCard: {
      background: 'white',
      border: '1px solid #ddd',
      borderRadius: '8px',
      padding: '15px',
      marginBottom: '10px',
      boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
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
      fontSize: '0.9em'
    },
    status: {
      padding: '4px 12px',
      borderRadius: '20px',
      fontSize: '0.8em',
      fontWeight: 'bold',
      textTransform: 'uppercase'
    },
    statusSuccess: {
      background: '#d4edda',
      color: '#155724'
    },
    statusFailed: {
      background: '#f8d7da',
      color: '#721c24'
    },
    statusRunning: {
      background: '#d1ecf1',
      color: '#0c5460'
    },
    statusQueued: {
      background: '#fff3cd',
      color: '#856404'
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
      fontWeight: 'bold'
    },
    noJobs: {
      textAlign: 'center',
      color: '#666',
      fontStyle: 'italic',
      padding: '40px'
    },
    welcomeSection: {
      padding: '40px 20px',
      textAlign: 'center',
      background: '#f8f9fa',
      borderTop: '1px solid #ddd'
    },
    welcomeTitle: {
      fontSize: '2em',
      marginBottom: '15px',
      color: '#333'
    },
    welcomeDescription: {
      fontSize: '1.1em',
      color: '#666',
      marginBottom: '25px',
      lineHeight: '1.6'
    },
    getStartedBtn: {
      background: '#4CAF50',
      color: 'white',
      border: 'none',
      padding: '12px 30px',
      borderRadius: '25px',
      fontSize: '1.1em',
      fontWeight: 'bold',
      cursor: 'pointer',
      boxShadow: '0 4px 15px rgba(76, 175, 80, 0.3)',
      transition: 'all 0.3s ease'
    },
    credentialsSection: {
      padding: '20px',
      background: '#f8f9fa',
      borderTop: '1px solid #ddd'
    },
    credentialsTitle: {
      fontSize: '1.3em',
      marginBottom: '15px',
      color: '#333',
      textAlign: 'center'
    },
    credentialsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
      gap: '15px',
      maxWidth: '600px',
      margin: '0 auto'
    },
    credentialCard: {
      background: 'white',
      border: '1px solid #ddd',
      borderRadius: '8px',
      padding: '15px',
      textAlign: 'center',
      boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
    },
    credentialTitle: {
      fontWeight: 'bold',
      marginBottom: '8px',
      color: '#333'
    },
    credentialDetails: {
      fontSize: '0.9em',
      color: '#666'
    }
  };

  return (
    <div style={inlineStyles.body}>
      <div style={inlineStyles.container}>
        <div style={inlineStyles.header}>
          <h1>🚀 CI/CD Monitor Dashboard</h1>
          <p>Real-time monitoring for your CI/CD automation server</p>
        </div>
        
        <div style={inlineStyles.stats}>
          <div style={inlineStyles.statCard}>
            <div style={{...inlineStyles.statNumber, color: '#28a745'}}>99.9%</div>
            <div style={inlineStyles.statLabel}>Uptime</div>
          </div>
          <div style={inlineStyles.statCard}>
            <div style={{...inlineStyles.statNumber, color: '#ffc107'}}>10M+</div>
            <div style={inlineStyles.statLabel}>Deployments</div>
          </div>
          <div style={inlineStyles.statCard}>
            <div style={{...inlineStyles.statNumber, color: '#17a2b8'}}>50K+</div>
            <div style={inlineStyles.statLabel}>Developers</div>
          </div>
          <div style={inlineStyles.statCard}>
            <div style={{...inlineStyles.statNumber, color: '#28a745'}}>24/7</div>
            <div style={inlineStyles.statLabel}>Support</div>
          </div>
        </div>

        <div style={inlineStyles.welcomeSection}>
          <h2 style={inlineStyles.welcomeTitle}>Welcome to CI/CD Platform</h2>
          <p style={inlineStyles.welcomeDescription}>
            The most advanced CI/CD platform for modern development teams. 
            Automate your deployments, monitor performance, and scale with enterprise-grade reliability.
          </p>
          <button
            style={inlineStyles.getStartedBtn}
            onClick={onShowAuth}
            onMouseOver={(e) => {
              e.target.style.background = '#45a049';
              e.target.style.transform = 'translateY(-2px)';
            }}
            onMouseOut={(e) => {
              e.target.style.background = '#4CAF50';
              e.target.style.transform = 'translateY(0)';
            }}
          >
            Get Started →
          </button>
        </div>
        
        <div style={inlineStyles.jobsSection}>
          <h2>Platform Features</h2>
          
          <div style={inlineStyles.jobCard}>
            <div style={inlineStyles.jobHeader}>
              <div>
                <span style={inlineStyles.jobId}>Git Integration</span>
                <strong>Seamless repository integration</strong>
              </div>
              <span style={{...inlineStyles.status, ...inlineStyles.statusSuccess}}>ACTIVE</span>
            </div>
            <div>
              <strong>Support:</strong> GitHub, GitLab, Bitbucket | 
              <strong>Features:</strong> Webhooks, Auto-deployment | 
              <strong>Security:</strong> Enterprise-grade
            </div>
            <div style={{marginTop: '10px'}}><strong>Description:</strong> Connect your repositories and automate your CI/CD pipeline</div>
          </div>
          
          <div style={inlineStyles.jobCard}>
            <div style={inlineStyles.jobHeader}>
              <div>
                <span style={inlineStyles.jobId}>Lightning Fast</span>
                <strong>Optimized build processes</strong>
              </div>
              <span style={{...inlineStyles.status, ...inlineStyles.statusSuccess}}>ACTIVE</span>
            </div>
            <div>
              <strong>Performance:</strong> 2x faster builds | 
              <strong>Caching:</strong> Intelligent | 
              <strong>Execution:</strong> Parallel processing
            </div>
            <div style={{marginTop: '10px'}}><strong>Description:</strong> Advanced caching and parallel execution for maximum speed</div>
          </div>
          
          <div style={inlineStyles.jobCard}>
            <div style={inlineStyles.jobHeader}>
              <div>
                <span style={inlineStyles.jobId}>Enterprise Security</span>
                <strong>Bank-grade security measures</strong>
              </div>
              <span style={{...inlineStyles.status, ...inlineStyles.statusSuccess}}>ACTIVE</span>
            </div>
            <div>
              <strong>Access Control:</strong> Role-based | 
              <strong>Compliance:</strong> SOC2, ISO27001 | 
              <strong>Monitoring:</strong> Real-time audit logs
            </div>
            <div style={{marginTop: '10px'}}><strong>Description:</strong> Comprehensive security with role-based access and audit trails</div>
          </div>
          
          <div style={inlineStyles.jobCard}>
            <div style={inlineStyles.jobHeader}>
              <div>
                <span style={inlineStyles.jobId}>Advanced Analytics</span>
                <strong>Comprehensive insights and metrics</strong>
              </div>
              <span style={{...inlineStyles.status, ...inlineStyles.statusSuccess}}>ACTIVE</span>
            </div>
            <div>
              <strong>Metrics:</strong> Build performance | 
              <strong>Insights:</strong> Deployment trends | 
              <strong>Reports:</strong> Custom dashboards
            </div>
            <div style={{marginTop: '10px'}}><strong>Description:</strong> Deep insights into build performance and deployment metrics</div>
          </div>
        </div>

      </div>
      
      <button 
        style={inlineStyles.refreshBtn}
        onClick={onShowAuth}
        onMouseOver={(e) => {
          e.target.style.background = '#0056b3';
          e.target.style.transform = 'translateY(-2px)';
        }}
        onMouseOut={(e) => {
          e.target.style.background = '#007bff';
          e.target.style.transform = 'translateY(0)';
        }}
      >
        🚪 Login
      </button>
    </div>
  );
};

export default WelcomePageSimple;
