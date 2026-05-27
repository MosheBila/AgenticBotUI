import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

const CALORIE_GOAL = 2000;
const WATER_GOAL = 2500;
const SLEEP_GOAL = 8;
const EXERCISE_GOAL = 30;

function Dashboard({ date }) {
  const [summary, setSummary] = useState(null);
  const [exportLoading, setExportLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.getSummary(date).then(setSummary);
  }, [date]);

  const handleExport = async () => {
    setExportLoading(true);
    try {
      await api.exportToNotebookLM(date, 7);
    } finally {
      setExportLoading(false);
    }
  };

  if (!summary) return <div className="card">...טוען</div>;

  const caloriePercent = Math.min((summary.calories.total / CALORIE_GOAL) * 100, 100);
  const waterPercent = Math.min((summary.water.totalMl / WATER_GOAL) * 100, 100);
  const sleepPercent = Math.min((summary.sleep.totalHours / SLEEP_GOAL) * 100, 100);
  const exercisePercent = Math.min((summary.exercise.totalMinutes / EXERCISE_GOAL) * 100, 100);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h2 style={{ fontSize: 24, fontWeight: 700 }}>סיכום יומי</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-notebooklm" onClick={handleExport} disabled={exportLoading}>
            {exportLoading ? '⏳ מכין...' : '🎙️ ייצא ל-NotebookLM'}
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/chat')}>
            🤖 שאל AI
          </button>
        </div>
      </div>

      <div className="summary-grid">
        <div className="summary-card">
          <div className="summary-icon calories">🔥</div>
          <div className="summary-info">
            <h3>{summary.calories.total.toLocaleString()}</h3>
            <p>קלוריות מתוך {CALORIE_GOAL.toLocaleString()}</p>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${caloriePercent}%`, background: 'var(--calories-color)' }} />
            </div>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-icon water">💧</div>
          <div className="summary-info">
            <h3>{(summary.water.totalMl / 1000).toFixed(1)} ל'</h3>
            <p>שתייה מתוך {(WATER_GOAL / 1000).toFixed(1)} ליטר</p>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${waterPercent}%`, background: 'var(--water-color)' }} />
            </div>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-icon sleep">😴</div>
          <div className="summary-info">
            <h3>{summary.sleep.totalHours.toFixed(1)} שע'</h3>
            <p>שינה מתוך {SLEEP_GOAL} שעות</p>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${sleepPercent}%`, background: 'var(--sleep-color)' }} />
            </div>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-icon exercise">💪</div>
          <div className="summary-info">
            <h3>{summary.exercise.totalMinutes} דק'</h3>
            <p>פעילות גופנית מתוך {EXERCISE_GOAL} דקות</p>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${exercisePercent}%`, background: 'var(--exercise-color)' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Macro breakdown */}
      <div className="card">
        <div className="card-header">
          <h2>פירוט מאקרו</h2>
        </div>
        <div className="form-row" style={{ textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#ef4444' }}>{summary.calories.protein}g</div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>חלבון</div>
          </div>
          <div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#f59e0b' }}>{summary.calories.carbs}g</div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>פחמימות</div>
          </div>
          <div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#8b5cf6' }}>{summary.calories.fat}g</div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>שומן</div>
          </div>
        </div>
      </div>

      {/* Net calories */}
      <div className="card">
        <div className="card-header">
          <h2>מאזן קלורי</h2>
        </div>
        <div className="form-row" style={{ textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 600, color: 'var(--calories-color)' }}>
              {summary.calories.total}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>נצרכו</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 600 }}>-</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 600, color: 'var(--exercise-color)' }}>
              {summary.exercise.caloriesBurned}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>נשרפו</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 600 }}>=</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: summary.netCalories > CALORIE_GOAL ? 'var(--danger)' : 'var(--success)' }}>
              {summary.netCalories}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>נטו</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
