import os
import asyncio
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import json
from openai import OpenAI
from dotenv import load_dotenv
from fastapi.responses import StreamingResponse

# Load local environment variables
load_dotenv()

app = FastAPI(title="CP Intelligence API Gateway")

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- MOCK RAG ENGINE INTEGRATION ---
# (In a real app, you would import the MarketMatrixRAG class)
KNOWLEDGE_BASE = {
    "Dimension_Price": "Strategy: Always maintain price within +/- 5% of Competitor A to avoid brand dilution.",
    "Dimension_Inventory": "Rule: If inventory < 50 units, disable aggressive discounting to prevent stockouts.",
    "Dimension_Trend": "Constraint: Quarterly growth goal is +5% over Competitor X.",
    "Dimension_Competitor": "Intel: Competitor A usually launches seasonal sales in mid-April."
}

# --- DATA MODELS ---
class ChatMessage(BaseModel):
    role: str
    content: str

class AnalysisRequest(BaseModel):
    model: str
    incident: dict
    lang: str = "en"
    auto_pilot: bool = False
    trust_threshold: float = 5.0

class ChatRequest(BaseModel):
    model: str
    messages: List[ChatMessage]
    lang: str = "en"

class WhatIfRequest(BaseModel):
    price_change: float
    inventory_change: float

class ExecuteRequest(BaseModel):
    strategy_id: Optional[str] = None
    strategy_details: Optional[dict] = None
    action_id: Optional[str] = None
    details: Optional[dict] = None

class PolicyRequest(BaseModel):
    id: Optional[int] = None
    dimension: str
    rule: str

class SettingsRequest(BaseModel):
    deepseek_key: str
    qwen_key: str
    openai_key: str
    trust_threshold: float

import requests

# --- LOCAL MODEL DETECTION ---
def get_ollama_models():
    """Checks for local Ollama instance and returns available models."""
    try:
        response = requests.get("http://localhost:11434/api/tags", timeout=1)
        if response.status_code == 200:
            models = response.json().get("models", [])
            return [{"id": f"Local-{m['name']}", "name": f"L-Model: {m['name']}", "provider": "Ollama (Local)", "logic": "Private"} for m in models]
    except:
        return []
    return []

@app.get("/available_models")
async def available_models():
    # Base cloud models
    cloud_models = [
        {"id": "DeepSeek-V3", "name": "DeepSeek-V3", "provider": "DeepSeek", "logic": "Strategic"},
        {"id": "Qwen-Max", "name": "Qwen-Max", "provider": "Alibaba", "logic": "Commercial"},
        {"id": "GPT-4o", "name": "GPT-4o", "provider": "OpenAI", "logic": "Superior"}
    ]
    # Detect Local Models
    local_models = get_ollama_models()
    return cloud_models + local_models

# --- PROVIDER CONFIGURATION ---
def get_client(model_id: str):
    """
    Returns the appropriate OpenAI-compatible client.
    """
    if "Local" in model_id:
        return OpenAI(
            api_key="ollama", 
            base_url="http://localhost:11434/v1"
        )
    elif "DeepSeek" in model_id:
        return OpenAI(
            api_key=os.getenv("DEEPSEEK_API_KEY"), 
            base_url="https://api.deepseek.com/v1"
        )
    elif "Qwen" in model_id:
        return OpenAI(
            api_key=os.getenv("DASHSCOPE_API_KEY"), 
            base_url="https://dashscope.aliyuncs.com/compatible-mode/v1"
        )
    else: 
        return OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# --- ENDPOINTS ---

from rag_engine import MarketMatrixRAG
from db_manager import (
    log_chat, log_incident, get_recent_incidents, get_audit_logs,
    get_policies, add_policy, update_policy, delete_policy
)
from executor import ActionExecutor

rag_engine = MarketMatrixRAG()
executor = ActionExecutor()

WATCH_DIR = os.path.join(os.path.dirname(__file__), "data_source")

@app.get("/stream_incidents")
async def stream_incidents(request: Request):
    """SSE endpoint to stream new incidents to the frontend."""
    async def event_generator():
        processed_files = set(os.listdir(WATCH_DIR)) if os.path.exists(WATCH_DIR) else set()

        while True:
            if await request.is_disconnected():
                break

            if os.path.exists(WATCH_DIR):
                current_files = set(os.listdir(WATCH_DIR))
                new_files = current_files - processed_files

                for file in sorted(new_files):
                    if file.endswith('.json'):
                        file_path = os.path.join(WATCH_DIR, file)
                        try:
                            with open(file_path, 'r') as f:
                                data = json.load(f)
                            yield f"data: {json.dumps(data)}\n\n"
                            processed_files.add(file)
                        except Exception as e:
                            print(f"Error reading {file}: {e}")

            await asyncio.sleep(1)

    return StreamingResponse(event_generator(), media_type="text/event-stream")

@app.get("/stream_stats")
async def stream_stats(request: Request):
    """SSE endpoint to stream real-time store state to the frontend."""
    async def event_generator():
        import random
        from db_manager import get_store_state
        while True:
            if await request.is_disconnected():
                break

            state = get_store_state("SKU_001")

            if not state:
                current_stats = {
                    "sales": 42800,
                    "marketShare": 18.5,
                    "competitorGap": -1.2,
                    "sentiment": 92,
                    "activePlatforms": ['Freshippo', 'Dingdong', 'Metro', 'Aldi']
                }
            else:
                jitter = random.uniform(-0.1, 0.1)

                # Mock revenue calculation based on state
                price = state.get("price", 19.99)
                inventory = state.get("inventory", 100)
                sales = price * inventory * 100

                current_stats = {
                    "sales": sales,
                    "marketShare": round(state.get("market_share", 18.5) + jitter, 2),
                    "competitorGap": -1.2,
                    "sentiment": 92,
                    "activePlatforms": ['Freshippo', 'Dingdong', 'Metro', 'Aldi'],
                    "price": price,
                    "inventory": inventory
                }

            yield f"data: {json.dumps(current_stats)}\n\n"
            await asyncio.sleep(1)

    return StreamingResponse(event_generator(), media_type="text/event-stream")

@app.post("/simulate_what_if")
async def simulate_what_if(req: WhatIfRequest):
    from db_manager import get_store_state, get_policies
    state = get_store_state("SKU_001")
    policies = get_policies()
    warnings = []
    
    # Check for policy violations in simulation
    for p in policies:
        rule = p["rule"].lower()
        if "maintain price within +/- 5%" in rule:
            if abs(req.price_change) > 5.0:
                warnings.append(f"Violation: {p['rule']}")
    
    base_market_share = state.get("market_share", 18.5) if state else 18.5
    price = state.get("price", 19.99) if state else 19.99
    inventory = state.get("inventory", 100) if state else 100
    base_revenue = price * inventory * 100

    # Elasticity models:
    # Price down -> Share up, Revenue may vary
    share_impact = (-req.price_change * 0.15) + (req.inventory_change * 0.05)
    rev_impact = (req.price_change * 0.5) + (req.inventory_change * 0.2)

    new_market_share = base_market_share + share_impact
    new_revenue = base_revenue * (1 + rev_impact/100)

    return {
        "predicted_share": round(new_market_share, 1),
        "predicted_revenue": round(new_revenue, 0),
        "share_change": round(share_impact, 1),
        "revenue_change": round(rev_impact, 1),
        "warnings": warnings
    }


@app.get("/history")
async def history():
    return get_recent_incidents()

@app.get("/stats")
async def get_stats():
    from db_manager import get_store_state
    state = get_store_state("SKU_001")
    if not state:
        return {
            "sales": 42800,
            "marketShare": 18.5,
            "competitorGap": -1.2,
            "sentiment": 92,
            "activePlatforms": ['Freshippo', 'Dingdong', 'Metro', 'Aldi']
        }
    return {
        "sales": 42800, # Mock revenue
        "marketShare": state.get("market_share", 18.5),
        "competitorGap": -1.2,
        "sentiment": 92,
        "activePlatforms": ['Freshippo', 'Dingdong', 'Metro', 'Aldi'],
        "price": state.get("price"),
        "inventory": state.get("inventory")
    }

@app.post("/execute")
async def execute_alias(req: ExecuteRequest):
    """Alias for execute_action used by some frontend scripts."""
    return await execute_action(req)

# --- NEW POLICY ENDPOINTS ---
@app.get("/policies")
async def get_all_policies():
    return get_policies()

@app.post("/policies")
async def create_policy(req: PolicyRequest):
    success = add_policy(req.dimension, req.rule)
    if not success:
        raise HTTPException(status_code=400, detail="Policy dimension must be unique")
    return {"status": "ok"}

@app.put("/policies/{policy_id}")
async def edit_policy(policy_id: int, req: PolicyRequest):
    update_policy(policy_id, req.dimension, req.rule)
    return {"status": "ok"}

@app.delete("/policies/{policy_id}")
async def remove_policy(policy_id: int):
    delete_policy(policy_id)
    return {"status": "ok"}

# --- SETTINGS ENDPOINTS ---
@app.get("/settings")
async def get_settings():
    return {
        "deepseek_key": os.getenv("DEEPSEEK_API_KEY", "")[:8] + "...",
        "qwen_key": os.getenv("DASHSCOPE_API_KEY", "")[:8] + "...",
        "openai_key": os.getenv("OPENAI_API_KEY", "")[:8] + "...",
        "trust_threshold": 5.0
    }

@app.post("/settings")
async def update_settings(req: SettingsRequest):
    # In a real app, we'd update .env or a DB. For now, mock success.
    return {"status": "ok", "message": "Settings updated (Mock)"}

@app.post("/analyze_incident")
async def analyze_incident(req: AnalysisRequest):
    client = get_client(req.model)
    actual_model = req.model.replace("Local-", "") if "Local" in req.model else ("deepseek-chat" if "DeepSeek" in req.model else "qwen-max")
    
    # Persistent Logging
    log_incident(req.incident)
    
    # Retrieve Dynamic Context from RAG
    rag_result = rag_engine.analyze(req.incident)
    context = rag_result["grounding_context"]
    
    system_prompt = f"""
    You are the CP Intelligence Agent.
    Your task is to analyze market incidents based on the following STRATEGIC CONSTRAINTS:
    {context}
    
    CRITICAL: Citations are required. If a constraint applies, mention it.
    
    Language: {req.lang}
    Output JSON format: {{
        "text": "Brief Summary citing constraints",
        "details": [{{ "label": "Label", "value": "Value" }}],
        "solutions": [{{ "id": "S1", "title": "Title", "desc": "Desc citing rules", "pros": "Pros", "cons": "Cons" }}]
    }}
    """
    
    user_prompt = f"Incident Detected: {json.dumps(req.incident)}"
    
    try:
        response = client.chat.completions.create(
            model=actual_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            response_format={"type": "json_object"}
        )
        result = json.loads(response.choices[0].message.content)

        # Auto-pilot Check
        if req.auto_pilot:
            # Simple heuristic: if the incident has raw data like cp_price and comp_price
            raw = req.incident.get("raw_data", {})
            cp_price = raw.get("cp_price")
            comp_price = raw.get("comp_price")
            if cp_price and comp_price:
                diff_pct = abs(cp_price - comp_price) / cp_price * 100
                if diff_pct <= req.trust_threshold:
                    # Auto Execute
                    strategy_details = {"sku": req.incident.get("platform"), "new_price": comp_price, "reason": "Auto-Pilot Match"}
                    exec_res = executor.execute_strategy(f"AUTO_{req.incident.get('id')}", strategy_details)
                    # Log execution
                    log_chat("assistant", actual_model, f"Auto-pilot executed matching competitor price: {comp_price}", action=json.dumps(exec_res))
                    result["auto_pilot_executed"] = True
                    result["execution_result"] = exec_res

        return result
    except Exception as e:
        print(f"API Error: {str(e)}")
        return {
            "text": f"[FALLBACK] Detection: {req.incident.get('type')}. Rules cited: {context}",
            "details": [{"label": "Provider", "value": req.model}],
            "solutions": [{"id": "S1", "title": "Recovery Protocol", "desc": "Manual review required.", "pros": "Safe", "cons": "Non-AI"}]
        }

@app.post("/execute_action")
async def execute_action(req: ExecuteRequest):
    sid = req.strategy_id or req.action_id or "MANUAL"
    sdetails = req.strategy_details or req.details or {}
    exec_res = executor.execute_strategy(sid, sdetails)
    log_chat("assistant", "System", f"Execution for {sid}", action=json.dumps(exec_res))
    return exec_res

@app.get("/strategy_review")
async def strategy_review():
    logs = get_audit_logs(limit=50)
    # Filter logs that have an action taken
    executed_actions = [log for log in logs if log.get("action_taken")]

    # Mock attribution analysis
    for action in executed_actions:
        is_success = "SUCCESS" in str(action["action_taken"])
        action["attribution"] = {
            "status": "Success" if is_success else "Pending",
            "market_share_impact": "+0.2%" if is_success else "0.0%",
            "revenue_impact": "+$1.2k" if is_success else "$0",
            "rag_update": "RAG constraint reinforced due to positive impact" if is_success else "Attribution analysis required"
        }

    return executed_actions

@app.post("/chat")
async def chat(req: ChatRequest):
    client = get_client(req.model)
    actual_model = req.model.replace("Local-", "") if "Local" in req.model else ("deepseek-chat" if "DeepSeek" in req.model else "qwen-max")
    
    system_content = (
        "You are the CP Group Intelligence AI. Professional, concise retail expert. "
        "Keep answers short (under 3 sentences). "
        f"Reply in: {req.lang}."
    )
    
    messages = [{"role": "system", "content": system_content}]
    for m in req.messages:
        messages.append({"role": m.role, "content": m.content})
    
    def generate():
        try:
            stream = client.chat.completions.create(
                model=actual_model,
                messages=messages,
                max_tokens=300,
                stream=True
            )
            full_response = ""
            for chunk in stream:
                if chunk.choices[0].delta.content:
                    token = chunk.choices[0].delta.content
                    full_response += token
                    yield f"data: {json.dumps({'content': token})}\n\n"
            
            # Log successful completion
            log_chat("assistant", req.model, full_response)
        except Exception as e:
            yield f"data: {json.dumps({'content': f'Stream Error: {str(e)}'})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
