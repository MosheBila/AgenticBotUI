import React, { useState, useEffect } from 'react';
import { api } from '../api';

const SLEEP_GOAL = 8;

function SleepPage({ date }) {
  const [entries, setEntries] = useState([]);
  const [bedTime, setBedTime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [quality, setQuality] = useState(3);

  useEffect(() => {
    loadEntries();
  }, [date]);

  const loadEntries = async () => {
    const data = await api.getSleep(date);
    setEntries(data);
  };

  const calcDuration = (bed, wake) => {
    const [bH, bM] = bed.split(':').map(Number);
    const [wH, wM] = wake.split(':').map(Number);
    let bedMinutes = bH * 60 + bM;
    let wakeMinutes = wH * 60 + wM;
    if (wakeMinutes <= bedMinutes) wakeMinutes += 24 * 60;
    return (wakeMinutes - bedMinutes) / 60;
  };

  const addEntry = async () => {
    const duration = calcDuration(bedTime, wakeTime);
    await api.addSleep({
      date,
      bedTime,
      wakeTime,
      duration,
      quality,
    });
    loadEntries();
  };

  const deleteEntry = async (id) => {
    await api.deleteSleep(id);
    loadEntries();
  };

  const totalHours = entries.reduce((sum, e) => sum + e.duration, 0);
  const avgQuality = entries.length > 0
    ? entries.reduce((sum, e) => sum + e.quality, 0) / entries.length
    : 0;
  const percent = Math.min((totalHours / SLEEP_GOAL) * 100, 100);

  const qualityLabels = ['', 'גרועה מאוד', 'גרועה', 'בינונית', 'טובה', 'מצוינת'];
  const qualityColors = ['', '#ef4444', '#f59e0b', '#eab308', '#22c55e', '#10b981'];

  return (
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>ניהול שינה 😴</h2>

      {/* Summary card */}
      <div className="card" style={{ background: 'linear-gradient(135deg, #f5f3ff, #fff)', borderRight: '4px solid var(--sleep-color)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: 40, fontWeight: 700, color: 'var(--sleep-color)' }}>
              {totalHours.toFixed(1)}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>שעות שינה</div>
          </div>
          <div>
            <div style={{ fontSize: 40, fontWeight: 700, color: qualityColors[Math.round(avgQuality)] }}>
              {avgQuality > 0 ? avgQuality.toFixed(1) : '-'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>איכות ממוצעת</div>
          </div>
        </div>
        <div className="progress-bar" style={{ height: 12, borderRadius: 6, marginTop: 16 }}>
          <div
            className="progress-fill"
            style={{
              width: `${percent}%`,
              background: 'linear-gradient(90deg, var(--sleep-color), #a78bfa)',
              borderRadius: 6,
            }}
          />
        </div>
        <div style={{ textAlign: 'center', marginTop: 8, fontSize: 13, color: 'var(--text-light)' }}>
          {totalHours.toFixed(1)} מתוך {SLEEP_GOAL} שעות
        </div>
      </div>

      {/* Add sleep form */}
      <div className="card">
        <div className="card-header">
          <h2>הוסף שינה</h2>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>שעת שינה</label>
            <input
              type="time"
              className="form-control"
              value={bedTime}
              onChange={(e) => setBedTime(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>שעת קימה</label>
            <input
              type="time"
              className="form-control"
              value={wakeTime}
              onChange={(e) => setWakeTime(e.target.value)}
            />
          </div>
        </div>

        <div style={{ marginBottom: 16, fontSize: 15, color: 'var(--sleep-color)', fontWeight: 500 }}>
          משך שינה: {calcDuration(bedTime, wakeTime).toFixed(1)} שעות
        </div>

        <div className="form-group">
          <label>איכות שינה</label>
          <div className="quality-stars">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                className="star"
                onClick={() => setQuality(star)}
                style={{ color: star <= quality ? '#fbbf24' : '#e2e8f0' }}
              >
                ★
              </button>
            ))}
            <span style={{ marginRight: 12, fontSize: 14, color: 'var(--text-light)' }}>
              {qualityLabels[quality]}
            </span>
          </div>
        </div>

        <button className="btn btn-primary" onClick={addEntry}>
          הוסף שינה
        </button>
      </div>

      {/* Entries list */}
      <div className="card">
        <div className="card-header">
          <h2>היסטוריית שינה</h2>
        </div>
        {entries.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🛏️</div>
            <p>עדיין לא הוזנה שינה להיום</p>
          </div>
        ) : (
          <ul className="entry-list">
            {entries.map((entry) => (
              <li key={entry.id} className="entry-item">
                <div className="entry-info">
                  <span style={{ fontSize: 24 }}>🌙</span>
                  <div className="entry-details">
                    <h4>{entry.bedTime} - {entry.wakeTime}</h4>
                    <p>
                      איכות: {'★'.repeat(entry.quality)}{'☆'.repeat(5 - entry.quality)}
                      {' '}{qualityLabels[entry.quality]}
                    </p>
                  </div>
                </div>
                <div className="entry-value">
                  <span style={{ color: 'var(--sleep-color)' }}>{entry.duration.toFixed(1)} שע'</span>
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

export default SleepPage;
