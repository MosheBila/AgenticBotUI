const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// --- In-memory data store ---
const dataFile = path.join(__dirname, 'data', 'db.json');

function loadDB() {
  if (fs.existsSync(dataFile)) {
    return JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
  }
  return { meals: [], water: [], sleep: [], exercise: [] };
}

function saveDB(db) {
  fs.writeFileSync(dataFile, JSON.stringify(db, null, 2), 'utf-8');
}

let db = loadDB();

// --- Food database ---
const foodsData = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'data', 'foods.json'), 'utf-8')
);

// =====================
// FOODS API - search food database
// =====================
app.get('/api/foods', (req, res) => {
  const { q } = req.query;
  if (!q) return res.json(foodsData.foods);
  const query = q.toLowerCase();
  const results = foodsData.foods.filter(
    (f) =>
      f.name.includes(query) ||
      f.nameEn.toLowerCase().includes(query) ||
      f.category.includes(query)
  );
  res.json(results);
});

// =====================
// MEALS API - calorie tracking
// =====================
app.get('/api/meals', (req, res) => {
  const { date } = req.query;
  if (date) {
    const filtered = db.meals.filter((m) => m.date === date);
    return res.json(filtered);
  }
  res.json(db.meals);
});

app.post('/api/meals', (req, res) => {
  const meal = {
    id: uuidv4(),
    date: req.body.date || new Date().toISOString().split('T')[0],
    foodName: req.body.foodName,
    calories: req.body.calories,
    protein: req.body.protein || 0,
    carbs: req.body.carbs || 0,
    fat: req.body.fat || 0,
    quantity: req.body.quantity || 1,
    mealType: req.body.mealType || 'other',
    createdAt: new Date().toISOString(),
  };
  meal.totalCalories = meal.calories * meal.quantity;
  db.meals.push(meal);
  saveDB(db);
  res.status(201).json(meal);
});

app.delete('/api/meals/:id', (req, res) => {
  db.meals = db.meals.filter((m) => m.id !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

// =====================
// WATER API - water intake tracking
// =====================
app.get('/api/water', (req, res) => {
  const { date } = req.query;
  if (date) {
    const filtered = db.water.filter((w) => w.date === date);
    return res.json(filtered);
  }
  res.json(db.water);
});

app.post('/api/water', (req, res) => {
  const entry = {
    id: uuidv4(),
    date: req.body.date || new Date().toISOString().split('T')[0],
    amount: req.body.amount, // in ml
    type: req.body.type || 'water',
    createdAt: new Date().toISOString(),
  };
  db.water.push(entry);
  saveDB(db);
  res.status(201).json(entry);
});

app.delete('/api/water/:id', (req, res) => {
  db.water = db.water.filter((w) => w.id !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

// =====================
// SLEEP API - sleep tracking
// =====================
app.get('/api/sleep', (req, res) => {
  const { date } = req.query;
  if (date) {
    const filtered = db.sleep.filter((s) => s.date === date);
    return res.json(filtered);
  }
  res.json(db.sleep);
});

app.post('/api/sleep', (req, res) => {
  const entry = {
    id: uuidv4(),
    date: req.body.date || new Date().toISOString().split('T')[0],
    bedTime: req.body.bedTime,
    wakeTime: req.body.wakeTime,
    duration: req.body.duration, // hours
    quality: req.body.quality || 3, // 1-5
    createdAt: new Date().toISOString(),
  };
  db.sleep.push(entry);
  saveDB(db);
  res.status(201).json(entry);
});

app.delete('/api/sleep/:id', (req, res) => {
  db.sleep = db.sleep.filter((s) => s.id !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

// =====================
// EXERCISE API - exercise tracking
// =====================
app.get('/api/exercise', (req, res) => {
  const { date } = req.query;
  if (date) {
    const filtered = db.exercise.filter((e) => e.date === date);
    return res.json(filtered);
  }
  res.json(db.exercise);
});

app.post('/api/exercise', (req, res) => {
  const entry = {
    id: uuidv4(),
    date: req.body.date || new Date().toISOString().split('T')[0],
    type: req.body.type,
    duration: req.body.duration, // minutes
    caloriesBurned: req.body.caloriesBurned || 0,
    intensity: req.body.intensity || 'medium',
    notes: req.body.notes || '',
    createdAt: new Date().toISOString(),
  };
  db.exercise.push(entry);
  saveDB(db);
  res.status(201).json(entry);
});

app.delete('/api/exercise/:id', (req, res) => {
  db.exercise = db.exercise.filter((e) => e.id !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

// =====================
// DAILY SUMMARY
// =====================
app.get('/api/summary', (req, res) => {
  const date = req.query.date || new Date().toISOString().split('T')[0];

  const dayMeals = db.meals.filter((m) => m.date === date);
  const dayWater = db.water.filter((w) => w.date === date);
  const daySleep = db.sleep.filter((s) => s.date === date);
  const dayExercise = db.exercise.filter((e) => e.date === date);

  const totalCalories = dayMeals.reduce((sum, m) => sum + m.totalCalories, 0);
  const totalProtein = dayMeals.reduce((sum, m) => sum + m.protein * m.quantity, 0);
  const totalCarbs = dayMeals.reduce((sum, m) => sum + m.carbs * m.quantity, 0);
  const totalFat = dayMeals.reduce((sum, m) => sum + m.fat * m.quantity, 0);
  const totalWater = dayWater.reduce((sum, w) => sum + w.amount, 0);
  const totalSleepHours = daySleep.reduce((sum, s) => sum + s.duration, 0);
  const totalExerciseMinutes = dayExercise.reduce((sum, e) => sum + e.duration, 0);
  const totalCaloriesBurned = dayExercise.reduce((sum, e) => sum + e.caloriesBurned, 0);

  res.json({
    date,
    calories: { total: totalCalories, protein: totalProtein, carbs: totalCarbs, fat: totalFat, meals: dayMeals.length },
    water: { totalMl: totalWater, entries: dayWater.length },
    sleep: { totalHours: totalSleepHours, entries: daySleep.length },
    exercise: { totalMinutes: totalExerciseMinutes, caloriesBurned: totalCaloriesBurned, entries: dayExercise.length },
    netCalories: totalCalories - totalCaloriesBurned,
  });
});

app.listen(PORT, () => {
  console.log(`Health Tracker API running on http://localhost:${PORT}`);
});
