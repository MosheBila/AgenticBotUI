import React, { useState, useEffect } from 'react';
import { api } from '../api';

const EXERCISE_GOAL = 30;

const exerciseTypes = [
  { value: 'running', label: 'ריצה', icon: '🏃', calPerMin: 10 },
  { value: 'walking', label: 'הליכה', icon: '🚶', calPerMin: 5 },
  { value: 'cycling', label: 'רכיבה', icon: '🚴', calPerMin: 8 },
  { value: 'swimming', label: 'שחייה', icon: '🏊', calPerMin: 9 },
  { value: 'gym', label: 'חדר כושר', icon: '🏋️', calPerMin: 7 },
  { value: 'yoga', label: 'יוגה', icon: '🧘', calPerMin: 4 },
  { value: 'football', label: 'כדורגל', icon: '⚽', calPerMin: 9 },
  { value: 'basketball', label: 'כדורסל', icon: '🏀', calPerMin: 8 },
  { value: 'tennis', label: 'טניס', icon: '🎾', calPerMin: 8 },
  { value: 'dance', label: 'ריקוד', icon: '💃', calPerMin: 6 },
  { value: 'hiking', label: 'טיול הרים', icon: '🥾', calPerMin: 7 },
  { value: 'other', label: 'אחר', icon: '🏅', calPerMin: 5 },
];

const intensityLabels = {
  low: 'קלה',
  medium: 'בינונית',
  high: 'אינטנסיבית',
};

const intensityMultipliers = {
  low: 0.7,
  medium: 1.0,
  high: 1.4,
};

function ExercisePage({ date }) {
  const [entries, setEntries] = useState([]);
  const [exerciseType, setExerciseType] = useState('running');
  const [duration, setDuration] = useState(30);
  const [intensity, setIntensity] = useState('medium');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    loadEntries();
  }, [date]);

  const loadEntries = async () => {
    const data = await api.getExercise(date);
    setEntries(data);
  };

  const getCaloriesBurned = () => {
    const exercise = exerciseTypes.find((e) => e.value === exerciseType);
    if (!exercise) return 0;
    return Math.round(exercise.calPerMin * duration * intensityMultipliers[intensity]);
  };

  const addEntry = async () => {
    if (duration <= 0) return;
    const exercise = exerciseTypes.find((e) => e.value === exerciseType);
    await api.addExercise({
      date,
      type: exerciseType,
      duration,
      caloriesBurned: getCaloriesBurned(),
      intensity,
      notes,
    });
    setNotes('');
    setDuration(30);
    loadEntries();
  };

  const deleteEntry = async (id) => {
    await api.deleteExercise(id);
    loadEntries();
  };

  const totalMinutes = entries.reduce((sum, e) => sum + e.duration, 0);
  const totalBurned = entries.reduce((sum, e) => sum + e.caloriesBurned, 0);
  const percent = Math.min((totalMinutes / EXERCISE_GOAL) * 100, 100);

  return (
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>פעילות גופנית 💪</h2>

      {/* Summary card */}
      <div className="card" style={{ background: 'linear-gradient(135deg, #ecfdf5, #fff)', borderRight: '4px solid var(--exercise-color)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: 40, fontWeight: 700, color: 'var(--exercise-color)' }}>
              {totalMinutes}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>דקות פעילות</div>
          </div>
          <div>
            <div style={{ fontSize: 40, fontWeight: 700, color: 'var(--calories-color)' }}>
              {totalBurned.toLocaleString()}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>קלוריות נשרפו</div>
          </div>
        </div>
        <div className="progress-bar" style={{ height: 12, borderRadius: 6, marginTop: 16 }}>
          <div
            className="progress-fill"
            style={{
              width: `${percent}%`,
              background: 'linear-gradient(90deg, var(--exercise-color), #34d399)',
              borderRadius: 6,
            }}
          />
        </div>
        <div style={{ textAlign: 'center', marginTop: 8, fontSize: 13, color: 'var(--text-light)' }}>
          {totalMinutes} מתוך {EXERCISE_GOAL} דקות
        </div>
      </div>

      {/* Quick select exercise type */}
      <div className="card">
        <div className="card-header">
          <h2>הוסף פעילות</h2>
        </div>

        <div className="form-group">
          <label>סוג פעילות</label>
          <div className="quick-add-grid">
            {exerciseTypes.map((ex) => (
              <button
                key={ex.value}
                className="quick-add-btn"
                style={{
                  borderColor: exerciseType === ex.value ? 'var(--exercise-color)' : undefined,
                  background: exerciseType === ex.value ? '#ecfdf5' : undefined,
                }}
                onClick={() => setExerciseType(ex.value)}
              >
                <div style={{ fontSize: 24, marginBottom: 4 }}>{ex.icon}</div>
                <div>{ex.label}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>משך (דקות)</label>
            <input
              type="number"
              className="form-control"
              min="1"
              value={duration}
              onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
            />
          </div>
          <div className="form-group">
            <label>עצימות</label>
            <select className="form-control" value={intensity} onChange={(e) => setIntensity(e.target.value)}>
              <option value="low">קלה</option>
              <option value="medium">בינונית</option>
              <option value="high">אינטנסיבית</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>הערות (אופציונלי)</label>
          <input
            type="text"
            className="form-control"
            placeholder="למשל: אימון רגליים, ריצה בפארק..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div style={{ marginBottom: 16, fontSize: 15, fontWeight: 500 }}>
          קלוריות משוערות: <span style={{ color: 'var(--exercise-color)', fontWeight: 700 }}>
            {getCaloriesBurned()} קק"ל
          </span>
        </div>

        <button className="btn btn-primary" onClick={addEntry}>
          הוסף פעילות
        </button>
      </div>

      {/* Entries list */}
      <div className="card">
        <div className="card-header">
          <h2>פעילויות היום</h2>
        </div>
        {entries.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🏃</div>
            <p>עדיין לא הוזנו פעילויות להיום</p>
          </div>
        ) : (
          <ul className="entry-list">
            {entries.map((entry) => {
              const exType = exerciseTypes.find((e) => e.value === entry.type);
              return (
                <li key={entry.id} className="entry-item">
                  <div className="entry-info">
                    <span style={{ fontSize: 24 }}>{exType?.icon || '🏅'}</span>
                    <div className="entry-details">
                      <h4>{exType?.label || entry.type}</h4>
                      <p>
                        {entry.duration} דקות |{' '}
                        <span className={`intensity-badge ${entry.intensity}`}>
                          {intensityLabels[entry.intensity]}
                        </span>
                        {entry.notes && ` | ${entry.notes}`}
                      </p>
                    </div>
                  </div>
                  <div className="entry-value">
                    <span style={{ color: 'var(--exercise-color)' }}>{entry.caloriesBurned} קק"ל</span>
                    <button className="btn btn-danger btn-sm" onClick={() => deleteEntry(entry.id)}>✕</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export default ExercisePage;
