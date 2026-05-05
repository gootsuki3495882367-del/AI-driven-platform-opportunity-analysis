import sqlite3
import os
import json
from datetime import datetime, timedelta
import random

DB_PATH = os.path.join(os.path.dirname(__file__), "cp_intelligence.db")

# ---------------------------------------------------------------------------
# SKU Product Catalog — the backbone for multi-SKU support
# ---------------------------------------------------------------------------
SKU_CATALOG = [
    {"sku_id": "SKU_001", "name": "CP Fresh Chicken Breast 500g",   "category": "Poultry",    "base_price": 24.50, "base_inventory": 120, "base_share": 18.5},
    {"sku_id": "SKU_002", "name": "CP Thai Style Bento Box",        "category": "Ready Meal", "base_price": 15.90, "base_inventory": 200, "base_share": 12.3},
    {"sku_id": "SKU_003", "name": "CP Premium Pork Sausage 300g",   "category": "Processed",  "base_price": 19.99, "base_inventory": 180, "base_share": 22.1},
    {"sku_id": "SKU_004", "name": "CP Free-Range Eggs 10-pack",     "category": "Eggs",       "base_price": 28.00, "base_inventory": 300, "base_share": 15.8},
    {"sku_id": "SKU_005", "name": "CP Frozen Shrimp Dumpling 500g", "category": "Frozen",     "base_price": 32.50, "base_inventory": 90,  "base_share": 9.2},
    {"sku_id": "SKU_006", "name": "CP Organic Tofu 400g",           "category": "Plant-Based","base_price": 8.50,  "base_inventory": 250, "base_share": 11.0},
]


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
            sku_id TEXT DEFAULT 'SKU_001',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Add columns if they don't exist (for existing DBs)
    for col, coltype in [("suggestions", "TEXT"), ("sku_id", "TEXT DEFAULT 'SKU_001'")]:
        try:
            cursor.execute(f'ALTER TABLE incidents ADD COLUMN {col} {coltype}')
        except sqlite3.OperationalError:
            pass

    # Table for AI strategic responses and user actions
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS audit_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            role TEXT,
            model TEXT,
            content TEXT,
            action_taken TEXT,
            sku_id TEXT,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    try:
        cursor.execute('ALTER TABLE audit_log ADD COLUMN sku_id TEXT')
    except sqlite3.OperationalError:
        pass

    # Table for policies (RAG)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS policies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            dimension TEXT UNIQUE,
            rule TEXT,
            sku_scope TEXT DEFAULT 'ALL',
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    try:
        cursor.execute("ALTER TABLE policies ADD COLUMN sku_scope TEXT DEFAULT 'ALL'")
    except sqlite3.OperationalError:
        pass

    # Table for store state — multi-SKU
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS store_state (
            sku_id TEXT PRIMARY KEY,
            name TEXT,
            category TEXT,
            price REAL,
            inventory INTEGER,
            market_share REAL,
            competitor_price REAL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    for col, coltype in [("name", "TEXT"), ("category", "TEXT"), ("competitor_price", "REAL")]:
        try:
            cursor.execute(f'ALTER TABLE store_state ADD COLUMN {col} {coltype}')
        except sqlite3.OperationalError:
            pass

    # Table for executed actions
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS executed_actions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            action_id TEXT,
            action_type TEXT,
            details TEXT,
            estimated_impact TEXT,
            sku_id TEXT,
            status TEXT DEFAULT 'PENDING',
            executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    for col, coltype in [("sku_id", "TEXT"), ("status", "TEXT DEFAULT 'PENDING'")]:
        try:
            cursor.execute(f'ALTER TABLE executed_actions ADD COLUMN {col} {coltype}')
        except sqlite3.OperationalError:
            pass

    # Table for KPI snapshots — tracks outcomes over time
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS kpi_snapshots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sku_id TEXT,
            price REAL,
            inventory INTEGER,
            market_share REAL,
            revenue REAL,
            recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    conn.commit()

    # -----------------------------------------------------------------------
    # Seed initial data
    # -----------------------------------------------------------------------
    cursor.execute("SELECT COUNT(*) FROM policies")
    if cursor.fetchone()[0] == 0:
        policies = [
            ("Dimension_Price",      "Strategy: Always maintain price within +/- 5% of Competitor A to avoid brand dilution.", "ALL"),
            ("Dimension_Inventory",  "Rule: If inventory < 50 units, disable aggressive discounting to prevent stockouts. Minimum pork margin 15%.", "ALL"),
            ("Dimension_Trend",      "Constraint: Quarterly growth goal is +5% over Competitor X.", "ALL"),
            ("Dimension_Competitor", "Intel: Competitor A usually launches seasonal sales in mid-April.", "ALL"),
            ("Dimension_Eggs",       "Rule: Eggs category must maintain at least 10% price advantage over local farms.", "SKU_004"),
            ("Dimension_Frozen",     "Constraint: Frozen items require cold-chain verification before any price drop > 15%.", "SKU_005"),
        ]
        cursor.executemany("INSERT INTO policies (dimension, rule, sku_scope) VALUES (?, ?, ?)", policies)

    # Seed multi-SKU store states
    cursor.execute("SELECT COUNT(*) FROM store_state")
    if cursor.fetchone()[0] < len(SKU_CATALOG):
        for sku in SKU_CATALOG:
            cursor.execute("""
                INSERT OR IGNORE INTO store_state (sku_id, name, category, price, inventory, market_share, competitor_price)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (
                sku["sku_id"], sku["name"], sku["category"],
                sku["base_price"], sku["base_inventory"], sku["base_share"],
                round(sku["base_price"] * random.uniform(0.88, 1.12), 2)
            ))

    conn.commit()
    conn.close()


# ---------------------------------------------------------------------------
# Incident CRUD
# ---------------------------------------------------------------------------
def log_incident(data, sku_id="SKU_001"):
    """Saves a new market incident to the database."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO incidents (external_id, platform, type, severity, message, timestamp, raw_data, sku_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        data.get("id"),
        data.get("platform"),
        data.get("type"),
        data.get("severity"),
        data.get("message"),
        data.get("timestamp"),
        json.dumps(data.get("raw_data", {})),
        sku_id
    ))
    last_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return last_id


def log_chat(role, model, content, action=None, sku_id=None):
    """Saves AI chats and user executions to the audit log."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO audit_log (role, model, content, action_taken, sku_id)
        VALUES (?, ?, ?, ?, ?)
    ''', (role, model, content, action, sku_id))
    conn.commit()
    conn.close()


def get_recent_incidents(limit=10, sku_id=None):
    """Retrieves previous incidents for historical view."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    if sku_id:
        cursor.execute('SELECT * FROM incidents WHERE sku_id = ? ORDER BY created_at DESC LIMIT ?', (sku_id, limit))
    else:
        cursor.execute('SELECT * FROM incidents ORDER BY created_at DESC LIMIT ?', (limit,))
    rows = cursor.fetchall()
    conn.close()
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


# ---------------------------------------------------------------------------
# Policy CRUD
# ---------------------------------------------------------------------------
def get_policies(sku_id=None):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    if sku_id:
        cursor.execute("SELECT id, dimension, rule, sku_scope, updated_at FROM policies WHERE sku_scope = 'ALL' OR sku_scope = ?", (sku_id,))
    else:
        cursor.execute('SELECT id, dimension, rule, sku_scope, updated_at FROM policies')
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]


def add_policy(dimension, rule, sku_scope="ALL"):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    try:
        cursor.execute('INSERT INTO policies (dimension, rule, sku_scope) VALUES (?, ?, ?)', (dimension, rule, sku_scope))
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


# ---------------------------------------------------------------------------
# Store State — Multi-SKU
# ---------------------------------------------------------------------------
def get_store_state(sku_id="SKU_001"):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM store_state WHERE sku_id = ?', (sku_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def get_all_skus():
    """Returns a list of all SKUs and their current state."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM store_state ORDER BY category, name')
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]


def update_store_state(sku_id, price=None, inventory=None, market_share=None, competitor_price=None):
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
    if competitor_price is not None:
        updates.append("competitor_price = ?")
        params.append(competitor_price)

    if not updates:
        return

    params.append(sku_id)
    query = f"UPDATE store_state SET {', '.join(updates)}, updated_at = CURRENT_TIMESTAMP WHERE sku_id = ?"
    cursor.execute(query, params)
    conn.commit()
    conn.close()


# ---------------------------------------------------------------------------
# KPI Snapshots — for trend tracking & attribution
# ---------------------------------------------------------------------------
def record_kpi_snapshot(sku_id):
    """Takes a snapshot of the current state for KPI tracking."""
    state = get_store_state(sku_id)
    if not state:
        return
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    revenue = state.get("price", 0) * state.get("inventory", 0) * 10  # simplified
    cursor.execute('''
        INSERT INTO kpi_snapshots (sku_id, price, inventory, market_share, revenue)
        VALUES (?, ?, ?, ?, ?)
    ''', (sku_id, state["price"], state["inventory"], state["market_share"], revenue))
    conn.commit()
    conn.close()


def get_kpi_trend(sku_id, limit=30):
    """Returns the last N KPI snapshots for a SKU."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM kpi_snapshots WHERE sku_id = ? ORDER BY recorded_at DESC LIMIT ?', (sku_id, limit))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in reversed(rows)]


# ---------------------------------------------------------------------------
# Executed Actions
# ---------------------------------------------------------------------------
def log_executed_action(action_id, action_type, details, estimated_impact, sku_id=None):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO executed_actions (action_id, action_type, details, estimated_impact, sku_id, status)
        VALUES (?, ?, ?, ?, ?, 'SUCCESS')
    ''', (action_id, action_type, json.dumps(details), estimated_impact, sku_id))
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


def get_portfolio_summary():
    """Returns aggregated portfolio-level KPIs across all SKUs."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('''
        SELECT
            COUNT(*) as total_skus,
            ROUND(AVG(market_share), 2) as avg_market_share,
            ROUND(SUM(price * inventory), 2) as total_portfolio_value,
            SUM(CASE WHEN inventory < 50 THEN 1 ELSE 0 END) as low_stock_skus,
            ROUND(AVG(
                CASE WHEN competitor_price > 0
                THEN ((price - competitor_price) / competitor_price) * 100
                ELSE 0 END
            ), 2) as avg_price_gap_pct
        FROM store_state
    ''')
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else {}


if __name__ == "__main__":
    init_db()
    print(f"Database initialized at: {DB_PATH}")
    print(f"SKUs seeded: {len(SKU_CATALOG)}")
    for sku in get_all_skus():
        print(f"  {sku['sku_id']}: {sku['name']} — ¥{sku['price']} ({sku['inventory']} units, {sku['market_share']}% share)")
