import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Users, Target, UserPlus } from 'lucide-react';

const SegmentationModel = ({ lang, stats }) => {
  const t = {
    en: {
      title: "CONSUMER SEGMENTATION MODEL",
      badge: "AI-DERIVED",
      loyal: "Loyalists",
      discount: "Discount Seekers",
      occasional: "Occasional",
      new: "New Adopters",
      loyal_desc: "Key growth engine for CP brand items.",
      eff: "TARGETING EFFICIENCY",
      eff_desc: "+12% conversion in Metro segment."
    },
    zh: {
      title: "消费者人群细分模型",
      badge: "AI 深度派生",
      loyal: "正大忠实粉",
      discount: "价格敏感型",
      occasional: "随机购买型",
      new: "新晋尝鲜型",
      loyal_desc: "正大品牌商品增长的核心驱动力。",
      eff: "精准投放效率",
      eff_desc: "麦德龙细分市场转化率提升12%。"
    }
  }[lang || 'en'];

  // Dynamically adjust segmentation based on current market share and sentiment
  const baseLoyal = 45;
  const marketShareMod = (stats?.marketShare || 18.5) - 18.5; // + or - based on share
  const sentimentMod = (stats?.sentiment || 92) - 92; // + or - based on sentiment

  const dynLoyal = Math.max(10, Math.min(80, Math.round(baseLoyal + marketShareMod * 2 + sentimentMod * 0.5)));
  const dynNew = Math.max(5, Math.min(50, Math.round(10 + marketShareMod)));
  const remaining = 100 - dynLoyal - dynNew;
  const dynDiscount = Math.max(10, Math.round(remaining * 0.6));
  const dynOccasional = 100 - dynLoyal - dynNew - dynDiscount;

  const data = [
    { name: t.loyal, value: dynLoyal, color: '#00843d' },
    { name: t.discount, value: dynDiscount, color: '#ffb81c' },
    { name: t.occasional, value: dynOccasional, color: '#64748b' },
    { name: t.new, value: dynNew, color: '#10b981' }
  ];

  return (
    <section className="segmentation-container glass-panel">
      <div className="card-header">
        <h3>{t.title}</h3>
        <span className="badge">{t.badge}</span>
      </div>
      
      <div className="segmentation-content">
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={data} layout="vertical">
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 10}} />
              <Tooltip 
                cursor={{fill: 'transparent'}}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {data.map((entry, index) => (
                  <cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="segment-insights">
          <div className="insight-item">
            <Users size={16} />
            <div>
              <strong>{t.loyal.toUpperCase()} (45%)</strong>
              <p>{t.loyal_desc}</p>
            </div>
          </div>
          <div className="insight-item">
            <Target size={16} />
            <div>
              <strong>{t.eff}</strong>
              <p>{t.eff_desc}</p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .segmentation-container {
          padding: 20px;
        }

        .card-header h3 {
          font-size: 0.8rem;
          color: var(--text-primary);
          letter-spacing: 1px;
        }

        .badge {
          font-size: 0.6rem;
          background: #e2e8f0;
          padding: 2px 8px;
          border-radius: 4px;
          color: var(--text-secondary);
        }

        .segmentation-content {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 20px;
          margin-top: 15px;
        }

        .insight-item {
          display: flex;
          gap: 12px;
          margin-bottom: 12px;
        }

        .insight-item strong { font-size: 0.75rem; display: block; color: var(--accent-primary); }
        .insight-item p { font-size: 0.7rem; color: var(--text-secondary); }

        @media (max-width: 900px) {
          .segmentation-content { grid-template-columns: 1fr; }
        }
      `}</style>
    </section>
  );
};

export default SegmentationModel;
