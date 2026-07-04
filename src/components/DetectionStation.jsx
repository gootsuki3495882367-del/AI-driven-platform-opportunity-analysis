import React, { useState, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { AlertCircle, TrendingUp, Activity, Zap, ShoppingCart, List, Map } from 'lucide-react';
import IntelligenceRadar from './IntelligenceRadar';

const DetectionStation = ({ stats, alerts, onTriggerAnomaly, lang, onExecuteSuccess }) => {
  const [viewMode, setViewMode] = useState('radar'); // 'feed' or 'radar'

  const [data, setData] = useState(() => {
    return Array.from({ length: 15 }).map((_, i) => ({
      name: `T-${15-i}`,
      value: 12000 + Math.random() * 5000,
    }));
  });

  React.useEffect(() => {
    setData(prev => {
      const now = new Date();
      const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
      const newChartData = [...prev.slice(1), { name: timeStr, value: stats.sales }];
      return newChartData;
    });
  }, [stats.sales]);

  const t = {
    en: {
      title: "OMNI-CHANNEL OPPORTUNITY FLOW",
      scan: "SCAN MARKET",
      revenue: "REVENUE",
      share: "MARKET SHARE",
      score: "OPP. SCORE",
      stable: "STABLE",
      feed: "INTELLIGENCE FEED",
      monitoring: "Monitoring Aldi, Metro, Dingdong, Freshippo...",
      opportunity: "OPPORTUNITY"
    },
    zh: {
      title: "全渠道机会实时流",
      scan: "扫描市场",
      revenue: "实收账款",
      share: "市场份额",
      score: "机会评分",
      stable: "稳定",
      feed: "智能情报流",
      monitoring: "正在监控奥乐齐、麦德龙、叮咚、盒马...",
      opportunity: "市场机会"
    }
  }[lang || 'en'];

  const handleSimulateAlert = () => {
    onTriggerAnomaly({
      id: Date.now(),
      type: lang === 'en' ? 'Pricing Deviation' : '价格偏离',
      platform: 'Aldi',
      severity: 'Critical',
      message: lang === 'en' 
        ? 'Aldi regional price for CP Chicken drops 12% below parity.'
        : '奥乐齐区域性正大生鲜鸡肉价格低于对齐阈值12%。',
      timestamp: new Date().toLocaleTimeString()
    });
  };

  return (
    <section className="station-container glass-panel">
      <div className="card-header">
        <div className="title-with-icon">
          <ShoppingCart size={18} color="var(--accent-primary)" />
          <h3>{t.title}</h3>
        </div>
        <button className="simulate-btn" onClick={handleSimulateAlert}>
          <Zap size={12} /> {t.scan}
        </button>
      </div>

      <div className="station-content">
        <div className="main-chart">
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={data}>
              <defs>
                <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} style={{fontSize: '10px'}} />
              <YAxis hide />
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
              />
              <Area type="monotone" dataKey="value" stroke="var(--accent-primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorVal)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span className="label">{t.revenue}</span>
            <span className="value">¥{(stats.sales / 1000).toFixed(1)}K</span>
            <span className="change positive">+2.4%</span>
          </div>
          <div className="stat-card">
            <span className="label">{t.share}</span>
            <span className="value">{stats.marketShare}%</span>
            <span className="change positive">+0.8%</span>
          </div>
          <div className="stat-card">
            <span className="label">{t.score}</span>
            <span className="value">84</span>
            <span className="change neutral">{t.stable}</span>
          </div>
        </div>

        <div className="alert-feed">
          <div className="feed-header">
            <label>{t.feed}</label>
            <div className="view-toggles">
              <button className={`toggle-btn ${viewMode === 'feed' ? 'active' : ''}`} onClick={() => setViewMode('feed')}><List size={14}/></button>
              <button className={`toggle-btn ${viewMode === 'radar' ? 'active' : ''}`} onClick={() => setViewMode('radar')}><Map size={14}/></button>
            </div>
          </div>

          {viewMode === 'radar' ? (
            <IntelligenceRadar alerts={alerts} lang={lang} />
          ) : (
            <div className="alert-list">
              {alerts.length === 0 ? (
                <div className="empty-state">
                  <Activity size={24} color="#e2e8f0" />
                  <span>{t.monitoring}</span>
                </div>
              ) : (
                alerts.map(alert => (
                  <div key={alert.id} className="alert-entry" onClick={() => onTriggerAnomaly(alert)} style={{ cursor: 'pointer' }} data-testid="alert-entry">
                    <div className="alert-tag">{t.opportunity}</div>
                    <div className="alert-body">
                      <div className="alert-info">
                        <strong>{alert.platform}: {alert.type}</strong>
                        <span>{alert.timestamp}</span>
                      </div>
                      <p>{alert.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .station-container {
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .title-with-icon {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .card-header h3 {
          font-size: 0.8rem;
          color: var(--text-primary);
          letter-spacing: 0.5px;
        }

        .simulate-btn {
          background: var(--accent-primary);
          color: white;
          border: none;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 0.7rem;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: opacity 0.2s;
        }

        .simulate-btn:hover { opacity: 0.9; }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin: 10px 0;
        }

        .stat-card {
           background: #f8fafc;
           padding: 16px;
           border-radius: 12px;
           display: flex;
           flex-direction: column;
        }

        .stat-card .label { font-size: 0.6rem; color: var(--text-secondary); font-weight: 700; margin-bottom: 4px; }
        .stat-card .value { font-size: 1.25rem; font-weight: 800; color: var(--text-primary); }
        .stat-card .change { font-size: 0.65rem; font-weight: 700; margin-top: 4px; }
        .change.positive { color: var(--success); }
        .change.neutral { color: var(--text-secondary); }

        .alert-feed {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .feed-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
        .alert-feed label { font-size: 0.65rem; color: var(--text-secondary); font-weight: 700; letter-spacing: 1px; }
        .view-toggles { display: flex; background: #f1f5f9; border-radius: 6px; padding: 2px; }
        .toggle-btn { background: transparent; border: none; padding: 4px 8px; border-radius: 4px; color: var(--text-secondary); cursor: pointer; }
        .toggle-btn.active { background: white; color: var(--accent-primary); box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

        .alert-list {
          max-height: 180px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .alert-entry {
          display: flex;
          gap: 12px;
          padding: 12px;
          background: white;
          border: 1px solid #f1f5f9;
          border-radius: 10px;
        }

        .alert-tag {
          font-size: 0.55rem;
          font-weight: 900;
          color: white;
          background: var(--accent-secondary);
          padding: 2px 6px;
          border-radius: 4px;
          height: fit-content;
        }

        .alert-body { flex: 1; }
        .alert-info { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
        .alert-info strong { font-size: 0.75rem; color: var(--text-primary); }
        .alert-info span { font-size: 0.6rem; color: var(--text-secondary); }
        .alert-body p { font-size: 0.75rem; color: var(--text-secondary); line-height: 1.4; }

        .empty-state {
          padding: 40px 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          color: var(--text-secondary);
          font-size: 0.75rem;
        }
      `}</style>
    </section>
  );
};

export default DetectionStation;
