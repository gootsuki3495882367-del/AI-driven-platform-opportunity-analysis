import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, CheckCircle, PieChart, Info, Play } from 'lucide-react';

const IntelligenceAgent = ({ activeAlert, setActiveAlert, lang, autoPilot, trustThreshold, onExecuteSuccess }) => {
  const [models, setModels] = useState([
    { id: 'DeepSeek-V3', name: 'DeepSeek-V3', provider: 'Local (CN)', logic: lang === 'en' ? 'Strategic' : '战略分析型' },
    { id: 'Qwen-Max', name: 'Qwen-Max', provider: 'Alibaba', logic: lang === 'en' ? 'Commercial' : '商业优化型' },
    { id: 'GPT-4o', name: 'Azure GPT-4o', provider: 'Global', logic: lang === 'en' ? 'Superior' : '跨国决策型' },
    { id: 'Local-Detecting', name: 'Local (Detecting...)', provider: 'Local', logic: lang === 'en' ? 'Scanning' : '正在检测...' }
  ]);


  const [selectedModel, setSelectedModel] = useState('DeepSeek-V3');

  // Load models from backend (including local ones)
  useEffect(() => {
    const fetchModels = async () => {
      try {
        const response = await fetch('http://localhost:8000/available_models');
        const data = await response.json();
        setModels(data);
      } catch (e) {
        console.warn("Could not fetch dynamic models, using defaults.");
      }
    };
    fetchModels();
  }, []);
  const [messages, setMessages] = useState([
    { 
      id: 1, 
      role: 'assistant', 
      text: lang === 'en' ? "CP Strategic Node Online. Ready to optimize grocery supply chain and retail pricing. How can I assist?" : "正大脑电图战略节点在线。已准备好优化零售供应链与价格策略。需要我协助吗？", 
      type: 'status' 
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const scrollRef = useRef(null);

  // Auto-respond to alerts with real AI analysis
  useEffect(() => {
    const analyzeAlert = async () => {
      if (activeAlert) {
        if (activeAlert.suggestions) {
            const data = activeAlert.suggestions;
            const newMsg = {
                id: Date.now(),
                role: 'assistant',
                text: data.text,
                details: data.details,
                solutions: data.solutions
            };
            setMessages(prev => [...prev, newMsg]);

            if (data.auto_pilot_executed) {
                 setMessages(prev => [...prev, {
                    id: Date.now() + 1,
                    role: 'assistant',
                    text: lang === 'en'
                      ? `[AUTO-PILOT] Secure execution successfully triggered. Incident matched trust criteria.`
                      : `[自动驾驶模式] 安全执行已触发。该事件符合信任阈值设定。`,
                    type: 'confirmation',
                    status: 'SUCCESS'
                 }]);
            }
            return;
        }

        setIsAnalyzing(true);
        try {
          const response = await fetch('http://localhost:8000/analyze_incident', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: selectedModel,
              incident: activeAlert,
              lang: lang,
              auto_pilot: autoPilot,
              trust_threshold: trustThreshold
            })
          });
          const data = await response.json();

          const newMsg = {
            id: Date.now(), 
            role: 'assistant', 
            text: data.text, 
            details: data.details, 
            solutions: data.solutions 
          };
          setMessages(prev => [...prev, newMsg]);

          if (data.auto_pilot_executed) {
             setMessages(prev => [...prev, {
                id: Date.now() + 1,
                role: 'assistant',
                text: lang === 'en'
                  ? `[AUTO-PILOT] Secure execution successfully triggered. Incident matched trust criteria.`
                  : `[自动驾驶模式] 安全执行已触发。该事件符合信任阈值设定。`,
                type: 'confirmation',
                status: 'SUCCESS'
             }]);
          }

        } catch (error) {
          console.error("Backend offline, using simulation.");
          // Fallback simulation
          setMessages(prev => [...prev, {
            id: Date.now(),
            role: 'assistant',
            text: lang === 'en' ? `Simulation: ${activeAlert.type}. Connect backend for real AI.` : `仿真模式：${activeAlert.type}。请启动后端以接入真实 AI。`
          }]);
        } finally {
          setIsAnalyzing(false);
        }
      }
    };
    analyzeAlert();
  }, [activeAlert]); // Only re-analyze when a NEW alert arrives, not on model/lang switch

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleExecuteSolution = async (solution) => {
    setIsAnalyzing(true);
    try {
      const response = await fetch('http://localhost:8000/execute_action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          strategy_id: solution.id || 'MANUAL', 
          strategy_details: {
              title: solution.title,
              new_price: solution.new_price,
              new_inventory: solution.new_inventory
          },
          lang: lang 
        })
      });
      await response.json();
      if (typeof onExecuteSuccess === 'function') onExecuteSuccess();
      const confirmation = {
        id: Date.now(),
        role: 'assistant',
        text: lang === 'en'
          ? `Command Synchronized. Secure execution for "${solution.title}" has been transmitted to retail gateways.`
          : `指令已同步。针对 "${solution.title}" 的安全执行任务已下发至零售网关。`,
        type: 'confirmation',
        status: 'SUCCESS'
      };
      setMessages(prev => [...prev, confirmation]);
    } catch (e) {
      console.error("Execution failed", e);
    }
    setIsAnalyzing(false);
  };

  const handleSend = async () => {
    if (!inputValue.trim()) return;
    
    const userMsg = { id: Date.now(), role: 'user', text: inputValue };
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsAnalyzing(true);

    // Initial assistant message for streaming
    const assistantMsgId = Date.now() + 1;
    setMessages(prev => [...prev, { id: assistantMsgId, role: 'assistant', text: '' }]);

    try {
      const response = await fetch('http://localhost:8000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          messages: [...messages, userMsg].map(m => ({ role: m.role, content: m.text })),
          lang: lang
        })
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              fullText += data.content;
              setMessages(prev => prev.map(m => 
                m.id === assistantMsgId ? { ...m, text: fullText } : m
              ));
            } catch (e) {}
          }
        }
      }
    } catch (error) {
      setMessages(prev => prev.map(m => 
        m.id === assistantMsgId ? { ...m, text: lang === 'en' ? "Connection Error." : "连接错误。" } : m
      ));
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <section className="agent-container glass-panel">
      <div className="agent-header">
        <div className="agent-title">
          <Bot size={20} color="var(--accent-primary)" />
          <div className="model-selector">
            {models.map(m => (
              <button 
                key={m.id} 
                className={`model-btn ${selectedModel === m.id ? 'active' : ''}`}
                onClick={() => setSelectedModel(m.id)}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>
        <div className={`agent-status ${isAnalyzing ? 'active' : ''}`}>
          {isAnalyzing 
            ? `${selectedModel} ${lang === 'en' ? 'is thinking...' : '分析中...'}` 
            : (lang === 'en' ? 'READY' : '在线')
          }
        </div>
      </div>

      <div className="chat-window" ref={scrollRef}>
        {messages.map((msg, i) => (
          <div key={i} className={`message-bubble ${msg.role} ${msg.type || ''}`}>
            <div className="msg-icon">
              {msg.role === 'assistant' ? <Bot size={14} /> : <User size={14} />}
            </div>
            <div className="msg-content">
              {msg.role === 'assistant' && <div className="msg-model-tag">{selectedModel}</div>}
              <p>{msg.text}</p>
              
              {msg.details && (
                <div className="analysis-grid">
                  {msg.details.map((d, index) => (
                    <div key={index} className="detail-pill">
                      <span className="l">{d.label}</span>
                      <span className="v">{d.value}</span>
                    </div>
                  ))}
                </div>
              )}

              {msg.solutions && (
                <div className="solutions-container">
                  <header>{lang === 'en' ? 'PROPOSED SOLUTIONS:' : '建议执行方案：'}</header>
                  {msg.solutions.map(s => (
                    <div key={s.id} className="solution-card">
                      <div className="sol-header">
                        <strong>{s.title}</strong>
                        <button className="execute-btn" onClick={() => handleExecuteSolution(s)}>
                          <Play size={10} /> {lang === 'en' ? 'EXECUTE' : '立即执行'}
                        </button>
                      </div>
                      <p>{s.desc}</p>
                      <div className="pros-cons">
                        <span className="pro">{lang === 'en' ? 'PRO' : '优势'}: {s.pros}</span>
                        <span className="con">{lang === 'en' ? 'CON' : '风险'}: {s.cons}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {msg.analysis && (
                <div className="second-analysis-box">
                  <header><PieChart size={12} /> {lang === 'en' ? 'SECONDARY ANALYSIS' : '二次深度分析'}</header>
                  <p>{msg.analysis}</p>
                  <button className="confirm-btn" onClick={() => handleExecuteSolution({ title: 'Secondary Strategy' })}>
                    {lang === 'en' ? 'CONFIRM & EXECUTE' : '确认并执行'}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="chat-input-area">
        <input 
          type="text" 
          placeholder={lang === 'en' ? "Suggest a solution or specify intent..." : "请输入指令或策略想法..."}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
        />
        <button className="send-btn" onClick={handleSend}><Send size={18} /></button>
      </div>

      <style>{`
        .agent-container {
          display: flex;
          flex-direction: column;
          overflow: hidden;
          background: white;
          border-left: 1px solid var(--border-glass);
          height: 600px; /* Fixed height to prevent infinite growth */
          border-radius: 16px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.05);
        }

        .agent-header {
          padding: 12px 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--border-glass);
          flex-shrink: 0;
        }

        .agent-title {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1;
        }

        .model-selector {
          display: flex;
          gap: 4px;
          background: #f1f5f9;
          padding: 3px;
          border-radius: 8px;
          flex-wrap: wrap;
        }

        .model-btn {
          border: none;
          background: transparent;
          font-size: 0.55rem;
          padding: 4px 8px;
          border-radius: 6px;
          cursor: pointer;
          color: var(--text-secondary);
          font-weight: 700;
          transition: all 0.2s;
          white-space: nowrap;
        }

        .model-btn.active {
          background: white;
          color: var(--accent-primary);
          box-shadow: 0 2px 4px rgba(0,0,0,0.04);
        }

        .msg-model-tag {
          font-size: 0.5rem;
          font-weight: 800;
          color: var(--accent-primary);
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 2px;
          opacity: 0.8;
        }

        .agent-status {
          font-size: 0.6rem;
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          gap: 4px;
          white-space: nowrap;
        }

        .agent-status.active { color: var(--accent-primary); font-weight: bold; }

        .chat-window {
          flex: 1;
          padding: 12px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: #fafafa;
        }

        .message-bubble {
          display: flex;
          gap: 8px;
          max-width: 95%;
        }

        .message-bubble.assistant { align-self: flex-start; }
        .message-bubble.user { align-self: flex-end; flex-direction: row-reverse; }

        .msg-icon {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: white;
          border: 1px solid var(--border-glass);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .msg-content {
          padding: 8px 12px;
          border-radius: 10px;
          background: white;
          font-size: 0.8rem;
          border: 1px solid var(--border-glass);
          color: var(--text-primary);
          box-shadow: 0 2px 4px rgba(0,0,0,0.02);
        }

        .user .msg-content {
          background: var(--accent-primary);
          color: white;
          border: none;
          box-shadow: 0 4px 10px rgba(0, 132, 61, 0.15);
        }

        .analysis-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 4px;
          margin-top: 8px;
        }

        .detail-pill {
          background: #f8fafc;
          padding: 4px 8px;
          border-radius: 4px;
          display: flex;
          justify-content: space-between;
          font-size: 0.6rem;
          border: 1px solid #e2e8f0;
        }

        .detail-pill .l { color: var(--text-secondary); }
        .detail-pill .v { color: var(--accent-primary); font-weight: 800; }

        .solutions-container {
          margin-top: 10px;
          padding-top: 10px;
          border-top: 1px solid #e2e8f0;
        }

        .solutions-container header {
          font-size: 0.55rem;
          color: var(--text-secondary);
          margin-bottom: 8px;
          letter-spacing: 0.5px;
          font-weight: 700;
        }

        .solution-card {
          background: #f8fafc;
          padding: 10px;
          border-radius: 6px;
          margin-bottom: 6px;
          border: 1px solid #e2e8f0;
        }

        .sol-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 4px;
        }

        .solution-card p { font-size: 0.7rem; color: var(--text-secondary); margin-bottom: 6px; line-height: 1.3; }

        .pros-cons {
          display: flex;
          flex-direction: column;
          gap: 1px;
          font-size: 0.55rem;
          font-weight: 600;
        }

        .pro { color: var(--accent-primary); }
        .con { color: var(--danger); }

        .execute-btn, .confirm-btn {
          background: var(--accent-primary);
          border: none;
          color: white;
          font-size: 0.55rem;
          font-weight: 800;
          padding: 3px 8px;
          border-radius: 4px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .confirm-btn {
          width: 100%;
          justify-content: center;
          padding: 8px;
          margin-top: 8px;
          background: linear-gradient(90deg, var(--accent-primary), var(--accent-secondary));
          font-size: 0.7rem;
        }

        .second-analysis-box {
          margin-top: 8px;
          padding: 10px;
          background: #fffcf0;
          border: 1px solid #ffb81c44;
          border-radius: 6px;
        }

        .second-analysis-box header {
           display: flex; align-items: center; gap: 4px;
           font-size: 0.65rem; color: var(--accent-secondary); margin-bottom: 6px; font-weight: bold;
        }

        .chat-input-area {
          padding: 12px 16px;
          border-top: 1px solid #e2e8f0;
          display: flex;
          gap: 8px;
          background: white;
          flex-shrink: 0;
        }

        input {
          flex: 1;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 8px 14px;
          color: var(--text-primary);
          outline: none;
          font-size: 0.8rem;
          transition: border-color 0.2s;
        }

        input:focus { border-color: var(--accent-primary); background: white; }

        .send-btn {
          background: var(--accent-primary);
          border: none;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          cursor: pointer;
          transition: all 0.2s;
          flex-shrink: 0;
        }

        .send-btn:hover { transform: translateY(-1px); box-shadow: 0 2px 8px rgba(0, 132, 61, 0.2); }
      `}</style>
    </section>
  );
};

export default IntelligenceAgent;
