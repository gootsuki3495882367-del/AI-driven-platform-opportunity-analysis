import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import json
from openai import OpenAI
from dotenv import load_dotenv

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

class ChatRequest(BaseModel):
    model: str
    messages: List[ChatMessage]
    lang: str = "en"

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
import sqlite3
from db_manager import log_chat, log_incident, get_recent_incidents, DB_PATH
from executor import ActionExecutor

rag_engine = MarketMatrixRAG()
executor = ActionExecutor()

@app.get("/history")
async def history():
    return get_recent_incidents()

@app.get("/stats")
async def get_stats():
    """
    Calculates dynamic stats from store_state table.
    """
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM store_state")
    rows = cursor.fetchall()
    conn.close()

    total_inventory = 0
    total_price = 0
    total_comp_price = 0
    platforms = set()

    for row in rows:
        total_inventory += row['inventory']
        total_price += row['price']
        total_comp_price += row['competitor_price']
        platforms.add(row['platform'])

    count = len(rows)
    if count == 0:
        return {
            "sales": 0, "marketShare": 0, "competitorGap": 0, "sentiment": 0,
            "activePlatforms": [], "matrixData": [], "segmentData": []
        }

    avg_price = total_price / count
    avg_comp_price = total_comp_price / count

    # Calculate Competitor Gap
    competitorGap = ((avg_price - avg_comp_price) / avg_comp_price) * 100 if avg_comp_price > 0 else 0

    # Simulate Market Share based on Price Parity and Inventory
    base_market_share = 18.5
    price_impact = - (competitorGap * 0.5) # Cheaper price -> higher share
    inventory_impact = (total_inventory / 2000) * 2 # more inventory -> slight share boost
    marketShare = max(5.0, base_market_share + price_impact + inventory_impact)

    # Mock matrix data based on real averages
    matrixData = [
        {"subject": "Price", "A": 100 - max(0, competitorGap*5), "B": 70, "fullMark": 100},
        {"subject": "Inventory", "A": min(100, (total_inventory/1000)*100), "B": 85, "fullMark": 100},
        {"subject": "Trend", "A": 60 + price_impact, "B": 50, "fullMark": 100},
        {"subject": "Competitor", "A": 90, "B": 60, "fullMark": 100},
        {"subject": "Sentiment", "A": 75, "B": 80, "fullMark": 100},
    ]

    # Mock segment data (in real app, this might come from another table)
    segmentData = [
        {"name": "Loyalists", "value": 45, "color": "#00843d"},
        {"name": "Discount Seekers", "value": 30 + max(0, competitorGap), "color": "#ffb81c"},
        {"name": "Occasional", "value": 15, "color": "#64748b"},
        {"name": "New Adopters", "value": 10, "color": "#10b981"}
    ]

    return {
        "sales": 42800 + total_inventory * 2, # Mock correlation
        "marketShare": round(marketShare, 1),
        "competitorGap": round(competitorGap, 1),
        "sentiment": 92,
        "activePlatforms": list(platforms),
        "matrixData": matrixData,
        "segmentData": segmentData
    }

class ExecuteRequest(BaseModel):
    strategy_id: str
    strategy_details: dict
    incident_id: Optional[int] = None

@app.post("/execute")
async def execute_action(req: ExecuteRequest):
    result = executor.execute_strategy(req.strategy_id, req.strategy_details, req.incident_id)
    return result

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
        return json.loads(response.choices[0].message.content)
    except Exception as e:
        print(f"API Error: {str(e)}")
        return {
            "text": f"[FALLBACK] Detection: {req.incident.get('type')}. Rules cited: {context}",
            "details": [{"label": "Provider", "value": req.model}],
            "solutions": [{"id": "S1", "title": "Recovery Protocol", "desc": "Manual review required.", "pros": "Safe", "cons": "Non-AI"}]
        }

from fastapi.responses import StreamingResponse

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
