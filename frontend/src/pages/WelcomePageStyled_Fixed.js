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
      padding: 0,
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      minHeight: '100vh',
      position: 'relative',
      overflow: 'hidden'
    },
    container: {
      maxWidth: '1200px',
      margin: '0 auto',
      background: 'white',
      borderRadius: '10px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
      overflow: 'hidden',
      position: 'relative',
      zIndex: 10
    }
  };

  return (
    <div style={inlineStyles.body}>
      {/* Background Decorations - keeping original design */}
      <div style={{position: 'absolute', inset: 0}}>
        <div style={{position: 'absolute', top: 0, right: 0, width: '384px', height: '384px', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3) 0%, rgba(34, 197, 94, 0.2) 100%)', borderRadius: '50%', transform: 'translateY(-192px) translateX(192px)'}}></div>
        <div style={{position: 'absolute', bottom: 0, left: 0, width: '320px', height: '320px', background: 'linear-gradient(45deg, rgba(59, 130, 246, 0.3) 0%, rgba(6, 182, 212, 0.2) 100%)', borderRadius: '50%', transform: 'translateY(160px) translateX(-160px)'}}></div>
        <div style={{position: 'absolute', top: '50%', left: '50%', width: '256px', height: '256px', background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.2) 0%, rgba(79, 70, 229, 0.2) 100%)', borderRadius: '50%', transform: 'translateX(-50%) translateY(-50%)'}}></div>
      </div>

      <div style={{position: 'relative', zIndex: 10}}>
        {/* Header - keeping original content */}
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

        {/* Hero Section - keeping original content */}
        <section style={{padding: '24px 24px 80px 24px'}}>
          <div style={{maxWidth: '1280px', margin: '0 auto', textAlign: 'center'}}>
            <div style={{marginBottom: '32px'}}>
              <div style={{display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(4px)', padding: '8px 16px', borderRadius: '9999px', border: '1px solid #e5e7eb', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', marginBottom: '24px'}}>
                <Star style={{width: '16px', height: '16px', color: '#eab308'}} />
                <span style={{fontSize: '14px', fontWeight: '500', color: '#374151'}}>Trusted by 50,000+ developers worldwide</span>
              </div>
              
              <h1 style={{fontSize: '4rem', fontWeight: 'bold', marginBottom: '24px', lineHeight: 1.1}}>
                <span style={{background: 'linear-gradient(to right, #059669, #2563eb, #7c3aed)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text'}}>
                  Deploy with
                </span>
                <br />
                <span style={{color: '#111827'}}>Confidence</span>
              </h1>
              
              <p style={{fontSize: '20px', color: '#6b7280', marginBottom: '40px', lineHeight: 1.6, maxWidth: '768px', margin: '0 auto 40px auto'}}>
                🚀 The most advanced CI/CD platform for modern development teams. 
                Automate your deployments, monitor performance, and scale with enterprise-grade reliability.
              </p>
            </div>

            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', marginBottom: '64px'}}>
              <button
                onClick={onShowAuth}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  background: 'linear-gradient(to right, #059669, #047857)',
                  color: 'white',
                  padding: '16px 32px',
                  borderRadius: '16px',
                  fontSize: '18px',
                  fontWeight: '600',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'scale(1.05)';
                  e.target.style.boxShadow = '0 25px 50px -12px rgba(0, 0, 0, 0.25)';
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'scale(1)';
                  e.target.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1)';
                }}
              >
                <Play style={{width: '20px', height: '20px'}} />
                <span>Start Free Trial</span>
              </button>
              
              <button style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                background: 'rgba(255,255,255,0.8)',
                backdropFilter: 'blur(4px)',
                color: '#374151',
                padding: '16px 32px',
                borderRadius: '16px',
                fontSize: '18px',
                fontWeight: '600',
                border: '1px solid #e5e7eb',
                cursor: 'pointer',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                e.target.style.background = 'white';
                e.target.style.color = '#111827';
                e.target.style.transform = 'scale(1.05)';
                e.target.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1)';
              }}
              onMouseOut={(e) => {
                e.target.style.background = 'rgba(255,255,255,0.8)';
                e.target.style.color = '#374151';
                e.target.style.transform = 'scale(1)';
                e.target.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
              }}
              >
                <span>Watch Demo</span>
                <ArrowRight style={{width: '20px', height: '20px'}} />
              </button>
            </div>

            {/* Stats - keeping original content */}
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '32px', marginBottom: '80px'}}>
              {stats.map((stat, index) => (
                <div key={index} style={{
                  background: 'rgba(255,255,255,0.8)',
                  backdropFilter: 'blur(4px)',
                  borderRadius: '16px',
                  padding: '24px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                  transition: 'all 0.3s',
                  cursor: 'pointer'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'scale(1.05)';
                  e.currentTarget.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
                }}
                >
                  <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px'}}>
                    <div style={{width: '48px', height: '48px', background: 'linear-gradient(to right, #10b981, #059669)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white'}}>
                      {stat.icon}
                    </div>
                  </div>
                  <div style={{fontSize: '48px', fontWeight: 'bold', color: '#111827', marginBottom: '4px'}}>{stat.number}</div>
                  <div style={{fontSize: '14px', color: '#6b7280', fontWeight: '500'}}>{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section - keeping original content */}
        <section style={{padding: '24px', background: 'rgba(255,255,255,0.5)', backdropFilter: 'blur(4px)'}}>
          <div style={{maxWidth: '1280px', margin: '0 auto'}}>
            <div style={{textAlign: 'center', marginBottom: '64px'}}>
              <h2 style={{fontSize: '48px', fontWeight: 'bold', color: '#111827', marginBottom: '16px'}}>
                Everything you need to ship faster
              </h2>
              <p style={{fontSize: '20px', color: '#6b7280', maxWidth: '512px', margin: '0 auto'}}>
                Powerful features designed for modern development workflows
              </p>
            </div>

            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '48px', alignItems: 'center'}}>
              {/* Feature List */}
              <div style={{display: 'flex', flexDirection: 'column', gap: '24px'}}>
                {features.map((feature, index) => (
                  <div
                    key={index}
                    style={{
                      padding: '24px',
                      borderRadius: '16px',
                      border: activeFeature === index ? '2px solid #10b981' : '2px solid #e5e7eb',
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                      background: activeFeature === index ? 'white' : 'rgba(255,255,255,0.8)',
                      boxShadow: activeFeature === index ? '0 20px 25px -5px rgba(0, 0, 0, 0.1)' : '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                    }}
                    onClick={() => setActiveFeature(index)}
                    onMouseOver={(e) => {
                      if (activeFeature !== index) {
                        e.currentTarget.style.transform = 'translateY(-12px)';
                        e.currentTarget.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.15)';
                      }
                    }}
                    onMouseOut={(e) => {
                      if (activeFeature !== index) {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
                      }
                    }}
                  >
                    <div style={{display: 'flex', alignItems: 'flex-start', gap: '16px'}}>
                      <div style={{
                        width: '64px',
                        height: '64px',
                        background: feature.color === 'from-blue-500 to-cyan-500' ? 'linear-gradient(to right, #3b82f6, #06b6d4)' :
                                   feature.color === 'from-yellow-500 to-orange-500' ? 'linear-gradient(to right, #eab308, #f97316)' :
                                   feature.color === 'from-green-500 to-emerald-500' ? 'linear-gradient(to right, #22c55e, #10b981)' :
                                   'linear-gradient(to right, #a855f7, #6366f1)',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                      }}>
                        {feature.icon}
                      </div>
                      <div style={{flex: 1}}>
                        <h3 style={{fontSize: '20px', fontWeight: '600', color: '#111827', marginBottom: '8px'}}>{feature.title}</h3>
                        <p style={{color: '#6b7280', lineHeight: 1.6}}>{feature.description}</p>
                      </div>
                      <CheckCircle style={{width: '24px', height: '24px', color: activeFeature === index ? '#10b981' : '#d1d5db'}} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Feature Visualization - keeping original design */}
              <div style={{background: 'linear-gradient(135deg, #111827, #1f2937)', borderRadius: '16px', padding: '32px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'}}>
                <div style={{background: '#1f2937', borderRadius: '8px', padding: '16px', marginBottom: '16px'}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px'}}>
                    <div style={{width: '12px', height: '12px', background: '#ef4444', borderRadius: '50%'}}></div>
                    <div style={{width: '12px', height: '12px', background: '#eab308', borderRadius: '50%'}}></div>
                    <div style={{width: '12px', height: '12px', background: '#22c55e', borderRadius: '50%'}}></div>
                  </div>
                  <div style={{display: 'flex', flexDirection: 'column', gap: '8px'}}>
                    <div style={{height: '8px', background: '#10b981', borderRadius: '4px', width: '75%', animation: 'pulse 2s infinite'}}></div>
                    <div style={{height: '8px', background: '#3b82f6', borderRadius: '4px', width: '50%'}}></div>
                    <div style={{height: '8px', background: '#a855f7', borderRadius: '4px', width: '83%'}}></div>
                    <div style={{height: '8px', background: '#eab308', borderRadius: '4px', width: '67%', animation: 'pulse 2s infinite'}}></div>
                  </div>
                </div>
                <div style={{textAlign: 'center'}}>
                  <div style={{color: '#10b981', fontSize: '18px', fontWeight: '600', marginBottom: '8px'}}>
                    ✅ Build Successful
                  </div>
                  <div style={{color: '#9ca3af', fontSize: '14px'}}>
                    Deployed in 2m 34s
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section - keeping original content */}
        <section style={{padding: '24px 24px 80px 24px'}}>
          <div style={{maxWidth: '1024px', margin: '0 auto', textAlign: 'center'}}>
            <div style={{background: 'linear-gradient(to right, #059669, #047857)', borderRadius: '24px', padding: '48px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', position: 'relative', overflow: 'hidden'}}>
              {/* Background Pattern */}
              <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(255,255,255,0.1), transparent)'}}></div>
              <div style={{position: 'absolute', top: 0, right: 0, width: '192px', height: '192px', background: 'rgba(255,255,255,0.05)', borderRadius: '50%', transform: 'translateY(-96px) translateX(96px)'}}></div>
              
              <div style={{position: 'relative', zIndex: 10}}>
                <h2 style={{fontSize: '48px', fontWeight: 'bold', color: 'white', marginBottom: '16px'}}>
                  Ready to transform your deployment process?
                </h2>
                <p style={{fontSize: '20px', color: '#a7f3d0', marginBottom: '32px', maxWidth: '512px', margin: '0 auto 32px auto'}}>
                  Join thousands of developers who trust our platform for their CI/CD needs.
                  Start your free trial today - no credit card required.
                </p>
                
                <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px'}}>
                  <button
                    onClick={onShowAuth}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      background: 'white',
                      color: '#059669',
                      padding: '16px 32px',
                      borderRadius: '16px',
                      fontSize: '18px',
                      fontWeight: '600',
                      border: 'none',
                      cursor: 'pointer',
                      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => {
                      e.target.style.color = '#047857';
                      e.target.style.transform = 'scale(1.05)';
                      e.target.style.boxShadow = '0 25px 50px -12px rgba(0, 0, 0, 0.25)';
                    }}
                    onMouseOut={(e) => {
                      e.target.style.color = '#059669';
                      e.target.style.transform = 'scale(1)';
                      e.target.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1)';
                    }}
                  >
                    <span>Start Free Trial</span>
                    <ArrowRight style={{width: '20px', height: '20px'}} />
                  </button>
                  
                  <div style={{color: '#a7f3d0', fontSize: '14px'}}>
                    ✨ 14-day free trial • No setup fees • Cancel anytime
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Demo Credentials - keeping original content */}
        <section style={{padding: '24px 24px 48px 24px', background: 'rgba(255,255,255,0.5)', backdropFilter: 'blur(4px)'}}>
          <div style={{maxWidth: '512px', margin: '0 auto'}}>
            <div style={{background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '32px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}}>
              <h3 style={{fontSize: '20px', fontWeight: '600', color: '#111827', marginBottom: '16px', textAlign: 'center'}}>
                🎯 Try the Demo
              </h3>
              <p style={{color: '#6b7280', textAlign: 'center', marginBottom: '24px'}}>
                Experience the full platform with these demo credentials:
              </p>
              <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px'}}>
                <div style={{background: '#faf5ff', border: '1px solid #e9d5ff', borderRadius: '12px', padding: '16px'}}>
                  <div style={{fontSize: '14px', fontWeight: '500', color: '#7c3aed', marginBottom: '8px'}}>👑 Administrator</div>
                  <div style={{fontSize: '12px', color: '#6b46c1', display: 'flex', flexDirection: 'column', gap: '4px'}}>
                    <div><strong>Username:</strong> admin</div>
                    <div><strong>Password:</strong> admin123</div>
                  </div>
                </div>
                <div style={{background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '16px'}}>
                  <div style={{fontSize: '14px', fontWeight: '500', color: '#1d4ed8', marginBottom: '8px'}}>👤 Regular User</div>
                  <div style={{fontSize: '12px', color: '#1e40af', display: 'flex', flexDirection: 'column', gap: '4px'}}>
                    <div><strong>Username:</strong> user</div>
                    <div><strong>Password:</strong> user123</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer - keeping original content */}
        <footer style={{padding: '24px 24px 32px 24px', borderTop: '1px solid #e5e7eb', background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(4px)'}}>
          <div style={{maxWidth: '1280px', margin: '0 auto', textAlign: 'center'}}>
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '16px'}}>
              <div style={{width: '32px', height: '32px', background: 'linear-gradient(to right, #10b981, #059669)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <GitBranch style={{width: '16px', height: '16px', color: 'white'}} />
              </div>
              <span style={{fontSize: '18px', fontWeight: '600', color: '#111827'}}>CI/CD Platform</span>
            </div>
            <p style={{color: '#6b7280', fontSize: '14px'}}>
              © 2024 CI/CD Automation Platform. Built with ❤️ for developers.
            </p>
          </div>
        </footer>
      </div>

      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}
      </style>
    </div>
  );
};

export default WelcomePageStyled;
