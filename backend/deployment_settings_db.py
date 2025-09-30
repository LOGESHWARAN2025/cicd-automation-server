#!/usr/bin/env python3
"""
Database model and API for deployment settings
"""

import sqlite3
import json
import uuid
from datetime import datetime
from typing import List, Dict, Optional
from pydantic import BaseModel

# Database schema for deployment settings
DEPLOYMENT_SETTINGS_SCHEMA = """
DROP TABLE IF EXISTS deployment_settings;

CREATE TABLE deployment_settings (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    username TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    host TEXT NOT NULL,
    port TEXT,
    username_field TEXT,
    email TEXT,
    password TEXT,
    deployment_id TEXT,
    environment TEXT NOT NULL,
    status TEXT DEFAULT 'active',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (username) REFERENCES users(username)
);

CREATE INDEX IF NOT EXISTS idx_deployment_settings_username ON deployment_settings(username);
CREATE INDEX IF NOT EXISTS idx_deployment_settings_environment ON deployment_settings(environment);
"""

class DeploymentSetting(BaseModel):
    id: Optional[str] = None
    user_id: Optional[str] = None
    username: Optional[str] = None  # This will be set by the API from auth
    name: str
    type: str  # Docker, Kubernetes, AWS, Azure, GCP, SSH, FTP
    host: str
    port: Optional[str] = None
    username_field: Optional[str] = None  # deployment server username
    email: Optional[str] = None
    password: Optional[str] = None
    deployment_id: Optional[str] = None
    environment: str  # production, staging, development, testing
    status: str = "active"
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

class DeploymentSettingsDB:
    def __init__(self, db_path: str = "data/cicd.db"):
        self.db_path = db_path
        self.init_database()
    
    def init_database(self):
        """Initialize deployment settings table"""
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            cursor.executescript(DEPLOYMENT_SETTINGS_SCHEMA)
            conn.commit()
            conn.close()
            print("✅ Deployment settings table initialized")
        except Exception as e:
            print(f"❌ Error initializing deployment settings table: {e}")
    
    def create_deployment_setting(self, setting: DeploymentSetting) -> str:
        """Create a new deployment setting"""
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            setting_id = setting.id or str(uuid.uuid4())
            now = datetime.now().isoformat()
            
            cursor.execute("""
                INSERT INTO deployment_settings 
                (id, user_id, username, name, type, host, port, username_field, email, password, 
                 deployment_id, environment, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                setting_id, setting.user_id, setting.username, setting.name, setting.type,
                setting.host, setting.port, setting.username_field, setting.email, setting.password,
                setting.deployment_id, setting.environment, setting.status, now, now
            ))
            
            conn.commit()
            conn.close()
            
            print(f"✅ Created deployment setting: {setting.name} for user {setting.username}")
            return setting_id
            
        except Exception as e:
            print(f"❌ Error creating deployment setting: {e}")
            raise e
    
    def get_deployment_settings(self, username: str) -> List[Dict]:
        """Get all deployment settings for a user"""
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            cursor.execute("""
                SELECT id, user_id, username, name, type, host, port, username_field, email, password,
                       deployment_id, environment, status, created_at, updated_at
                FROM deployment_settings 
                WHERE username = ? AND status = 'active'
                ORDER BY created_at DESC
            """, (username,))
            
            rows = cursor.fetchall()
            conn.close()
            
            settings = []
            for row in rows:
                settings.append({
                    "id": row[0],
                    "user_id": row[1],
                    "username": row[2],
                    "name": row[3],
                    "type": row[4],
                    "host": row[5],
                    "port": row[6],
                    "username_field": row[7],
                    "email": row[8],
                    "password": row[9],
                    "deploymentId": row[10],
                    "environment": row[11],
                    "status": row[12],
                    "createdAt": row[13],
                    "updatedAt": row[14]
                })
            
            print(f"📊 Found {len(settings)} deployment settings for user {username}")
            return settings
            
        except Exception as e:
            print(f"❌ Error getting deployment settings: {e}")
            return []
    
    def update_deployment_setting(self, setting_id: str, setting: DeploymentSetting) -> bool:
        """Update a deployment setting"""
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            now = datetime.now().isoformat()
            
            cursor.execute("""
                UPDATE deployment_settings 
                SET name=?, type=?, host=?, port=?, username_field=?, email=?, password=?,
                    deployment_id=?, environment=?, updated_at=?
                WHERE id=? AND username=?
            """, (
                setting.name, setting.type, setting.host, setting.port, setting.username_field,
                setting.email, setting.password, setting.deployment_id, setting.environment,
                now, setting_id, setting.username
            ))
            
            conn.commit()
            updated = cursor.rowcount > 0
            conn.close()
            
            if updated:
                print(f"✅ Updated deployment setting: {setting_id}")
            else:
                print(f"❌ Deployment setting not found: {setting_id}")
            
            return updated
            
        except Exception as e:
            print(f"❌ Error updating deployment setting: {e}")
            return False
    
    def delete_deployment_setting(self, setting_id: str, username: str) -> bool:
        """Delete a deployment setting (soft delete)"""
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            now = datetime.now().isoformat()
            
            cursor.execute("""
                UPDATE deployment_settings 
                SET status='deleted', updated_at=?
                WHERE id=? AND username=?
            """, (now, setting_id, username))
            
            conn.commit()
            deleted = cursor.rowcount > 0
            conn.close()
            
            if deleted:
                print(f"✅ Deleted deployment setting: {setting_id}")
            else:
                print(f"❌ Deployment setting not found: {setting_id}")
            
            return deleted
            
        except Exception as e:
            print(f"❌ Error deleting deployment setting: {e}")
            return False
    
    def migrate_localStorage_data(self, username: str, localStorage_data: List[Dict]) -> int:
        """Migrate localStorage data to database"""
        migrated_count = 0
        
        for config in localStorage_data:
            try:
                setting = DeploymentSetting(
                    id=config.get("id"),
                    username=username,
                    name=config.get("name", ""),
                    type=config.get("type", "Docker"),
                    host=config.get("host", ""),
                    port=config.get("port"),
                    username_field=config.get("username"),
                    email=config.get("email"),
                    password=config.get("password"),
                    deployment_id=config.get("deploymentId"),
                    environment=config.get("environment", "production"),
                    status="active"
                )
                
                self.create_deployment_setting(setting)
                migrated_count += 1
                
            except Exception as e:
                print(f"❌ Error migrating config {config.get('name', 'unknown')}: {e}")
        
        print(f"✅ Migrated {migrated_count} deployment settings for user {username}")
        return migrated_count

def test_deployment_settings_db():
    """Test the deployment settings database"""
    print("=== Testing Deployment Settings Database ===")
    
    db = DeploymentSettingsDB()
    
    # Test data
    test_setting = DeploymentSetting(
        username="user",
        name="Test Production Server",
        type="Docker",
        host="test.example.com",
        port="22",
        username_field="deploy-user",
        email="test@example.com",
        password="test-password",
        deployment_id="test-app",
        environment="production"
    )
    
    # Create
    print("\n1. Creating test deployment setting...")
    setting_id = db.create_deployment_setting(test_setting)
    
    # Read
    print("\n2. Reading deployment settings...")
    settings = db.get_deployment_settings("user")
    print(f"Found settings: {json.dumps(settings, indent=2)}")
    
    # Update
    print("\n3. Updating deployment setting...")
    test_setting.name = "Updated Test Server"
    test_setting.host = "updated.example.com"
    updated = db.update_deployment_setting(setting_id, test_setting)
    print(f"Update result: {updated}")
    
    # Read again
    print("\n4. Reading updated settings...")
    settings = db.get_deployment_settings("user")
    print(f"Updated settings: {json.dumps(settings, indent=2)}")
    
    # Delete
    print("\n5. Deleting deployment setting...")
    deleted = db.delete_deployment_setting(setting_id, "user")
    print(f"Delete result: {deleted}")
    
    # Read final
    print("\n6. Reading final settings...")
    settings = db.get_deployment_settings("user")
    print(f"Final settings count: {len(settings)}")
    
    print("\n=== Test Complete ===")

if __name__ == "__main__":
    test_deployment_settings_db()
