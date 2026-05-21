import React, { useState, useEffect } from 'react';
import { FileText, X, CheckCircle, Clock } from 'lucide-react';

const StrategyReview = ({ lang, onClose }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const t = {
    en: {
      title: "STRATEGY REVIEW & ATTRIBUTION",
      close: "Close",
      loading: "Loading audit logs...",
      status: "Status",
      action: "Action Taken",
      share: "Share Impact",
      revenue: "Rev Impact",
      empty: "No automated strategies executed yet."
    },
    zh: {
      title: "策略复盘与归因",
      close: "关闭",
      loading: "加载审计日志中...",
      status: "状态",
      action: "执行动作",
      share: "份额影响",
      revenue: "营收影响",
      empty: "暂无自动执行的策略。"
    }
  }[lang || 'en'];

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const response = await fetch('http://localhost:8000/strategy_review');
        const data = await response.json();
        setLogs(data);
      } catch (e) {
        console.error("Failed to fetch logs", e);
      }
      setLoading(false);
    };
    fetchLogs();

    const sseStrategyReview = new EventSource('http://localhost:8000/stream_strategy_review');
    sseStrategyReview.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        setLogs(data);
      } catch (err) {
        console.error("SSE strategy review parse error", err);
      }
    };

    return () => {
      sseStrategyReview.close();
    };
  }, []);

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel">
        <div className="modal-header">
          <div className="title-with-icon">
            <FileText size={18} color="var(--accent-primary)" />
            <h3>{t.title}</h3>
          </div>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          {loading ? (
            <div className="loading-state">{t.loading}</div>
          ) : logs.length === 0 ? (
            <div className="empty-state">{t.empty}</div>
          ) : (
            <div className="log-list">
              {logs.map(log => (
                <div key={log.id} className="log-card">
                  <div className="log-header">
                    <span className="timestamp">{log.timestamp}</span>
                    <span className={`status-badge ${log.attribution.status === 'Success' ? 'success' : 'pending'}`}>
                      {log.attribution.status === 'Success' ? <CheckCircle size={12}/> : <Clock size={12}/>}
                      {log.attribution.status}
                    </span>
                  </div>
                  <div className="log-content">
                    <strong>{log.model}</strong>
                    <p>{log.content}</p>
                    <div className="impact-grid">
                      <div className="impact-item">
                        <span>{t.share}</span>
                        <strong className={log.attribution.market_share_impact.startsWith('+') ? 'pos' : ''}>{log.attribution.market_share_impact}</strong>
                      </div>
                      <div className="impact-item">
                        <span>{t.revenue}</span>
                        <strong className={log.attribution.revenue_impact.startsWith('+') ? 'pos' : ''}>{log.attribution.revenue_impact}</strong>
                      </div>
                    </div>
                    {log.attribution.rag_update && (
                      <div className="rag-update-msg">
                        {log.attribution.rag_update}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }
        .modal-content {
          width: 600px;
          max-height: 80vh;
          background: white;
          border-radius: 16px;
          display: flex;
          flex-direction: column;
        }
        .modal-header {
          padding: 20px;
          border-bottom: 1px solid var(--border-glass);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .icon-btn { background: none; border: none; cursor: pointer; color: var(--text-secondary); }
        .modal-body {
          padding: 20px;
          overflow-y: auto;
        }
        .log-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .log-card {
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 16px;
          background: #f8fafc;
        }
        .log-header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
          font-size: 0.7rem;
        }
        .timestamp { color: var(--text-secondary); }
        .status-badge {
          display: flex; align-items: center; gap: 4px;
          padding: 2px 8px; border-radius: 12px; font-weight: bold;
        }
        .status-badge.success { background: rgba(0, 132, 61, 0.1); color: var(--accent-primary); }
        .log-content strong { font-size: 0.8rem; color: var(--text-primary); }
        .log-content p { font-size: 0.75rem; color: var(--text-secondary); margin: 6px 0; }
        .impact-grid {
          display: flex; gap: 16px; margin-top: 12px;
          background: white; padding: 10px; border-radius: 8px;
        }
        .impact-item { display: flex; flex-direction: column; }
        .impact-item span { font-size: 0.6rem; color: var(--text-secondary); }
        .impact-item strong { font-size: 0.8rem; }
        .impact-item strong.pos { color: var(--success); }
        .rag-update-msg {
          margin-top: 10px;
          padding: 8px;
          background: rgba(0, 132, 61, 0.1);
          color: var(--accent-primary);
          border-radius: 6px;
          font-size: 0.65rem;
          font-weight: 700;
        }
        .loading-state, .empty-state { text-align: center; color: var(--text-secondary); padding: 40px; font-size: 0.85rem; }
      `}</style>
    </div>
  );
};

export default StrategyReview;
