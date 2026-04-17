import time
import json
import os
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

# --- CONFIGURATION ---
WATCH_DIRECTORY = "./backend/data_source"
LOG_FILE = "./backend/logs/ingestion.log"
THRESHOLDS = {
    "price_change_pct": 0.10,  # 10%
    "sentiment_drop": 5,        # 5 points
    "inventory_low": 50         # Units
}

def log_event(message):
    timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
    log_msg = f"[{timestamp}] {message}\n"
    print(log_msg.strip())
    with open(LOG_FILE, "a") as f:
        f.write(log_msg)

class DataHandler(FileSystemEventHandler):
    def on_created(self, event):
        if not event.is_directory and event.src_path.endswith('.json'):
            log_event(f"New data detected: {os.path.basename(event.src_path)}")
            self.process_data(event.src_path)

    def process_data(self, file_path):
        try:
            with open(file_path, 'r') as f:
                data = json.load(f)
            
            # 4-Dimension Mapping Simulation
            dimensions = {
                "Price": data.get("price", 0),
                "Inventory": data.get("inventory", 100),
                "Trend": data.get("sales_trend", 0),
                "Competitor": data.get("competitor_price", 0)
            }
            
            log_event(f"Data Mapped: {dimensions}")
            
            # Anomaly Detection Logic (Tier 1)
            trigger_reason = []
            
            # Check Price vs Competitor
            if dimensions["Price"] > dimensions["Competitor"] * 1.2:
                trigger_reason.append(f"Price GAP high: {dimensions['Price']} vs Comp {dimensions['Competitor']}")
            
            # Check Inventory
            if dimensions["Inventory"] < THRESHOLDS["inventory_low"]:
                trigger_reason.append(f"Inventory CRITICAL: {dimensions['Inventory']} units left")

            if trigger_reason:
                self.trigger_agent(dimensions, trigger_reason)
            else:
                log_event("Status: Normal. No agent intervention required.")
                
        except Exception as e:
            log_event(f"Error processing file: {str(e)}")

    def trigger_agent(self, dimensions, reasons):
        log_event("!!! AGENT TRIGGER ACTIVATED !!!")
        log_event(f"REASONING: {', '.join(reasons)}")
        # In a real app, this would send a webhook or update a shared database/state
        trigger_payload = {
            "status": "ALERT",
            "dimensions": dimensions,
            "reasons": reasons,
            "timestamp": time.time()
        }
        with open("./backend/logs/agent_trigger.json", "w") as f:
            json.dump(trigger_payload, f)

if __name__ == "__main__":
    if not os.path.exists(WATCH_DIRECTORY):
        os.makedirs(WATCH_DIRECTORY)
        
    event_handler = DataHandler()
    observer = Observer()
    observer.schedule(event_handler, WATCH_DIRECTORY, recursive=False)
    
    log_event(f"Monitoring system started on {WATCH_DIRECTORY}...")
    observer.start()
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        observer.stop()
    observer.join()
