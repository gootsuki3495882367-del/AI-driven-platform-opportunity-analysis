import sqlite3
import os
import json
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(__file__), "cp_intelligence.db")

def init_db():
    """Initializes the SQLite database with required tables."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Table for market incidents
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS incidents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            external_id INTEGER,
            platform TEXT,
            type TEXT,
            severity TEXT,
            message TEXT,
            timestamp TEXT,
            raw_data TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Table for AI strategic responses and user actions
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS audit_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            role TEXT,
            model TEXT,
            content TEXT,
            action_taken TEXT,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    conn.commit()
    conn.close()

def log_incident(data):
    """Saves a new market incident to the database."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO incidents (external_id, platform, type, severity, message, timestamp, raw_data)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (
        data.get("id"),
        data.get("platform"),
        data.get("type"),
        data.get("severity"),
        data.get("message"),
        data.get("timestamp"),
        json.dumps(data.get("raw_data", {}))
    ))
    conn.commit()
    conn.close()

def log_chat(role, model, content, action=None):
    """Saves AI chats and user executions to the audit log."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO audit_log (role, model, content, action_taken)
        VALUES (?, ?, ?, ?)
    ''', (role, model, content, action))
    conn.commit()
    conn.close()

def get_recent_incidents(limit=10):
    """Retrieves previous incidents for historical view."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM incidents ORDER BY created_at DESC LIMIT ?', (limit,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def get_audit_logs(limit=10):
    """Retrieves previous audit logs."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM audit_log ORDER BY timestamp DESC LIMIT ?', (limit,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

if __name__ == "__main__":
    init_db()
    print(f"Database initialized at: {DB_PATH}")
