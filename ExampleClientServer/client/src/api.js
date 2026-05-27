const API_BASE = '/api';

async function request(url, options = {}) {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  return res.json();
}

export const api = {
  // Foods
  searchFoods: (query) => request(`/foods?q=${encodeURIComponent(query)}`),
  getAllFoods: () => request('/foods'),

  // Meals
  getMeals: (date) => request(`/meals?date=${date}`),
  addMeal: (data) => request('/meals', { method: 'POST', body: JSON.stringify(data) }),
  deleteMeal: (id) => request(`/meals/${id}`, { method: 'DELETE' }),

  // Water
  getWater: (date) => request(`/water?date=${date}`),
  addWater: (data) => request('/water', { method: 'POST', body: JSON.stringify(data) }),
  deleteWater: (id) => request(`/water/${id}`, { method: 'DELETE' }),

  // Sleep
  getSleep: (date) => request(`/sleep?date=${date}`),
  addSleep: (data) => request('/sleep', { method: 'POST', body: JSON.stringify(data) }),
  deleteSleep: (id) => request(`/sleep/${id}`, { method: 'DELETE' }),

  // Exercise
  getExercise: (date) => request(`/exercise?date=${date}`),
  addExercise: (data) => request('/exercise', { method: 'POST', body: JSON.stringify(data) }),
  deleteExercise: (id) => request(`/exercise/${id}`, { method: 'DELETE' }),

  // Summary
  getSummary: (date) => request(`/summary?date=${date}`),

  // AI Chat
  chat: (history, currentDate) =>
    request('/chat', {
      method: 'POST',
      body: JSON.stringify({ history, currentDate }),
    }),

  // NotebookLM Export
  exportToNotebookLM: (date, days = 7) => {
    const url = `${API_BASE}/export?date=${date}&days=${days}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `health-report-${date}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return Promise.resolve();
  },
};
