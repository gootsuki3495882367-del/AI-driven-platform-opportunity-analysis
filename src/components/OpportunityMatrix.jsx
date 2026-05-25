import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { Layers } from 'lucide-react';

const OpportunityMatrix = ({ activeAlert, lang, stats }) => {
  const t = {
    en: {
      title: "OPPORTUNITY-PRODUCT MATRIX",
      badge: "v2.0 AI-GROUNDED",
      cp: "CP STRATEGY",
      market: "MARKET AVG",
      groundedAction: "Grounded Action:",
      optimize: "Optimize inventory at",
      growth: "to meet +5% growth goal.",
      price: "Price",
      inventory: "Inventory",
      trend: "Trend",
      competitor: "Competitor",
      sentiment: "Sentiment"
    },
    zh: {
      title: "机会-产品矩阵",
      badge: "v2.0 AI架构",
      cp: "正大战略",
      market: "市场平均",
      groundedAction: "执行建议:",
      optimize: "优化其在",
      growth: "的现有库存，以达成+5%的增长目标。",
      price: "价格",
      inventory: "库存",
      trend: "趋势",
      competitor: "竞争",
      sentiment: "情绪"
    }
  }[lang || 'en'];

  // Mock data for the 4-Dimension Matrix
  const defaultData = [
    { subject: t.price, A: 80, B: 70, fullMark: 100 },
    { subject: t.inventory, A: 90, B: 85, fullMark: 100 },
    { subject: t.trend, A: 60, B: 50, fullMark: 100 },
    { subject: t.competitor, A: 40, B: 60, fullMark: 100 },
    { subject: t.sentiment, A: 75, B: 80, fullMark: 100 },
  ];

  // Use stats to dynamically populate matrix
  const currentPriceScore = stats?.competitorGap ? Math.max(0, 100 - (stats.competitorGap * 2)) : 80;
  const currentInvScore = stats?.inventory ? Math.min(100, (stats.inventory / 200) * 100) : 90;

  const data = activeAlert ? [
    { subject: t.price, A: activeAlert.type.includes('Pricing') || activeAlert.type.includes('价格') ? Math.max(20, currentPriceScore - 40) : currentPriceScore, B: 70, fullMark: 100 },
    { subject: t.inventory, A: activeAlert.platform === 'Aldi' ? Math.max(20, currentInvScore - 30) : currentInvScore, B: 85, fullMark: 100 },
    { subject: t.trend, A: 60, B: 50, fullMark: 100 },
    { subject: t.competitor, A: 90, B: 60, fullMark: 100 },
    { subject: t.sentiment, A: stats?.sentiment || 75, B: 80, fullMark: 100 },
  ] : [
    { subject: t.price, A: currentPriceScore, B: 70, fullMark: 100 },
    { subject: t.inventory, A: currentInvScore, B: 85, fullMark: 100 },
    { subject: t.trend, A: 60, B: 50, fullMark: 100 },
    { subject: t.competitor, A: 40, B: 60, fullMark: 100 },
    { subject: t.sentiment, A: stats?.sentiment || 75, B: 80, fullMark: 100 },
  ];

  return (
    <section className="matrix-container glass-panel">
      <div className="card-header">
        <div className="title-with-icon">
          <Layers size={18} color="var(--accent-secondary)" />
          <h3>{t.title}</h3>
        </div>
        <div className="matrix-badge">{t.badge}</div>
      </div>

      <div className="matrix-content">
        <div className="radar-wrapper">
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
              <PolarGrid stroke="#e2e8f0" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 700 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                name="CP Strategy"
                dataKey="A"
                stroke="var(--accent-primary)"
                fill="var(--accent-primary)"
                fillOpacity={0.4}
              />
              <Radar
                name="Market Avg"
                dataKey="B"
                stroke="var(--accent-secondary)"
                fill="var(--accent-secondary)"
                fillOpacity={0.2}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="matrix-legend">
          <div className="legend-item">
            <span className="dot cp"></span>
            <span>{t.cp}</span>
          </div>
          <div className="legend-item">
            <span className="dot market"></span>
            <span>{t.market}</span>
          </div>
        </div>

        <div className="matrix-insights">
          <div className="insight-pill">
            <strong>{t.groundedAction}</strong>
            <p>{t.optimize} {activeAlert?.platform || (lang === 'en' ? 'All Nodes' : '全部网点')} {t.growth}</p>
          </div>
        </div>
      </div>

      <style>{`
        .matrix-container {
          padding: 24px;
          margin-top: 20px;
        }

        .matrix-badge {
          font-size: 0.55rem;
          font-weight: 800;
          color: var(--accent-secondary);
          background: rgba(255, 184, 28, 0.1);
          padding: 4px 8px;
          border-radius: 4px;
        }

        .matrix-content {
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .radar-wrapper {
          width: 100%;
          margin: 10px 0;
        }

        .matrix-legend {
          display: flex;
          gap: 20px;
          margin-bottom: 20px;
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.65rem;
          font-weight: 700;
          color: var(--text-secondary);
        }

        .dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .dot.cp { background: var(--accent-primary); }
        .dot.market { background: var(--accent-secondary); }

        .matrix-insights {
          width: 100%;
          background: #f8fafc;
          padding: 12px;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
        }

        .insight-pill strong {
          display: block;
          font-size: 0.65rem;
          color: var(--accent-primary);
          margin-bottom: 4px;
        }

        .insight-pill p {
          font-size: 0.75rem;
          color: var(--text-secondary);
          line-height: 1.4;
        }
      `}</style>
    </section>
  );
};

export default OpportunityMatrix;
