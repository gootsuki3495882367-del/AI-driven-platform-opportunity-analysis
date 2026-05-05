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

    # Add suggestions column if it doesn't exist (for existing DBs)
    try:
        cursor.execute('ALTER TABLE incidents ADD COLUMN suggestions TEXT')
    except sqlite3.OperationalError:
        pass # Column already exists
    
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
    
    # Table for policies (RAG)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS policies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            dimension TEXT UNIQUE,
            rule TEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Table for store state
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS store_state (
            sku_id TEXT PRIMARY KEY,
            price REAL,
            inventory INTEGER,
            market_share REAL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Table for executed actions
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS executed_actions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            action_id TEXT,
            action_type TEXT,
            details TEXT,
            estimated_impact TEXT,
            executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    conn.commit()

    # Seed initial data
    cursor.execute("SELECT COUNT(*) FROM policies")
    if cursor.fetchone()[0] == 0:
        policies = [
            ("Dimension_Price", "Strategy: Always maintain price within +/- 5% of Competitor A to avoid brand dilution."),
            ("Dimension_Inventory", "Rule: If inventory < 50 units, disable aggressive discounting to prevent stockouts. Minimum pork margin 15%."),
            ("Dimension_Trend", "Constraint: Quarterly growth goal is +5% over Competitor X."),
            ("Dimension_Competitor", "Intel: Competitor A usually launches seasonal sales in mid-April.")
        ]
        cursor.executemany("INSERT INTO policies (dimension, rule) VALUES (?, ?)", policies)

    cursor.execute("SELECT COUNT(*) FROM store_state")
    if cursor.fetchone()[0] == 0:
        states = [
            ("SKU_001", 19.99, 100, 18.5)
        ]
        cursor.executemany("INSERT INTO store_state (sku_id, price, inventory, market_share) VALUES (?, ?, ?, ?)", states)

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
    # Return the inserted id
    last_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return last_id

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
    # convert rows to dictionaries
    result = []
    for row in rows:
        d = dict(row)
        if d.get("raw_data"):
            try:
                d["raw_data"] = json.loads(d["raw_data"])
            except:
                pass
        if d.get("suggestions"):
            try:
                d["suggestions"] = json.loads(d["suggestions"])
            except:
                pass
        result.append(d)
    return result

def update_incident_suggestions(external_id, suggestions):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE incidents SET suggestions = ? WHERE external_id = ? OR id = ?
    ''', (json.dumps(suggestions), external_id, external_id))
    conn.commit()
    conn.close()

def get_policies():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT id, dimension, rule, updated_at FROM policies')
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def add_policy(dimension, rule):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    try:
        cursor.execute('INSERT INTO policies (dimension, rule) VALUES (?, ?)', (dimension, rule))
        conn.commit()
    except sqlite3.IntegrityError:
        return False
    finally:
        conn.close()
    return True

def update_policy(policy_id, dimension, rule):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('UPDATE policies SET dimension = ?, rule = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', (dimension, rule, policy_id))
    conn.commit()
    conn.close()

def delete_policy(policy_id):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('DELETE FROM policies WHERE id = ?', (policy_id,))
    conn.commit()
    conn.close()

def get_store_state(sku_id="SKU_001"):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM store_state WHERE sku_id = ?', (sku_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def update_store_state(sku_id, price=None, inventory=None, market_share=None):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    updates = []
    params = []
    if price is not None:
        updates.append("price = ?")
        params.append(price)
    if inventory is not None:
        updates.append("inventory = ?")
        params.append(inventory)
    if market_share is not None:
        updates.append("market_share = ?")
        params.append(market_share)

    if not updates:
        return

    params.append(sku_id)
    query = f"UPDATE store_state SET {', '.join(updates)}, updated_at = CURRENT_TIMESTAMP WHERE sku_id = ?"

    cursor.execute(query, params)
    conn.commit()
    conn.close()

def log_executed_action(action_id, action_type, details, estimated_impact):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO executed_actions (action_id, action_type, details, estimated_impact)
        VALUES (?, ?, ?, ?)
    ''', (action_id, action_type, json.dumps(details), estimated_impact))
    conn.commit()
    conn.close()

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
