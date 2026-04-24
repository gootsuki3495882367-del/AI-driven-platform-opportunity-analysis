import React from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Target, TrendingUp, AlertTriangle, ArrowDownRight } from 'lucide-react';

const CompetitorAnalysis = ({ lang, stats }) => {
  const t = {
    en: {
      title: "COMPETITOR GAP ANALYZER",
      parity: "Price Parity Index",
      market: "Market Dynamics",
      risk: "Market Share Risk",
      platforms: "PLATFORM BENCHMARKING",
      low: "Strong (We are cheaper)",
      high: "Weak (Competitor cheaper)",
      neutral: "Parity",
    },
    zh: {
      title: "竞品价格对齐分析",
      parity: "价格对齐指数",
      market: "市场动态",
      risk: "市占率风险",
      platforms: "平台基准对比",
      low: "优势 (我方更优)",
      high: "劣势 (对方更优)",
      neutral: "持平",
    }
  }[lang || 'en'];

  // Mock data for competitive visualization
  const gapData = [
    { day: 'Mon', CP: 24.5, Aldi: 22.0, Metro: 24.0, Freshippo: 23.5 },
    { day: 'Tue', CP: 24.5, Aldi: 21.5, Metro: 24.0, Freshippo: 23.0 },
    { day: 'Wed', CP: 24.5, Aldi: 21.5, Metro: 24.0, Freshippo: 23.0 },
    { day: 'Thu', CP: 19.9, Aldi: 21.0, Metro: 22.0, Freshippo: 21.5 }, // We cut price here
    { day: 'Fri', CP: 19.9, Aldi: 21.0, Metro: 22.0, Freshippo: 21.5 },
    { day: 'Sat', CP: 19.9, Aldi: 21.0, Metro: 21.5, Freshippo: 20.5 },
    { day: 'Sun', CP: 19.9, Aldi: 19.5, Metro: 21.0, Freshippo: 20.0 },
  ];

  const platformComparison = [
    { name: 'Aldi', gap: -4.2, share: 12 },
    { name: 'Metro', gap: +1.5, share: 8 },
    { name: 'Freshippo', gap: -0.8, share: 15 },
    { name: 'Dingdong', gap: +2.1, share: 10 },
  ];

  return (
    <div className="competitor-container">
      <header className="view-header">
        <div className="header-info">
          <h1>{t.title}</h1>
          <p className="subtitle">{t.platforms}</p>
        </div>
        <div className="header-stats">
          <div className="stat-pill risk">
            <AlertTriangle size={14} />
            <span>{stats.gap} Avg. Gap</span>
          </div>
          <div className="stat-pill share">
            <TrendingUp size={14} />
            <span>{stats.marketShare} Share</span>
          </div>
        </div>
      </header>

      <div className="analysis-grid">
        <section className="chart-card glass-panel main-chart">
          <header>
            <Target size={18} />
            <h2>{t.parity} (Daily Trend)</h2>
          </header>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={gapData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
                <YAxis hide />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 16px rgba(0,0,0,0.1)' }}
                />
                <Legend iconType="circle" wrapperStyle={{paddingTop: '20px', fontSize: '11px', fontWeight: 700}} />
                <Line type="monotone" dataKey="CP" stroke="var(--accent-primary)" strokeWidth={4} dot={{r: 6}} activeDot={{r: 8}} name="CP Group (Our Price)" />
                <Line type="monotone" dataKey="Aldi" stroke="#94a3b8" strokeDasharray="5 5" name="Aldi" />
                <Line type="monotone" dataKey="Freshippo" stroke="#38bdf8" strokeDasharray="5 5" name="Freshippo" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="comparison-list">
          {platformComparison.map((p, idx) => (
            <div key={idx} className="platform-card glass-panel">
              <div className="p-header">
                <strong>{p.name}</strong>
                <span className={`gap-badge ${p.gap < 0 ? 'advantage' : 'warning'}`}>
                  {p.gap > 0 ? '+' : ''}{p.gap}%
                </span>
              </div>
              <div className="p-bar-row">
                <div className="progress-label">
                  <span>Market Influence</span>
                  <span>{p.share}%</span>
                </div>
                <div className="progress-bg">
                  <div className="progress-fill" style={{width: `${p.share * 4}%`}}></div>
                </div>
              </div>
              <p className="p-insight">
                {p.gap < 0 ? t.low : t.high}
              </p>
            </div>
          ))}
        </section>
      </div>

      <style>{`
        .competitor-container { display: flex; flex-direction: column; gap: 24px; padding: 10px; }
        .view-header { display: flex; justify-content: space-between; align-items: flex-end; }
        .view-header h1 { font-size: 1.5rem; font-weight: 800; color: var(--text-primary); }
        .subtitle { font-size: 0.85rem; color: var(--text-secondary); margin-top: 4px; }
        
        .header-stats { display: flex; gap: 12px; }
        .stat-pill { background: white; padding: 6px 12px; border-radius: 20px; display: flex; align-items: center; gap: 8px; font-size: 0.75rem; font-weight: 700; border: 1px solid var(--border-glass); }
        .stat-pill.risk { color: #f59e0b; border-color: #f59e0b44; background: #fffbeb; }
        .stat-pill.share { color: var(--accent-primary); border-color: rgba(0, 132, 61, 0.2); background: rgba(0, 132, 61, 0.05); }

        .analysis-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 24px; }
        .chart-card { padding: 24px; }
        .chart-card header { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; }
        .chart-card h2 { font-size: 0.9rem; font-weight: 800; color: var(--text-primary); }
        
        .platform-card { padding: 20px; margin-bottom: 12px; }
        .p-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; }
        .p-header strong { font-size: 0.9rem; }
        
        .gap-badge { font-size: 0.7rem; font-weight: 800; padding: 4px 10px; border-radius: 6px; }
        .gap-badge.advantage { background: rgba(0, 132, 61, 0.1); color: var(--accent-primary); }
        .gap-badge.warning { background: #fee2e2; color: #dc2626; }

        .p-bar-row { margin-bottom: 12px; }
        .progress-label { display: flex; justify-content: space-between; font-size: 0.65rem; color: var(--text-secondary); margin-bottom: 6px; font-weight: 700; }
        .progress-bg { height: 6px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
        .progress-fill { height: 100%; background: var(--accent-primary); }
        
        .p-insight { font-size: 0.65rem; color: var(--text-secondary); font-style: italic; }
      `}</style>
    </div>
  );
};

export default CompetitorAnalysis;
