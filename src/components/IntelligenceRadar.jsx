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

  // Base platform positions
  const baseData = {
    'Aldi': { x: 20, y: 80, z: 20 },
    'Metro': { x: 80, y: 20, z: 20 },
    'Freshippo': { x: 20, y: 20, z: 20 },
    'Dingdong': { x: 80, y: 80, z: 20 },
    'Others': { x: 50, y: 50, z: 10 }
  };

  // Modify scores based on current alerts
  alerts.forEach(alert => {
    let plat = alert.platform;
    if (!baseData.hasOwnProperty(plat)) plat = 'Others';

    // Increase the radar dot size (z) if there's an alert
    const boost = alert.severity === 'Critical' ? 60 : (alert.severity === 'High' ? 40 : 20);
    baseData[plat].z = Math.min(200, baseData[plat].z + boost);
  });

  const data = Object.keys(baseData).map(key => ({
    name: key,
    x: baseData[key].x,
    y: baseData[key].y,
    z: baseData[key].z
  }));

  // Find max platform to display a warning message
  let maxPlat = '';
  let maxScore = 0;
  data.forEach(d => {
    if(d.z > maxScore) {
      maxScore = d.z;
      maxPlat = d.name;
    }
  });

  // Custom colors for glowing dots based on z value (severity/density)
  const getColor = (z) => {
    if (z > 100) return '#ef4444'; // Red - Critical
    if (z > 50) return '#f97316'; // Orange - High
    return '#3b82f6'; // Blue - Normal
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="radar-tooltip">
          <strong>{payload[0].payload.name}</strong>
          <p>Risk Score: {payload[0].payload.z}</p>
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
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis type="number" dataKey="x" name="stature" hide domain={[0, 100]} />
            <YAxis type="number" dataKey="y" name="weight" hide domain={[0, 100]} />
            <ZAxis type="number" dataKey="z" range={[50, 400]} name="score" />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
            <Scatter name="Risk Density" data={data} animationDuration={800}>
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={getColor(entry.z)}
                  style={{
                    filter: `drop-shadow(0px 0px 8px ${getColor(entry.z)})`
                  }}
                />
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
          background: #0f172a; /* Dark background to make glowing dots pop */
          border-radius: 12px;
        }
        .radar-view-wrapper {
          width: 100%;
        }
        .radar-tooltip {
          background: rgba(15, 23, 42, 0.9);
          border: 1px solid #334155;
          padding: 8px;
          border-radius: 4px;
          color: white;
          font-size: 0.75rem;
        }
        .radar-warning {
          margin-top: 10px;
          padding: 6px 12px;
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          border-radius: 6px;
          font-size: 0.7rem;
          font-weight: bold;
        }
      `}</style>
    </div>
  );
};

export default IntelligenceRadar;
