import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, CheckCircle, PieChart, Info, Play } from 'lucide-react';

const IntelligenceAgent = ({ activeAlert, setActiveAlert, lang }) => {
  const [models, setModels] = useState([
    { id: 'DeepSeek-V3', name: 'DeepSeek-V3', provider: 'Local (CN)', logic: lang === 'en' ? 'Strategic' : '战略分析型' },
    { id: 'Qwen-Max', name: 'Qwen-Max', provider: 'Alibaba', logic: lang === 'en' ? 'Commercial' : '商业优化型' },
    { id: 'GPT-4o', name: 'Azure GPT-4o', provider: 'Global', logic: lang === 'en' ? 'Superior' : '跨国决策型' }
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
            // Parse suggestions if stringified JSON
            let parsedSuggestions = activeAlert.suggestions;
            if (typeof parsedSuggestions === 'string') {
                try {
                    parsedSuggestions = JSON.parse(parsedSuggestions);
                } catch (e) {
                    console.error("Failed to parse suggestions", e);
                    parsedSuggestions = null;
                }
            }

            if (parsedSuggestions && parsedSuggestions.length > 0) {
               // If worker already pre-analyzed, just show it immediately
               const msgId = Date.now();
               setMessages(prev => [...prev, {
                  id: msgId,
                  role: 'assistant',
                  text: lang === 'en' ? `Incident ${activeAlert.id} Pre-analyzed. Strategies generated from active policies.` : `已对异常事件 ${activeAlert.id} 完成预分析。根据现行策略生成以下建议：`,
                  details: [{ label: "Source", value: "Background Worker" }],
                  solutions: parsedSuggestions,
                  type: 'analysis'
               }]);
               return; // Exit early since we used pre-analyzed data
            }
        }

        setIsAnalyzing(true);
        try {
          const response = await fetch('http://localhost:8000/analyze_incident', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: selectedModel,
              incident: activeAlert,
              lang: lang
            })
          });
          const data = await response.json();
          setMessages(prev => [...prev, { 
            id: Date.now(), 
            role: 'assistant', 
            text: data.text, 
            details: data.details, 
            solutions: data.solutions 
          }]);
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
  }, [activeAlert, selectedModel, lang]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleExecuteSolution = async (solution) => {
    // Add User Intent Message
    setMessages(prev => [
      ...prev,
      { id: Date.now() + 1, role: 'user', text: `${lang === 'en' ? 'Execute' : '执行'}: ${solution.title}` }
    ]);

    setIsAnalyzing(true);

    try {
      const response = await fetch(`http://localhost:8000/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
           strategy_id: solution.id || 'S1',
           strategy_details: solution,
           incident_id: activeAlert ? activeAlert.id : null
        })
      });

      const result = await response.json();

      if (result.status === "SUCCESS") {
         setMessages(prev => [
          ...prev,
          { id: Date.now() + 2, role: 'assistant', text: lang === 'en'
            ? `Executing [${solution.title}]... ${result.estimated_recovery ? `Estimated Recovery: ${result.estimated_recovery}` : ''} Downstream DB updated. Transaction: ${result.transaction_id}`
            : `正在执行 [${solution.title}]... ${result.estimated_recovery ? `预计恢复时间: ${result.estimated_recovery}` : ''} 下游数据库已更新。事务号: ${result.transaction_id}`,
            type: 'confirmation',
            status: 'SUCCESS'
          }
        ]);
        // Note: The UI charts will update automatically within 2 seconds due to the polling loop in App.jsx
      } else {
         setMessages(prev => [
          ...prev,
          { id: Date.now() + 2, role: 'assistant', text: `Execution Failed: ${result.reason}` }
        ]);
      }
    } catch (err) {
       setMessages(prev => [
        ...prev,
        { id: Date.now() + 2, role: 'assistant', text: 'Execution failed due to network error.' }
      ]);
    } finally {
       setIsAnalyzing(false);
    }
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
          height: 100%;
        }

        .agent-header {
          padding: 15px 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--border-glass);
        }

        .agent-title {
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;
        }

        .model-selector {
          display: flex;
          gap: 6px;
          background: #f1f5f9;
          padding: 4px;
          border-radius: 10px;
          flex-wrap: wrap;
        }

        .model-btn {
          border: none;
          background: transparent;
          font-size: 0.6rem;
          padding: 6px 12px;
          border-radius: 8px;
          cursor: pointer;
          color: var(--text-secondary);
          font-weight: 700;
          transition: all 0.2s;
          white-space: nowrap;
        }

        .model-btn.active {
          background: white;
          color: var(--accent-primary);
          box-shadow: 0 4px 8px rgba(0,0,0,0.06);
        }

        .msg-model-tag {
          font-size: 0.55rem;
          font-weight: 800;
          color: var(--accent-primary);
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 4px;
          opacity: 0.8;
        }

        .agent-status {
          font-size: 0.65rem;
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
        }

        .agent-status.active { color: var(--accent-primary); font-weight: bold; }

        .chat-window {
          flex: 1;
          padding: 20px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 15px;
        }

        .message-bubble {
          display: flex;
          gap: 12px;
          max-width: 90%;
        }

        .message-bubble.assistant { align-self: flex-start; }
        .message-bubble.user { align-self: flex-end; flex-direction: row-reverse; }

        .msg-icon {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: #f8fafc;
          border: 1px solid var(--border-glass);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .msg-content {
          padding: 12px 16px;
          border-radius: 12px;
          background: #f8fafc;
          font-size: 0.85rem;
          border: 1px solid var(--border-glass);
          color: var(--text-primary);
        }

        .user .msg-content {
          background: var(--accent-primary);
          color: white;
          border: none;
        }

        .analysis-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          margin-top: 12px;
        }

        .detail-pill {
          background: white;
          padding: 6px 10px;
          border-radius: 6px;
          display: flex;
          justify-content: space-between;
          font-size: 0.65rem;
          border: 1px solid #e2e8f0;
        }

        .detail-pill .l { color: var(--text-secondary); }
        .detail-pill .v { color: var(--accent-primary); font-weight: 800; }

        .solutions-container {
          margin-top: 15px;
          padding-top: 15px;
          border-top: 1px solid #e2e8f0;
        }

        .solutions-container header {
          font-size: 0.6rem;
          color: var(--text-secondary);
          margin-bottom: 10px;
          letter-spacing: 1px;
          font-weight: 700;
        }

        .solution-card {
          background: white;
          padding: 12px;
          border-radius: 8px;
          margin-bottom: 8px;
          border: 1px solid #e2e8f0;
        }

        .sol-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 6px;
        }

        .solution-card p { font-size: 0.75rem; color: var(--text-secondary); margin-bottom: 8px; line-height: 1.4; }

        .pros-cons {
          display: flex;
          flex-direction: column;
          gap: 2px;
          font-size: 0.6rem;
          font-weight: 600;
        }

        .pro { color: var(--accent-primary); }
        .con { color: var(--danger); }

        .execute-btn, .confirm-btn {
          background: var(--accent-primary);
          border: none;
          color: white;
          font-size: 0.6rem;
          font-weight: 800;
          padding: 4px 10px;
          border-radius: 4px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .confirm-btn {
          width: 100%;
          justify-content: center;
          padding: 10px;
          margin-top: 10px;
          background: linear-gradient(90deg, var(--accent-primary), var(--accent-secondary));
          font-size: 0.75rem;
        }

        .second-analysis-box {
          margin-top: 12px;
          padding: 12px;
          background: #fffcf0;
          border: 1px solid #ffb81c44;
          border-radius: 8px;
        }

        .second-analysis-box header {
           display: flex; align-items: center; gap: 6px;
           font-size: 0.7rem; color: var(--accent-secondary); margin-bottom: 8px; font-weight: bold;
        }

        .chat-input-area {
          padding: 20px;
          border-top: 1px solid #e2e8f0;
          display: flex;
          gap: 12px;
        }

        input {
          flex: 1;
          background: white;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          padding: 12px 18px;
          color: var(--text-primary);
          outline: none;
          font-size: 0.85rem;
          transition: border-color 0.2s;
        }

        input:focus { border-color: var(--accent-primary); }

        .send-btn {
          background: var(--accent-primary);
          border: none;
          width: 45px;
          height: 45px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          cursor: pointer;
          transition: all 0.2s;
        }

        .send-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0, 132, 61, 0.2); }
      `}</style>
    </section>
  );
};

export default IntelligenceAgent;
