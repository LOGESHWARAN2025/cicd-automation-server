import React, { useState, useEffect } from 'react';
import AuthPageStyled from './AuthPageStyled';
import WelcomePageSimple from './WelcomePageSimple';
import AdminDashboardStyled from './AdminDashboardStyled';
import UserDashboardStyled from './UserDashboardStyled';

const DashboardStyled = () => {
  const [user, setUser] = useState(null);
  const [showAuthPage, setShowAuthPage] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const checkAuthStatus = () => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchUserProfile();
    } else {
      setLoading(false);
    }
  };

  const fetchUserProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        setIsAuthenticated(true);
      } else {
        handleLogout();
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      handleLogout();
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (authData) => {
    setIsAuthenticated(true);
    setShowAuthPage(false);
    fetchUserProfile();
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('tokenType');
    setUser(null);
    setIsAuthenticated(false);
  };

  // Loading state with inline styles matching the HTML structure
  if (loading) {
    const loadingStyles = {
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
        textAlign: 'center'
      },
      loadingText: {
        fontSize: '1.2em',
        color: '#666',
        marginBottom: '20px'
      },
      spinner: {
        width: '40px',
        height: '40px',
        border: '4px solid #f3f3f3',
        borderTop: '4px solid #4CAF50',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite',
        margin: '0 auto'
      }
    };

    return (
      <div style={loadingStyles.body}>
        <div style={loadingStyles.container}>
          <div style={loadingStyles.loadingText}>Loading Dashboard...</div>
          <div style={loadingStyles.spinner}></div>
        </div>
        <style>
          {`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}
        </style>
      </div>
    );
  }

  // Show AuthPage if requested
  if (showAuthPage) {
    return (
      <AuthPageStyled 
        onLogin={handleLogin}
        onBack={() => setShowAuthPage(false)}
      />
    );
  }

  // Show appropriate dashboard based on authentication and role
  if (isAuthenticated && user) {
    if (user.is_admin) {
      return <AdminDashboardStyled user={user} onLogout={handleLogout} />;
    } else {
      return <UserDashboardStyled user={user} onLogout={handleLogout} />;
    }
  }

  // Show welcome page for non-authenticated users
  return <WelcomePageSimple onShowAuth={() => setShowAuthPage(true)} />;
};

export default DashboardStyled;
