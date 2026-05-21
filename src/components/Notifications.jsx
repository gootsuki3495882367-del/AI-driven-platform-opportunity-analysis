import React, { useState, useEffect } from 'react';
import { Bell, ShieldCheck, AlertTriangle, Zap, CheckCircle2 } from 'lucide-react';

const Notifications = ({ lang }) => {
  const [logs, setLogs] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const t = {
    en: {
      title: "System Activities",
      empty: "No recent activities.",
      view_all: "View Full Audit"
    },
    zh: {
      title: "系统活动",
      empty: "暂无近期活动。",
      view_all: "查看完整审计"
    }
  }[lang];

  const formatContent = (content) => {
    if (lang === 'en') return content;
    
    // Translation patterns for system logs
    let formatted = content;
    formatted = formatted.replace(/Execution for (.*) on (.*)/, '对 $2 执行操作: $1');
    formatted = formatted.replace(/Auto-pilot executed matching competitor price: (.*)/, '自动驾驶已执行，匹配竞品价格: $1');
    formatted = formatted.replace(/Audit log for (.*)/, '$1 的审计日志');
    
    // Fallback for technical strings
    if (formatted === content) {
      if (content.includes("Execution for")) return content.replace("Execution for", "执行操作");
    }
    
    return formatted;
  };

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await fetch('http://localhost:8000/strategy_review');
        if (res.ok) {
          const data = await res.json();
          setLogs(data.slice(0, 5)); // Just top 5
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchLogs();

    const sseStrategyReview = new EventSource('http://localhost:8000/stream_strategy_review');
    sseStrategyReview.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        setLogs(data.slice(0, 5));
      } catch (err) {
        console.error("SSE strategy review parse error", err);
      }
    };

    return () => {
      sseStrategyReview.close();
    };
  }, []);

  return (
    <div className="notifications-dropdown-container">
      <button className={`nav-icon-btn ${logs.length > 0 ? 'has-unread' : ''}`} onClick={() => setIsOpen(!isOpen)}>
        <Bell size={20} />
      </button>

      {isOpen && (
        <div className="notifications-dropdown glass-panel">
          <div className="dropdown-header">
            <h3>{t.title}</h3>
            {logs.length > 0 && <span className="count">{logs.length}</span>}
          </div>
          <div className="dropdown-body">
            {logs.length === 0 ? (
              <div className="empty-notif">{t.empty}</div>
            ) : (
              logs.map(log => (
                <div key={log.id} className="notif-item">
                  <div className={`notif-icon ${log.attribution.status === 'Success' ? 'success' : 'warning'}`}>
                    {log.attribution.status === 'Success' ? <ShieldCheck size={14} /> : <Zap size={14} />}
                  </div>
                  <div className="notif-content">
                    <p className="notif-text">{formatContent(log.content).substring(0, 50)}...</p>
                    <span className="notif-time">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <style>{`
        .notifications-dropdown-container {
          position: relative;
        }

        .nav-icon-btn {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 8px;
          border-radius: 50%;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .nav-icon-btn:hover {
          background: #f1f5f9;
          color: var(--accent-primary);
        }

        .nav-icon-btn.has-unread::after {
          content: '';
          position: absolute;
          top: 8px;
          right: 8px;
          width: 8px;
          height: 8px;
          background: var(--danger);
          border-radius: 50%;
          border: 2px solid white;
        }

        .notifications-dropdown {
          position: absolute;
          top: calc(100% + 12px);
          right: 0;
          width: 320px;
          z-index: 1000;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          animation: slideDown 0.2s ease-out;
        }

        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .dropdown-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: 12px;
          border-bottom: 1px solid var(--border-glass);
        }

        .dropdown-header h3 {
          font-size: 0.85rem;
          font-weight: 800;
          color: var(--text-primary);
        }

        .dropdown-header .count {
          background: var(--accent-primary);
          color: white;
          font-size: 0.65rem;
          padding: 2px 6px;
          border-radius: 4px;
        }

        .dropdown-body {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .notif-item {
          display: flex;
          gap: 12px;
          padding: 8px;
          border-radius: 8px;
          transition: background 0.2s;
        }

        .notif-item:hover {
          background: #f8fafc;
        }

        .notif-icon {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .notif-icon.success { background: rgba(0, 132, 61, 0.1); color: var(--accent-primary); }
        .notif-icon.warning { background: rgba(245, 158, 11, 0.1); color: #d97706; }

        .notif-content {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .notif-text {
          font-size: 0.75rem;
          color: var(--text-primary);
          line-height: 1.3;
        }

        .notif-time {
          font-size: 0.6rem;
          color: var(--text-secondary);
        }

        .empty-notif {
          padding: 20px;
          text-align: center;
          color: var(--text-secondary);
          font-size: 0.75rem;
        }
      `}</style>
    </div>
  );
};

export default Notifications;
