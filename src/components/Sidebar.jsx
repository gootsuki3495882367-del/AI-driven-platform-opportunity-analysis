import React from 'react';
import { LayoutDashboard, PieChart, Database, Settings, BrainCircuit, CloudSun, Target, Shield } from 'lucide-react';

import { FileText } from 'lucide-react';

const Sidebar = ({ stats, lang, autoPilot, setAutoPilot, trustThreshold, setTrustThreshold, onOpenReview, currentView, onViewChange }) => {
  const t = {
    en: {
      analytics: "MARKET ANALYTICS",
      intel: "Intelligence",
      competitor: "Competitors",
      segment: "Segmentation",
      commandhub: "Command Hub",
      matrix: "OPPORTUNITY MATRIX",
      sim: "Simulation Active",
      growth: "Growth Target",
      parity: "Price Parity",
      data: "DATA INGESTION",
      feed: "Platform Feed",
      autopilot: "Auto-Pilot",
      threshold: "Trust Threshold (%)",
      review: "Strategy Review",
      knowledge: "Knowledge Base",
      settings: "System Settings"
    },
    zh: {
      analytics: "市场分析",
      intel: "情报概览",
      competitor: "对手监控",
      segment: "人群细分",
      commandhub: "AI 决策中枢",
      matrix: "机会矩阵",
      sim: "仿真运行中",
      growth: "增长目标",
      parity: "价格对齐",
      data: "数据接入",
      feed: "平台馈送",
      autopilot: "自动驾驶模式",
      threshold: "信任阈值 (%)",
      review: "策略复盘",
      knowledge: "战略知识库",
      settings: "系统配置"
    }
  }[lang];

  return (
    <aside className="sidebar-container glass-panel">
      <div className="sidebar-logo">
        <img src="/cp-logo.png" alt="CP Fresh Market" style={{ width: '140px', height: 'auto' }} />
      </div>
      
      <nav className="sidebar-nav">
        <div className="nav-section">
          <label>{t.analytics}</label>
          <button 
            className={`nav-item ${currentView === 'intelligence' ? 'active' : ''}`}
            onClick={() => onViewChange('intelligence')}
          >
            <LayoutDashboard size={18} /> <span>{t.intel}</span>
          </button>
          <button 
            className={`nav-item ${currentView === 'competitors' ? 'active' : ''}`}
            onClick={() => onViewChange('competitors')}
          >
            <Target size={18} /> <span>{t.competitor}</span>
          </button>
          <button 
            className={`nav-item ${currentView === 'segmentation' ? 'active' : ''}`}
            onClick={() => onViewChange('segmentation')}
          >
            <PieChart size={18} /> <span>{t.segment}</span>
          </button>
          <button 
            className={`nav-item ${currentView === 'commandhub' ? 'active' : ''}`}
            onClick={() => onViewChange('commandhub')}
          >
            <BrainCircuit size={18} /> <span>{t.commandhub}</span>
          </button>
        </div>

        <div className="nav-section">
          <label>{t.matrix}</label>
          <div className="matrix-status">
            <div className="matrix-pill">
              <span className="dot animate-pulse-green"></span>
              <span>{t.sim}</span>
            </div>
          </div>
          <div className="condition-pill">
            <span className="label">{t.growth}</span>
            <span className="value">+5.0%</span>
          </div>
          <div className="condition-pill">
            <span className="label">{t.parity}</span>
            <span className="value">{'<'} -2.0%</span>
          </div>
        </div>

        <div className="nav-section">
          <label>{t.data}</label>
          <button 
            className={`nav-item ${currentView === 'feed' ? 'active' : ''}`}
            onClick={() => onViewChange('feed')}
          >
            <Database size={18} /> <span>{t.feed}</span>
          </button>
          <button 
            className={`nav-item ${currentView === 'knowledge' ? 'active' : ''}`}
            onClick={() => onViewChange('knowledge')}
          >
            <Shield size={18} /> <span>{t.knowledge}</span>
          </button>
          <button className="nav-item" onClick={onOpenReview}><FileText size={18} /> <span>{t.review}</span></button>
        </div>

        <div className="nav-section">
          <label>SYSTEM</label>
          <button 
            className={`nav-item ${currentView === 'settings' ? 'active' : ''}`}
            onClick={() => onViewChange('settings')}
          >
            <Settings size={18} /> <span>{t.settings}</span>
          </button>
        </div>

        <div className="nav-section autopilot-section">
          <label className="autopilot-label">
            {t.autopilot}
            <input type="checkbox" className="toggle" checked={autoPilot} onChange={(e) => setAutoPilot(e.target.checked)} />
          </label>
          {autoPilot && (
            <div className="threshold-input">
              <span>{t.threshold}</span>
              <input type="number" min="0" max="100" value={trustThreshold} onChange={(e) => setTrustThreshold(Number(e.target.value))} />
            </div>
          )}
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="system-health">
          <div className="health-bar"><div className="fill" style={{width: '98%'}}></div></div>
          <span>CP-INTELLIGENCE: OPTIMAL</span>
        </div>
      </div>

      <style>{`
        .sidebar-container {
          width: 250px;
          height: 100vh;
          display: flex;
          flex-direction: column;
          padding: 24px;
          border-radius: 0;
          background: white;
          border-right: 1px solid var(--border-glass);
        }

        .sidebar-logo {
          padding: 0 0 32px;
          display: flex;
          justify-content: center;
        }

        .sidebar-nav {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 28px;
        }

        .nav-section {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .nav-section label {
          font-size: 0.65rem;
          color: var(--text-secondary);
          letter-spacing: 1.5px;
          padding: 0 10px 8px;
          font-weight: 700;
        }

        .nav-item {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 14px;
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s;
          text-align: left;
          font-size: 0.85rem;
          font-weight: 500;
        }

        .nav-item:hover, .nav-item.active {
          background: rgba(0, 132, 61, 0.05);
          color: var(--accent-primary);
        }

        .matrix-status {
          padding: 0 10px 10px;
        }

        .matrix-pill {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.65rem;
          font-weight: 700;
          color: var(--accent-primary);
          background: rgba(0, 132, 61, 0.05);
          padding: 6px 12px;
          border-radius: 6px;
        }

        .condition-pill {
          background: #f1f5f9;
          border-radius: 8px;
          padding: 8px 12px;
          display: flex;
          justify-content: space-between;
          font-size: 0.7rem;
          margin-bottom: 4px;
        }

        .condition-pill .label { color: var(--text-secondary); }
        .condition-pill .value { color: var(--text-primary); font-weight: 700; }

        .system-health {
          margin-top: 20px;
          font-size: 0.65rem;
          color: var(--text-secondary);
          font-weight: 600;
        }

        .health-bar {
          height: 4px;
          background: #e2e8f0;
          border-radius: 2px;
          margin-bottom: 6px;
        }

        .health-bar .fill {
          height: 100%;
          background: var(--accent-primary);
        }

        .autopilot-section {
          background: #f8fafc;
          padding: 12px;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
          margin-top: auto;
        }

        .autopilot-label {
          display: flex !important;
          justify-content: space-between !important;
          align-items: center;
          color: var(--accent-primary) !important;
          padding: 0 !important;
        }

        .threshold-input {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.7rem;
          margin-top: 10px;
        }

        .threshold-input input {
          width: 50px;
          padding: 4px;
          border: 1px solid #cbd5e1;
          border-radius: 4px;
          text-align: right;
        }
      `}</style>
    </aside>
  );
};

export default Sidebar;
