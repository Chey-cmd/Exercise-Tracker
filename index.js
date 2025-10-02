const express = require('express');
const app = express();
const cors = require('cors');
require('dotenv').config();
const crypto = require('crypto');

app.use(cors());
app.use(express.static('public'));

// Middleware for form + JSON body parsing
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// In-memory storage
const users = [];
const exercises = [];

// Generate 24-hex-char id (similar to MongoDB ObjectId)
function generateId() {
  return crypto.randomBytes(12).toString('hex');
}

// Serve home page
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html');
});

// POST /api/users -> create new user
app.post('/api/users', (req, res) => {
  const username = req.body.username;
  if (!username) return res.status(400).json({ error: 'Username is required' });

  const newUser = { username, _id: generateId() };
  users.push(newUser);

  res.json({
    username: newUser.username,
    _id: newUser._id
  });
});

// GET /api/users -> list all users
app.get('/api/users', (req, res) => {
  res.json(users.map(u => ({ username: u.username, _id: u._id })));
});

// POST /api/users/:_id/exercises -> add exercise
app.post('/api/users/:_id/exercises', (req, res) => {
  const { _id } = req.params;
  const { description, duration, date } = req.body;

  const user = users.find(u => u._id === _id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (!description || !duration) {
    return res.status(400).json({ error: 'Description and duration are required' });
  }

  const dur = parseInt(duration);
  if (isNaN(dur)) return res.status(400).json({ error: 'Duration must be a number' });

  const parsedDate = date ? new Date(date) : new Date();
  if (isNaN(parsedDate.getTime())) return res.status(400).json({ error: 'Invalid date' });

  const newExercise = {
    userId: _id,
    description: description.toString(),
    duration: dur,
    date: parsedDate
  };
  exercises.push(newExercise);

  res.json({
    _id: user._id,
    username: user.username,
    date: newExercise.date.toDateString(),
    duration: newExercise.duration,
    description: newExercise.description
  });
});

// GET /api/users/:_id/logs -> return exercise log
app.get('/api/users/:_id/logs', (req, res) => {
  const { _id } = req.params;
  const { from, to, limit } = req.query;

  const user = users.find(u => u._id === _id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  let userExercises = exercises.filter(ex => ex.userId === _id);

  // Filter by from/to
  if (from) {
    const fromDate = new Date(from);
    if (!isNaN(fromDate)) {
      userExercises = userExercises.filter(ex => ex.date >= fromDate);
    }
  }
  if (to) {
    const toDate = new Date(to);
    if (!isNaN(toDate)) {
      userExercises = userExercises.filter(ex => ex.date <= toDate);
    }
  }

  // Limit
  if (limit) {
    const lim = parseInt(limit);
    if (!isNaN(lim)) {
      userExercises = userExercises.slice(0, lim);
    }
  }

  // Build log array
  const log = userExercises.map(ex => ({
    description: ex.description,
    duration: ex.duration,
    date: ex.date.toDateString()
  }));

  res.json({
    _id: user._id,
    username: user.username,
    count: log.length,
    log: log || []   // always an array
  });
});

// Start server
const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port);
});
