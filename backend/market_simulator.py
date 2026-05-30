import os
import json
import time
import random
from datetime import datetime

WATCH_DIR = os.path.join(os.path.dirname(__file__), "data_source")

PLATFORMS = ["Aldi", "Metro", "Freshippo", "Dingdong"]
ANOMALY_TYPES = ["Pricing Deviation", "Stock Out Risk", "Competitor Promotion", "In-Store Traffic Spike"]

def create_anomaly_data():
    """Generates a realistic retail anomaly event data as a dictionary."""
    platform = random.choice(PLATFORMS)
    atype = random.choice(ANOMALY_TYPES)
    
    timestamp = datetime.now().strftime("%H:%M:%S")
    
    messages = {
        "Pricing Deviation": f"{platform} cut price on CP Fresh Chicken by {random.randint(10, 25)}% in East Region.",
        "Stock Out Risk": f"Inventory for CP Thai Bento at {platform} dropped below 5 units.",
        "Competitor Promotion": f"Competitor X launched 'Buy 1 Get 1' on Eggs at {platform}.",
        "In-Store Traffic Spike": f"Foot traffic at {platform} Minhang node increased 300% in last hour."
    }

    data = {
        "id": int(time.time()),
        "type": atype,
        "platform": platform,
        "severity": random.choice(["Critical", "High", "Medium"]),
        "message": messages[atype],
        "timestamp": timestamp,
        "raw_data": {
            "cp_price": 24.5,
            "comp_price": 19.9 if atype == "Pricing Deviation" else 24.5,
            "stock_level": random.randint(3, 100)
        }
    }
    return data

def generate_anomaly():
    """Generates a realistic retail anomaly event and writes to file."""
    data = create_anomaly_data()
    filename = f"event_{data['id']}.json"
    filepath = os.path.join(WATCH_DIR, filename)

    with open(filepath, "w") as f:
        json.dump(data, f, indent=4)
    
    print(f"[{data['timestamp']}] Simulated AI Scraper: New incident detected at {data['platform']} -> {filename}")

def calculate_simulation(req_price_change, req_inventory_change, state, policies):
    """Calculates What-If simulation impact."""
    warnings = []

    # Check for policy violations in simulation
    for p in policies:
        rule = p["rule"].lower()
        if "maintain price within +/- 5%" in rule:
            if abs(req_price_change) > 5.0:
                warnings.append(f"⚠ Violation: {p['rule']}")
        if "inventory" in rule and "50" in rule:
            cur_inv = state.get("inventory", 100) if state else 100
            if cur_inv < 50:
                warnings.append(f"⚠ Low inventory ({cur_inv}u). {p['rule']}")

    base_market_share = state.get("market_share", 18.5) if state else 18.5
    price = state.get("price", 19.99) if state else 19.99
    inventory = state.get("inventory", 100) if state else 100
    base_revenue = price * inventory * 100

    # Elasticity models
    share_impact = (-req_price_change * 0.15) + (req_inventory_change * 0.05)
    rev_impact = (req_price_change * 0.5) + (req_inventory_change * 0.2)
    new_market_share = base_market_share + share_impact
    new_revenue = base_revenue * (1 + rev_impact / 100)

    return {
        "predicted_share": round(new_market_share, 1),
        "predicted_revenue": round(new_revenue, 0),
        "share_change": round(share_impact, 1),
        "revenue_change": round(rev_impact, 1),
        "warnings": warnings
    }

if __name__ == "__main__":
    if not os.path.exists(WATCH_DIR):
        os.makedirs(WATCH_DIR)
        
    print("--- CP MARKET SCRAPER SIMULATOR ACTIVE ---")
    print(f"Monitoring: {', '.join(PLATFORMS)}")
    print(f"Output: {WATCH_DIR}")
    
    try:
        while True:
            # Wait 15-45 seconds between incidents to simulate real-world spikes
            wait = random.randint(20, 50)
            time.sleep(wait)
            generate_anomaly()
    except KeyboardInterrupt:
        print("\nSimulator stopped.")
