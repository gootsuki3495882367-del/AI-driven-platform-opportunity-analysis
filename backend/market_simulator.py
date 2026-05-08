import os
import json
import time
import random
from datetime import datetime

WATCH_DIR = os.path.join(os.path.dirname(__file__), "data_source")

PLATFORMS = ["Aldi", "Metro", "Freshippo", "Dingdong"]
ANOMALY_TYPES = ["Pricing Deviation", "Stock Out Risk", "Competitor Promotion", "In-Store Traffic Spike"]

def generate_anomaly():
    """Generates a realistic retail anomaly event."""
    platform = random.choice(PLATFORMS)
    atype = random.choice(ANOMALY_TYPES)
    
    timestamp = datetime.now().strftime("%H:%M:%S")
    filename = f"event_{int(time.time())}.json"
    filepath = os.path.join(WATCH_DIR, filename)
    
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

    with open(filepath, "w") as f:
        json.dump(data, f, indent=4)
    
    print(f"[{timestamp}] Simulated AI Scraper: New incident detected at {platform} -> {filename}")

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

def predict_impact(state, req):
    """
    Simulates the impact of a strategy on market share and revenue based on
    elasticity models.
    """
    base_market_share = state.get("market_share", 18.5) if state else 18.5
    price = state.get("price", 19.99) if state else 19.99
    inventory = state.get("inventory", 100) if state else 100
    base_revenue = price * inventory * 100

    # Elasticity models
    share_impact = (-req.price_change * 0.15) + (req.inventory_change * 0.05)
    rev_impact = (req.price_change * 0.5) + (req.inventory_change * 0.2)

    # Apply region-specific modifiers
    if req.region == "East":
        share_impact *= 1.1
        rev_impact *= 1.2
    elif req.region == "South":
        share_impact *= 0.9
        rev_impact *= 1.05
    elif req.region == "North":
        share_impact *= 0.8
        rev_impact *= 0.9
    new_market_share = base_market_share + share_impact
    new_revenue = base_revenue * (1 + rev_impact / 100)

    return {
        "predicted_share": round(new_market_share, 1),
        "predicted_revenue": round(new_revenue, 0),
        "share_change": round(share_impact, 1),
        "revenue_change": round(rev_impact, 1)
    }
