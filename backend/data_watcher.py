import time
import json
import os
import threading
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
from db_manager import log_incident, update_incident_suggestions

# --- CONFIGURATION ---
WATCH_DIRECTORY = "./backend/data_source"
LOG_DIR = "./backend/logs"
LOG_FILE = f"{LOG_DIR}/ingestion.log"

if not os.path.exists(LOG_DIR):
    os.makedirs(LOG_DIR)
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
            # Wait briefly to ensure file is fully written before reading
            time.sleep(0.1)
            with open(file_path, 'r') as f:
                data = json.load(f)
            
            # Use raw_data if it exists, otherwise use root fields for dimension mapping
            raw_data = data.get("raw_data", data)

            # 4-Dimension Mapping Simulation
            dimensions = {
                "Price": raw_data.get("cp_price", raw_data.get("price", 0)),
                "Inventory": raw_data.get("stock_level", raw_data.get("inventory", 100)),
                "Trend": raw_data.get("sales_trend", 0),
                "Competitor": raw_data.get("comp_price", raw_data.get("competitor_price", 0))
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

            # Log to DB directly
            incident_id = log_incident(data)
            log_event(f"Incident logged to DB with ID: {incident_id}")

            if trigger_reason or data.get("severity") in ["Critical", "High"]:
                self.trigger_agent(incident_id, data, dimensions, trigger_reason)
            else:
                log_event("Status: Normal. No agent intervention required.")
                
        except Exception as e:
            log_event(f"Error processing file: {str(e)}")

    def trigger_agent(self, incident_id, data, dimensions, reasons):
        log_event("!!! AGENT TRIGGER ACTIVATED !!!")
        log_event(f"REASONING: {', '.join(reasons)}")

        # Start AI Pre-analysis Worker
        if data.get("severity") == "Critical":
            worker = threading.Thread(target=self.generate_pre_analysis, args=(incident_id, data))
            worker.start()

    def generate_pre_analysis(self, incident_id, data):
        log_event(f"Worker started pre-analysis for Critical incident {incident_id}")
        time.sleep(1) # Simulate LLM processing time

        # In a full implementation, this would call the LLM to generate suggestions based on RAG.
        # For this scope, we generate mock dynamic suggestions based on the incident type.
        suggestions = []
        if data.get("type", "").lower() == "pricing deviation":
             suggestions = [
                {"id": "S1", "title": "Match Competitor Price", "desc": f"Lower price to {data.get('raw_data', {}).get('comp_price', 'parity')} to match competitor.", "pros": "Regain market share", "cons": "Lower margin"},
                {"id": "S2", "title": "Bundle Promotion", "desc": "Offer buy-1-get-1 to offset price perception.", "pros": "Move inventory quickly", "cons": "Complex logistics"},
                {"id": "S3", "title": "Maintain Price", "desc": "Hold firm on price, highlighting premium quality.", "pros": "Maintain margins", "cons": "Potential sales drop"}
             ]
        elif data.get("type", "").lower() == "stock out risk":
            suggestions = [
                {"id": "S1", "title": "Expedite Restock", "desc": "Send emergency shipment from regional hub.", "pros": "Avoid stockout", "cons": "High transport cost"},
                {"id": "S2", "title": "Halt Promotions", "desc": "Immediately stop all active promotions to slow sales.", "pros": "Extend current inventory", "cons": "Customer dissatisfaction"},
                {"id": "S3", "title": "Substitute SKU", "desc": "Promote a similar available product instead.", "pros": "Maintain category sales", "cons": "Requires marketing pivot"}
            ]
        else:
            suggestions = [
                {"id": "S1", "title": "Monitor Closely", "desc": "Increase tracking frequency to hourly.", "pros": "More data", "cons": "No immediate action"},
                {"id": "S2", "title": "Regional Alert", "desc": "Notify regional manager for manual review.", "pros": "Human insight", "cons": "Slower response"},
                {"id": "S3", "title": "Standard Review", "desc": "Add to weekly review queue.", "pros": "Low effort", "cons": "May miss opportunity"}
            ]

        update_incident_suggestions(incident_id, suggestions)
        log_event(f"Worker updated incident {incident_id} with pre-analyzed suggestions.")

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
