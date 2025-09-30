import React, { useState } from 'react';
import { GitBranch, Zap, Shield, BarChart3, Users, Rocket, CheckCircle, ArrowRight, Play, Star, Award, TrendingUp } from 'lucide-react';

const WelcomePageStyled = ({ onShowAuth }) => {
  const [activeFeature, setActiveFeature] = useState(0);

  const features = [
    {
      icon: <GitBranch className="w-8 h-8" />,
      title: "Git Integration",
      description: "Seamless integration with GitHub, GitLab, and Bitbucket repositories",
      color: "from-blue-500 to-cyan-500"
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: "Lightning Fast",
      description: "Optimized build processes with intelligent caching and parallel execution",
      color: "from-yellow-500 to-orange-500"
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: "Enterprise Security",
      description: "Bank-grade security with role-based access control and audit logs",
      color: "from-green-500 to-emerald-500"
    },
    {
      icon: <BarChart3 className="w-8 h-8" />,
      title: "Advanced Analytics",
      description: "Comprehensive insights into build performance and deployment metrics",
      color: "from-purple-500 to-indigo-500"
    }
  ];

  const stats = [
    { number: "99.9%", label: "Uptime", icon: <TrendingUp className="w-6 h-6" /> },
    { number: "10M+", label: "Deployments", icon: <Rocket className="w-6 h-6" /> },
    { number: "50K+", label: "Developers", icon: <Users className="w-6 h-6" /> },
    { number: "24/7", label: "Support", icon: <Award className="w-6 h-6" /> }
  ];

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
      padding: '40px 20px',
      textAlign: 'center'
    },
    headerTitle: {
      fontSize: '3em',
      margin: '0 0 10px 0',
      fontWeight: 'bold'
    },
    headerSubtitle: {
      fontSize: '1.2em',
      margin: '0 0 20px 0',
      opacity: 0.9
    },
    headerDescription: {
      fontSize: '1.1em',
      margin: '20px auto',
      maxWidth: '600px',
      lineHeight: '1.6'
    },
    stats: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '20px',
      padding: '40px 20px',
      background: '#f8f9fa'
    },
    statCard: {
      background: 'white',
      padding: '30px 20px',
      borderRadius: '8px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      textAlign: 'center',
      transition: 'transform 0.3s ease, box-shadow 0.3s ease'
    },
    statNumber: {
      fontSize: '2.5em',
      fontWeight: 'bold',
      marginBottom: '10px',
      color: '#4CAF50'
    },
    statLabel: {
      color: '#666',
      fontSize: '1em',
      fontWeight: '500'
    },
    featuresSection: {
      padding: '40px 20px'
    },
    sectionTitle: {
      fontSize: '2.5em',
      textAlign: 'center',
      marginBottom: '20px',
      color: '#333'
    },
    sectionSubtitle: {
      fontSize: '1.2em',
      textAlign: 'center',
      marginBottom: '40px',
      color: '#666',
      maxWidth: '600px',
      margin: '0 auto 40px auto'
    },
    featuresGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      gap: '20px',
      marginBottom: '40px'
    },
    featureCard: {
      background: 'white',
      border: '2px solid #e0e0e0',
      borderRadius: '8px',
      padding: '25px',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
    },
    featureCardActive: {
      background: 'white',
      border: '2px solid #4CAF50',
      borderRadius: '8px',
      padding: '25px',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      boxShadow: '0 4px 20px rgba(76, 175, 80, 0.3)'
    },
    featureTitle: {
      fontSize: '1.3em',
      fontWeight: 'bold',
      marginBottom: '10px',
      color: '#333'
    },
    featureDescription: {
      color: '#666',
      lineHeight: '1.6'
    },
    ctaSection: {
      background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)',
      color: 'white',
      padding: '60px 20px',
      textAlign: 'center'
    },
    ctaTitle: {
      fontSize: '2.5em',
      marginBottom: '20px',
      fontWeight: 'bold'
    },
    ctaDescription: {
      fontSize: '1.2em',
      marginBottom: '30px',
      maxWidth: '600px',
      margin: '0 auto 30px auto',
      lineHeight: '1.6'
    },
    ctaButtons: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '15px'
    },
    primaryButton: {
      background: 'white',
      color: '#4CAF50',
      border: 'none',
      padding: '15px 30px',
      borderRadius: '50px',
      fontSize: '1.1em',
      fontWeight: 'bold',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      boxShadow: '0 4px 15px rgba(255,255,255,0.3)'
    },
    secondaryButton: {
      background: 'transparent',
      color: 'white',
      border: '2px solid white',
      padding: '15px 30px',
      borderRadius: '50px',
      fontSize: '1.1em',
      fontWeight: 'bold',
      cursor: 'pointer',
      transition: 'all 0.3s ease'
    },
    demoSection: {
      padding: '40px 20px',
      background: '#f8f9fa'
    },
    demoContainer: {
      maxWidth: '600px',
      margin: '0 auto',
      background: 'white',
      borderRadius: '8px',
      padding: '30px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
    },
    demoTitle: {
      fontSize: '1.5em',
      textAlign: 'center',
      marginBottom: '20px',
      color: '#333'
    },
    demoDescription: {
      textAlign: 'center',
      marginBottom: '25px',
      color: '#666'
    },
    credentialsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
      gap: '15px'
    },
    credentialCard: {
      background: '#f8f9fa',
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      padding: '20px',
      textAlign: 'center'
    },
    credentialTitle: {
      fontWeight: 'bold',
      marginBottom: '10px',
      color: '#333'
    },
    credentialDetails: {
      fontSize: '0.9em',
      color: '#666'
    }
  };

  return (
    <div style={inlineStyles.body}>
      {/* Background Decorations */}
      <div style={{position: 'absolute', inset: 0}}>
        <div style={{position: 'absolute', top: 0, right: 0, width: '384px', height: '384px', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3) 0%, rgba(34, 197, 94, 0.2) 100%)', borderRadius: '50%', transform: 'translateY(-192px) translateX(192px)'}}></div>
        <div style={{position: 'absolute', bottom: 0, left: 0, width: '320px', height: '320px', background: 'linear-gradient(45deg, rgba(59, 130, 246, 0.3) 0%, rgba(6, 182, 212, 0.2) 100%)', borderRadius: '50%', transform: 'translateY(160px) translateX(-160px)'}}></div>
        <div style={{position: 'absolute', top: '50%', left: '50%', width: '256px', height: '256px', background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.2) 0%, rgba(79, 70, 229, 0.2) 100%)', borderRadius: '50%', transform: 'translateX(-50%) translateY(-50%)'}}></div>
      </div>

      <div style={{position: 'relative', zIndex: 10}}>
        {/* Header */}
        <header style={{padding: '24px'}}>
          <div style={{maxWidth: '1280px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
              <div style={{width: '48px', height: '48px', background: 'linear-gradient(to right, #10b981, #059669)', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}}>
                <GitBranch style={{width: '24px', height: '24px', color: 'white'}} />
              </div>
              <div>
                <h1 style={{fontSize: '24px', fontWeight: 'bold', color: '#111827', margin: 0}}>CI/CD Platform</h1>
                <p style={{fontSize: '14px', color: '#6b7280', margin: 0}}>Enterprise Automation</p>
              </div>
            </div>
            <button
              onClick={onShowAuth}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'linear-gradient(to right, #059669, #047857)',
                color: 'white',
                padding: '12px 24px',
                borderRadius: '12px',
                fontWeight: '600',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                e.target.style.transform = 'scale(1.05)';
                e.target.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'scale(1)';
                e.target.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
              }}
            >
              <span>Get Started</span>
              <ArrowRight style={{width: '16px', height: '16px'}} />
            </button>
          </div>
        </header>

        {/* Stats */}
        <div style={inlineStyles.stats}>
          {stats.map((stat, index) => (
            <div 
              key={index} 
              style={inlineStyles.statCard}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-5px)';
                e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.15)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
              }}
            >
              <div style={inlineStyles.statNumber}>{stat.number}</div>
              <div style={inlineStyles.statLabel}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Features Section */}
        <div style={inlineStyles.featuresSection}>
          <h2 style={inlineStyles.sectionTitle}>Everything you need to ship faster</h2>
          <p style={inlineStyles.sectionSubtitle}>
            Powerful features designed for modern development workflows
          </p>
          
          <div style={inlineStyles.featuresGrid}>
            {features.map((feature, index) => (
              <div
                key={index}
                style={activeFeature === index ? inlineStyles.featureCardActive : inlineStyles.featureCard}
                onClick={() => setActiveFeature(index)}
                onMouseOver={(e) => {
                  if (activeFeature !== index) {
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.15)';
                  }
                }}
                onMouseOut={(e) => {
                  if (activeFeature !== index) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
                  }
                }}
              >
                <h3 style={inlineStyles.featureTitle}>{feature.title}</h3>
                <p style={inlineStyles.featureDescription}>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div style={inlineStyles.ctaSection}>
          <h2 style={inlineStyles.ctaTitle}>Ready to transform your deployment process?</h2>
          <p style={inlineStyles.ctaDescription}>
            Join thousands of developers who trust our platform for their CI/CD needs.
            Start your free trial today - no credit card required.
          </p>
          <div style={inlineStyles.ctaButtons}>
            <button 
              style={inlineStyles.primaryButton}
              onClick={onShowAuth}
              onMouseOver={(e) => {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 6px 20px rgba(255,255,255,0.4)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 4px 15px rgba(255,255,255,0.3)';
              }}
            >
              Start Free Trial
            </button>
            <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9em' }}>
              ✨ 14-day free trial • No setup fees • Cancel anytime
            </div>
          </div>
        </div>

        {/* Demo Credentials */}
        <div style={inlineStyles.demoSection}>
          <div style={inlineStyles.demoContainer}>
            <h3 style={inlineStyles.demoTitle}>🎯 Try the Demo</h3>
            <p style={inlineStyles.demoDescription}>
              Experience the full platform with these demo credentials:
            </p>
            <div style={inlineStyles.credentialsGrid}>
              <div style={inlineStyles.credentialCard}>
                <div style={inlineStyles.credentialTitle}>👑 Administrator</div>
                <div style={inlineStyles.credentialDetails}>
                  <div><strong>Username:</strong> admin</div>
                  <div><strong>Password:</strong> admin123</div>
                </div>
              </div>
              <div style={inlineStyles.credentialCard}>
                <div style={inlineStyles.credentialTitle}>👤 Regular User</div>
                <div style={inlineStyles.credentialDetails}>
                  <div><strong>Username:</strong> user</div>
                  <div><strong>Password:</strong> user123</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WelcomePageStyled;
