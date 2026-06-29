import sys

def modify_executor():
    with open("backend/executor.py", "r") as f:
        content = f.read()

    impact_search = """        # Step 7: Log to executed_actions
        estimated_impact = "Recovery expected within 4 hours"
        log_executed_action(strategy_id, api_payload["action"], strategy_details, estimated_impact, sku_id=sku_id)"""

    impact_replace = """        # Step 7: Log to executed_actions
        estimated_impact = "Recovery expected within 4 hours"
        if "new_price" in strategy_details and state and state.get("price", 0) > 0:
            change_pct = abs((strategy_details["new_price"] - state.get("price")) / state.get("price")) * 100
            if change_pct > 15:
                estimated_impact = "Recovery expected within 48 hours"
            elif change_pct > 5:
                estimated_impact = "Recovery expected within 24 hours"
            else:
                estimated_impact = "Recovery expected within 12 hours"

        log_executed_action(strategy_id, api_payload["action"], strategy_details, estimated_impact, sku_id=sku_id)"""

    content = content.replace(impact_search, impact_replace)

    # We also need `state` available in `execute_strategy`.
    # Let's check if it is available. If not, fetch it.
    if "state = get_store_state(sku_id)" not in content.split("def execute_strategy")[1]:

        fetch_state_search = """        # Step 5: Apply changes to DB"""
        fetch_state_replace = """        # Fetch state for impact calculation
        state = get_store_state(sku_id)

        # Step 5: Apply changes to DB"""
        content = content.replace(fetch_state_search, fetch_state_replace)

    with open("backend/executor.py", "w") as f:
        f.write(content)

modify_executor()
