import React, { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import CaloriesPage from './pages/CaloriesPage';
import WaterPage from './pages/WaterPage';
import SleepPage from './pages/SleepPage';
import ExercisePage from './pages/ExercisePage';

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const navItems = [
    { path: '/', label: 'דשבורד', icon: '📊' },
    { path: '/calories', label: 'קלוריות', icon: '🔥' },
    { path: '/water', label: 'שתייה', icon: '💧' },
    { path: '/sleep', label: 'שינה', icon: '😴' },
    { path: '/exercise', label: 'פעילות גופנית', icon: '💪' },
  ];

  const changeDate = (days) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const formatDateHebrew = (dateStr) => {
    const d = new Date(dateStr);
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (dateStr === today) return 'היום';
    if (dateStr === yesterday) return 'אתמול';
    return d.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">+</div>
          <h1>HealthTrack</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <div className="date-selector">
          <button className="date-nav-btn" onClick={() => changeDate(-1)}>&#8594;</button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="form-control"
            style={{ width: 'auto' }}
          />
          <button className="date-nav-btn" onClick={() => changeDate(1)}>&#8592;</button>
          <span style={{ fontWeight: 500, fontSize: 15 }}>{formatDateHebrew(selectedDate)}</span>
        </div>

        <Routes>
          <Route path="/" element={<Dashboard date={selectedDate} />} />
          <Route path="/calories" element={<CaloriesPage date={selectedDate} />} />
          <Route path="/water" element={<WaterPage date={selectedDate} />} />
          <Route path="/sleep" element={<SleepPage date={selectedDate} />} />
          <Route path="/exercise" element={<ExercisePage date={selectedDate} />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
