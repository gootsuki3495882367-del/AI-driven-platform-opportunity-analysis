# CP Intelligence Network (AI驱动平台机遇分析)

这是一个集成了多模型（DeepSeek, Qwen, GPT-4o, Local Ollama）的智能零售机遇分析平台。它能够实时监控市场动态，利用 RAG（检索增强生成）技术结合业务逻辑，提供自动化的决策支持。

## 🚀 快速开始 / Quick Start

### 1. 克隆项目 / Clone Project
```bash
git clone <your-repository-url>
cd AI-driven-platform-opportunity-analysis
```

### 2. 后端配置 / Backend Setup
后端使用 Python FastAPI。
```bash
cd backend
# 建议使用虚拟环境 / Recommended to use virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 安装依赖 / Install dependencies
pip install -r requirements.txt

# 启动后端服务 / Start Backend
python api_server.py
```
后端默认运行在 `http://localhost:8000`。

### 3. 前端配置 / Frontend Setup
前端使用 React + Vite。
```bash
# 返回项目根目录 / Go back to root
cd ..

# 安装依赖 / Install dependencies
npm install

# 启动开发服务器 / Start Dev Server
npm run dev
```
前端默认运行在 `http://localhost:5173`。

### 4. 环境变量 / Environment Variables
将项目根目录下的 `.env.template` 复制并重命名为 `.env`，然后填写您的 API Key：
- `DEEPSEEK_API_KEY`
- `DASHSCOPE_API_KEY` (Qwen)
- `OPENAI_API_KEY`

## 🛠️ 主要功能 / Key Features
- **多模型切换**: 支持云端模型与本地 Ollama 模型的动态切换。
- **实时事件流 (SSE)**: 自动感知 `backend/data_source` 下的新增 JSON 数据并推送到前端。
- **RAG 引擎**: 结合 `backend/rag_engine.py` 实现基于知识库的智能分析。
- **What-If 模拟**: 预测价格和库存变动对市场份额的影响。
- **自动驾驶模式**: 在置信度达标时自动执行市场应对策略。

## 📂 项目结构 / Project Structure
- `src/`: 前端 React 组件与逻辑。
- `backend/`: 核心 API 服务、RAG 引擎及数据库管理。
- `backend/data_source/`: 用于存放待处理的实时市场数据。
- `backend/logs/`: 存储对话与执行审计日志。
