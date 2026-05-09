import React, { useState } from 'react';
import { Upload, Search, Database, CheckCircle, AlertCircle, FileText, Globe } from 'lucide-react';

const PlatformFeed = ({ lang, alerts, onRefresh }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);

  const t = {
    en: {
      title: "PLATFORM DATA FEED",
      upload: "Upload Market Data",
      upload_desc: "Drag & drop JSON, CSV or Excel files",
      search: "Trigger Web Intelligence",
      search_desc: "Autonomous collection of real-time public data",
      logs: "Ingestion Logs",
      type: "TYPE",
      platform: "PLATFORM",
      status: "STATUS",
      success: "Upload Successful",
      searching: "AI Agent is scouring public networks..."
    },
    zh: {
      title: "平台数据馈送",
      upload: "上传市场数据",
      upload_desc: "拖放 JSON, CSV 或 Excel 文件",
      search: "触发全网情报搜集",
      search_desc: "自动爬取实时公开市场数据",
      logs: "馈送日志",
      type: "类型",
      platform: "平台",
      status: "状态",
      success: "上传成功",
      searching: "AI 智能体正在搜集公开网络情报..."
    }
  }[lang || 'en'];

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('http://localhost:8000/upload', {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        setUploadStatus('SUCCESS');
        if (onRefresh) onRefresh();
      } else {
        setUploadStatus('ERROR');
      }
    } catch (e) {
      setUploadStatus('ERROR');
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadStatus(null), 3000);
    }
  };

  const handleWebSearch = async () => {
    setIsSearching(true);
    try {
      await fetch('http://localhost:8000/trigger_search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keywords: ["CP Chicken", "Egg Prices", "Freshippo Discount"],
          platforms: ["Freshippo", "Aldi", "Metro"]
        })
      });
      // onRefresh is removed because it's now streamed
    } catch (e) {
      console.error(e);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="feed-container">
      <header className="view-header">
        <div className="header-info">
          <h1>{t.title}</h1>
          <p className="subtitle">{t.search_desc}</p>
        </div>
        <div className="header-stats">
          <div className="stat-pill">
            <Database size={14} />
            <span>{alerts.length} Total Records</span>
          </div>
        </div>
      </header>

      <div className="feed-controls">
        <label className={`control-card upload-card ${isUploading ? 'loading' : ''}`}>
          <input type="file" onChange={handleFileUpload} style={{ display: 'none' }} accept=".json,.csv,.xlsx,.xls" />
          <div className="icon-box"><Upload size={24} /></div>
          <div className="text-box">
            <h3>{t.upload}</h3>
            <p>{t.upload_desc}</p>
          </div>
          {uploadStatus === 'SUCCESS' && <CheckCircle className="status-icon success" />}
          {uploadStatus === 'ERROR' && <AlertCircle className="status-icon error" />}
        </label>

        <button className={`control-card search-card ${isSearching ? 'loading' : ''}`} onClick={handleWebSearch}>
          <div className="icon-box"><Globe size={24} /></div>
          <div className="text-box">
            <h3>{t.search}</h3>
            <p>{isSearching ? t.searching : t.search_desc}</p>
          </div>
          {isSearching && <div className="spinner"></div>}
        </button>
      </div>

      <section className="logs-section glass-panel">
        <header>
          <div className="title-row">
            <FileText size={18} />
            <h2>{t.logs}</h2>
          </div>
        </header>
        <div className="logs-table-wrapper">
          <table className="logs-table">
            <thead>
              <tr>
                <th>TIMESTAMP</th>
                <th>{t.type}</th>
                <th>{t.platform}</th>
                <th>MESSAGE</th>
                <th>{t.status}</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((alert, idx) => (
                <tr key={idx} className="log-row">
                  <td className="time">{alert.timestamp}</td>
                  <td><span className={`type-tag ${alert.type.replace(/\s+/g, '-').toLowerCase()}`}>{alert.type}</span></td>
                  <td className="platform">{alert.platform}</td>
                  <td className="msg">{alert.message}</td>
                  <td><span className="status-tag">INGESTED</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <style>{`
        .feed-container { display: flex; flex-direction: column; gap: 24px; padding: 10px; }
        .view-header { display: flex; justify-content: space-between; align-items: flex-end; }
        .view-header h1 { font-size: 1.5rem; font-weight: 800; color: var(--text-primary); letter-spacing: -0.5px; }
        .subtitle { font-size: 0.85rem; color: var(--text-secondary); margin-top: 4px; }
        
        .header-stats { display: flex; gap: 12px; }
        .stat-pill { background: white; padding: 6px 12px; border-radius: 20px; display: flex; align-items: center; gap: 8px; font-size: 0.75rem; font-weight: 700; color: var(--accent-primary); border: 1px solid var(--border-glass); }

        .feed-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .control-card { 
          background: white; border-radius: 16px; padding: 24px; border: 1px solid var(--border-glass);
          display: flex; align-items: center; gap: 20px; cursor: pointer; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
        }
        .control-card:hover { transform: translateY(-4px); box-shadow: 0 12px 24px rgba(0,0,0,0.06); border-color: var(--accent-primary); }
        .icon-box { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; background: rgba(0, 132, 61, 0.05); color: var(--accent-primary); }
        .upload-card .icon-box { background: rgba(0, 132, 61, 0.05); color: var(--accent-primary); }
        .search-card .icon-box { background: rgba(16, 185, 129, 0.05); color: #10b981; }
        .text-box h3 { font-size: 1rem; font-weight: 700; margin-bottom: 4px; }
        .text-box p { font-size: 0.75rem; color: var(--text-secondary); }

        .status-icon { position: absolute; right: 20px; top: 20px; font-size: 20px; }
        .status-icon.success { color: var(--accent-primary); }
        .status-icon.error { color: var(--danger); }

        .logs-section { padding: 0; overflow: hidden; }
        .logs-section header { padding: 20px; border-bottom: 1px solid var(--border-glass); }
        .title-row { display: flex; align-items: center; gap: 10px; color: var(--text-primary); font-weight: 700; }
        .title-row h2 { font-size: 0.9rem; }

        .logs-table-wrapper { width: 100%; overflow-x: auto; max-height: 400px; }
        .logs-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
        .logs-table th { text-align: left; padding: 12px 20px; color: var(--text-secondary); font-weight: 700; font-size: 0.65rem; border-bottom: 1px solid var(--border-glass); background: #f8fafc; }
        .log-row { border-bottom: 1px solid #f1f5f9; transition: background 0.2s; }
        .log-row:hover { background: #f8fafc; }
        .log-row td { padding: 14px 20px; }
        
        .time { color: var(--text-secondary); font-family: monospace; }
        .type-tag { font-size: 0.65rem; font-weight: 800; padding: 4px 8px; border-radius: 4px; text-transform: uppercase; }
        .type-tag.manual-upload { background: #fef3c7; color: #d97706; }
        .type-tag.web-intelligence { background: #d1fae5; color: #059669; }
        .type-tag.pricing-deviation { background: #fee2e2; color: #dc2626; }
        
        .platform { font-weight: 700; color: var(--text-primary); }
        .msg { color: var(--text-secondary); }
        .status-tag { font-size: 0.6rem; font-weight: 800; color: var(--accent-primary); background: rgba(0, 132, 61, 0.05); padding: 2px 6px; border-radius: 4px; }

        .spinner {
          width: 20px; height: 20px; border: 2px solid rgba(16, 185, 129, 0.1); border-top: 2px solid #10b981; border-radius: 50%;
          animation: spin 1s linear infinite; position: absolute; right: 20px; top: 20px;
        }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default PlatformFeed;
