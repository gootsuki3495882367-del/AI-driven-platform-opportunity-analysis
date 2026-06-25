import os
import asyncio
from fastapi import FastAPI, HTTPException, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import json
from openai import OpenAI
from dotenv import load_dotenv
from fastapi.responses import StreamingResponse

# Load local environment variables
load_dotenv()

app = FastAPI(title="CP Intelligence API Gateway v2")

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
    sku_id: str = "SKU_001"

class ChatRequest(BaseModel):
    model: str
    messages: List[ChatMessage]
    lang: str = "en"

class WhatIfRequest(BaseModel):
    price_change: float
    inventory_change: float
    sku_id: str = "SKU_001"

class ExecuteRequest(BaseModel):
    strategy_id: Optional[str] = None
    strategy_details: Optional[dict] = None
    action_id: Optional[str] = None
    details: Optional[dict] = None
    sku_id: str = "SKU_001"
    dry_run: bool = False
    lang: str = "en"

class PolicyRequest(BaseModel):
    id: Optional[int] = None
    dimension: str
    rule: str
    sku_scope: str = "ALL"

class SettingsRequest(BaseModel):
    deepseek_key: str
    qwen_key: str
    openai_key: str
    trust_threshold: float

import requests as http_requests

# --- LOCAL MODEL DETECTION ---
def get_ollama_models():
    """Checks for local Ollama instance and returns available models."""
    try:
        response = http_requests.get("http://localhost:11434/api/tags", timeout=3)
        if response.status_code == 200:
            models = response.json().get("models", [])
            if not models:
                return [{"id": "Local-Ollama-Empty", "name": "L-Model (No Tags)", "provider": "Ollama", "logic": "Offline"}]
            return [{"id": f"Local-{m['name']}", "name": f"L-Model: {m['name']}", "provider": "Ollama (Local)", "logic": "Private"} for m in models]
    except:
        # Return a disabled/indicator model so user knows the option exists
        return [{"id": "Local-Offline", "name": "Local Ollama (Offline)", "provider": "Local", "logic": "Disabled"}]
    return []


@app.get("/available_models")
async def available_models():
    cloud_models = [
        {"id": "DeepSeek-V3", "name": "DeepSeek-V3", "provider": "DeepSeek", "logic": "Strategic"},
        {"id": "Qwen-Max", "name": "Qwen-Max", "provider": "Alibaba", "logic": "Commercial"},
        {"id": "GPT-4o", "name": "Azure GPT-4o", "provider": "OpenAI", "logic": "Superior"}
    ]
    local_models = get_ollama_models()
    return cloud_models + local_models


# --- PROVIDER CONFIGURATION ---
def get_client(model_id: str):
    """Returns the appropriate OpenAI-compatible client."""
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


# --- IMPORTS ---
from rag_engine import MarketMatrixRAG
from db_manager import (
    log_chat, log_incident, get_recent_incidents, get_audit_logs,
    get_policies, add_policy, update_policy, delete_policy,
    get_store_state, get_all_skus, update_store_state,
    get_kpi_trend, get_portfolio_summary
)
from executor import ActionExecutor

rag_engine = MarketMatrixRAG()
executor = ActionExecutor()

WATCH_DIR = os.path.join(os.path.dirname(__file__), "data_source")


# ==========================================================================
# SSE STREAMING ENDPOINTS
# ==========================================================================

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
async def stream_stats(request: Request, sku_id: str = "SKU_001"):
    """SSE endpoint to stream real-time store state to the frontend."""
    async def event_generator():
        import random
        while True:
            if await request.is_disconnected():
                break

            state = get_store_state(sku_id)
            if not state:
                current_stats = {
                    "sales": 42800, "marketShare": 18.5, "competitorGap": -1.2,
                    "sentiment": 92, "activePlatforms": ['Freshippo', 'Dingdong', 'Metro', 'Aldi']
                }
            else:
                jitter = random.uniform(-0.1, 0.1)
                price = state.get("price", 19.99)
                inventory = state.get("inventory", 100)
                sales = price * inventory * 100
                comp_price = state.get("competitor_price", price)
                comp_gap = round(((price - comp_price) / comp_price) * 100, 1) if comp_price else 0

                # Calculate marketShare dynamically based on comp_gap
                base_market_share = state.get("market_share", 18.5)
                dynamic_market_share = round(base_market_share - (comp_gap * 0.5) + jitter, 2)
                dynamic_market_share = max(0.0, min(100.0, dynamic_market_share))

                current_stats = {
                    "sales": round(sales, 2),
                    "marketShare": dynamic_market_share,
                    "competitorGap": comp_gap,
                    "sentiment": 92,
                    "activePlatforms": ['Freshippo', 'Dingdong', 'Metro', 'Aldi'],
                    "price": price,
                    "inventory": inventory,
                    "sku_id": sku_id,
                    "sku_name": state.get("name", sku_id),
                    "segmentation": [
                        {"name": "Loyalists", "value": round(45 + comp_gap * 0.2, 1), "color": "#00843d"},
                        {"name": "Discount Seekers", "value": round(30 - comp_gap * 0.5, 1), "color": "#ffb81c"},
                        {"name": "Occasional", "value": 15, "color": "#64748b"},
                        {"name": "New Adopters", "value": round(10 + comp_gap * 0.3, 1), "color": "#10b981"}
                    ],
                    "matrixData": [
                        { "subject": "Price", "A": round(max(0, min(100, 80 - comp_gap))), "B": 70, "fullMark": 100 },
                        { "subject": "Inventory", "A": round(min(100, inventory)), "B": 85, "fullMark": 100 },
                        { "subject": "Trend", "A": 60, "B": 50, "fullMark": 100 },
                        { "subject": "Competitor", "A": round(max(0, min(100, 50 + comp_gap))), "B": 60, "fullMark": 100 },
                        { "subject": "Sentiment", "A": 75, "B": 80, "fullMark": 100 },
                    ]
                }

            yield f"data: {json.dumps(current_stats)}\n\n"
            await asyncio.sleep(1)
    return StreamingResponse(event_generator(), media_type="text/event-stream")


# ==========================================================================
# MULTI-SKU ENDPOINTS
# ==========================================================================

@app.get("/skus")
async def list_skus():
    """Returns all SKUs with their current state."""
    return get_all_skus()


@app.get("/skus/{sku_id}")
async def get_sku_detail(sku_id: str):
    """Returns detailed info for a single SKU."""
    state = get_store_state(sku_id)
    if not state:
        raise HTTPException(status_code=404, detail=f"SKU {sku_id} not found")
    kpi_trend = get_kpi_trend(sku_id, limit=30)
    return {
        **state,
        "kpi_trend": kpi_trend
    }


@app.get("/portfolio")
async def portfolio_summary():
    """Returns portfolio-level KPIs."""
    summary = get_portfolio_summary()
    skus = get_all_skus()
    return {
        "summary": summary,
        "skus": skus
    }


# ==========================================================================
# WHAT-IF SIMULATION
# ==========================================================================

@app.post("/simulate_what_if")
async def simulate_what_if(req: WhatIfRequest):
    state = get_store_state(req.sku_id)
    policies = get_policies(sku_id=req.sku_id)
    warnings = []

    # Check for policy violations in simulation
    for p in policies:
        rule = p["rule"].lower()
        if "maintain price within +/- 5%" in rule:
            if abs(req.price_change) > 5.0:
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
    share_impact = (-req.price_change * 0.15) + (req.inventory_change * 0.05)
    rev_impact = (req.price_change * 0.5) + (req.inventory_change * 0.2)
    new_market_share = base_market_share + share_impact
    new_revenue = base_revenue * (1 + rev_impact / 100)

    return {
        "sku_id": req.sku_id,
        "sku_name": state.get("name", req.sku_id) if state else req.sku_id,
        "predicted_share": round(new_market_share, 1),
        "predicted_revenue": round(new_revenue, 0),
        "share_change": round(share_impact, 1),
        "revenue_change": round(rev_impact, 1),
        "warnings": warnings
    }


# ==========================================================================
# HISTORY & STATS
# ==========================================================================

@app.get("/history")
async def history(sku_id: Optional[str] = None):
    return get_recent_incidents(sku_id=sku_id)


@app.get("/stats")
async def get_stats(sku_id: str = "SKU_001"):
    state = get_store_state(sku_id)
    if not state:
        return {
            "sales": 42800, "marketShare": 18.5, "competitorGap": -1.2,
            "sentiment": 92, "activePlatforms": ['Freshippo', 'Dingdong', 'Metro', 'Aldi']
        }
    comp_price = state.get("competitor_price", state.get("price", 0))
    comp_gap = round(((state["price"] - comp_price) / comp_price) * 100, 1) if comp_price else 0

    # Calculate marketShare dynamically based on comp_gap
    base_market_share = state.get("market_share", 18.5)
    dynamic_market_share = round(base_market_share - (comp_gap * 0.5), 2)
    dynamic_market_share = max(0.0, min(100.0, dynamic_market_share))

    return {
        "sales": round(state["price"] * state["inventory"] * 100, 2),
        "marketShare": dynamic_market_share,
        "competitorGap": comp_gap,
        "sentiment": 92,
        "activePlatforms": ['Freshippo', 'Dingdong', 'Metro', 'Aldi'],
        "price": state.get("price"),
        "inventory": state.get("inventory"),
        "sku_id": sku_id,
        "sku_name": state.get("name", sku_id),
        "segmentation": [
            {"name": "Loyalists", "value": round(45 + comp_gap * 0.2, 1), "color": "#00843d"},
            {"name": "Discount Seekers", "value": round(30 - comp_gap * 0.5, 1), "color": "#ffb81c"},
            {"name": "Occasional", "value": 15, "color": "#64748b"},
            {"name": "New Adopters", "value": round(10 + comp_gap * 0.3, 1), "color": "#10b981"}
        ],
        "matrixData": [
            { "subject": "Price", "A": round(max(0, min(100, 80 - comp_gap))), "B": 70, "fullMark": 100 },
            { "subject": "Inventory", "A": round(min(100, state.get("inventory", 90))), "B": 85, "fullMark": 100 },
            { "subject": "Trend", "A": 60, "B": 50, "fullMark": 100 },
            { "subject": "Competitor", "A": round(max(0, min(100, 50 + comp_gap))), "B": 60, "fullMark": 100 },
            { "subject": "Sentiment", "A": 75, "B": 80, "fullMark": 100 },
        ]
    }


@app.get("/kpi_trend/{sku_id}")
async def kpi_trend(sku_id: str, limit: int = 30):
    """Returns KPI trend data for charts."""
    return get_kpi_trend(sku_id, limit=limit)


# ==========================================================================
# EXECUTION
# ==========================================================================

@app.post("/execute")
async def execute_alias(req: ExecuteRequest):
    """Alias for execute_action used by some frontend scripts."""
    return await execute_action(req)


@app.post("/execute_action")
async def execute_action(req: ExecuteRequest):
    sid = req.strategy_id or req.action_id or "MANUAL"
    sdetails = req.strategy_details or req.details or {}
    exec_res = executor.execute_strategy(sid, sdetails, sku_id=req.sku_id, dry_run=req.dry_run)
    
    log_msg = f"Execution for {sid} on {req.sku_id}"
    if req.lang == 'zh':
        log_msg = f"对 {req.sku_id} 执行操作: {sid}"
        
    log_chat("assistant", "System", log_msg, action=json.dumps(exec_res), sku_id=req.sku_id)
    return exec_res


# ==========================================================================
# POLICY ENDPOINTS
# ==========================================================================

@app.get("/policies")
async def get_all_policies(sku_id: Optional[str] = None):
    return get_policies(sku_id=sku_id)


@app.post("/policies")
async def create_policy(req: PolicyRequest):
    success = add_policy(req.dimension, req.rule, req.sku_scope)
    if not success:
        raise HTTPException(status_code=400, detail="Policy dimension must be unique")
    rag_engine.refresh()
    return {"status": "ok"}


@app.put("/policies/{policy_id}")
async def edit_policy(policy_id: int, req: PolicyRequest):
    update_policy(policy_id, req.dimension, req.rule)
    rag_engine.refresh()
    return {"status": "ok"}


@app.delete("/policies/{policy_id}")
async def remove_policy(policy_id: int):
    delete_policy(policy_id)
    rag_engine.refresh()
    return {"status": "ok"}


# ==========================================================================
# SETTINGS ENDPOINTS
# ==========================================================================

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
    return {"status": "ok", "message": "Settings updated (Mock)"}


# ==========================================================================
# AI ANALYSIS & CHAT
# ==========================================================================

@app.post("/analyze_incident")
async def analyze_incident(req: AnalysisRequest):
    client = get_client(req.model)
    actual_model = req.model.replace("Local-", "") if "Local" in req.model else ("deepseek-chat" if "DeepSeek" in req.model else "qwen-max")

    # Persistent Logging
    log_incident(req.incident, sku_id=req.sku_id)

    # Retrieve Dynamic Context from RAG (now with multi-SKU + vector search)
    rag_result = rag_engine.analyze({**req.incident, "sku_id": req.sku_id})
    context = rag_result["grounding_context"]

    if req.lang == "zh":
        system_prompt = f"""你是正大集团的智能分析助手。
请根据以下策略约束来分析市场事件：
{context}

分析要求：
1. 用中文回答，引用相关策略约束
2. 提及涉及的产品 SKU: {req.sku_id}
3. 不要直接输出原始字段名
4. 必须提供正好 3 个策略推荐

请以 JSON 格式输出：
{{
    "text": "简短摘要（引用策略约束）",
    "details": [{{"label": "指标名称", "value": "数值"}}],
    "solutions": [{{"id": "S1", "title": "方案名称", "desc": "方案描述", "pros": "优势", "cons": "风险", "new_price": 19.99, "new_inventory": 100}}]
}}"""
    else:
        system_prompt = f"""You are the CP Intelligence Agent.
Analyze market incidents using these STRATEGIC CONSTRAINTS:
{context}

Rules:
1. Cite relevant constraints in your analysis
2. Include SKU ID ({req.sku_id}) in context
3. Never output raw field names (Dimension_Price etc), use natural descriptions
4. MUST provide exactly 3 strategic recommendations

Output JSON format:
{{
    "text": "Brief summary citing constraints",
    "details": [{{"label": "Label", "value": "Value"}}],
    "solutions": [{{"id": "S1", "title": "Title", "desc": "Description citing rules", "pros": "Pros", "cons": "Cons", "new_price": 19.99, "new_inventory": 100}}]
}}"""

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
            raw = req.incident.get("raw_data", {})
            cp_price = raw.get("cp_price")
            comp_price = raw.get("comp_price")
            if cp_price and comp_price:
                diff_pct = abs(cp_price - comp_price) / cp_price * 100
                if diff_pct <= req.trust_threshold:
                    strategy_details = {"sku": req.incident.get("platform"), "new_price": comp_price, "reason": "Auto-Pilot Match"}
                    exec_res = executor.execute_strategy(f"AUTO_{req.incident.get('id')}", strategy_details, sku_id=req.sku_id)
                    
                    log_msg = f"Auto-pilot executed matching competitor price: {comp_price}"
                    if req.lang == 'zh':
                        log_msg = f"自动驾驶已执行，匹配竞品价格: {comp_price}"
                        
                    log_chat("assistant", actual_model, log_msg, action=json.dumps(exec_res), sku_id=req.sku_id)
                    result["auto_pilot_executed"] = True
                    result["execution_result"] = exec_res

        return result
    except Exception as e:
        print(f"API Error: {str(e)}")
        if req.lang == 'zh':
            return {
                "text": f"[兜底方案] 检测到: {req.incident.get('type')}。引用的规则: {context}",
                "details": [{"label": "模型提供商", "value": req.model}],
                "solutions": [{"id": "S1", "title": "恢复协议", "desc": "需要人工审核。", "pros": "安全", "cons": "非 AI 生成"}]
            }
        return {
            "text": f"[FALLBACK] Detection: {req.incident.get('type')}. Rules cited: {context}",
            "details": [{"label": "Provider", "value": req.model}],
            "solutions": [{"id": "S1", "title": "Recovery Protocol", "desc": "Manual review required.", "pros": "Safe", "cons": "Non-AI"}]
        }



@app.get("/strategy_review")
async def strategy_review():
    logs = get_audit_logs(limit=50)
    executed_actions = [log for log in logs if log.get("action_taken")]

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

    # Build a conversational system prompt
    # Keep portfolio data minimal to avoid confusing small local models
    portfolio_brief = rag_engine.get_portfolio_brief()

    if req.lang == "zh":
        system_content = (
            "你是 CP 集团智能助手，名为「正大智脑」。你既是零售行业的专家，也是一个友善的对话伙伴。\n"
            "规则：\n"
            "1. 当用户进行日常对话（如打招呼、闲聊）时，请友善、自然地回应。\n"
            "2. 当用户询问业务相关问题（价格、竞品、策略）时，请基于以下数据进行专业分析。\n"
            "3. 不要直接输出原始的数据字段名（如 Dimension_Price），请用自然语言描述。\n\n"
            f"当前产品组合数据：\n{portfolio_brief}\n\n"
            "CRITICAL INSTRUCTION: You MUST answer entirely in Simplified Chinese (简体中文). "
            "Do NOT use English under any circumstances, even if the data contains English. "
            "所有回复必须 100% 使用中文！"
        )
    else:
        system_content = (
            "You are the CP Group Intelligence AI assistant, called 'CP Brain'. "
            "You are both a retail industry expert and a friendly conversational partner.\n"
            "Rules:\n"
            "1. For casual conversation (greetings, small talk), respond naturally and warmly.\n"
            "2. For business questions (pricing, inventory, competitors, strategy), analyze using the data below.\n"
            "3. Keep responses concise (usually under 5 sentences).\n"
            "4. Never output raw field names (like Dimension_Price). Use natural language.\n\n"
            f"Current portfolio overview:\n{portfolio_brief}"
        )

    messages = [{"role": "system", "content": system_content}]
    for i, m in enumerate(req.messages):
        content = m.content
        # For small models, appending the rule to the very last user message is the most effective way
        if req.lang == "zh" and m.role == "user" and i == len(req.messages) - 1:
            content += "\n\n[指令：你必须完全使用中文(Simplified Chinese)进行回复，绝对不允许出现英文段落。]"
        messages.append({"role": m.role, "content": content})

    def generate():
        try:
            stream = client.chat.completions.create(
                model=actual_model,
                messages=messages,
                max_tokens=500,
                stream=True
            )
            full_response = ""
            for chunk in stream:
                if chunk.choices[0].delta.content:
                    token = chunk.choices[0].delta.content
                    full_response += token
                    yield f"data: {json.dumps({'content': token})}\n\n"
            log_chat("assistant", req.model, full_response)
        except Exception as e:
            yield f"data: {json.dumps({'content': f'Stream Error: {str(e)}'})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


# ==========================================================================
# HEALTH & DIAGNOSTICS
# ==========================================================================

@app.get("/health")
async def health_check():
    """System health endpoint for monitoring."""
    return {
        "status": "healthy",
        "version": "2.0.0",
        "rag_mode": rag_engine.analyze({"type": "test"}).get("search_mode", "unknown"),
        "total_skus": len(get_all_skus()),
        "total_policies": len(get_policies()),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
