import time
import json
import os
import threading
import requests
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
import sys, os; sys.path.append(os.path.dirname(__file__)); from db_manager import log_incident, update_incident_suggestions

# --- CONFIGURATION ---
WATCH_DIRECTORY = os.path.join(os.path.dirname(__file__), "data_source")
LOG_FILE = os.path.join(os.path.dirname(__file__), "logs/ingestion.log")
THRESHOLDS = {
    "price_change_pct": 0.10,  # 10%
    "sentiment_drop": 5,        # 5 points
    "inventory_low": 50         # Units
}

def log_event(message):
    timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
    log_msg = f"[{timestamp}] {message}\n"
    print(log_msg.strip())
    os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)
    with open(LOG_FILE, "a") as f:
        f.write(log_msg)

def trigger_ai_analysis(incident_id, incident_data):
    """Background worker to fetch AI suggestions for critical alerts."""
    try:
        log_event(f"Triggering background AI analysis for incident {incident_id}")
        response = requests.post(
            "http://127.0.0.1:8000/analyze_incident",
            json={
                "model": "DeepSeek-V3",
                "incident": incident_data,
                "lang": "en",
                "sku_id": incident_data.get("sku_id", "SKU_001")
            },
            timeout=15
        )
        if response.status_code == 200:
            suggestions = response.json()
            update_incident_suggestions(incident_id, suggestions)
            log_event(f"Successfully saved AI suggestions for incident {incident_id}")
        else:
            log_event(f"Failed to get AI suggestions. Status Code: {response.status_code}")
    except Exception as e:
        log_event(f"Error during background AI analysis: {str(e)}")

class DataHandler(FileSystemEventHandler):
    def on_created(self, event):
        if not event.is_directory and event.src_path.endswith('.json'):
            log_event(f"New data detected: {os.path.basename(event.src_path)}")
            self.process_data(event.src_path)

    def process_data(self, file_path):
        try:
            time.sleep(0.1)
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
            
            # Convert JSON file to our incident structure
            incident = {
                "id": data.get("id", int(time.time())),
                "platform": data.get("platform", "Unknown"),
                "type": data.get("type", "General"),
                "severity": data.get("severity", "Medium"),
                "message": data.get("message", "Data ingestion anomaly detected"),
                "timestamp": time.strftime("%I:%M %p"),
                "raw_data": data
            }

            # Anomaly Detection Logic (Tier 1)
            trigger_reason = []
            
            # Check Price vs Competitor
            if dimensions["Price"] > dimensions["Competitor"] * 1.2:
                trigger_reason.append(f"Price GAP high: {dimensions['Price']} vs Comp {dimensions['Competitor']}")
            
            # Check Inventory
            if dimensions["Inventory"] < THRESHOLDS["inventory_low"]:
                trigger_reason.append(f"Inventory CRITICAL: {dimensions['Inventory']} units left")

            # Modify severity if triggers met
            if trigger_reason:
                incident["severity"] = "Critical"

            # Always write to database
            inserted_id = log_incident(incident)

            if trigger_reason:
                self.trigger_agent(dimensions, trigger_reason, incident, inserted_id)
            else:
                log_event("Status: Normal. No agent intervention required.")
                
        except Exception as e:
            log_event(f"Error processing file: {str(e)}")

    def trigger_agent(self, dimensions, reasons, incident, inserted_id):
        log_event("!!! AGENT TRIGGER ACTIVATED !!!")
        log_event(f"REASONING: {', '.join(reasons)}")

        # Fire background thread to analyze the critical incident
        threading.Thread(target=trigger_ai_analysis, args=(inserted_id, incident), daemon=True).start()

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
