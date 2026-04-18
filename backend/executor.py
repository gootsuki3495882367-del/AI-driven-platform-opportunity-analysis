import json
import time
import hashlib
import sqlite3
from db_manager import DB_PATH

class ActionExecutor:
    """
    Simulation of the 'One-Click Execution' layer.
    Includes security token mock and Mock API behavior.
    """
    def __init__(self, user_role="Admin"):
        self.user_role = user_role
        self.auth_secret = "ARKO_SUPER_SECRET_KEY"

    def _generate_secure_token(self, payload):
        # Mocking an HMAC-like security token for enterprise audit
        data = f"{payload}{self.auth_secret}{time.time()}"
        return hashlib.sha256(data.encode()).hexdigest()

    def execute_strategy(self, strategy_id, strategy_details, incident_id=None):
        print(f"--- SECURE EXECUTION GATEWAY ---")
        
        if self.user_role != "Admin":
            return {"status": "FAILED", "reason": "Insufficient Permissions"}

        # Simulate Security Protocol
        token = self._generate_secure_token(strategy_id)
        
        # Mock Retail API Payload
        api_payload = {
            "action": "UPDATE_RETAIL_PRICE",
            "params": strategy_details,
            "auth_token": token,
            "timestamp": time.time(),
            "target": "RetailManagementPlatform_v2"
        }
        
        print(f"Sending Secure Payload to Mock ERP...")
        time.sleep(1) # Network simulation
        
        # Apply actual state changes to store_state
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        action_type = "Strategy Execution"
        est_recovery = "2 hours"

        if strategy_id == "S1" and "Match" in strategy_details.get("title", ""):
            # Match competitor price
            # We assume strategy_details might contain target info. If not, lower price globally for demo.
            cursor.execute("UPDATE store_state SET price = competitor_price")
            action_type = "Price Match"
            est_recovery = "45 mins"
        elif strategy_id == "S1" and "Restock" in strategy_details.get("title", ""):
             cursor.execute("UPDATE store_state SET inventory = inventory + 500")
             action_type = "Emergency Restock"
             est_recovery = "12 hours"
        elif "price" in strategy_details:
             # Direct price change
             cursor.execute("UPDATE store_state SET price = ?", (strategy_details["price"],))
             action_type = "Price Override"
             est_recovery = "1 hour"

        # Log to executed_actions
        cursor.execute('''
            INSERT INTO executed_actions (incident_id, action_type, details, estimated_recovery_time)
            VALUES (?, ?, ?, ?)
        ''', (
            incident_id,
            action_type,
            json.dumps(strategy_details),
            est_recovery
        ))

        conn.commit()
        conn.close()

        # Simulate Success
        return {
            "status": "SUCCESS",
            "transaction_id": f"TXN_{int(time.time())}",
            "applied_changes": strategy_details,
            "audit_trail": "Logged to Immutable Storage",
            "estimated_recovery": est_recovery
        }

if __name__ == "__main__":
    executor = ActionExecutor()
    result = executor.execute_strategy("S1", {"sku": "99", "new_price": 18.50})
    print(json.dumps(result, indent=2))
