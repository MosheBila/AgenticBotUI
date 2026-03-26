import React, { useState, useEffect } from 'react';
import { api } from '../api';

const WATER_GOAL = 2500;

const quickAmounts = [
  { label: 'כוס מים', amount: 250, type: 'water' },
  { label: 'בקבוק קטן', amount: 500, type: 'water' },
  { label: 'בקבוק גדול', amount: 750, type: 'water' },
  { label: 'ליטר', amount: 1000, type: 'water' },
  { label: 'כוס קפה', amount: 200, type: 'coffee' },
  { label: 'כוס תה', amount: 200, type: 'tea' },
  { label: 'מיץ', amount: 330, type: 'juice' },
  { label: 'סודה', amount: 330, type: 'soda' },
];

const drinkTypeLabels = {
  water: 'מים',
  coffee: 'קפה',
  tea: 'תה',
  juice: 'מיץ',
  soda: 'סודה',
  other: 'אחר',
};

const drinkIcons = {
  water: '💧',
  coffee: '☕',
  tea: '🍵',
  juice: '🧃',
  soda: '🥤',
  other: '🥛',
};

function WaterPage({ date }) {
  const [entries, setEntries] = useState([]);
  const [amount, setAmount] = useState(250);
  const [type, setType] = useState('water');

  useEffect(() => {
    loadEntries();
  }, [date]);

  const loadEntries = async () => {
    const data = await api.getWater(date);
    setEntries(data);
  };

  const addEntry = async (customAmount, customType) => {
    await api.addWater({
      date,
      amount: customAmount || amount,
      type: customType || type,
    });
    loadEntries();
  };

  const deleteEntry = async (id) => {
    await api.deleteWater(id);
    loadEntries();
  };

  const totalMl = entries.reduce((sum, e) => sum + e.amount, 0);
  const percent = Math.min((totalMl / WATER_GOAL) * 100, 100);
  const glasses = Math.floor(totalMl / 250);

  return (
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>ניהול שתייה 💧</h2>

      {/* Progress card */}
      <div className="card" style={{ background: 'linear-gradient(135deg, #eff6ff, #fff)', borderRight: '4px solid var(--water-color)' }}>
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <div style={{ fontSize: 48, fontWeight: 700, color: 'var(--water-color)' }}>
            {(totalMl / 1000).toFixed(1)}
          </div>
          <div style={{ fontSize: 14, color: 'var(--text-light)' }}>
            ליטר מתוך {(WATER_GOAL / 1000).toFixed(1)} ליטר
          </div>
        </div>
        <div className="progress-bar" style={{ height: 16, borderRadius: 8 }}>
          <div
            className="progress-fill"
            style={{
              width: `${percent}%`,
              background: percent >= 100
                ? 'linear-gradient(90deg, var(--success), #34d399)'
                : 'linear-gradient(90deg, var(--water-color), #60a5fa)',
              borderRadius: 8,
            }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 13, color: 'var(--text-light)' }}>
          <span>{glasses} כוסות</span>
          <span>{Math.round(percent)}%</span>
        </div>
      </div>

      {/* Quick add */}
      <div className="card">
        <div className="card-header">
          <h2>הוספה מהירה</h2>
        </div>
        <div className="quick-add-grid">
          {quickAmounts.map((item, i) => (
            <button
              key={i}
              className="quick-add-btn"
              onClick={() => addEntry(item.amount, item.type)}
            >
              <div style={{ fontSize: 20, marginBottom: 4 }}>{drinkIcons[item.type]}</div>
              <div>{item.label}</div>
              <div style={{ fontSize: 11, color: 'var(--text-light)' }}>{item.amount} מ"ל</div>
            </button>
          ))}
        </div>
      </div>

      {/* Custom add */}
      <div className="card">
        <div className="card-header">
          <h2>הוספה מותאמת</h2>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>כמות (מ"ל)</label>
            <input
              type="number"
              className="form-control"
              min="50"
              step="50"
              value={amount}
              onChange={(e) => setAmount(parseInt(e.target.value) || 0)}
            />
          </div>
          <div className="form-group">
            <label>סוג משקה</label>
            <select className="form-control" value={type} onChange={(e) => setType(e.target.value)}>
              {Object.entries(drinkTypeLabels).map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => addEntry()}>
          הוסף שתייה
        </button>
      </div>

      {/* Entries list */}
      <div className="card">
        <div className="card-header">
          <h2>היסטוריית שתייה</h2>
        </div>
        {entries.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">💧</div>
            <p>עדיין לא הוזנה שתייה להיום</p>
          </div>
        ) : (
          <ul className="entry-list">
            {entries.map((entry) => (
              <li key={entry.id} className="entry-item">
                <div className="entry-info">
                  <span style={{ fontSize: 24 }}>{drinkIcons[entry.type] || '🥛'}</span>
                  <div className="entry-details">
                    <h4>{drinkTypeLabels[entry.type] || entry.type}</h4>
                    <p>{new Date(entry.createdAt).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
                <div className="entry-value">
                  <span style={{ color: 'var(--water-color)' }}>{entry.amount} מ"ל</span>
                  <button className="btn btn-danger btn-sm" onClick={() => deleteEntry(entry.id)}>✕</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default WaterPage;
