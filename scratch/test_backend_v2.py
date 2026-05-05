"""
Backend v2 Integration Test Suite
Tests all new multi-SKU, guardrail, and RAG features.
"""
import requests
import json
import sys

BASE = "http://localhost:8000"
passed = 0
failed = 0

def test(name, condition, detail=""):
    global passed, failed
    if condition:
        passed += 1
        print(f"  [PASS] {name}")
    else:
        failed += 1
        print(f"  [FAIL] {name} -- {detail}")

print("=" * 60)
print("CP Intelligence Backend v2 — Integration Tests")
print("=" * 60)

# --- Test 1: Health Check ---
print("\n[1] Health Check")
r = requests.get(f"{BASE}/health")
data = r.json()
test("Health endpoint returns 200", r.status_code == 200)
test("Version is 2.0.0", data.get("version") == "2.0.0")
test("RAG mode detected", data.get("rag_mode") in ["vector", "keyword"])
test("Total SKUs > 0", data.get("total_skus", 0) > 0, f"Got {data.get('total_skus')}")
print(f"   RAG Mode: {data.get('rag_mode')} | SKUs: {data.get('total_skus')} | Policies: {data.get('total_policies')}")

# --- Test 2: Multi-SKU Catalog ---
print("\n[2] Multi-SKU Catalog")
r = requests.get(f"{BASE}/skus")
skus = r.json()
test("SKU list returns array", isinstance(skus, list))
test("At least 5 SKUs present", len(skus) >= 5, f"Got {len(skus)}")
sku_ids = [s["sku_id"] for s in skus]
test("SKU_001 exists", "SKU_001" in sku_ids)
test("SKU_003 exists", "SKU_003" in sku_ids)
test("SKUs have names", all(s.get("name") for s in skus if s["sku_id"] != "SKU_001"), f"Missing: {[s['sku_id'] for s in skus if not s.get('name')]}")

# --- Test 3: Single SKU Detail ---
print("\n[3] Single SKU Detail")
r = requests.get(f"{BASE}/skus/SKU_003")
data = r.json()
test("SKU_003 returns 200", r.status_code == 200)
test("Has price field", "price" in data, str(data.keys()))
test("Has market_share", "market_share" in data)
test("Has kpi_trend array", "kpi_trend" in data and isinstance(data["kpi_trend"], list))

# --- Test 4: Portfolio Summary ---
print("\n[4] Portfolio Summary")
r = requests.get(f"{BASE}/portfolio")
data = r.json()
test("Portfolio returns summary", "summary" in data)
test("Portfolio returns skus list", "skus" in data and len(data["skus"]) > 0)
test("Summary has total_skus", data["summary"].get("total_skus", 0) > 0, str(data["summary"]))
test("Summary has avg_market_share", data["summary"].get("avg_market_share") is not None)
print(f"   Portfolio Value: ¥{data['summary'].get('total_portfolio_value', 'N/A')}")

# --- Test 5: What-If Simulation (Multi-SKU) ---
print("\n[5] What-If Simulation")
r = requests.post(f"{BASE}/simulate_what_if", json={"price_change": -3, "inventory_change": 10, "sku_id": "SKU_003"})
data = r.json()
test("Simulation returns 200", r.status_code == 200)
test("Response includes sku_id", data.get("sku_id") == "SKU_003")
test("Response includes sku_name", data.get("sku_name") is not None)
test("Predicted share is positive", data.get("predicted_share", 0) > 0)

# Test policy violation
r2 = requests.post(f"{BASE}/simulate_what_if", json={"price_change": -10, "inventory_change": 0, "sku_id": "SKU_001"})
data2 = r2.json()
test("Large price change triggers warning", len(data2.get("warnings", [])) > 0, f"Warnings: {data2.get('warnings')}")

# --- Test 6: Execution with Guardrails ---
print("\n[6] Execution with Guardrails")

# Dry run test
r = requests.post(f"{BASE}/execute_action", json={
    "strategy_id": "TEST_DRY", "strategy_details": {"new_price": 5.00},
    "sku_id": "SKU_001", "dry_run": True
})
data = r.json()
test("Dry run returns DRY_RUN status", data.get("status") == "DRY_RUN")
test("Dry run includes guardrail warnings", "guardrail_warnings" in data)

# Real execution
try:
    r = requests.post(f"{BASE}/execute_action", json={
        "strategy_id": "TEST_LIVE", "strategy_details": {"new_price": 23.00},
        "sku_id": "SKU_003"
    }, timeout=10)
    data = r.json()
    test("Live execution returns SUCCESS", data.get("status") == "SUCCESS")
    test("Live execution returns sku_id", data.get("sku_id") == "SKU_003")
except Exception as e:
    test("Live execution completes", False, str(e))
    test("Live execution returns sku_id", False, "skipped")


# --- Test 7: Stats with SKU parameter ---
print("\n[7] Stats (SKU-aware)")
r = requests.get(f"{BASE}/stats?sku_id=SKU_003")
data = r.json()
test("Stats returns 200", r.status_code == 200)
test("Stats includes sku_name", data.get("sku_name") is not None)
test("Stats reflects updated price", data.get("price") == 23.00, f"Got price: {data.get('price')}")

# --- Test 8: Policies (SKU-scoped) ---
print("\n[8] SKU-Scoped Policies")
r = requests.get(f"{BASE}/policies?sku_id=SKU_004")
data = r.json()
test("Policies return for SKU_004", len(data) > 0)
egg_specific = [p for p in data if "Eggs" in p.get("dimension", "")]
test("Eggs-specific policy found for SKU_004", len(egg_specific) > 0, f"Policies: {[p['dimension'] for p in data]}")

# --- Test 9: Available Models ---
print("\n[9] Available Models")
r = requests.get(f"{BASE}/available_models")
models = r.json()
test("Models list returned", len(models) >= 3)
model_ids = [m["id"] for m in models]
test("DeepSeek-V3 present", "DeepSeek-V3" in model_ids)

# --- Test 10: Strategy Review ---
print("\n[10] Strategy Review")
r = requests.get(f"{BASE}/strategy_review")
test("Strategy review returns 200", r.status_code == 200)

# =========================================================
print("\n" + "=" * 60)
print(f"RESULTS: {passed} passed, {failed} failed out of {passed + failed}")
print("=" * 60)

if failed > 0:
    sys.exit(1)
