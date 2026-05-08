import React, { useState, useEffect } from 'react';
import DetectionStation from './components/DetectionStation';
import IntelligenceAgent from './components/IntelligenceAgent';
import Sidebar from './components/Sidebar';
import SegmentationModel from './components/SegmentationModel';
import OpportunityMatrix from './components/OpportunityMatrix';
import WhatIfSimulator from './components/WhatIfSimulator';
import StrategyReview from './components/StrategyReview';
import CompetitorAnalysis from './components/CompetitorAnalysis';
import PlatformFeed from './components/PlatformFeed';
import CommandHub from './components/CommandHub';
import KnowledgeBase from './components/KnowledgeBase';
import Settings from './components/Settings';
import Notifications from './components/Notifications';
import './App.css';

function App() {
  const [lang, setLang] = useState('en');
  const [alerts, setAlerts] = useState([]);
  const [activeAlert, setActiveAlert] = useState(null);
  const [autoPilot, setAutoPilot] = useState(false);
  const [trustThreshold, setTrustThreshold] = useState(5.0);

  useEffect(() => {
    fetch('http://localhost:8000/settings')
      .then(res => res.json())
      .then(data => {
        if (data.trust_threshold !== undefined) {
          setTrustThreshold(data.trust_threshold);
        }
      })
      .catch(e => console.error("Failed to sync trust threshold", e));
  }, []);
  const [showReview, setShowReview] = useState(false);
  const [currentView, setCurrentView] = useState('intelligence');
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

    const sseIncidents = new EventSource('http://localhost:8000/stream_incidents');
    sseIncidents.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        triggerAnomaly(data);
      } catch (err) {
        console.error("SSE incidents parse error", err);
      }
    };

    const sseStats = new EventSource('http://localhost:8000/stream_stats');
    sseStats.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        setStats(prev => ({ ...prev, ...data }));
      } catch (err) {
        console.error("SSE stats parse error", err);
      }
    };

    const sseHistory = new EventSource('http://localhost:8000/stream_history');
    sseHistory.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        setAlerts(data);
      } catch (err) {
        console.error("SSE history parse error", err);
      }
    };

    return () => {
      sseIncidents.close();
      sseStats.close();
      sseHistory.close();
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
        currentView={currentView}
        onViewChange={setCurrentView}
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
              <Notifications lang={lang} />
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
        
        {currentView === 'intelligence' && (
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
        )}

        {currentView === 'competitors' && (
          <CompetitorAnalysis lang={lang} stats={stats} />
        )}

        {currentView === 'commandhub' && (
          <div className="view-page-container" style={{ width: '100%' }}>
            <CommandHub />
          </div>
        )}

        {currentView === 'segmentation' && (
          <div className="view-page-container">
            <SegmentationModel lang={lang} />
          </div>
        )}

        {currentView === 'feed' && (
          <div className="view-page-container">
            <PlatformFeed lang={lang} alerts={alerts} onRefresh={fetchHistory} />
          </div>
        )}

        {currentView === 'knowledge' && (
          <div className="view-page-container">
            <KnowledgeBase lang={lang} />
          </div>
        )}

        {currentView === 'settings' && (
          <div className="view-page-container">
            <Settings lang={lang} />
          </div>
        )}
      </main>
      {showReview && <StrategyReview lang={lang} onClose={() => setShowReview(false)} />}
    </div>
  );
}

export default App;
