import React, { useState, useEffect } from 'react';
import DetectionStation from './components/DetectionStation';
import IntelligenceAgent from './components/IntelligenceAgent';
import Sidebar from './components/Sidebar';
import SegmentationModel from './components/SegmentationModel';
import OpportunityMatrix from './components/OpportunityMatrix';
import WhatIfSimulator from './components/WhatIfSimulator';
import StrategyReview from './components/StrategyReview';
import SettingsView from './components/SettingsView';
import './App.css';

function App() {
  const [lang, setLang] = useState('en');
  const [alerts, setAlerts] = useState([]);
  const [activeAlert, setActiveAlert] = useState(null);
  const [autoPilot, setAutoPilot] = useState(false);
  const [trustThreshold, setTrustThreshold] = useState(5.0);
  const [showReview, setShowReview] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [stats, setStats] = useState({
    sales: 42800,
    marketShare: 18.5,
    competitorGap: -1.2,
    sentiment: 92,
    activePlatforms: ['Freshippo', 'Dingdong', 'Metro', 'Aldi']
  });

  const fetchStats = async () => {
    try {
      const res = await fetch('http://localhost:8000/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(prev => ({ ...prev, ...data }));
      }
    } catch (e) {
      console.error("Failed to fetch stats", e);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('http://localhost:8000/history');
      if (res.ok) {
        const data = await res.json();
        setAlerts(data);
      }
    } catch (e) {
      console.error("Failed to fetch history", e);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchHistory();

    const sseStats = new EventSource('http://localhost:8000/stream_stats');
    sseStats.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.stats) setStats(prev => ({ ...prev, ...data.stats }));
        if (data.history) setAlerts(data.history);
      } catch (err) {
        console.error("SSE stats parse error", err);
      }
    };

    const sse = new EventSource('http://localhost:8000/stream_incidents');
    sse.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        triggerAnomaly(data);
      } catch (err) {
        console.error("SSE parse error", err);
      }
    };
    return () => {
      sse.close();
      sseStats.close();
    };
  }, []);

  const triggerAnomaly = (alert) => {
    setAlerts(prev => [alert, ...prev].slice(0, 5));
    setActiveAlert(alert);
  };

  const t = {
    en: {
      title: "CP GROCERY INTELLIGENCE",
      status: "OMNI-CHANNEL OPPORTUNITY MONITORING",
      lang: "ZH",
      platforms: {
        Freshippo: "Freshippo",
        Dingdong: "Dingdong",
        Metro: "Metro",
        Aldi: "Aldi"
      }
    },
    zh: {
      title: "正大生鲜市场智能",
      status: "全渠道机会实时监控",
      lang: "EN",
      platforms: {
        Freshippo: "盒马",
        Dingdong: "叮咚买菜",
        Metro: "麦德龙",
        Aldi: "奥乐齐"
      }
    }
  }[lang];

  return (
    <div className="app-container">
      <Sidebar
        stats={stats}
        lang={lang}
        autoPilot={autoPilot}
        setAutoPilot={setAutoPilot}
        trustThreshold={trustThreshold}
        setTrustThreshold={setTrustThreshold}
        onOpenReview={() => setShowReview(true)}
        onOpenSettings={() => setShowSettings(true)}
      />
      <main className="main-content">
        <header className="app-header">
          <div className="header-title">
            <h1 className="glow-text-primary">{t.title}</h1>
            <span className="status-badge">
              <span className="dot animate-pulse-green"></span> 
              {t.status}
            </span>
          </div>
          <div className="user-profile">
            <div className="header-actions">
              <div className="lang-selector">
                <button className={`lang-btn ${lang === 'en' ? 'active' : ''}`} onClick={() => setLang('en')}>EN</button>
                <div className="divider"></div>
                <button className={`lang-btn ${lang === 'zh' ? 'active' : ''}`} onClick={() => setLang('zh')}>中文</button>
              </div>
              <div className="platform-pills">
                {stats.activePlatforms.map(p => (
                  <span key={p} className="platform-pill">{t.platforms[p] || p}</span>
                ))}
              </div>
            </div>
          </div>
        </header>
        
        <div className="binary-layout">
          <div className="station-column">
            <DetectionStation 
              stats={stats} 
              alerts={alerts} 
              onTriggerAnomaly={triggerAnomaly} 
              lang={lang}
              onExecuteSuccess={fetchStats}
            />
            <OpportunityMatrix activeAlert={activeAlert} lang={lang} />
            <WhatIfSimulator lang={lang} onExecuteSuccess={fetchStats} />
          </div>
          <div className="station-column">
            <IntelligenceAgent
              activeAlert={activeAlert}
              setActiveAlert={setActiveAlert}
              lang={lang}
              autoPilot={autoPilot}
              trustThreshold={trustThreshold}
              onExecuteSuccess={fetchStats}
            />
            <SegmentationModel lang={lang} />
          </div>
        </div>
      </main>
      {showReview && <StrategyReview lang={lang} onClose={() => setShowReview(false)} />}
      {showSettings && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ width: '800px' }}>
            <div className="modal-header">
              <div className="title-with-icon">
                <h3>Settings</h3>
              </div>
              <button className="icon-btn" onClick={() => setShowSettings(false)}>Close</button>
            </div>
            <div className="modal-body">
              <SettingsView
                lang={lang}
                autoPilot={autoPilot}
                setAutoPilot={setAutoPilot}
                trustThreshold={trustThreshold}
                setTrustThreshold={setTrustThreshold}
              />
            </div>
          </div>
          <style>{`
            .modal-overlay {
              position: fixed; top: 0; left: 0; right: 0; bottom: 0;
              background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center;
              z-index: 1000; backdrop-filter: blur(4px);
            }
            .modal-content { background: white; border-radius: 16px; display: flex; flex-direction: column; max-height: 90vh; }
            .modal-header { padding: 20px; border-bottom: 1px solid var(--border-glass); display: flex; justify-content: space-between; align-items: center; }
            .icon-btn { background: none; border: none; cursor: pointer; color: var(--text-secondary); }
            .modal-body { padding: 0px; overflow-y: auto; }
          `}</style>
        </div>
      )}
    </div>
  );
}

export default App;
