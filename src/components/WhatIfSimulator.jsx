import React, { useState, useEffect } from 'react';
import { Sliders, TrendingUp, Activity } from 'lucide-react';

const WhatIfSimulator = ({ lang }) => {
  const [priceChange, setPriceChange] = useState(0);
  const [inventoryChange, setInventoryChange] = useState(0);
  const [region, setRegion] = useState("Global");
  const [prediction, setPrediction] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const t = {
    en: {
      title: "WHAT-IF SIMULATOR",
      region: "Target Region",
      price: "Price Adj (%)",
      inventory: "Inventory Adj (%)",
      simulate: "Run Simulation",
      predictedShare: "Predicted Share",
      predictedRevenue: "Predicted Revenue",
      impact: "Impact"
    },
    zh: {
      title: "策略仿真器",
      region: "目标区域",
      price: "价格调整 (%)",
      inventory: "库存调整 (%)",
      simulate: "运行仿真",
      predictedShare: "预测市场份额",
      predictedRevenue: "预测营收",
      impact: "影响"
    }
  }[lang || 'en'];

  const runSimulation = async () => {
    setIsSimulating(true);
    try {
      const response = await fetch('http://localhost:8000/simulate_what_if', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price_change: priceChange, inventory_change: inventoryChange, region: region })
      });
      const data = await response.json();
      setPrediction(data);
    } catch (e) {
      console.error("Simulation error", e);
    }
    setIsSimulating(false);
  };

  return (
    <section className="simulator-container glass-panel">
      <div className="card-header">
        <div className="title-with-icon">
          <Sliders size={18} color="var(--accent-primary)" />
          <h3>{t.title}</h3>
        </div>
      </div>

      <div className="simulator-body">
        <div className="slider-group">
          <label>{t.region}:</label>
          <select className="region-select" value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="Global">{lang === 'en' ? 'Global / All Regions' : '全球 / 所有区域'}</option>
            <option value="East">{lang === 'en' ? 'East Region' : '华东区'}</option>
            <option value="South">{lang === 'en' ? 'South Region' : '华南区'}</option>
            <option value="North">{lang === 'en' ? 'North Region' : '华北区'}</option>
          </select>
        </div>
        <div className="slider-group">
          <label>{t.price}: <span className="val">{priceChange > 0 ? '+' : ''}{priceChange}%</span></label>
          <input type="range" min="-20" max="20" value={priceChange} onChange={(e) => setPriceChange(Number(e.target.value))} />
        </div>
        <div className="slider-group">
          <label>{t.inventory}: <span className="val">{inventoryChange > 0 ? '+' : ''}{inventoryChange}%</span></label>
          <input type="range" min="-50" max="50" value={inventoryChange} onChange={(e) => setInventoryChange(Number(e.target.value))} />
        </div>

        <button className="simulate-btn" onClick={runSimulation} disabled={isSimulating}>
          {isSimulating ? <Activity className="animate-spin" size={14}/> : <TrendingUp size={14}/>} {t.simulate}
        </button>

        {prediction && (
          <div className="prediction-results-container">
            {prediction.warnings && prediction.warnings.length > 0 && (
              <div className="simulation-warnings">
                {prediction.warnings.map((w, idx) => (
                  <div key={idx} className="warning-pill">
                    <span className="warning-icon">⚠️</span>
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="prediction-results">
              <div className="pred-card">
                <span className="pred-label">{t.predictedShare}</span>
                <span className="pred-val">{prediction.predicted_share}%</span>
                <span className={`pred-impact ${prediction.share_change >= 0 ? 'positive' : 'negative'}`}>
                  {prediction.share_change >= 0 ? '+' : ''}{prediction.share_change}%
                </span>
              </div>
              <div className="pred-card">
                <span className="pred-label">{t.predictedRevenue}</span>
                <span className="pred-val">¥{(prediction.predicted_revenue/1000).toFixed(1)}k</span>
                <span className={`pred-impact ${prediction.revenue_change >= 0 ? 'positive' : 'negative'}`}>
                  {prediction.revenue_change >= 0 ? '+' : ''}{prediction.revenue_change}%
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .simulator-container {
          padding: 24px;
          margin-top: 20px;
        }
        .simulator-body {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-top: 15px;
        }
        .slider-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .slider-group label {
          font-size: 0.75rem;
          color: var(--text-secondary);
          font-weight: 600;
          display: flex;
          justify-content: space-between;
        }
        .slider-group .val { color: var(--text-primary); font-weight: bold; }

        input[type=range] {
          width: 100%;
          accent-color: var(--accent-primary);
        }

        .region-select {
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 6px 10px;
          font-size: 0.8rem;
          color: var(--text-primary);
          outline: none;
          margin-top: 4px;
        }

        .simulate-btn {
          background: var(--accent-primary);
          color: white;
          border: none;
          padding: 10px;
          border-radius: 8px;
          font-size: 0.8rem;
          font-weight: bold;
          cursor: pointer;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 8px;
        }
        .simulate-btn:disabled { opacity: 0.7; cursor: not-allowed; }

        .prediction-results-container {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: 10px;
        }
        .simulation-warnings {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .warning-pill {
          background: #fffbeb;
          border: 1px solid #fcd34d;
          color: #92400e;
          padding: 8px 12px;
          border-radius: 8px;
          font-size: 0.65rem;
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
        }
        .prediction-results {
          display: flex;
          gap: 12px;
        }
        .pred-card {
          flex: 1;
          background: #f8fafc;
          padding: 12px;
          border-radius: 8px;
          display: flex;
          flex-direction: column;
          border: 1px solid #e2e8f0;
        }
        .pred-label { font-size: 0.6rem; color: var(--text-secondary); font-weight: bold; }
        .pred-val { font-size: 1.1rem; font-weight: 900; color: var(--text-primary); margin: 4px 0; }
        .pred-impact { font-size: 0.65rem; font-weight: bold; }
        .pred-impact.positive { color: var(--success); }
        .pred-impact.negative { color: var(--danger); }
        .animate-spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </section>
  );
};

export default WhatIfSimulator;
