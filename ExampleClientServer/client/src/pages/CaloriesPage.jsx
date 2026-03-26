import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api';

const mealTypes = [
  { value: 'breakfast', label: 'ארוחת בוקר' },
  { value: 'lunch', label: 'ארוחת צהריים' },
  { value: 'dinner', label: 'ארוחת ערב' },
  { value: 'snack', label: 'חטיף' },
];

const mealTypeLabels = {
  breakfast: 'ארוחת בוקר',
  lunch: 'ארוחת צהריים',
  dinner: 'ארוחת ערב',
  snack: 'חטיף',
  other: 'אחר',
};

function CaloriesPage({ date }) {
  const [meals, setMeals] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [mealType, setMealType] = useState('lunch');
  const searchRef = useRef(null);

  useEffect(() => {
    loadMeals();
  }, [date]);

  useEffect(() => {
    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const loadMeals = async () => {
    const data = await api.getMeals(date);
    setMeals(data);
  };

  const handleSearch = async (q) => {
    setSearchQuery(q);
    if (q.length < 1) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }
    const results = await api.searchFoods(q);
    setSearchResults(results);
    setShowResults(true);
  };

  const selectFood = (food) => {
    setSelectedFood(food);
    setSearchQuery(food.name);
    setShowResults(false);
  };

  const addMeal = async () => {
    if (!selectedFood) return;
    await api.addMeal({
      date,
      foodName: selectedFood.name,
      calories: selectedFood.calories,
      protein: selectedFood.protein,
      carbs: selectedFood.carbs,
      fat: selectedFood.fat,
      quantity,
      mealType,
    });
    setSelectedFood(null);
    setSearchQuery('');
    setQuantity(1);
    loadMeals();
  };

  const deleteMeal = async (id) => {
    await api.deleteMeal(id);
    loadMeals();
  };

  const totalCalories = meals.reduce((sum, m) => sum + m.totalCalories, 0);

  const groupedMeals = meals.reduce((acc, meal) => {
    const type = meal.mealType || 'other';
    if (!acc[type]) acc[type] = [];
    acc[type].push(meal);
    return acc;
  }, {});

  return (
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>ניהול קלוריות 🔥</h2>

      {/* Total summary */}
      <div className="card" style={{ background: 'linear-gradient(135deg, #fef2f2, #fff)', borderRight: '4px solid var(--calories-color)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>סה"כ קלוריות היום</div>
            <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--calories-color)' }}>
              {totalCalories.toLocaleString()}
            </div>
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>ארוחות</div>
            <div style={{ fontSize: 24, fontWeight: 600 }}>{meals.length}</div>
          </div>
        </div>
      </div>

      {/* Add food form */}
      <div className="card">
        <div className="card-header">
          <h2>הוסף מאכל</h2>
        </div>

        <div className="food-search-container" ref={searchRef}>
          <div className="form-group">
            <label>חפש מאכל</label>
            <input
              type="text"
              className="form-control"
              placeholder="הקלד שם מאכל... (למשל: חזה עוף, אורז, ביצה)"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              onFocus={() => searchQuery && setShowResults(true)}
            />
          </div>
          {showResults && searchResults.length > 0 && (
            <div className="food-results">
              {searchResults.map((food) => (
                <button
                  key={food.id}
                  className="food-result-item"
                  onClick={() => selectFood(food)}
                >
                  <span>{food.name}</span>
                  <span className="cal-badge">{food.calories} קק"ל</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {selectedFood && (
          <div style={{ background: '#f8fafc', padding: 16, borderRadius: 8, marginBottom: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>{selectedFood.name}</div>
            <div className="form-row" style={{ fontSize: 13, color: 'var(--text-light)' }}>
              <span>קלוריות: {selectedFood.calories}</span>
              <span>חלבון: {selectedFood.protein}g</span>
              <span>פחמימות: {selectedFood.carbs}g</span>
              <span>שומן: {selectedFood.fat}g</span>
            </div>
          </div>
        )}

        <div className="form-row">
          <div className="form-group">
            <label>כמות</label>
            <input
              type="number"
              className="form-control"
              min="0.5"
              step="0.5"
              value={quantity}
              onChange={(e) => setQuantity(parseFloat(e.target.value) || 1)}
            />
          </div>
          <div className="form-group">
            <label>סוג ארוחה</label>
            <select className="form-control" value={mealType} onChange={(e) => setMealType(e.target.value)}>
              {mealTypes.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>

        {selectedFood && (
          <div style={{ marginBottom: 16, fontSize: 15, fontWeight: 500 }}>
            סה"כ: <span style={{ color: 'var(--calories-color)', fontWeight: 700 }}>
              {(selectedFood.calories * quantity).toLocaleString()} קק"ל
            </span>
          </div>
        )}

        <button className="btn btn-primary" onClick={addMeal} disabled={!selectedFood}>
          הוסף מאכל
        </button>
      </div>

      {/* Meals list */}
      <div className="card">
        <div className="card-header">
          <h2>מה אכלתי היום</h2>
        </div>

        {meals.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🍽️</div>
            <p>עדיין לא הוזנו ארוחות להיום</p>
          </div>
        ) : (
          Object.entries(groupedMeals).map(([type, typeMeals]) => (
            <div key={type} style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span className={`meal-badge ${type}`}>{mealTypeLabels[type]}</span>
                <span style={{ fontSize: 13, color: 'var(--text-light)' }}>
                  {typeMeals.reduce((s, m) => s + m.totalCalories, 0)} קק"ל
                </span>
              </div>
              <ul className="entry-list">
                {typeMeals.map((meal) => (
                  <li key={meal.id} className="entry-item">
                    <div className="entry-info">
                      <div className="entry-details">
                        <h4>{meal.foodName}</h4>
                        <p>כמות: {meal.quantity} | ח: {meal.protein * meal.quantity}g | פ: {meal.carbs * meal.quantity}g | ש: {meal.fat * meal.quantity}g</p>
                      </div>
                    </div>
                    <div className="entry-value">
                      <span style={{ color: 'var(--calories-color)' }}>{meal.totalCalories} קק"ל</span>
                      <button className="btn btn-danger btn-sm" onClick={() => deleteMeal(meal.id)}>✕</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default CaloriesPage;
