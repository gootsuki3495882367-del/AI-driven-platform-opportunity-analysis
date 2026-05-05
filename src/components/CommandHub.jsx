import React from 'react';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, 
  ResponsiveContainer, XAxis, YAxis 
} from 'recharts';
import { 
  Settings, User, Users, MousePointerClick, CheckCircle, 
  Settings as GearIcon 
} from 'lucide-react';

const barData1 = [
  { name: '1', val: 30 }, { name: '2', val: 40 }, { name: '3', val: 35 },
  { name: '4', val: 50 }, { name: '5', val: 60 }, { name: '6', val: 55 },
  { name: '7', val: 80 }, { name: '8', val: 45 }, { name: '9', val: 30 },
];
const barData2 = [
  { name: '1', val: 50 }, { name: '2', val: 45 }, { name: '3', val: 60 },
  { name: '4', val: 55 }, { name: '5', val: 40 }, { name: '6', val: 35 },
  { name: '7', val: 30 }, { name: '8', val: 25 }, { name: '9', val: 20 },
];
const barData3 = [
  { name: '1', val: 20 }, { name: '2', val: 25 }, { name: '3', val: 30 },
  { name: '4', val: 40 }, { name: '5', val: 35 }, { name: '6', val: 45 },
  { name: '7', val: 40 }, { name: '8', val: 25 }, { name: '9', val: 20 },
];
const lineData1 = [
  { name: '1', val: 20 }, { name: '2', val: 35 }, { name: '3', val: 40 },
  { name: '4', val: 38 }, { name: '5', val: 55 }, { name: '6', val: 65 },
  { name: '7', val: 60 }, { name: '8', val: 80 }, { name: '9', val: 70 },
];
const lineData2 = [
  { name: '1', val: 10 }, { name: '2', val: 15 }, { name: '3', val: 12 },
  { name: '4', val: 25 }, { name: '5', val: 30 }, { name: '6', val: 28 },
  { name: '7', val: 40 }, { name: '8', val: 35 }, { name: '9', val: 45 },
];
const lineData3 = [
  { name: '1', val: 10 }, { name: '2', val: 20 }, { name: '3', val: 15 },
  { name: '4', val: 10 }, { name: '5', val: 30 }, { name: '6', val: 25 },
  { name: '7', val: 40 }, { name: '8', val: 35 }, { name: '9', val: 50 },
];
const pieData = [
  { name: 'A', value: 65, color: '#4f83cc' },
  { name: 'B', value: 35, color: '#f59e0b' }
];

const CommandHub = () => {
  return (
    <div className="command-hub">
      <header className="view-header" style={{ marginBottom: '24px' }}>
        <div className="header-info">
          <h1>DUAL-TRACK AI COMMAND HUB</h1>
          <p className="subtitle">STRATEGIC INSIGHTS & EXECUTION</p>
        </div>
      </header>

      {/* 1. AI Generates Strategy */}
      <div className="track-section">
        <div className="track-icon-col">
          <div className="track-icon"><Settings size={20} /></div>
          <div className="track-line"></div>
        </div>
        <div className="track-content">
          <h3 className="section-title">AI Generates Strategy</h3>
          <div className="ai-cards">
            {/* Card 1 */}
            <div className="ai-card glass-panel with-tooltip">
              <div className="ai-card-title">Category X:<br/>Pricing Adjustment</div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={60}>
                  <BarChart data={barData1}>
                    <Bar dataKey="val" fill="var(--accent-primary)" radius={[2,2,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="ai-confidence">A.I. CONFIDENCE: <span style={{ color: 'var(--accent-primary)' }}>89%</span></div>
              
              {/* Tooltip */}
              <div className="evidence-tooltip glass-panel">
                <div className="evidence-title">EVIDENCE:</div>
                <div className="evidence-charts">
                  <div className="pie-wrapper">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" innerRadius={0} outerRadius={25} dataKey="value" stroke="none">
                          <Cell fill="var(--accent-primary)" />
                          <Cell fill="var(--warning)" />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mini-line-wrapper">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={lineData1}>
                        <Line type="monotone" dataKey="val" stroke="var(--accent-primary)" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="evidence-text">
                  Competitor Aldi observed pricing anomaly; market trend analysis supports change.
                </div>
              </div>
            </div>

            {/* Card 2 */}
            <div className="ai-card glass-panel">
              <div className="ai-card-title">Target Segment Y:<br/>Promo Mix</div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={60}>
                  <BarChart data={barData2}>
                    <Bar dataKey="val" fill="var(--accent-primary)" radius={[2,2,0,0]} opacity={0.8} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="ai-confidence">A.I. CONFIDENCE: <span style={{ color: 'var(--accent-primary)' }}>83%</span></div>
            </div>

            {/* Card 3 */}
            <div className="ai-card glass-panel">
              <div className="ai-card-title">Target Segment Y:<br/>Promo Mix</div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={60}>
                  <LineChart data={lineData1}>
                    <Line type="monotone" dataKey="val" stroke="var(--accent-primary)" strokeWidth={3} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="ai-confidence">A.I. CONFIDENCE: <span style={{ color: 'var(--accent-primary)' }}>85%</span></div>
            </div>

            {/* Card 4 */}
            <div className="ai-card glass-panel">
              <div className="ai-card-title">Inventory Z:<br/>Reallocation</div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={60}>
                  <BarChart data={barData3}>
                    <Bar dataKey="val" fill="var(--accent-primary)" radius={[2,2,0,0]} opacity={0.6} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="ai-confidence">A.I. CONFIDENCE: <span style={{ color: 'var(--accent-primary)' }}>93%</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Human Review & Adjust */}
      <div className="track-section">
        <div className="track-icon-col">
          <div className="track-icon"><User size={20} /></div>
          <div className="track-line"></div>
        </div>
        <div className="track-content">
          <h3 className="section-title">Human Review & Adjust</h3>
          <div className="review-panel">
            <div className="review-content">
              {/* AI Original Proposal Side */}
              <div className="review-ai-side">
                <div className="ai-card-title" style={{marginBottom: 4}}>Category X: Pricing Adjustment</div>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height={60}>
                    <BarChart data={barData1}>
                      <Bar dataKey="val" fill="var(--accent-primary)" radius={[2,2,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="ai-confidence" style={{marginTop: 4}}>A.I. CONFIDENCE: <span style={{ color: 'var(--accent-primary)' }}>89%</span></div>
              </div>

              {/* Adjust Sliders Side */}
              <div className="review-adjust-side with-adjust-tooltip">
                <div className="sliders-section">
                  <div className="sliders-columns">
                    <div className="slider-col">
                      <div className="slider-col-title">A.I. Original Proposal</div>
                      
                      <div className="slider-group">
                        <div className="slider-header">
                          <span>PRICE ADJUSTMENT %</span>
                        </div>
                        <div className="slider-wrapper">
                          <span className="slider-label">-</span>
                          <input type="range" className="slider-track" defaultValue={60} readOnly />
                          <span className="slider-label">+10</span>
                        </div>
                      </div>

                      <div className="slider-group">
                        <div className="slider-header">
                          <span>PROMO DURATION</span>
                        </div>
                        <div className="slider-wrapper">
                          <span className="slider-label">-</span>
                          <input type="range" className="slider-track" defaultValue={40} readOnly />
                          <span className="slider-label">10</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="vs-divider">VS</div>

                    <div className="slider-col">
                      <div className="slider-col-title">Human Adjusted Strategy</div>
                      
                      <div className="slider-group">
                        <div className="slider-header">
                          <span>PRICE ADJUSTMENT %</span>
                        </div>
                        <div className="slider-wrapper">
                          <span className="slider-label">-</span>
                          <input type="range" className="slider-track active-slider" defaultValue={80} />
                          <span className="slider-label">+5</span>
                        </div>
                      </div>

                      <div className="slider-group">
                        <div className="slider-header">
                          <span>PROMO DURATION</span>
                        </div>
                        <div className="slider-wrapper">
                          <span className="slider-label">-</span>
                          <input type="range" className="slider-track active-slider" defaultValue={50} />
                          <span className="slider-label">10</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Adjust Tooltip */}
                <div className="adjust-tooltip">
                  <div className="adjust-tooltip-title">Human Adjusted Strategy</div>
                  <div className="adjust-charts">
                    <ResponsiveContainer width="100%" height={40}>
                      <LineChart data={lineData2}>
                        <Line type="monotone" dataKey="val" stroke="var(--accent-primary)" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                    <ResponsiveContainer width="100%" height={40}>
                      <LineChart data={lineData3}>
                        <Line type="monotone" dataKey="val" stroke="var(--accent-primary)" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                    <div className="x-axis-labels">
                      <span>20</span><span>30</span><span>40</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="review-footer">
              Awaiting Review: Category Manager Audit & Override - Inject Contextual Expertise.
            </div>
          </div>
        </div>
      </div>

      {/* 3. Collaborative Decision */}
      <div className="track-section">
        <div className="track-icon-col">
          <div className="track-icon"><Users size={20} /></div>
          <div className="track-line"></div>
        </div>
        <div className="track-content">
          <h3 className="section-title">Collaborative Decision</h3>
          <div className="decision-wrapper">
            <div className="decision-flow">
              <div className="timeline-dot"></div>
              <div className="timeline-line">
                <span className="timeline-label">Timeline ⟶ Action decision</span>
              </div>
              <div className="timeline-dot"></div>
              <div className="timeline-line"></div>
              <div className="decision-btn">
                <CheckCircle size={16} /> DECISION
              </div>
              <div className="timeline-line" style={{flex: 0.3}}></div>
              <div className="execute-btn">
                EXECUTE STRATEGY
              </div>
            </div>
            <div className="decision-text-blocks">
              <div className="text-block">
                <ul>
                  <li><strong>Action:</strong> Actions: X: pricing Adjustment inventory actioned.</li>
                  <li><strong>Decision:</strong> Category Manager Audit and Strategies and decisions.</li>
                </ul>
              </div>
              <div className="text-block" style={{marginLeft: 'auto'}}>
                <ul>
                  <li><strong>Actions:</strong> Execute Strategy.</li>
                  <li><strong>Decision:</strong> Executed Promo Strategy.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. One-Click Execution Status */}
      <div className="track-section" style={{marginBottom: 0}}>
        <div className="track-icon-col">
          <div className="track-icon"><MousePointerClick size={20} /></div>
        </div>
        <div className="track-content">
          <h3 className="section-title">One-Click Execution Status</h3>
          <div className="status-grid">
            <div className="status-col">
              <div className="status-item">
                <div className="status-header">
                  <span>PRICING ENGINE DEPLOYMENT: 100% SUCCESSFUL</span>
                  <CheckCircle size={14} color="#22c55e" />
                </div>
                <div className="status-bar-bg">
                  <div className="status-bar-fill" style={{width: '100%', background: 'var(--success)'}}>
                    <div className="bar-segments">
                      {Array.from({length: 10}).map((_, i) => <div key={i} className="status-bar-segment"></div>)}
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="status-item">
                <div className="status-header">
                  <span>PROMO SYSTEM: 100% SUCCESSFUL</span>
                  <CheckCircle size={14} color="#22c55e" />
                </div>
                <div className="status-bar-bg">
                  <div className="status-bar-fill" style={{width: '100%', background: 'var(--success)'}}>
                    <div className="bar-segments">
                      {Array.from({length: 10}).map((_, i) => <div key={i} className="status-bar-segment"></div>)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="status-item">
                <div className="status-header">
                  <span>SUPPLIER: SYSTEM</span>
                  <CheckCircle size={14} color="#22c55e" />
                </div>
                <div className="status-bar-bg">
                  <div className="status-bar-fill" style={{width: '70%', background: '#335b7b'}}>
                    <div className="bar-segments">
                      {Array.from({length: 7}).map((_, i) => <div key={i} className="status-bar-segment"></div>)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="status-col">
              <div className="status-item">
                <div className="status-header">
                  <span>INVENTORY SYSTEM SYNC: 98% (IN PROGRESS)</span>
                  <CheckCircle size={14} color="#22c55e" />
                </div>
                <div className="status-bar-bg">
                  <div className="status-bar-fill" style={{width: '98%', background: 'var(--accent-primary)'}}>
                    <div className="bar-segments">
                      {Array.from({length: 15}).map((_, i) => <div key={i} className="status-bar-segment"></div>)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="status-item">
                <div className="status-header">
                  <span>INVENTORY SYSTEM SYNC: 98% (IN PROGRESS)</span>
                  <GearIcon size={14} color="var(--accent-primary)" />
                </div>
                <div className="status-bar-bg">
                  <div className="status-bar-fill" style={{width: '98%', background: 'var(--accent-primary)'}}>
                    <div className="bar-segments">
                      {Array.from({length: 15}).map((_, i) => <div key={i} className="status-bar-segment"></div>)}
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="status-item">
                <div className="status-header">
                  <span>SUPPLIER SYSTEM</span>
                  <CheckCircle size={14} color="#22c55e" />
                </div>
                <div className="status-bar-bg">
                  <div className="status-bar-fill" style={{width: '70%', background: '#335b7b'}}>
                    <div className="bar-segments">
                      {Array.from({length: 7}).map((_, i) => <div key={i} className="status-bar-segment"></div>)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .command-hub {
          padding: 10px 250px 10px 10px; /* Added 250px right padding to prevent tooltip clipping */
          display: flex;
          flex-direction: column;
          gap: 24px;
          overflow-x: visible; /* Ensure content can overflow horizontally */
        }


        .view-header { display: flex; justify-content: space-between; align-items: flex-end; }
        .view-header h1 { font-size: 1.5rem; font-weight: 800; color: var(--text-primary); text-transform: uppercase; letter-spacing: -0.5px; }
        .subtitle { font-size: 0.85rem; color: var(--text-secondary); margin-top: 4px; font-weight: 600; }

        .track-section {
          display: flex;
          position: relative;
        }

        .track-icon-col {
          width: 50px;
          display: flex;
          flex-direction: column;
          align-items: center;
          position: relative;
        }

        .track-icon {
          width: 36px;
          height: 36px;
          background: rgba(0, 132, 61, 0.1);
          color: var(--accent-primary);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2;
          border: 1px solid var(--accent-primary);
        }

        .track-line {
          position: absolute;
          top: 36px;
          bottom: -24px;
          width: 2px;
          background: var(--border-glass);
          z-index: 1;
        }

        .track-content {
          flex: 1;
          padding-left: 16px;
        }

        .section-title {
          font-size: 1.1rem;
          font-weight: 800;
          color: var(--text-primary);
          margin-bottom: 16px;
          margin-top: 4px;
        }

        /* AI Generates Strategy */
        .ai-cards {
          display: flex;
          gap: 16px;
        }

        .ai-card {
          padding: 16px;
          flex: 1;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .ai-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 24px rgba(0,0,0,0.06);
          border-color: var(--accent-primary);
        }

        .ai-card-title {
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 12px;
          line-height: 1.3;
        }

        .chart-container {
          margin: 12px 0;
        }

        .ai-confidence {
          font-size: 0.65rem;
          font-weight: 800;
          color: var(--text-secondary);
          margin-top: 12px;
          display: flex;
          justify-content: space-between;
        }

        /* Tooltip */
        .with-tooltip {
          position: relative;
          cursor: pointer;
        }

        .evidence-tooltip {
          position: absolute;
          top: 50%;
          left: 105%;
          transform: translateY(-50%) translateX(10px);
          background: white;
          border-radius: 8px;
          padding: 16px;
          width: 240px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
          border: 1px solid #cbd5e1;
          z-index: 999;
          opacity: 0;
          visibility: hidden;
          transition: all 0.2s ease-in-out;
        }

        .evidence-tooltip::before {
          content: '';
          position: absolute;
          top: 50%;
          left: -6px;
          transform: translateY(-50%) rotate(45deg);
          width: 12px;
          height: 12px;
          background: white;
          border-left: 1px solid #cbd5e1;
          border-bottom: 1px solid #cbd5e1;
        }

        .with-tooltip:hover .evidence-tooltip {
          opacity: 1;
          visibility: visible;
          transform: translateY(-50%) translateX(0);
        }

        .evidence-title {
          font-size: 11px;
          font-weight: 800;
          margin-bottom: 8px;
          color: #1e293b;
        }

        .evidence-charts {
          display: flex;
          gap: 8px;
          margin-bottom: 8px;
          height: 50px;
          align-items: center;
        }

        .pie-wrapper, .mini-line-wrapper {
          flex: 1;
          height: 100%;
        }

        .evidence-text {
          font-size: 10px;
          color: #475569;
          line-height: 1.4;
          font-weight: 500;
        }

        /* Human Review & Adjust */
        .review-panel {
          background: white;
          border-radius: 16px;
          padding: 24px;
          border: 1px solid var(--border-glass);
          display: flex;
          flex-direction: column;
          box-shadow: 0 4px 20px rgba(0,0,0,0.03);
        }

        .review-content {
          display: flex;
          gap: 32px;
        }

        .review-ai-side {
          width: 200px;
          background: #f8fafc;
          border-radius: 12px;
          padding: 16px;
          border: 1px solid #e2e8f0;
        }

        .review-adjust-side {
          flex: 1;
          position: relative;
        }

        .sliders-columns {
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .slider-col {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .slider-col-title {
          font-size: 12px;
          font-weight: 700;
          color: #0f172a;
          margin-bottom: 4px;
        }

        .vs-divider {
          font-weight: 800;
          color: #64748b;
          font-size: 14px;
          margin-top: 24px;
        }

        .slider-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .slider-header {
          display: flex;
          justify-content: space-between;
          font-size: 10px;
          font-weight: 800;
          color: #334155;
        }

        .slider-wrapper {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .slider-label {
          font-size: 10px;
          color: #64748b;
          font-weight: 600;
          width: 20px;
          text-align: center;
        }

        .slider-track {
          -webkit-appearance: none;
          flex: 1;
          height: 4px;
          background: #cbd5e1;
          border-radius: 2px;
          outline: none;
        }

        .slider-track::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: white;
          border: 2px solid #94a3b8;
          cursor: pointer;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }

        .slider-track.active-slider::-webkit-slider-thumb {
          border: 2px solid var(--accent-primary);
        }

        .slider-track.active-slider {
          background: linear-gradient(to right, var(--accent-primary) 60%, #cbd5e1 60%);
        }

        .review-footer {
          margin-top: 16px;
          font-size: 11px;
          font-weight: 600;
          color: #1e293b;
        }

        /* Adjust Tooltip */
        .with-adjust-tooltip {
          position: relative;
          cursor: pointer;
        }

        .adjust-tooltip {
          position: absolute;
          top: 50%;
          right: -230px;
          transform: translateY(-50%) translateX(-10px);
          background: white;
          border-radius: 8px;
          padding: 12px;
          width: 210px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
          border: 1px solid #cbd5e1;
          z-index: 999;
          opacity: 0;
          visibility: hidden;
          transition: all 0.2s ease-in-out;
        }

        .adjust-tooltip::before {
          content: '';
          position: absolute;
          top: 50%;
          left: -6px;
          transform: translateY(-50%) rotate(45deg);
          width: 12px;
          height: 12px;
          background: white;
          border-bottom: 1px solid #cbd5e1;
          border-left: 1px solid #cbd5e1;
        }

        .with-adjust-tooltip:hover .adjust-tooltip {
          opacity: 1;
          visibility: visible;
          transform: translateY(-50%) translateX(0);
        }

        .adjust-tooltip-title {
          font-size: 11px;
          font-weight: 700;
          color: #334155;
          margin-bottom: 8px;
          text-align: center;
        }

        .adjust-charts {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .x-axis-labels {
          display: flex;
          justify-content: space-between;
          font-size: 9px;
          color: var(--text-secondary);
          padding: 0 8px;
        }

        /* Collaborative Decision */
        .decision-wrapper {
          background: rgba(255,255,255,0.5);
          border-radius: 12px;
          padding: 16px;
          border: 1px solid rgba(255,255,255,0.8);
        }

        .decision-flow {
          display: flex;
          align-items: center;
          margin-bottom: 12px;
          position: relative;
        }

        .timeline-label {
          position: absolute;
          top: -20px;
          left: 0;
          font-size: 11px;
          color: #475569;
          font-weight: 600;
        }

        .timeline-line {
          height: 2px;
          flex: 1;
          background: var(--accent-primary);
          position: relative;
          opacity: 0.3;
        }

        .timeline-line:first-of-type, .timeline-line:nth-of-type(3) {
          opacity: 1;
        }

        .timeline-dot {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: var(--accent-primary);
          border: 2px solid white;
          box-shadow: 0 0 0 1px var(--accent-primary);
        }

        .decision-btn {
          background: rgba(0, 132, 61, 0.1);
          color: var(--accent-primary);
          border: 1px solid var(--accent-primary);
          padding: 6px 12px;
          border-radius: 4px;
          font-weight: 700;
          font-size: 11px;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .execute-btn {
          background: var(--accent-primary);
          color: white;
          border: none;
          padding: 6px 12px;
          border-radius: 4px;
          font-weight: 700;
          font-size: 11px;
          box-shadow: 0 4px 12px rgba(0, 132, 61, 0.2);
          cursor: pointer;
        }

        .decision-text-blocks {
          display: flex;
          justify-content: space-between;
          padding: 0 10px;
        }

        .text-block ul {
          margin: 0;
          padding-left: 16px;
          font-size: 10px;
          color: var(--text-secondary);
          line-height: 1.6;
        }

        .text-block strong {
          color: var(--text-primary);
        }

        /* Execution Status */
        .status-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }

        .status-col {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .status-item {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .status-header {
          display: flex;
          justify-content: space-between;
          font-size: 10px;
          font-weight: 800;
          color: #1e293b;
          text-transform: uppercase;
        }

        .status-bar-bg {
          height: 10px;
          background: #f1f5f9;
          border-radius: 5px;
          overflow: hidden;
        }

        .status-bar-fill {
          height: 100%;
          border-radius: 5px;
          transition: width 0.5s ease;
          background: var(--accent-primary);
        }

        .bar-segments {
          display: flex;
          height: 100%;
          width: 100%;
        }

        .status-bar-segment {
          flex: 1;
          border-right: 1px solid rgba(255,255,255,0.3);
        }
        .status-bar-segment:last-child {
          border-right: none;
        }
      `}</style>
    </div>
  );
};

export default CommandHub;
