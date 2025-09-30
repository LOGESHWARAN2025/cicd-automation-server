import React, { useState } from 'react';
import { User, Mail, Lock, Eye, EyeOff, ArrowLeft, GitBranch } from 'lucide-react';

const AuthPageStyled = ({ onLogin, onBack }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!isLogin && formData.password !== formData.confirmPassword) {
        setError('Passwords do not match');
        setLoading(false);
        return;
      }

      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const payload = isLogin 
        ? { username: formData.username, password: formData.password }
        : { username: formData.username, email: formData.email, password: formData.password };

      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        if (isLogin) {
          localStorage.setItem('token', data.access_token);
          localStorage.setItem('tokenType', data.token_type);
          onLogin(data);
        } else {
          // After successful registration, switch to login
          setIsLogin(true);
          setFormData({ ...formData, email: '', confirmPassword: '' });
          setError('Registration successful! Please login with your credentials.');
        }
      } else {
        setError(data.detail || 'Authentication failed');
      }
    } catch (error) {
      console.error('Auth error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError('');
    setFormData({
      username: '',
      email: '',
      password: '',
      confirmPassword: ''
    });
  };

  const inlineStyles = {
    body: {
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      margin: 0,
      padding: '20px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    container: {
      maxWidth: '400px',
      margin: '0 auto',
      background: 'white',
      borderRadius: '10px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
      padding: '40px',
      position: 'relative'
    },
    backButton: {
      position: 'absolute',
      top: '20px',
      left: '20px',
      background: 'rgba(255,255,255,0.9)',
      border: '1px solid #ddd',
      borderRadius: '8px',
      padding: '8px 12px',
      cursor: 'pointer',
      fontSize: '14px',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      color: '#666',
      transition: 'all 0.3s ease'
    },
    header: {
      textAlign: 'center',
      marginBottom: '30px'
    },
    headerIcon: {
      width: '60px',
      height: '60px',
      background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      margin: '0 auto 20px auto',
      boxShadow: '0 4px 15px rgba(76, 175, 80, 0.3)'
    },
    headerTitle: {
      fontSize: '1.8em',
      marginBottom: '10px',
      color: 'black',
      fontWeight: 'bold'
    },
    headerSubtitle: {
      color: 'black',
      fontSize: '0.95em'
    },
    formGroup: {
      marginBottom: '20px'
    },
    label: {
      display: 'block',
      marginBottom: '8px',
      color: '#333',
      fontSize: '0.9em',
      fontWeight: '500'
    },
    inputContainer: {
      position: 'relative'
    },
    inputIcon: {
      position: 'absolute',
      left: '12px',
      top: '50%',
      transform: 'translateY(-50%)',
      color: '#666',
      zIndex: 2
    },
    input: {
      width: '100%',
      padding: '12px 12px 12px 40px',
      border: '1px solid #ddd',
      borderRadius: '8px',
      fontSize: '1em',
      outline: 'none',
      transition: 'border-color 0.3s ease',
      boxSizing: 'border-box'
    },
    passwordContainer: {
      position: 'relative'
    },
    passwordToggle: {
      position: 'absolute',
      right: '12px',
      top: '50%',
      transform: 'translateY(-50%)',
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      color: '#666',
      padding: '4px'
    },
    submitButton: {
      width: '100%',
      padding: '14px',
      background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      fontSize: '1.1em',
      fontWeight: 'bold',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      boxShadow: '0 4px 15px rgba(76, 175, 80, 0.3)',
      marginTop: '10px'
    },
    toggleSection: {
      textAlign: 'center',
      marginTop: '25px',
      paddingTop: '20px',
      borderTop: '1px solid #eee'
    },
    toggleText: {
      color: '#666',
      fontSize: '0.9em'
    },
    toggleLink: {
      color: '#4CAF50',
      textDecoration: 'none',
      fontWeight: '500',
      cursor: 'pointer',
      marginLeft: '5px'
    },
    errorMessage: {
      background: '#ffebee',
      color: '#c62828',
      padding: '12px',
      borderRadius: '8px',
      fontSize: '0.9em',
      marginBottom: '20px',
      border: '1px solid #ffcdd2'
    },
    successMessage: {
      background: '#e8f5e8',
      color: '#2e7d32',
      padding: '12px',
      borderRadius: '8px',
      fontSize: '0.9em',
      marginBottom: '20px',
      border: '1px solid #c8e6c9'
    },
    demoCredentials: {
      background: '#f5f5f5',
      padding: '15px',
      borderRadius: '8px',
      marginTop: '20px',
      fontSize: '0.85em'
    },
    demoTitle: {
      fontWeight: 'bold',
      marginBottom: '8px',
      color: '#333'
    },
    demoItem: {
      color: '#666',
      marginBottom: '4px'
    }
  };

  return (
    <div style={inlineStyles.body}>
      <button 
        style={inlineStyles.backButton}
        onClick={onBack}
        onMouseOver={(e) => {
          e.target.style.background = 'white';
          e.target.style.transform = 'translateY(-2px)';
          e.target.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
        }}
        onMouseOut={(e) => {
          e.target.style.background = 'rgba(255,255,255,0.9)';
          e.target.style.transform = 'translateY(0)';
          e.target.style.boxShadow = 'none';
        }}
      >
        <ArrowLeft style={{width: '16px', height: '16px'}} />
        Back
      </button>

      <div style={inlineStyles.container}>
        <div style={inlineStyles.header}>
          <div style={inlineStyles.headerIcon}>
            <GitBranch style={{width: '30px', height: '30px', color: 'white'}} />
          </div>
          <h1 style={inlineStyles.headerTitle}>
            {isLogin ? 'Welcome Back!' : 'Join Our Platform'}
          </h1>
          <p style={inlineStyles.headerSubtitle}>
            {isLogin 
              ? 'Sign in to access your CI/CD dashboard' 
              : 'Create your account to get started'
            }
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div style={error.includes('successful') ? inlineStyles.successMessage : inlineStyles.errorMessage}>
              {error}
            </div>
          )}

          {/* Username Field */}
          <div style={inlineStyles.formGroup}>
            <label htmlFor="username" style={inlineStyles.label}>
              Username
            </label>
            <div style={inlineStyles.inputContainer}>
              <div style={inlineStyles.inputIcon}>
                <User style={{width: '18px', height: '18px'}} />
              </div>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={formData.username}
                onChange={handleInputChange}
                style={inlineStyles.input}
                placeholder="Enter your username"
                onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                onBlur={(e) => e.target.style.borderColor = '#ddd'}
              />
            </div>
          </div>

          {/* Email Field (Registration only) */}
          {!isLogin && (
            <div style={inlineStyles.formGroup}>
              <label htmlFor="email" style={inlineStyles.label}>
                Email Address
              </label>
              <div style={inlineStyles.inputContainer}>
                <div style={inlineStyles.inputIcon}>
                  <Mail style={{width: '18px', height: '18px'}} />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required={!isLogin}
                  value={formData.email}
                  onChange={handleInputChange}
                  style={inlineStyles.input}
                  placeholder="Enter your email"
                  onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                  onBlur={(e) => e.target.style.borderColor = '#ddd'}
                />
              </div>
            </div>
          )}

          {/* Password Field */}
          <div style={inlineStyles.formGroup}>
            <label htmlFor="password" style={inlineStyles.label}>
              Password
            </label>
            <div style={{...inlineStyles.inputContainer, ...inlineStyles.passwordContainer}}>
              <div style={inlineStyles.inputIcon}>
                <Lock style={{width: '18px', height: '18px'}} />
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                value={formData.password}
                onChange={handleInputChange}
                style={{...inlineStyles.input, paddingRight: '45px'}}
                placeholder="Enter your password"
                onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                onBlur={(e) => e.target.style.borderColor = '#ddd'}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={inlineStyles.passwordToggle}
              >
                {showPassword ? <EyeOff style={{width: '18px', height: '18px'}} /> : <Eye style={{width: '18px', height: '18px'}} />}
              </button>
            </div>
          </div>

          {/* Confirm Password Field (Registration only) */}
          {!isLogin && (
            <div style={inlineStyles.formGroup}>
              <label htmlFor="confirmPassword" style={inlineStyles.label}>
                Confirm Password
              </label>
              <div style={{...inlineStyles.inputContainer, ...inlineStyles.passwordContainer}}>
                <div style={inlineStyles.inputIcon}>
                  <Lock style={{width: '18px', height: '18px'}} />
                </div>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  required={!isLogin}
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  style={{...inlineStyles.input, paddingRight: '45px'}}
                  placeholder="Confirm your password"
                  onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
                  onBlur={(e) => e.target.style.borderColor = '#ddd'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={inlineStyles.passwordToggle}
                >
                  {showPassword ? <EyeOff style={{width: '18px', height: '18px'}} /> : <Eye style={{width: '18px', height: '18px'}} />}
                </button>
              </div>
            </div>
          )}

          {/* Submit Button */}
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
            {loading ? (
              `${isLogin ? 'Signing in...' : 'Creating account...'}`
            ) : (
              isLogin ? 'Sign In' : 'Create Account'
            )}
          </button>
        </form>

        {/* Toggle Mode */}
        <div style={inlineStyles.toggleSection}>
          <span style={inlineStyles.toggleText}>
            {isLogin ? "Don't have an account?" : "Already have an account?"}
          </span>
          <a
            onClick={toggleMode}
            style={inlineStyles.toggleLink}
            onMouseOver={(e) => e.target.style.textDecoration = 'underline'}
            onMouseOut={(e) => e.target.style.textDecoration = 'none'}
          >
            {isLogin ? 'Sign up' : 'Sign in'}
          </a>
        </div>

        {/* Demo Credentials */}
        <div style={inlineStyles.demoCredentials}>
          <div style={inlineStyles.demoTitle}>🎯 Demo Credentials:</div>
          <div style={inlineStyles.demoItem}><strong>Admin:</strong> admin / admin123</div>
          <div style={inlineStyles.demoItem}><strong>User:</strong> user / user123</div>
        </div>
      </div>
    </div>
  );
};

export default AuthPageStyled;
