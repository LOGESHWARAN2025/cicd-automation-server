import React, { useState, useEffect, useCallback } from 'react';
import { X, Plus, Server, Eye, EyeOff } from 'lucide-react';

const DeploymentSettings = ({ isOpen, onClose, user }) => {
  const [deploymentConfigs, setDeploymentConfigs] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showPasswords, setShowPasswords] = useState({});
  const [newConfig, setNewConfig] = useState({
    name: '',
    type: 'Docker',
    host: '',
    username: '',
    email: '',
    password: '',
    deploymentId: '',
    port: '',
    environment: 'production'
  });

  const loadDeploymentConfigs = useCallback(async () => {
    try {
      if (!user?.username) {
        console.log('❌ No user found, cannot load deployment configs');
        setDeploymentConfigs([]);
        return;
      }

      console.log('🔄 Loading deployment configs from database for user:', user.username);
      console.log('🔑 Using token:', localStorage.getItem('token') ? 'Token exists' : 'No token found');
      
      // First try to load from database
      try {
        const response = await fetch('http://localhost:8000/deployment-settings', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const result = await response.json();
          console.log('✅ API Response received:', result);
          console.log('✅ Settings from database:', result.settings);
          
          // Use all settings from database (don't filter out Docker Hub Production)
          const settings = result.settings || [];
          console.log('✅ Total settings loaded:', settings.length);
          
          setDeploymentConfigs(settings);
          console.log('✅ Deployment configs set in state');
          return;
        } else {
          console.error('❌ API call failed with status:', response.status);
          const errorText = await response.text();
          console.error('❌ Error response:', errorText);
        }
      } catch (dbError) {
        console.error('Database load error:', dbError);
      }

      // Fallback to localStorage if database fails
      console.log('Falling back to localStorage...');
      await checkAndMigrateLocalStorage();
      
    } catch (error) {
      console.error('Error loading deployment configs:', error);
      setDeploymentConfigs([]);
    }
  }, [user?.username]);

  const checkAndMigrateLocalStorage = async () => {
    if (!user?.username) return;

    const storageKey = `deployment_configs_${user.username}`;
    const storedConfigs = localStorage.getItem(storageKey);
    console.log('Checking localStorage with key:', storageKey);
    console.log('Found localStorage data:', storedConfigs);
    
    if (storedConfigs) {
      try {
        const configs = JSON.parse(storedConfigs);
        console.log('Parsed localStorage configs:', configs);
        
        // Filter out any default/sample configs from localStorage
        const filteredConfigs = configs.filter(config => 
          !config.name.includes('Production Server') && 
          !config.name.includes('Staging Server') &&
          !config.host.includes('example.com')
        );
        
        if (filteredConfigs.length > 0) {
          console.log(`Found ${filteredConfigs.length} valid configs in localStorage, migrating to database...`);
          await migrateToDatabase(filteredConfigs);
        } else {
          console.log('No valid configs found in localStorage after filtering');
          setDeploymentConfigs([]);
          // Clean up localStorage
          localStorage.setItem(storageKey, JSON.stringify([]));
        }
      } catch (parseError) {
        console.error('Error parsing localStorage data:', parseError);
        setDeploymentConfigs([]);
        // Clean up corrupted localStorage
        localStorage.setItem(storageKey, JSON.stringify([]));
      }
    } else {
      console.log('No localStorage data found - starting with empty deployment settings');
      setDeploymentConfigs([]);
      // Ensure localStorage is initialized as empty
      localStorage.setItem(storageKey, JSON.stringify([]));
    }
  };

  const migrateToDatabase = async (localStorageConfigs) => {
    try {
      console.log('Migrating configs to database:', localStorageConfigs);
      
      const response = await fetch('http://localhost:8000/deployment-settings/migrate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ settings: localStorageConfigs })
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Successfully migrated ${result.migrated_count} configs to database`);
        
        // Reload from database
        loadDeploymentConfigs();
        
        // Optionally clear localStorage after successful migration
        // localStorage.removeItem(`deployment_configs_${user.username}`);
        
        alert(`✅ Migration Complete!\n\nSuccessfully migrated ${result.migrated_count} deployment configurations to the database.\n\nYour settings are now permanently stored and will be available across all sessions.`);
      } else {
        console.error('Migration failed:', response.status);
        // Use localStorage data as fallback
        setDeploymentConfigs(localStorageConfigs);
      }
    } catch (error) {
      console.error('Migration error:', error);
      // Use localStorage data as fallback
      setDeploymentConfigs(localStorageConfigs);
    }
  };

  const cleanupDefaultSettings = async (allSettings) => {
    if (!user?.username) return;
    
    console.log('Cleaning up default deployment settings...');
    
    // Find default settings to remove
    const defaultSettings = allSettings.filter(setting => 
      setting.name.includes('Production Server') || 
      setting.name.includes('Staging Server') ||
      setting.host.includes('example.com')
    );
    
    // Delete each default setting from database
    for (const setting of defaultSettings) {
      try {
        const response = await fetch(`http://localhost:8000/deployment-settings/${setting.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (response.ok) {
          console.log(`✅ Removed default setting: ${setting.name}`);
        } else {
          console.error(`❌ Failed to remove default setting: ${setting.name}`);
        }
      } catch (error) {
        console.error(`Error removing default setting ${setting.name}:`, error);
      }
    }
  };

  const addInitialSampleData = async () => {
    if (!user?.username) return;
    
    console.log('No initial sample data will be added - starting with empty deployment settings');
    
    // Set empty deployment configs - no default servers
    setDeploymentConfigs([]);
    
    // Ensure localStorage is also empty for this user
    localStorage.setItem(`deployment_configs_${user.username}`, JSON.stringify([]));
  };

  useEffect(() => {
    console.log('🔄 DeploymentSettings useEffect triggered - isOpen:', isOpen, 'user:', user?.username);
    if (isOpen && user?.username) {
      console.log('🚀 Calling loadDeploymentConfigs...');
      loadDeploymentConfigs();
    }
  }, [isOpen, user?.username, loadDeploymentConfigs]);

  const addSampleConfig = async () => {
    const sampleConfig = {
      name: 'Sample Production Server',
      type: 'Docker',
      host: 'sample-prod.example.com',
      port: '22',
      username_field: 'deploy-user',
      email: 'admin@example.com',
      password: 'sample-password',
      deployment_id: 'sample-prod-app',
      environment: 'production'
    };
    
    try {
      const response = await fetch('http://localhost:8000/deployment-settings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(sampleConfig)
      });

      if (response.ok) {
        console.log('✅ Sample config added to database');
        loadDeploymentConfigs(); // Reload from database
      } else {
        console.error('Failed to add sample config:', response.status);
        // Fallback to localStorage
        const updatedConfigs = [...deploymentConfigs, {...sampleConfig, id: Date.now().toString(), status: 'Active', createdAt: new Date().toISOString()}];
        setDeploymentConfigs(updatedConfigs);
        localStorage.setItem(`deployment_configs_${user?.username}`, JSON.stringify(updatedConfigs));
      }
    } catch (error) {
      console.error('Error adding sample config:', error);
      // Fallback to localStorage
      const updatedConfigs = [...deploymentConfigs, {...sampleConfig, id: Date.now().toString(), status: 'Active', createdAt: new Date().toISOString()}];
      setDeploymentConfigs(updatedConfigs);
      localStorage.setItem(`deployment_configs_${user?.username}`, JSON.stringify(updatedConfigs));
    }
  };

  const deleteConfig = async (id) => {
    try {
      const response = await fetch(`http://localhost:8000/deployment-settings/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        console.log('✅ Config deleted from database');
        loadDeploymentConfigs(); // Reload from database
      } else {
        console.error('Failed to delete config:', response.status);
        // Fallback to localStorage
        const updatedConfigs = deploymentConfigs.filter(config => config.id !== id);
        setDeploymentConfigs(updatedConfigs);
        localStorage.setItem(`deployment_configs_${user?.username}`, JSON.stringify(updatedConfigs));
      }
    } catch (error) {
      console.error('Error deleting config:', error);
      // Fallback to localStorage
      const updatedConfigs = deploymentConfigs.filter(config => config.id !== id);
      setDeploymentConfigs(updatedConfigs);
      localStorage.setItem(`deployment_configs_${user?.username}`, JSON.stringify(updatedConfigs));
    }
  };

  const handleInputChange = (field, value) => {
    setNewConfig(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAddConfig = async () => {
    if (!newConfig.name || !newConfig.host) {
      alert('Please fill in at least the name and host fields.');
      return;
    }

    const config = {
      name: newConfig.name,
      type: newConfig.type,
      host: newConfig.host,
      port: newConfig.port,
      username_field: newConfig.username,
      email: newConfig.email,
      password: newConfig.password,
      deployment_id: newConfig.deploymentId,
      environment: newConfig.environment
    };
    
    try {
      const response = await fetch('http://localhost:8000/deployment-settings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
      });

      if (response.ok) {
        console.log('✅ Config added to database');
        loadDeploymentConfigs(); // Reload from database
        
        // Reset form
        setNewConfig({
          name: '',
          type: 'Docker',
          host: '',
          username: '',
          email: '',
          password: '',
          deploymentId: '',
          port: '',
          environment: 'production'
        });
        setShowAddForm(false);
      } else {
        console.error('Failed to add config:', response.status);
        alert('Failed to save deployment configuration. Please try again.');
      }
    } catch (error) {
      console.error('Error adding config:', error);
      alert('Error saving deployment configuration. Please check your connection and try again.');
    }
  };

  const togglePasswordVisibility = (configId) => {
    setShowPasswords(prev => ({
      ...prev,
      [configId]: !prev[configId]
    }));
  };

  const debugLocalStorage = () => {
    console.log('=== DEBUG: LocalStorage Contents ===');
    console.log('User:', user);
    console.log('Username:', user?.username);
    
    if (user?.username) {
      const storageKey = `deployment_configs_${user.username}`;
      const storedData = localStorage.getItem(storageKey);
      console.log('Storage Key:', storageKey);
      console.log('Stored Data:', storedData);
      
      if (storedData) {
        try {
          const parsed = JSON.parse(storedData);
          console.log('Parsed Data:', parsed);
          console.log('Number of configs:', parsed.length);
        } catch (e) {
          console.error('Error parsing stored data:', e);
        }
      }
    }
    
    // Show all localStorage keys that contain 'deployment'
    console.log('All deployment-related keys in localStorage:');
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.includes('deployment')) {
        console.log(`${key}: ${localStorage.getItem(key)}`);
      }
    }
    console.log('=== END DEBUG ===');
  };

  const forceRefresh = () => {
    console.log('Force refreshing deployment configs...');
    loadDeploymentConfigs();
  };

  const clearAllSettings = async () => {
    if (!user?.username) {
      alert('No user logged in');
      return;
    }

    const confirmed = window.confirm(
      `⚠️ Clear All Deployment Settings\n\n` +
      `This will permanently delete ALL deployment configurations for your account.\n\n` +
      `This action cannot be undone. Are you sure you want to continue?`
    );

    if (!confirmed) return;

    try {
      // Get all current settings
      const response = await fetch('http://localhost:8000/deployment-settings', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        const settings = result.settings || [];
        
        // Delete each setting from database
        for (const setting of settings) {
          try {
            await fetch(`http://localhost:8000/deployment-settings/${setting.id}`, {
              method: 'DELETE',
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json'
              }
            });
          } catch (error) {
            console.error(`Error deleting setting ${setting.name}:`, error);
          }
        }
        
        // Clear localStorage
        const storageKey = `deployment_configs_${user.username}`;
        localStorage.setItem(storageKey, JSON.stringify([]));
        
        // Update UI
        setDeploymentConfigs([]);
        
        alert(`✅ Successfully cleared all deployment settings!\n\nRemoved ${settings.length} deployment configurations.`);
      }
    } catch (error) {
      console.error('Error clearing deployment settings:', error);
      alert('❌ Error clearing deployment settings. Please try again.');
    }
  };

  const manualMigration = async () => {
    if (!user?.username) {
      alert('No user logged in');
      return;
    }

    const storageKey = `deployment_configs_${user.username}`;
    const storedConfigs = localStorage.getItem(storageKey);
    
    if (!storedConfigs) {
      alert('No localStorage data found to migrate');
      return;
    }

    try {
      const configs = JSON.parse(storedConfigs);
      if (configs.length === 0) {
        alert('No deployment configurations found in localStorage');
        return;
      }

      const confirmed = window.confirm(
        `Found ${configs.length} deployment configurations in localStorage.\n\n` +
        `Do you want to migrate them to the database?\n\n` +
        `This will make them permanently available across all sessions.`
      );

      if (confirmed) {
        await migrateToDatabase(configs);
      }
    } catch (error) {
      console.error('Error parsing localStorage data:', error);
      alert('Error reading localStorage data. The data may be corrupted.');
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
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
    }} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={{
        background: 'white',
        borderRadius: '15px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        width: '100%',
        maxWidth: '900px',
        maxHeight: '90vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}>
        <div style={{
          background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)',
          color: 'white',
          padding: '25px 30px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <h2 style={{fontSize: '1.3em', fontWeight: 'bold', marginBottom: '5px'}}>
              ⚙️ Deployment Settings
            </h2>
            <p style={{fontSize: '0.9em', opacity: 0.9}}>
              Configure your deployment targets and credentials
            </p>
          </div>
          <div style={{display: 'flex', gap: '10px', alignItems: 'center'}}>
            <button
              onClick={clearAllSettings}
              style={{
                background: 'rgba(220, 53, 69, 0.8)',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 12px',
                cursor: 'pointer',
                color: 'white',
                fontSize: '0.8em',
                fontWeight: 'bold'
              }}
              title="Clear all deployment settings"
            >
              🗑️ Clear All
            </button>
            <button
              onClick={manualMigration}
              style={{
                background: 'rgba(255, 193, 7, 0.8)',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 12px',
                cursor: 'pointer',
                color: 'white',
                fontSize: '0.8em',
                fontWeight: 'bold'
              }}
              title="Migrate localStorage data to database"
            >
              📦 Migrate
            </button>
            <button
              onClick={debugLocalStorage}
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 12px',
                cursor: 'pointer',
                color: 'white',
                fontSize: '0.8em'
              }}
              title="Debug LocalStorage"
            >
              🐛 Debug
            </button>
            <button
              onClick={forceRefresh}
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 12px',
                cursor: 'pointer',
                color: 'white',
                fontSize: '0.8em'
              }}
              title="Refresh Configs"
            >
              🔄 Refresh
            </button>
            <button
              onClick={onClose}
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                border: 'none',
                borderRadius: '50%',
                width: '40px',
                height: '40px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'white'
              }}
            >
              <X style={{width: '20px', height: '20px'}} />
            </button>
          </div>
        </div>

        <div style={{
          padding: '30px',
          overflowY: 'auto',
          flex: 1,
          maxHeight: 'calc(90vh - 120px)',
          scrollbarWidth: 'thin',
          scrollbarColor: '#4CAF50 #f1f1f1'
        }}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
            <div style={{display: 'flex', gap: '10px'}}>
              <button
              onClick={() => setShowAddForm(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: '#4CAF50',
                color: 'white',
                padding: '12px 20px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.9em',
                fontWeight: '500'
              }}
            >
              <Plus style={{width: '16px', height: '16px'}} />
              Add Deployment Target
            </button>
            <button
              onClick={addSampleConfig}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: '#6c757d',
                color: 'white',
                padding: '12px 20px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.9em',
                fontWeight: '500'
              }}
            >
              <Server style={{width: '16px', height: '16px'}} />
              Add Sample
            </button>
            </div>
            <div style={{
              background: '#e9ecef',
              padding: '8px 12px',
              borderRadius: '6px',
              fontSize: '0.8em',
              color: '#495057'
            }}>
              📊 {deploymentConfigs.length} config{deploymentConfigs.length !== 1 ? 's' : ''} loaded
            </div>
          </div>

          {/* Add New Deployment Form */}
          {showAddForm && (
            <div style={{
              background: '#f8f9fa',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '20px',
              border: '2px solid #4CAF50',
              maxHeight: '50vh',
              overflowY: 'auto',
              scrollbarWidth: 'thin',
              scrollbarColor: '#4CAF50 #e9ecef'
            }}>
              <h3 style={{
                fontSize: '1.1em',
                fontWeight: 'bold',
                color: '#333',
                marginBottom: '15px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                position: 'sticky',
                top: 0,
                background: '#f8f9fa',
                zIndex: 1,
                paddingBottom: '10px',
                borderBottom: '1px solid #e9ecef'
              }}>
                <Plus style={{width: '18px', height: '18px'}} />
                Add New Deployment Target
                <span style={{
                  fontSize: '0.7em',
                  color: '#666',
                  fontWeight: 'normal',
                  marginLeft: 'auto'
                }}>
                  📜 Scroll to see all fields
                </span>
              </h3>
              
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '12px',
                marginBottom: '15px'
              }}>
                {/* Basic Information */}
                <div>
                  <label style={{display: 'block', fontWeight: '500', color: '#333', marginBottom: '5px'}}>
                    Target Name *
                  </label>
                  <input
                    type="text"
                    value={newConfig.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="e.g., Production Server"
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '0.9em'
                    }}
                  />
                </div>

                <div>
                  <label style={{display: 'block', fontWeight: '500', color: '#333', marginBottom: '5px'}}>
                    Deployment Type
                  </label>
                  <select
                    value={newConfig.type}
                    onChange={(e) => handleInputChange('type', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '0.9em'
                    }}
                  >
                    <option value="Docker">🐳 Docker</option>
                    <option value="Kubernetes">☸️ Kubernetes</option>
                    <option value="AWS">☁️ AWS</option>
                    <option value="Azure">🔷 Azure</option>
                    <option value="GCP">🌐 Google Cloud</option>
                    <option value="SSH">🔐 SSH/SFTP</option>
                    <option value="FTP">📁 FTP</option>
                  </select>
                </div>

                <div>
                  <label style={{display: 'block', fontWeight: '500', color: '#333', marginBottom: '5px'}}>
                    Host/Server *
                  </label>
                  <input
                    type="text"
                    value={newConfig.host}
                    onChange={(e) => handleInputChange('host', e.target.value)}
                    placeholder="e.g., prod.example.com"
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '0.9em'
                    }}
                  />
                </div>

                <div>
                  <label style={{display: 'block', fontWeight: '500', color: '#333', marginBottom: '5px'}}>
                    Port
                  </label>
                  <input
                    type="text"
                    value={newConfig.port}
                    onChange={(e) => handleInputChange('port', e.target.value)}
                    placeholder="e.g., 22, 80, 443"
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '0.9em'
                    }}
                  />
                </div>

                {/* Credentials */}
                <div>
                  <label style={{display: 'block', fontWeight: '500', color: '#333', marginBottom: '5px'}}>
                    Username
                  </label>
                  <input
                    type="text"
                    value={newConfig.username}
                    onChange={(e) => handleInputChange('username', e.target.value)}
                    placeholder="Deployment username"
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '0.9em'
                    }}
                  />
                </div>

                <div>
                  <label style={{display: 'block', fontWeight: '500', color: '#333', marginBottom: '5px'}}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={newConfig.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    placeholder="admin@example.com"
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '0.9em'
                    }}
                  />
                </div>

                <div>
                  <label style={{display: 'block', fontWeight: '500', color: '#333', marginBottom: '5px'}}>
                    Password/Token
                  </label>
                  <input
                    type="password"
                    value={newConfig.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    placeholder="Password or API token"
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '0.9em'
                    }}
                  />
                </div>

                <div>
                  <label style={{display: 'block', fontWeight: '500', color: '#333', marginBottom: '5px'}}>
                    Deployment ID
                  </label>
                  <input
                    type="text"
                    value={newConfig.deploymentId}
                    onChange={(e) => handleInputChange('deploymentId', e.target.value)}
                    placeholder="App ID, Container ID, etc."
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '0.9em'
                    }}
                  />
                </div>

                <div>
                  <label style={{display: 'block', fontWeight: '500', color: '#333', marginBottom: '5px'}}>
                    Environment
                  </label>
                  <select
                    value={newConfig.environment}
                    onChange={(e) => handleInputChange('environment', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '0.9em'
                    }}
                  >
                    <option value="production">🏭 Production</option>
                    <option value="staging">🧪 Staging</option>
                    <option value="development">🔧 Development</option>
                    <option value="testing">🧪 Testing</option>
                  </select>
                </div>
              </div>

              <div style={{
                display: 'flex', 
                gap: '10px', 
                justifyContent: 'flex-end',
                position: 'sticky',
                bottom: 0,
                background: '#f8f9fa',
                paddingTop: '15px',
                borderTop: '1px solid #e9ecef',
                marginTop: '20px'
              }}>
                <button
                  onClick={() => setShowAddForm(false)}
                  style={{
                    background: '#6c757d',
                    color: 'white',
                    padding: '10px 20px',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.9em'
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddConfig}
                  style={{
                    background: '#4CAF50',
                    color: 'white',
                    padding: '10px 20px',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.9em',
                    fontWeight: '500'
                  }}
                >
                  Add Deployment Target
                </button>
              </div>
            </div>
          )}

          {deploymentConfigs.length === 0 ? (
            <div style={{textAlign: 'center', padding: '40px', color: '#666'}}>
              <div style={{fontSize: '1.2em', marginBottom: '10px', color: '#333'}}>
                🚀 No Deployment Targets
              </div>
              <p>Add deployment targets to configure where your CI/CD jobs will be deployed.</p>
            </div>
          ) : (
            deploymentConfigs.map((config) => (
              <div key={config.id} style={{
                background: '#f8f9fa',
                borderRadius: '10px',
                padding: '20px',
                marginBottom: '15px',
                border: '1px solid #e0e0e0'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '15px'
                }}>
                  <div style={{fontSize: '1.1em', fontWeight: 'bold', color: '#333'}}>
                    <Server style={{width: '16px', height: '16px', display: 'inline', marginRight: '8px'}} />
                    {config.name}
                  </div>
                  <div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                    <span style={{
                      background: '#4CAF50',
                      color: 'white',
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '0.8em',
                      fontWeight: '500'
                    }}>
                      {config.type}
                    </span>
                    <button
                      onClick={() => deleteConfig(config.id)}
                      style={{
                        background: '#dc3545',
                        color: 'white',
                        border: 'none',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.8em'
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '15px',
                  fontSize: '0.9em'
                }}>
                  <div>
                    <span style={{fontWeight: '500', color: '#666'}}>Host:</span>
                    <div style={{color: '#333'}}>{config.host}{config.port && `:${config.port}`}</div>
                  </div>
                  <div>
                    <span style={{fontWeight: '500', color: '#666'}}>Environment:</span>
                    <div style={{color: '#333'}}>
                      {config.environment === 'production' && '🏭 Production'}
                      {config.environment === 'staging' && '🧪 Staging'}
                      {config.environment === 'development' && '🔧 Development'}
                      {config.environment === 'testing' && '🧪 Testing'}
                      {!['production', 'staging', 'development', 'testing'].includes(config.environment) && config.environment}
                    </div>
                  </div>
                  <div>
                    <span style={{fontWeight: '500', color: '#666'}}>Status:</span>
                    <div style={{color: '#333'}}>{config.status}</div>
                  </div>
                  {config.username && (
                    <div>
                      <span style={{fontWeight: '500', color: '#666'}}>Username:</span>
                      <div style={{color: '#333'}}>{config.username}</div>
                    </div>
                  )}
                  {config.email && (
                    <div>
                      <span style={{fontWeight: '500', color: '#666'}}>Email:</span>
                      <div style={{color: '#333'}}>{config.email}</div>
                    </div>
                  )}
                  {config.password && (
                    <div>
                      <span style={{fontWeight: '500', color: '#666'}}>Password:</span>
                      <div style={{
                        color: '#333',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        <span>{showPasswords[config.id] ? config.password : '••••••••'}</span>
                        <button
                          onClick={() => togglePasswordVisibility(config.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: '#666',
                            padding: '2px'
                          }}
                        >
                          {showPasswords[config.id] ? 
                            <EyeOff style={{width: '14px', height: '14px'}} /> : 
                            <Eye style={{width: '14px', height: '14px'}} />
                          }
                        </button>
                      </div>
                    </div>
                  )}
                  {config.deploymentId && (
                    <div>
                      <span style={{fontWeight: '500', color: '#666'}}>Deployment ID:</span>
                      <div style={{color: '#333'}}>{config.deploymentId}</div>
                    </div>
                  )}
                  <div>
                    <span style={{fontWeight: '500', color: '#666'}}>Created:</span>
                    <div style={{color: '#333'}}>{new Date(config.createdAt).toLocaleDateString()}</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default DeploymentSettings;
