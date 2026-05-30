import React from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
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

  const colorMap = {
    'Critical': '#ef4444', // danger
    'High': '#f97316', // orange
    'Medium': '#eab308' // yellow
  };

  const getAlertColor = (plat) => {
    // find highest severity alert for platform
    let maxSeverity = 'None';
    let maxWeight = 0;
    const weights = { 'Critical': 3, 'High': 2, 'Medium': 1 };
    alerts.forEach(alert => {
      let p = alert.platform;
      if (!baseData.hasOwnProperty(p)) p = 'Others';
      if (p === plat) {
        if (weights[alert.severity] > maxWeight) {
          maxWeight = weights[alert.severity];
          maxSeverity = alert.severity;
        }
      }
    });
    return colorMap[maxSeverity] || '#00843D'; // Default CP green if no alerts
  };

  const data = Object.keys(baseData).map((key, index) => ({
    x: index,
    platform: key,
    y: baseData[key],
    z: baseData[key] * 2, // Bubble size based on density
    fill: getAlertColor(key)
  }));

  // Find max platform to display a warning message
  let maxPlat = '';
  let maxScore = 0;
  data.forEach(d => {
    if(d.y > maxScore) {
      maxScore = d.y;
      maxPlat = d.platform;
    }
  });

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload;
      return (
        <div className="custom-tooltip">
          <strong>{dataPoint.platform}</strong>
          <p>Risk Density: {dataPoint.y}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="radar-view-container">
      <div className="radar-view-wrapper">
        <ResponsiveContainer width="100%" height={200}>
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="x" type="number" tickFormatter={(val) => data[val]?.platform || ''} domain={[0, data.length - 1]} tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 700 }} tickCount={data.length} />
            <YAxis dataKey="y" type="number" domain={[0, 100]} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
            <ZAxis dataKey="z" type="number" range={[50, 400]} />
            <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
            <Scatter name="Risk Density" data={data}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} fillOpacity={0.7} />
              ))}
            </Scatter>
          </ScatterChart>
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
        .custom-tooltip {
          background: white;
          padding: 8px 12px;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
          font-size: 0.75rem;
        }
        .custom-tooltip strong {
          color: var(--text-primary);
          display: block;
          margin-bottom: 4px;
        }
        .custom-tooltip p {
          color: var(--text-secondary);
          margin: 0;
        }
      `}</style>
    </div>
  );
};

export default IntelligenceRadar;
