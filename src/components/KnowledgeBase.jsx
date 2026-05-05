import React, { useState, useEffect } from 'react';
import { Database, Plus, Trash2, Edit3, Save, X, Shield, Info } from 'lucide-react';

const KnowledgeBase = ({ lang }) => {
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ dimension: '', rule: '' });
  const [showAdd, setShowAdd] = useState(false);
  const [newForm, setNewForm] = useState({ dimension: '', rule: '' });

  const t = {
    en: {
      title: "Strategic Knowledge Base",
      subtitle: "Manage RAG ground rules and strategic constraints for AI analysis.",
      add: "Add New Rule",
      dim: "Dimension / Scope",
      rule: "Strategic Rule / Constraint",
      save: "Save Changes",
      cancel: "Cancel",
      delete: "Delete",
      empty: "No strategic rules found. Add one to ground your AI.",
      toast_success: "Policy updated successfully.",
      toast_error: "Error updating policy."
    },
    zh: {
      title: "战略知识库",
      subtitle: "管理 RAG 基础规则与 AI 分析的战略约束。",
      add: "新增规则",
      dim: "维度 / 范围",
      rule: "战略规则 / 约束条件",
      save: "保存更改",
      cancel: "取消",
      delete: "删除",
      empty: "未找到战略规则。请添加规则以增强 AI 决策。",
      toast_success: "规则更新成功。",
      toast_error: "更新规则时出错。"
    }
  }[lang];

  useEffect(() => {
    fetchPolicies();
  }, []);

  const fetchPolicies = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/policies');
      if (res.ok) {
        const data = await res.json();
        setPolicies(data);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleAdd = async () => {
    try {
      const res = await fetch('http://localhost:8000/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newForm)
      });
      if (res.ok) {
        setShowAdd(false);
        setNewForm({ dimension: '', rule: '' });
        fetchPolicies();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdate = async (id) => {
    try {
      const res = await fetch(`http://localhost:8000/policies/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm)
      });
      if (res.ok) {
        setEditingId(null);
        fetchPolicies();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure?")) return;
    try {
      const res = await fetch(`http://localhost:8000/policies/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchPolicies();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const startEdit = (p) => {
    setEditingId(p.id);
    setEditForm({ dimension: p.dimension, rule: p.rule });
  };

  return (
    <div className="knowledge-base-container">
      <header className="view-header">
        <div className="header-info">
          <h1>{t.title}</h1>
          <p className="subtitle">{t.subtitle}</p>
        </div>
        <button className="add-btn" onClick={() => setShowAdd(true)}>
          <Plus size={18} /> {t.add}
        </button>
      </header>

      <div className="policy-grid">
        {showAdd && (
          <div className="policy-card glass-panel editing">
            <div className="card-header">
              <input 
                value={newForm.dimension} 
                onChange={e => setNewForm({...newForm, dimension: e.target.value})}
                placeholder={t.dim}
                className="edit-input dim-input"
              />
              <div className="card-actions">
                <button onClick={handleAdd} className="icon-btn save"><Save size={16}/></button>
                <button onClick={() => setShowAdd(false)} className="icon-btn cancel"><X size={16}/></button>
              </div>
            </div>
            <textarea 
              value={newForm.rule}
              onChange={e => setNewForm({...newForm, rule: e.target.value})}
              placeholder={t.rule}
              className="edit-textarea"
            />
          </div>
        )}

        {policies.map(p => (
          <div key={p.id} className={`policy-card glass-panel ${editingId === p.id ? 'editing' : ''}`}>
            {editingId === p.id ? (
              <>
                <div className="card-header">
                  <input 
                    value={editForm.dimension} 
                    onChange={e => setEditForm({...editForm, dimension: e.target.value})}
                    className="edit-input dim-input"
                  />
                  <div className="card-actions">
                    <button onClick={() => handleUpdate(p.id)} className="icon-btn save"><Save size={16}/></button>
                    <button onClick={() => setEditingId(null)} className="icon-btn cancel"><X size={16}/></button>
                  </div>
                </div>
                <textarea 
                  value={editForm.rule}
                  onChange={e => setEditForm({...editForm, rule: e.target.value})}
                  className="edit-textarea"
                />
              </>
            ) : (
              <>
                <div className="card-header">
                  <div className="dim-badge">
                    <Shield size={12} />
                    <span>{p.dimension}</span>
                  </div>
                  <div className="card-actions">
                    <button onClick={() => startEdit(p)} className="icon-btn"><Edit3 size={16}/></button>
                    <button onClick={() => handleDelete(p.id)} className="icon-btn delete"><Trash2 size={16}/></button>
                  </div>
                </div>
                <div className="rule-content">
                  {p.rule}
                </div>
                <div className="card-footer">
                  <Info size={12} />
                  <span>Updated: {new Date(p.updated_at).toLocaleDateString()}</span>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {policies.length === 0 && !loading && !showAdd && (
        <div className="empty-state">
          <Database size={48} opacity={0.2} />
          <p>{t.empty}</p>
        </div>
      )}

      <style>{`
        .knowledge-base-container {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .view-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .header-info h1 {
          font-size: 1.5rem;
          font-weight: 800;
          color: var(--text-primary);
        }

        .subtitle {
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .add-btn {
          background: var(--accent-primary);
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 12px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          transition: transform 0.2s;
        }

        .add-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 132, 61, 0.2);
        }

        .policy-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
          gap: 20px;
        }

        .policy-card {
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          transition: all 0.2s;
        }

        .policy-card:hover {
          border-color: var(--accent-primary);
          box-shadow: 0 8px 24px rgba(0,0,0,0.05);
        }

        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .dim-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          background: rgba(0, 132, 61, 0.05);
          color: var(--accent-primary);
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 0.7rem;
          font-weight: 800;
        }

        .card-actions {
          display: flex;
          gap: 8px;
        }

        .icon-btn {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 4px;
          border-radius: 6px;
          transition: all 0.2s;
        }

        .icon-btn:hover {
          background: #f1f5f9;
          color: var(--text-primary);
        }

        .icon-btn.delete:hover {
          background: #fef2f2;
          color: var(--danger);
        }

        .icon-btn.save:hover {
          background: #f0fdf4;
          color: var(--success);
        }

        .rule-content {
          font-size: 0.85rem;
          line-height: 1.6;
          color: var(--text-primary);
          flex: 1;
        }

        .card-footer {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.65rem;
          color: var(--text-secondary);
          border-top: 1px solid var(--border-glass);
          padding-top: 12px;
        }

        /* Editing State */
        .edit-input {
          width: 100%;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 6px 10px;
          font-size: 0.8rem;
          font-family: inherit;
        }

        .dim-input {
          font-weight: 800;
          color: var(--accent-primary);
        }

        .edit-textarea {
          width: 100%;
          min-height: 100px;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 10px;
          font-size: 0.85rem;
          font-family: inherit;
          resize: vertical;
        }

        .empty-state {
          grid-column: 1 / -1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          padding: 60px;
          color: var(--text-secondary);
        }
      `}</style>
    </div>
  );
};

export default KnowledgeBase;
