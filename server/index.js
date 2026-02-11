const express = require('express');
const cors = require('cors');
const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'award-system-secret-key';
const DB_PATH = path.join(__dirname, 'award.db');

let db;

async function initDb() {
  const SQL = await initSqlJs();
  
  // Load existing db or create new
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Initialize tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS nominations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      candidate_name TEXT NOT NULL,
      job_title TEXT NOT NULL,
      job_level TEXT NOT NULL,
      achievements TEXT NOT NULL,
      category TEXT NOT NULL,
      nominated_by INTEGER,
      quarter TEXT NOT NULL,
      score_performance REAL DEFAULT 0,
      score_innovation REAL DEFAULT 0,
      score_collaboration REAL DEFAULT 0,
      score_culture REAL DEFAULT 0,
      score_growth REAL DEFAULT 0,
      total_score REAL DEFAULT 0,
      ai_analysis TEXT,
      is_winner INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create default admin if not exists
  const adminExists = db.exec("SELECT id FROM users WHERE email = 'admin@smb.com'");
  if (adminExists.length === 0 || adminExists[0].values.length === 0) {
    const hashedPw = bcrypt.hashSync('admin123', 10);
    db.run("INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)", ['admin@smb.com', hashedPw, 'Admin', 'admin']);
    saveDb();
  }
}

function saveDb() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function queryOne(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

function queryAll(sql, params = []) {
  const result = db.exec(sql, params);
  if (result.length === 0) return [];
  const columns = result[0].columns;
  return result[0].values.map(row => {
    const obj = {};
    columns.forEach((col, i) => obj[col] = row[i]);
    return obj;
  });
}

function runSql(sql, params = []) {
  db.run(sql, params);
  saveDb();
  return { lastInsertRowid: db.exec("SELECT last_insert_rowid()")[0].values[0][0] };
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client/dist')));

// Auth middleware
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
};

// Auth routes
app.post('/api/register', (req, res) => {
  const { email, password, name } = req.body;
  try {
    const hashedPw = bcrypt.hashSync(password, 10);
    const result = runSql('INSERT INTO users (email, password, name) VALUES (?, ?, ?)', [email, hashedPw, name]);
    const token = jwt.sign({ id: result.lastInsertRowid, email, name, role: 'user' }, JWT_SECRET);
    res.json({ token, user: { id: result.lastInsertRowid, email, name, role: 'user' } });
  } catch (e) {
    res.status(400).json({ error: 'Email already exists' });
  }
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = queryOne('SELECT * FROM users WHERE email = ?', [email]);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: user.id, email: user.email, name: user.name, role: user.role }, JWT_SECRET);
  res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});

// Nomination routes
app.post('/api/nominations', auth, (req, res) => {
  const { candidate_name, job_title, job_level, achievements, category, quarter } = req.body;
  
  // AI Scoring based on category and content
  const scores = calculateScores(category, achievements, job_level);
  
  const result = runSql(`
    INSERT INTO nominations (candidate_name, job_title, job_level, achievements, category, quarter, nominated_by,
      score_performance, score_innovation, score_collaboration, score_culture, score_growth, total_score, ai_analysis)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    candidate_name, job_title, job_level, achievements, category, quarter, req.user.id,
    scores.performance, scores.innovation, scores.collaboration, scores.culture, scores.growth, scores.total, scores.analysis
  ]);
  
  res.json({ id: result.lastInsertRowid, ...scores });
});

app.get('/api/nominations', auth, (req, res) => {
  const { category, quarter } = req.query;
  let query = 'SELECT * FROM nominations WHERE 1=1';
  
  if (category) query += ` AND category = '${category}'`;
  if (quarter) query += ` AND quarter = '${quarter}'`;
  
  query += ' ORDER BY total_score DESC';
  const nominations = queryAll(query);
  res.json(nominations);
});

app.get('/api/nominations/:id', auth, (req, res) => {
  const nomination = queryOne('SELECT * FROM nominations WHERE id = ?', [parseInt(req.params.id)]);
  if (!nomination) return res.status(404).json({ error: 'Not found' });
  res.json(nomination);
});

app.post('/api/nominations/:id/winner', auth, adminOnly, (req, res) => {
  runSql('UPDATE nominations SET is_winner = 1 WHERE id = ?', [parseInt(req.params.id)]);
  res.json({ success: true });
});

app.get('/api/rankings', auth, (req, res) => {
  const { category, quarter } = req.query;
  let query = 'SELECT * FROM nominations WHERE 1=1';
  
  if (category) query += ` AND category = '${category}'`;
  if (quarter) query += ` AND quarter = '${quarter}'`;
  
  query += ' ORDER BY total_score DESC';
  const rankings = queryAll(query);
  
  // Add rank
  rankings.forEach((r, i) => r.rank = i + 1);
  res.json(rankings);
});

app.post('/api/generate-summary', auth, adminOnly, (req, res) => {
  const { quarter, category } = req.body;
  let query = `SELECT * FROM nominations WHERE is_winner = 1 AND quarter = '${quarter}'`;
  if (category && category !== 'All') query += ` AND category = '${category}'`;
  const winners = queryAll(query);
  
  const summary = {
    quarter,
    category,
    winners,
    generated_at: new Date().toISOString(),
    email_ready: true
  };
  
  res.json(summary);
});

// AI Scoring function
function calculateScores(category, achievements, job_level) {
  const weights = getWeights(category);
  const baseScore = analyzeAchievements(achievements);
  const levelMultiplier = getLevelMultiplier(job_level, category);
  
  const scores = {
    performance: Math.min(100, baseScore.performance * levelMultiplier * weights.performance * 5),
    innovation: Math.min(100, baseScore.innovation * levelMultiplier * weights.innovation * 5),
    collaboration: Math.min(100, baseScore.collaboration * levelMultiplier * weights.collaboration * 5),
    culture: Math.min(100, baseScore.culture * levelMultiplier * weights.culture * 5),
    growth: Math.min(100, baseScore.growth * levelMultiplier * weights.growth * 5)
  };
  
  scores.total = (scores.performance + scores.innovation + scores.collaboration + scores.culture + scores.growth) / 5;
  scores.analysis = generateAnalysis(scores, category, achievements);
  
  return scores;
}

function getWeights(category) {
  const weights = {
    'Emerging Star': { performance: 0.2, innovation: 0.2, collaboration: 0.15, culture: 0.15, growth: 0.3 },
    'Individual Excellence': { performance: 0.3, innovation: 0.2, collaboration: 0.2, culture: 0.15, growth: 0.15 },
    'Leadership Excellence': { performance: 0.25, innovation: 0.15, collaboration: 0.25, culture: 0.2, growth: 0.15 },
    'Team Excellence': { performance: 0.35, innovation: 0.2, collaboration: 0.25, culture: 0.15, growth: 0.05 }
  };
  return weights[category] || weights['Individual Excellence'];
}

function analyzeAchievements(text) {
  const len = text.length;
  const hasNumbers = /\d+%|\d+x|\d+倍/.test(text);
  const hasImpact = /提升|增长|优化|创新|突破|领导|带领|协作|团队/.test(text);
  
  const base = Math.min(80, 50 + len / 20);
  return {
    performance: base + (hasNumbers ? 15 : 0),
    innovation: base + (/创新|突破|首创|新/.test(text) ? 15 : 0),
    collaboration: base + (/协作|团队|跨部门|合作/.test(text) ? 15 : 0),
    culture: base + (/文化|价值|榜样|影响/.test(text) ? 15 : 0),
    growth: base + (/成长|学习|进步|提升/.test(text) ? 15 : 0)
  };
}

function getLevelMultiplier(level, category) {
  if (category === 'Emerging Star') return level?.includes('初级') || level?.includes('Junior') ? 1.1 : 1;
  if (category === 'Leadership Excellence') return level?.includes('经理') || level?.includes('Manager') || level?.includes('Director') ? 1.1 : 0.9;
  return 1;
}

function generateAnalysis(scores, category, achievements) {
  const strengths = [];
  const areas = [];
  
  if (scores.performance > 75) strengths.push('业绩贡献突出');
  if (scores.innovation > 75) strengths.push('创新能力强');
  if (scores.collaboration > 75) strengths.push('团队协作优秀');
  if (scores.culture > 75) strengths.push('文化践行到位');
  if (scores.growth > 75) strengths.push('成长潜力大');
  
  if (scores.performance < 60) areas.push('业绩数据可更具体');
  if (scores.innovation < 60) areas.push('创新案例可补充');
  
  return `【${category}】综合得分 ${scores.total.toFixed(1)} 分。优势：${strengths.join('、') || '均衡发展'}。${areas.length ? '建议补充：' + areas.join('、') : ''}`;
}

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

// Start server after db init
initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`Award System running on http://localhost:${PORT}`);
  });
});
