import sqlite3
conn = sqlite3.connect('backend/cp_intelligence.db')
c = conn.cursor()

# Fix SKU_001 name
c.execute("UPDATE store_state SET name='CP Fresh Chicken Breast 500g', category='Poultry', competitor_price=22.80 WHERE sku_id='SKU_001' AND name IS NULL")

# Add missing SKU-scoped policies
new_policies = [
    ("Dimension_Eggs", "Rule: Eggs category must maintain at least 10% price advantage over local farms.", "SKU_004"),
    ("Dimension_Frozen", "Constraint: Frozen items require cold-chain verification before any price drop > 15%.", "SKU_005"),
]
for dim, rule, scope in new_policies:
    try:
        c.execute("INSERT INTO policies (dimension, rule, sku_scope) VALUES (?, ?, ?)", (dim, rule, scope))
        print(f"Added policy: {dim} (scope: {scope})")
    except sqlite3.IntegrityError:
        print(f"Policy {dim} already exists, skipping")

conn.commit()
conn.close()
print("DB patched successfully")
