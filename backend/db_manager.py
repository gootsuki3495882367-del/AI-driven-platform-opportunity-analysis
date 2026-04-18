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
            suggestions TEXT,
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
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS policies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            dimension TEXT,
            rule_text TEXT,
            threshold REAL,
            strategy TEXT
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS store_state (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sku TEXT,
            platform TEXT,
            price REAL,
            inventory INTEGER,
            competitor_price REAL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS executed_actions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            incident_id INTEGER,
            action_type TEXT,
            details TEXT,
            estimated_recovery_time TEXT,
            executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Add suggestions column if it doesn't exist (for existing DBs)
    try:
        cursor.execute("ALTER TABLE incidents ADD COLUMN suggestions TEXT")
    except sqlite3.OperationalError:
        pass # Column likely already exists

    conn.commit()

    # Seed data
    cursor.execute("SELECT COUNT(*) FROM policies")
    if cursor.fetchone()[0] == 0:
        policies = [
            ("Poultry_Pricing", "Maintain 8% premium over generic brands due to food safety certification.", 0.08, "Value-based Pricing"),
            ("Egg_Promotion", "Enable 'Daily Fresh' bundles only if inventory age < 48 hours.", 48, "Flash Bundle"),
            ("Competitor_Aldi", "Aldi focus is low-SKU efficiency. Pivot to 'Convenience' (Ready-to-eat) if they drop raw meat prices.", None, "Shift to RTE (Ready-to-eat) segment."),
            ("Competitor_Metro", "Metro targets bulk buyers. Match price only for packs > 1kg.", 1, "Quantity > 1kg"),
            ("Global_Safety", "Never automate price drops below Gross Margin Floor (Current: 12%) without manual HQ approval.", 0.12, "Margin Floor Check")
        ]
        cursor.executemany("INSERT INTO policies (dimension, rule_text, threshold, strategy) VALUES (?, ?, ?, ?)", policies)

    cursor.execute("SELECT COUNT(*) FROM store_state")
    if cursor.fetchone()[0] == 0:
        store_states = [
            ("CP Fresh Chicken", "Aldi", 24.5, 100, 19.9),
            ("CP Fresh Chicken", "Metro", 24.5, 500, 23.5),
            ("CP Fresh Chicken", "Freshippo", 24.5, 200, 24.0),
            ("CP Fresh Chicken", "Dingdong", 24.5, 150, 23.8)
        ]
        cursor.executemany("INSERT INTO store_state (sku, platform, price, inventory, competitor_price) VALUES (?, ?, ?, ?, ?)", store_states)

    conn.commit()
    conn.close()

def log_incident(data, suggestions=None):
    """Saves a new market incident to the database."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO incidents (external_id, platform, type, severity, message, timestamp, raw_data, suggestions)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        data.get("id"),
        data.get("platform"),
        data.get("type"),
        data.get("severity"),
        data.get("message"),
        data.get("timestamp"),
        json.dumps(data.get("raw_data", {})),
        json.dumps(suggestions) if suggestions else None
    ))
    incident_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return incident_id

def update_incident_suggestions(incident_id, suggestions):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE incidents SET suggestions = ? WHERE id = ?
    ''', (json.dumps(suggestions), incident_id))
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

if __name__ == "__main__":
    init_db()
    print(f"Database initialized at: {DB_PATH}")
