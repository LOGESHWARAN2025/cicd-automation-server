import React, { useState, useEffect } from 'react';
import AuthPage from './AuthPage';
import WelcomePage from './WelcomePage';
import AdminDashboard from './AdminDashboard';
import UserDashboard from './UserDashboard';

const Dashboard = () => {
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

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Show AuthPage if requested
  if (showAuthPage) {
    return (
      <AuthPage 
        onLogin={handleLogin}
        onBack={() => setShowAuthPage(false)}
      />
    );
  }

  // Show appropriate dashboard based on authentication and role
  if (isAuthenticated && user) {
    if (user.is_admin) {
      return <AdminDashboard user={user} onLogout={handleLogout} />;
    } else {
      return <UserDashboard user={user} onLogout={handleLogout} />;
    }
  }

  // Show welcome page for non-authenticated users
  return <WelcomePage onShowAuth={() => setShowAuthPage(true)} />;
};

export default Dashboard;
