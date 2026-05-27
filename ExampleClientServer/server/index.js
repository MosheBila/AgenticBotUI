const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const Anthropic = require('@anthropic-ai/sdk');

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

// --- Helper: build summary for a date ---
function buildSummary(date) {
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

  return {
    date,
    calories: { total: totalCalories, protein: totalProtein, carbs: totalCarbs, fat: totalFat, mealsCount: dayMeals.length },
    water: { totalMl: totalWater, entries: dayWater.length },
    sleep: { totalHours: totalSleepHours, entries: daySleep.length },
    exercise: { totalMinutes: totalExerciseMinutes, caloriesBurned: totalCaloriesBurned, entries: dayExercise.length },
    netCalories: totalCalories - totalCaloriesBurned,
    details: {
      meals: dayMeals.map(m => ({ name: m.foodName, calories: m.totalCalories, protein: m.protein, carbs: m.carbs, fat: m.fat, type: m.mealType, quantity: m.quantity })),
      water: dayWater.map(w => ({ amount: w.amount, type: w.type })),
      sleep: daySleep.map(s => ({ bedTime: s.bedTime, wakeTime: s.wakeTime, duration: s.duration, quality: s.quality })),
      exercise: dayExercise.map(e => ({ type: e.type, duration: e.duration, caloriesBurned: e.caloriesBurned, intensity: e.intensity })),
    },
  };
}

// --- Claude tools definition ---
const HEALTH_TOOLS = [
  {
    name: 'get_health_data',
    description: 'Get detailed health data for a specific date. Returns calories eaten, water intake, sleep hours, exercise minutes, and full item details.',
    input_schema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Date in YYYY-MM-DD format, e.g. "2024-01-15"' },
      },
      required: ['date'],
    },
  },
  {
    name: 'get_week_data',
    description: 'Get a 7-day health summary ending on a given date. Useful for trend analysis and weekly reviews.',
    input_schema: {
      type: 'object',
      properties: {
        end_date: { type: 'string', description: 'Last date of the week in YYYY-MM-DD format' },
      },
      required: ['end_date'],
    },
  },
];

function executeTool(name, input) {
  if (name === 'get_health_data') {
    return buildSummary(input.date);
  }
  if (name === 'get_week_data') {
    const end = new Date(input.end_date);
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(end);
      d.setDate(d.getDate() - i);
      days.push(buildSummary(d.toISOString().split('T')[0]));
    }
    return {
      period: `7 days ending ${input.end_date}`,
      days,
      totals: {
        avgCalories: Math.round(days.reduce((s, d) => s + d.calories.total, 0) / 7),
        avgWaterMl: Math.round(days.reduce((s, d) => s + d.water.totalMl, 0) / 7),
        avgSleepHours: (days.reduce((s, d) => s + d.sleep.totalHours, 0) / 7).toFixed(1),
        totalExerciseMinutes: days.reduce((s, d) => s + d.exercise.totalMinutes, 0),
      },
    };
  }
  return { error: 'Unknown tool' };
}

// =====================
// FOODS API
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
// MEALS API
// =====================
app.get('/api/meals', (req, res) => {
  const { date } = req.query;
  if (date) return res.json(db.meals.filter((m) => m.date === date));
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
// WATER API
// =====================
app.get('/api/water', (req, res) => {
  const { date } = req.query;
  if (date) return res.json(db.water.filter((w) => w.date === date));
  res.json(db.water);
});

app.post('/api/water', (req, res) => {
  const entry = {
    id: uuidv4(),
    date: req.body.date || new Date().toISOString().split('T')[0],
    amount: req.body.amount,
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
// SLEEP API
// =====================
app.get('/api/sleep', (req, res) => {
  const { date } = req.query;
  if (date) return res.json(db.sleep.filter((s) => s.date === date));
  res.json(db.sleep);
});

app.post('/api/sleep', (req, res) => {
  const entry = {
    id: uuidv4(),
    date: req.body.date || new Date().toISOString().split('T')[0],
    bedTime: req.body.bedTime,
    wakeTime: req.body.wakeTime,
    duration: req.body.duration,
    quality: req.body.quality || 3,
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
// EXERCISE API
// =====================
app.get('/api/exercise', (req, res) => {
  const { date } = req.query;
  if (date) return res.json(db.exercise.filter((e) => e.date === date));
  res.json(db.exercise);
});

app.post('/api/exercise', (req, res) => {
  const entry = {
    id: uuidv4(),
    date: req.body.date || new Date().toISOString().split('T')[0],
    type: req.body.type,
    duration: req.body.duration,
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
  const s = buildSummary(date);
  res.json({
    date: s.date,
    calories: { total: s.calories.total, protein: s.calories.protein, carbs: s.calories.carbs, fat: s.calories.fat, meals: s.calories.mealsCount },
    water: s.water,
    sleep: s.sleep,
    exercise: s.exercise,
    netCalories: s.netCalories,
  });
});

// =====================
// AI CHAT (Claude + tool use)
// =====================
app.post('/api/chat', async (req, res) => {
  const { history, currentDate } = req.body;

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY לא מוגדר. הוסף אותו כ-environment variable.' });
  }

  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const today = new Date().toISOString().split('T')[0];
  const systemPrompt = `אתה עוזר בריאות אישי בשם "HealthAI" של אפליקציית HealthTrack.
יש לך גישה לנתוני בריאות של המשתמש: קלוריות/ארוחות, שתייה, שינה ופעילות גופנית.
תאריך היום: ${today}. התאריך שהמשתמש צופה כעת: ${currentDate}.
תמיד ענה בעברית. היה ידידותי, מעודד וספציפי.
כשמנתח נתונים - השתמש בכלים שלך לאחזר נתונים אמיתיים.
אם אין נתונים לתאריך מסוים, ציין זאת בעדינות.`;

  // Convert client history to Claude message format
  const messages = (history || []).map((m) => ({
    role: m.role,
    content: m.text,
  }));

  let loopMessages = [...messages];
  let response;

  // Agentic loop - max 8 iterations
  for (let i = 0; i < 8; i++) {
    response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: systemPrompt,
      messages: loopMessages,
      tools: HEALTH_TOOLS,
    });

    if (response.stop_reason !== 'tool_use') break;

    const toolUseBlocks = response.content.filter((b) => b.type === 'tool_use');
    loopMessages.push({ role: 'assistant', content: response.content });

    const toolResults = toolUseBlocks.map((toolUse) => ({
      type: 'tool_result',
      tool_use_id: toolUse.id,
      content: JSON.stringify(executeTool(toolUse.name, toolUse.input)),
    }));

    loopMessages.push({ role: 'user', content: toolResults });
  }

  const text = response.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('\n');

  res.json({ text });
});

// =====================
// NOTEBOOKLM EXPORT
// =====================
app.get('/api/export', (req, res) => {
  const { date, days = '7' } = req.query;
  const endDate = date || new Date().toISOString().split('T')[0];
  const numDays = parseInt(days);
  const end = new Date(endDate);

  const summaries = [];
  for (let i = numDays - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    summaries.push(buildSummary(d.toISOString().split('T')[0]));
  }

  const totalAvgCalories = Math.round(summaries.reduce((s, d) => s + d.calories.total, 0) / numDays);
  const totalAvgWater = Math.round(summaries.reduce((s, d) => s + d.water.totalMl, 0) / numDays);
  const totalAvgSleep = (summaries.reduce((s, d) => s + d.sleep.totalHours, 0) / numDays).toFixed(1);
  const totalExercise = summaries.reduce((s, d) => s + d.exercise.totalMinutes, 0);

  let md = `# דו"ח בריאות שבועי - HealthTrack\n\n`;
  md += `**תקופה:** ${numDays} ימים (${summaries[0].date} עד ${endDate})\n\n`;
  md += `---\n\n`;
  md += `## סיכום תקופה\n\n`;
  md += `| מדד | ממוצע יומי |\n`;
  md += `|-----|------------|\n`;
  md += `| קלוריות | ${totalAvgCalories} קלוריות/יום |\n`;
  md += `| שתייה | ${(totalAvgWater / 1000).toFixed(1)} ליטר/יום |\n`;
  md += `| שינה | ${totalAvgSleep} שעות/לילה |\n`;
  md += `| פעילות גופנית | ${totalExercise} דקות בסה"כ |\n\n`;
  md += `---\n\n`;

  for (const s of summaries) {
    md += `## ${s.date}\n\n`;

    md += `### תזונה וקלוריות\n`;
    md += `- **סה"כ קלוריות:** ${s.calories.total}\n`;
    md += `- **חלבון:** ${s.calories.protein}g | **פחמימות:** ${s.calories.carbs}g | **שומן:** ${s.calories.fat}g\n`;
    md += `- **קלוריות שנשרפו:** ${s.exercise.caloriesBurned} | **מאזן נטו:** ${s.netCalories}\n`;

    if (s.details.meals.length > 0) {
      md += `\n**ארוחות:**\n`;
      for (const m of s.details.meals) {
        md += `- ${m.name} (${m.type}): ${m.calories} קלוריות, ${m.protein}g חלבון\n`;
      }
    } else {
      md += `\n*לא נרשמו ארוחות*\n`;
    }

    md += `\n### שתייה\n`;
    if (s.water.totalMl > 0) {
      md += `- **סה"כ:** ${(s.water.totalMl / 1000).toFixed(2)} ליטר (${s.water.entries} רשומות)\n`;
    } else {
      md += `- *לא נרשמה שתייה*\n`;
    }

    md += `\n### שינה\n`;
    if (s.sleep.totalHours > 0) {
      for (const sl of s.details.sleep) {
        md += `- **שעות שינה:** ${sl.duration} | **שכב:** ${sl.bedTime || '-'} | **קם:** ${sl.wakeTime || '-'} | **איכות:** ${'⭐'.repeat(sl.quality)}\n`;
      }
    } else {
      md += `- *לא נרשמה שינה*\n`;
    }

    md += `\n### פעילות גופנית\n`;
    if (s.exercise.totalMinutes > 0) {
      for (const ex of s.details.exercise) {
        md += `- **${ex.type}:** ${ex.duration} דקות, ${ex.caloriesBurned} קלוריות (${ex.intensity === 'low' ? 'נמוך' : ex.intensity === 'high' ? 'גבוה' : 'בינוני'})\n`;
      }
    } else {
      md += `- *לא נרשמה פעילות גופנית*\n`;
    }

    md += `\n---\n\n`;
  }

  md += `## איך להשתמש בדו"ח זה עם NotebookLM\n\n`;
  md += `1. היכנס ל-[NotebookLM](https://notebooklm.google.com)\n`;
  md += `2. צור Notebook חדש\n`;
  md += `3. העלה קובץ זה כמקור\n`;
  md += `4. בקש מ-NotebookLM ליצור Audio Overview על נתוני הבריאות שלך\n`;
  md += `5. תוכל גם לשוחח עם הנתונים ולקבל תובנות\n\n`;
  md += `*נוצר על ידי HealthTrack + Claude AI*\n`;

  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="health-report-${endDate}.md"`);
  res.send(md);
});

app.listen(PORT, () => {
  console.log(`Health Tracker API running on http://localhost:${PORT}`);
});
