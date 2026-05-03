import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { Target } from 'lucide-react';

const IntelligenceRadar = ({ alerts, lang }) => {
  const t = {
    en: {
      title: "INTELLIGENCE RADAR",
      badge: "LIVE FEED"
    },
    zh: {
      title: "全渠道情报雷达",
      badge: "实时监控"
    }
  }[lang || 'en'];

  // Base platform scores
  const baseData = {
    'Aldi': 20,
    'Metro': 20,
    'Freshippo': 20,
    'Dingdong': 20,
    'Others': 10
  };

  // Modify scores based on current alerts
  alerts.forEach(alert => {
    let plat = alert.platform;
    if (!baseData.hasOwnProperty(plat)) plat = 'Others';

    // Increase the radar spike if there's an alert
    const boost = alert.severity === 'Critical' ? 60 : (alert.severity === 'High' ? 40 : 20);
    baseData[plat] = Math.min(100, baseData[plat] + boost);
  });

  const data = Object.keys(baseData).map(key => ({
    subject: key,
    A: baseData[key],
    fullMark: 100
  }));

  // Find max platform to display a warning message
  let maxPlat = '';
  let maxScore = 0;
  data.forEach(d => {
    if(d.A > maxScore) {
      maxScore = d.A;
      maxPlat = d.subject;
    }
  });

  return (
    <div className="radar-view-container">
      <div className="radar-view-wrapper">
        <ResponsiveContainer width="100%" height={200}>
          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
            <PolarGrid stroke="#e2e8f0" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 700 }} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
            <Radar
              name="Risk Density"
              dataKey="A"
              stroke="var(--danger)"
              fill="var(--danger)"
              fillOpacity={0.4}
              dot={{ r: 4, fill: 'var(--danger)' }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      {maxScore > 50 && (
        <div className="radar-warning">
          <strong>⚠️ {lang === 'en' ? 'Risk Concentration:' : '风险集中区:'} {maxPlat}</strong>
        </div>
      )}

      <style>{`
        .radar-view-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 10px 0;
        }
        .radar-view-wrapper {
          width: 100%;
        }
        .radar-warning {
          margin-top: 10px;
          padding: 6px 12px;
          background: rgba(220, 38, 38, 0.1);
          color: var(--danger);
          border-radius: 6px;
          font-size: 0.7rem;
          font-weight: bold;
        }
      `}</style>
    </div>
  );
};

export default IntelligenceRadar;
