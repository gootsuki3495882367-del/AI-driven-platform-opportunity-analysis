import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Shield, Key, Sliders, Save, CheckCircle } from 'lucide-react';

const Settings = ({ lang }) => {
  const [config, setConfig] = useState({
    deepseek_key: '',
    qwen_key: '',
    openai_key: '',
    trust_threshold: 5.0
  });
  const [saved, setSaved] = useState(false);

  const t = {
    en: {
      title: "System Configuration",
      subtitle: "Manage API keys, trust thresholds, and global system parameters.",
      api_section: "API PROVIDER KEYS",
      threshold_section: "DECISION THRESHOLDS",
      trust_label: "Auto-Pilot Trust Threshold (%)",
      trust_desc: "AI strategies with confidence above this value will be auto-executed.",
      save: "Save Configurations",
      saved_msg: "Configurations saved to system securely."
    },
    zh: {
      title: "系统配置",
      subtitle: "管理 API 密钥、信任阈值以及全局系统参数。",
      api_section: "API 提供商密钥",
      threshold_section: "决策阈值",
      trust_label: "自动驾驶信任阈值 (%)",
      trust_desc: "置信度高于此值的 AI 策略将被自动执行。",
      save: "保存配置",
      saved_msg: "配置已安全保存到系统。"
    }
  }[lang];

  useEffect(() => {
    fetch('http://localhost:8000/settings')
      .then(res => res.json())
      .then(data => setConfig(data))
      .catch(e => console.error(e));
  }, []);

  const handleSave = async () => {
    try {
      const res = await fetch('http://localhost:8000/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="settings-view-container">
      <header className="view-header">
        <div className="header-info">
          <h1>{t.title}</h1>
          <p className="subtitle">{t.subtitle}</p>
        </div>
      </header>

      <div className="settings-grid">
        <div className="settings-card glass-panel">
          <div className="card-header">
            <Key size={18} />
            <h2>{t.api_section}</h2>
          </div>
          <div className="form-group">
            <label>DeepSeek API Key</label>
            <input 
              type="password" 
              value={config.deepseek_key} 
              onChange={e => setConfig({...config, deepseek_key: e.target.value})}
              placeholder="sk-..."
            />
          </div>
          <div className="form-group">
            <label>DashScope (Qwen) API Key</label>
            <input 
              type="password" 
              value={config.qwen_key} 
              onChange={e => setConfig({...config, qwen_key: e.target.value})}
              placeholder="sk-..."
            />
          </div>
          <div className="form-group">
            <label>OpenAI API Key</label>
            <input 
              type="password" 
              value={config.openai_key} 
              onChange={e => setConfig({...config, openai_key: e.target.value})}
              placeholder="sk-..."
            />
          </div>
        </div>

        <div className="settings-card glass-panel">
          <div className="card-header">
            <Sliders size={18} />
            <h2>{t.threshold_section}</h2>
          </div>
          <div className="form-group">
            <label>{t.trust_label}</label>
            <div className="range-container">
              <input 
                type="range" 
                min="0" 
                max="100" 
                step="0.1"
                value={config.trust_threshold}
                onChange={e => setConfig({...config, trust_threshold: Number(e.target.value)})}
              />
              <span className="range-value">{config.trust_threshold}%</span>
            </div>
            <p className="field-desc">{t.trust_desc}</p>
          </div>
        </div>
      </div>

      <div className="settings-footer">
        <button className="save-btn" onClick={handleSave}>
          {saved ? <CheckCircle size={18} /> : <Save size={18} />}
          <span>{saved ? t.saved_msg : t.save}</span>
        </button>
      </div>

      <style>{`
        .settings-view-container {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .view-header {
          margin-bottom: 8px;
        }

        .header-info h1 {
          font-size: 1.5rem;
          font-weight: 800;
          color: var(--text-primary);
        }

        .settings-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }

        .settings-card {
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .card-header {
          display: flex;
          align-items: center;
          gap: 12px;
          color: var(--accent-primary);
        }

        .card-header h2 {
          font-size: 1rem;
          font-weight: 800;
          color: var(--text-primary);
          letter-spacing: 0.5px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .form-group label {
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--text-secondary);
        }

        .form-group input[type="password"],
        .form-group input[type="text"] {
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          padding: 10px 14px;
          border-radius: 8px;
          font-size: 0.85rem;
          color: var(--text-primary);
        }

        .range-container {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .range-container input[type="range"] {
          flex: 1;
        }

        .range-value {
          font-size: 0.9rem;
          font-weight: 800;
          color: var(--accent-primary);
          min-width: 50px;
        }

        .field-desc {
          font-size: 0.7rem;
          color: var(--text-secondary);
          line-height: 1.4;
        }

        .settings-footer {
          margin-top: 12px;
          display: flex;
          justify-content: flex-end;
        }

        .save-btn {
          background: var(--accent-primary);
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 12px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .save-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 132, 61, 0.2);
        }

        @media (max-width: 1000px) {
          .settings-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default Settings;
