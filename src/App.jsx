import React, { useState, useEffect } from 'react';
import DetectionStation from './components/DetectionStation';
import IntelligenceAgent from './components/IntelligenceAgent';
import Sidebar from './components/Sidebar';
import SegmentationModel from './components/SegmentationModel';
import OpportunityMatrix from './components/OpportunityMatrix';
import './App.css';

function App() {
  const [lang, setLang] = useState('en');
  const [alerts, setAlerts] = useState([]);
  const [activeAlert, setActiveAlert] = useState(null);
  const [stats, setStats] = useState({
    sales: 0,
    marketShare: 0,
    competitorGap: 0,
    sentiment: 0,
    activePlatforms: [],
    matrixData: null,
    segmentData: null
  });

  const API_BASE = 'http://127.0.0.1:8000';

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch real-time stats
        const statsRes = await fetch(`${API_BASE}/stats`);
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData);
        }

        // Fetch recent incidents (history)
        const histRes = await fetch(`${API_BASE}/history`);
        if (histRes.ok) {
          const histData = await histRes.json();
          setAlerts(histData);
        }
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  const triggerAnomaly = (alert) => {
    // Kept for backward compatibility or direct frontend testing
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
      <Sidebar stats={stats} lang={lang} />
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
              setActiveAlert={setActiveAlert}
            />
            <OpportunityMatrix activeAlert={activeAlert} lang={lang} dynamicData={stats.matrixData} />
            <SegmentationModel lang={lang} dynamicData={stats.segmentData} />
          </div>
          <IntelligenceAgent 
            activeAlert={activeAlert} 
            setActiveAlert={setActiveAlert}
            lang={lang}
          />
        </div>
      </main>
    </div>
  );
}

export default App;
