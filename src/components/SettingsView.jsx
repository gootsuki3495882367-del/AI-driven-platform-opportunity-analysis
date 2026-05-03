import React, { useState } from 'react';
import { Settings, Shield, Cpu, Bell, Globe, Save, RefreshCw } from 'lucide-react';

const SettingsView = ({ lang, autoPilot, setAutoPilot, trustThreshold, setTrustThreshold }) => {
  const [config, setConfig] = useState({
    priceThreshold: 10,
    inventoryMin: 50,
    autoSearch: true,
    modelMode: 'balanced',
    searchInterval: 60
  });

  const t = {
    en: {
      title: "SYSTEM SETTINGS",
      core: "CORE CONFIGURATION",
      ai: "AI AGENT CONFIG",
      data: "DATA RETENTION",
      price_label: "Price Deviation Threshold (%)",
      inv_label: "Minimum Inventory Level (Units)",
      search_label: "Enable Autonomous Web Search",
      interval_label: "Search Frequency (Minutes)",
      model_label: "LLM Reasoning Mode",
      save: "Save Configuration",
      reset: "Reset to Factory",
      modes: {
        speed: "Fast (Local)",
        balanced: "Balanced (Hybrid)",
        superior: "Superior (Cloud)"
      },
      autopilot: "Auto-Pilot Execution",
      threshold: "Trust Threshold (%)"
    },
    zh: {
      title: "系统配置",
      core: "核心策略设置",
      ai: "AI 智能体配置",
      data: "数据保留策略",
      price_label: "价格偏差预警阈值 (%)",
      inv_label: "最低库存预警水位 (单位)",
      search_label: "启用自主全网搜集",
      interval_label: "抓取频率 (分钟)",
      model_label: "LLM 推理模式",
      save: "保存配置",
      reset: "恢复出厂设置",
      modes: {
        speed: "极速 (本地)",
        balanced: "平衡 (混合)",
        superior: "卓越 (云端)"
      },
      autopilot: "自动驾驶执行",
      threshold: "信任阈值 (%)"
    }
  }[lang || 'en'];

  const handleChange = (key, val) => setConfig(prev => ({ ...prev, [key]: val }));

  return (
    <div className="settings-wrapper">
      <header className="view-header">
        <div className="header-info">
          <h1>{t.title}</h1>
          <p className="subtitle">Operational parameters and AI behavior.</p>
        </div>
        <button className="save-btn-top">
          <Save size={16} /> {t.save}
        </button>
      </header>

      <div className="settings-grid">
        <section className="settings-card glass-panel">
          <header>
            <Shield size={18} />
            <h2>{t.core}</h2>
          </header>
          <div className="toggle-group">
            <div className="toggle-info">
              <label>{t.autopilot}</label>
              <p>Automatically execute RAG-approved strategies.</p>
            </div>
            <input
              type="checkbox"
              checked={autoPilot}
              onChange={(e) => setAutoPilot(e.target.checked)}
            />
          </div>
          {autoPilot && (
            <div className="form-group" style={{marginTop: '10px'}}>
              <label>{t.threshold}</label>
              <input
                type="number"
                min="0" max="100"
                value={trustThreshold}
                onChange={(e) => setTrustThreshold(Number(e.target.value))}
              />
            </div>
          )}
          <div className="form-group">
            <label>{t.price_label}</label>
            <input 
              type="range" min="1" max="50" 
              value={config.priceThreshold} 
              onChange={(e) => handleChange('priceThreshold', parseInt(e.target.value))} 
            />
            <span className="value-tag">{config.priceThreshold}%</span>
          </div>
          <div className="form-group">
            <label>{t.inv_label}</label>
            <input 
              type="number" 
              value={config.inventoryMin} 
              onChange={(e) => handleChange('inventoryMin', parseInt(e.target.value))}
            />
          </div>
        </section>

        <section className="settings-card glass-panel">
          <header>
            <Cpu size={18} />
            <h2>{t.ai}</h2>
          </header>
          <div className="form-group">
            <label>{t.model_label}</label>
            <select value={config.modelMode} onChange={(e) => handleChange('modelMode', e.target.value)}>
              <option value="speed">{t.modes.speed}</option>
              <option value="balanced">{t.modes.balanced}</option>
              <option value="superior">{t.modes.superior}</option>
            </select>
          </div>
          <div className="toggle-group">
            <div className="toggle-info">
              <label>{t.search_label}</label>
              <p>Triggers web-agent when internal data is stale.</p>
            </div>
            <input 
              type="checkbox" 
              checked={config.autoSearch} 
              onChange={(e) => handleChange('autoSearch', e.target.checked)}
            />
          </div>
        </section>

        <section className="settings-card glass-panel">
          <header>
            <Globe size={18} />
            <h2>{t.data}</h2>
          </header>
          <div className="form-group">
            <label>{t.interval_label}</label>
            <select value={config.searchInterval} onChange={(e) => handleChange('searchInterval', parseInt(e.target.value))}>
              <option value={15}>15 Mins</option>
              <option value={60}>1 Hour</option>
              <option value={1440}>Daily</option>
            </select>
          </div>
          <button className="reset-btn">
            <RefreshCw size={14} /> {t.reset}
          </button>
        </section>
      </div>

      <style>{`
        .settings-wrapper { display: flex; flex-direction: column; gap: 24px; padding: 10px; }
        .view-header { display: flex; justify-content: space-between; align-items: flex-end; }
        .view-header h1 { font-size: 1.5rem; font-weight: 800; color: var(--text-primary); }
        .save-btn-top { background: var(--accent-primary); border: none; color: white; padding: 10px 20px; border-radius: 10px; display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 0.85rem; cursor: pointer; }
        
        .settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
        .settings-card { padding: 24px; }
        .settings-card header { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; color: var(--accent-primary); }
        .settings-card h2 { font-size: 0.9rem; font-weight: 800; color: var(--text-primary); }

        .form-group { margin-bottom: 20px; display: flex; flex-direction: column; gap: 8px; }
        .form-group label { font-size: 0.75rem; color: var(--text-secondary); font-weight: 700; }
        .form-group input[type="number"], .form-group select { padding: 10px; border: 1px solid var(--border-glass); border-radius: 8px; outline: none; transition: border-color 0.2s; }
        .form-group input:focus { border-color: var(--accent-primary); }

        .value-tag { font-size: 0.7rem; font-weight: 800; color: var(--accent-primary); margin-top: 4px; }
        
        .toggle-group { display: flex; justify-content: space-between; align-items: center; padding: 15px; background: #f8fafc; border-radius: 10px; }
        .toggle-info label { font-size: 0.8rem; font-weight: 700; display: block; }
        .toggle-info p { font-size: 0.65rem; color: var(--text-secondary); }

        .reset-btn { margin-top: 20px; background: transparent; border: 1px solid #fee2e2; color: #dc2626; padding: 8px 16px; border-radius: 8px; font-size: 0.75rem; font-weight: 700; display: flex; align-items: center; gap: 8px; cursor: pointer; }
      `}</style>
    </div>
  );
};

export default SettingsView;
