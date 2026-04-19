import os
import sys
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import json
from openai import OpenAI
from dotenv import load_dotenv
import requests
from fastapi.responses import StreamingResponse

current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.append(current_dir)

from rag_engine import MarketMatrixRAG
from db_manager import log_chat, log_incident, get_recent_incidents, get_store_state, update_store_state
from executor import ActionExecutor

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

class ExecuteRequest(BaseModel):
    action_id: str
    details: dict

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
            api_key=os.getenv("DEEPSEEK_API_KEY", "mock-key"),
            base_url="https://api.deepseek.com/v1"
        )
    elif "Qwen" in model_id:
        return OpenAI(
            api_key=os.getenv("DASHSCOPE_API_KEY", "mock-key"),
            base_url="https://dashscope.aliyuncs.com/compatible-mode/v1"
        )
    else: 
        return OpenAI(api_key=os.getenv("OPENAI_API_KEY", "mock-key"))

# --- ENDPOINTS ---
rag_engine = MarketMatrixRAG()
action_executor = ActionExecutor()

@app.get("/history")
async def history():
    return get_recent_incidents()

@app.get("/stats")
async def get_stats():
    # Example logic to return market share and competitor gap
    state = get_store_state("SKU_001")
    if not state:
        state = {"price": 19.99, "market_share": 18.5, "inventory": 100}

    # Simulate calculations based on current store state
    # e.g., if our price drops, market share goes up slightly, competitor gap changes
    competitor_price = 19.50
    gap = round(((state["price"] - competitor_price) / competitor_price) * 100, 1)

    # Force gap sign to match expectation
    gap_str = f"+{gap}%" if gap > 0 else f"{gap}%"

    return {
        "revenue": "$42.8K",
        "market_share": f"{state['market_share']}%",
        "opp_score": 84,
        "gap": gap_str,
        "inventory": state["inventory"],
        "price": state["price"]
    }

@app.post("/analyze_incident")
async def analyze_incident(req: AnalysisRequest):
    client = get_client(req.model)
    actual_model = req.model.replace("Local-", "") if "Local" in req.model else ("deepseek-chat" if "DeepSeek" in req.model else "qwen-max")
    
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
        "solutions": [{{ "id": "S1", "title": "Title", "desc": "Desc citing rules", "pros": "Pros", "cons": "Cons", "action_details": {{"sku": "99", "new_price": 18.50}} }}]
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
            "solutions": [{"id": "S1", "title": "Recovery Protocol", "desc": "Manual review required.", "pros": "Safe", "cons": "Non-AI", "action_details": {"sku": "SKU_001", "new_price": 18.50}}]
        }

@app.post("/execute")
async def execute_action(req: ExecuteRequest):
    result = action_executor.execute_strategy(req.action_id, req.details)
    if result["status"] == "SUCCESS":
        # Apply the changes to the database
        if "new_price" in req.details:
            current_state = get_store_state("SKU_001")
            new_share = round(current_state["market_share"] + 0.5, 1) # simple mock impact
            update_store_state("SKU_001", price=req.details["new_price"], market_share=new_share)
        return {"status": "SUCCESS", "message": "Action executed and state updated."}
    else:
        raise HTTPException(status_code=400, detail="Execution failed")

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
