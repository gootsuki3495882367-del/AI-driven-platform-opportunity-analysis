import json
import time
import hashlib
from db_manager import log_executed_action, update_store_state, get_store_state, get_policies, record_kpi_snapshot


class ActionExecutor:
    """
    CP Intelligence Execution Gateway v2.
    Features:
      - Multi-SKU execution routing
      - Pre-execution guardrails (policy checks)
      - Dry-run mode for safe simulation
      - Automatic KPI snapshot before & after execution
    """
    def __init__(self, user_role="Admin"):
        self.user_role = user_role
        self.auth_secret = "CP_INTELLIGENCE_HMAC_KEY"

    def _generate_secure_token(self, payload):
        """Mocking an HMAC-like security token for enterprise audit."""
        data = f"{payload}{self.auth_secret}{time.time()}"
        return hashlib.sha256(data.encode()).hexdigest()

    def _check_guardrails(self, sku_id, strategy_details):
        """
        Pre-execution safety checks against active policies.
        Returns a list of warnings; empty list means safe to proceed.
        """
        warnings = []
        policies = get_policies(sku_id=sku_id)
        state = get_store_state(sku_id)

        new_price = strategy_details.get("new_price")

        if new_price and state:
            current_price = state.get("price", 0)
            if current_price > 0:
                change_pct = abs((new_price - current_price) / current_price) * 100
                # Check price-change policies
                for p in policies:
                    rule_lower = p["rule"].lower()
                    if "maintain price within" in rule_lower and change_pct > 5.0:
                        warnings.append({
                            "type": "POLICY_VIOLATION",
                            "policy": p["dimension"],
                            "detail": f"Price change of {change_pct:.1f}% exceeds 5% limit. Rule: {p['rule']}"
                        })
                    if "minimum" in rule_lower and "margin" in rule_lower and new_price < current_price * 0.85:
                        warnings.append({
                            "type": "MARGIN_RISK",
                            "policy": p["dimension"],
                            "detail": f"New price ¥{new_price} may violate margin floor. Rule: {p['rule']}"
                        })

            # Check competitor price gap
            comp_price = state.get("competitor_price")
            if comp_price and new_price:
                gap_pct = ((new_price - comp_price) / comp_price) * 100
                if gap_pct < -20:
                    warnings.append({
                        "type": "UNDERCUT_WARNING",
                        "detail": f"New price ¥{new_price} is {abs(gap_pct):.1f}% below competitor ¥{comp_price}. Risk of margin erosion."
                    })

        # Check inventory constraints
        if state and state.get("inventory", 100) < 50:
            for p in policies:
                if "inventory" in p["rule"].lower() and "discount" in p["rule"].lower():
                    warnings.append({
                        "type": "LOW_INVENTORY",
                        "policy": p["dimension"],
                        "detail": f"Inventory at {state['inventory']} units. {p['rule']}"
                    })

        return warnings

    def execute_strategy(self, strategy_id, strategy_details, sku_id="SKU_001", dry_run=False):
        """
        Executes a retail strategy with full guardrail checks.
        """
        print(f"--- SECURE EXECUTION GATEWAY ---")
        print(f"SKU: {sku_id} | Strategy: {strategy_id} | Dry Run: {dry_run}")

        if self.user_role != "Admin":
            return {"status": "FAILED", "reason": "Insufficient Permissions", "sku_id": sku_id}

        # Step 1: Pre-execution guardrails
        guardrail_warnings = self._check_guardrails(sku_id, strategy_details)
        if guardrail_warnings and not dry_run:
            # Log but don't block — include warnings in response
            print(f"  [WARNING] Guardrail warnings: {len(guardrail_warnings)}")

        if dry_run:
            return {
                "status": "DRY_RUN",
                "sku_id": sku_id,
                "strategy_id": strategy_id,
                "guardrail_warnings": guardrail_warnings,
                "message": "No changes applied. Review warnings above."
            }

        # Fetch initial state for dynamic estimations
        state = get_store_state(sku_id)

        # Step 2: Take KPI snapshot BEFORE execution
        record_kpi_snapshot(sku_id)

        # Step 3: Generate security token
        token = self._generate_secure_token(strategy_id)

        # Step 4: Build API payload
        api_payload = {
            "action": "UPDATE_RETAIL_PRICE",
            "params": strategy_details,
            "auth_token": token,
            "timestamp": time.time(),
            "target": "RetailManagementPlatform_v2",
            "sku_id": sku_id
        }

        print(f"  Sending Secure Payload to Mock ERP...")
        time.sleep(0.3)  # Reduced from 1s for better UX

        # Step 5: Apply changes to DB
        if "new_price" in strategy_details:
            update_store_state(sku_id, price=strategy_details["new_price"])
        if "new_inventory" in strategy_details:
            update_store_state(sku_id, inventory=strategy_details["new_inventory"])

        # Step 6: Take KPI snapshot AFTER execution
        record_kpi_snapshot(sku_id)

        # Step 7: Log to executed_actions
        estimated_impact = "Recovery expected within 4 hours"

        # Calculate dynamic estimated recovery time based on price/inventory changes
        if state:
            current_price = state.get("price", 0)
            new_price = strategy_details.get("new_price")
            if current_price > 0 and new_price:
                change_pct = abs((new_price - current_price) / current_price) * 100
                if change_pct < 5.0:
                    estimated_impact = "Recovery expected within 2 hours"
                else:
                    estimated_impact = "Recovery expected within 6 hours"
            elif "new_inventory" in strategy_details:
                estimated_impact = "Recovery expected within 3 hours"

        log_executed_action(strategy_id, api_payload["action"], strategy_details, estimated_impact, sku_id=sku_id)

        return {
            "status": "SUCCESS",
            "transaction_id": f"TXN_{int(time.time())}",
            "sku_id": sku_id,
            "applied_changes": strategy_details,
            "guardrail_warnings": guardrail_warnings,
            "audit_trail": "Logged to Immutable Storage"
        }


if __name__ == "__main__":
    executor = ActionExecutor()

    # Test dry run
    print("=== DRY RUN TEST ===")
    result = executor.execute_strategy("S1", {"new_price": 18.50}, sku_id="SKU_001", dry_run=True)
    print(json.dumps(result, indent=2))

    # Test real execution
    print("\n=== LIVE EXECUTION TEST ===")
    result = executor.execute_strategy("S2", {"new_price": 22.00}, sku_id="SKU_003")
    print(json.dumps(result, indent=2))
