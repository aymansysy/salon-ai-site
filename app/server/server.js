const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./database');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

app.use(cors());
app.use(express.json());

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token.' });
    }
    req.user = user;
    next();
  });
};

// ========== AUTH ROUTES ==========

// Admin login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
  });
});

// ========== APPOINTMENT ROUTES ==========

// Get all appointments (admin only)
app.get('/api/appointments', authenticateToken, (req, res) => {
  const { date, future } = req.query;
  let query = 'SELECT * FROM appointments WHERE status = "active"';
  const params = [];

  if (date) {
    query += ' AND date = ?';
    params.push(date);
  }

  if (future === 'true') {
    const today = new Date().toISOString().split('T')[0];
    query += ' AND date >= ?';
    params.push(today);
  }

  query += ' ORDER BY date ASC, time ASC';

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// Get appointments for a date (public - no auth required)
app.get('/api/appointments/public', (req, res) => {
  const { date } = req.query;
  
  if (!date) {
    return res.status(400).json({ error: 'Date is required' });
  }

  db.all(
    'SELECT id, name, service, date, time FROM appointments WHERE date = ? AND status = "active" ORDER BY time ASC',
    [date],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(rows);
    }
  );
});

// Get available time slots for a date
app.get('/api/appointments/available-slots', (req, res) => {
  const { date, service } = req.query;
  
  if (!date) {
    return res.status(400).json({ error: 'Date is required' });
  }

  // Define business hours (9:00 - 18:00)
  const businessHours = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'
  ];

  // Service durations in minutes
  const serviceDurations = {
    'knippen': 30,
    'scheren': 20,
    'knippen-scheren': 45,
    'kleuren': 90,
    'highlights': 120,
    'behandeling': 60
  };

  const duration = serviceDurations[service] || 30;

  db.all('SELECT time FROM appointments WHERE date = ? AND status = "active"', [date], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    const bookedTimes = rows.map(row => row.time);
    const availableSlots = businessHours.filter(slot => !bookedTimes.includes(slot));

    res.json({ availableSlots, duration });
  });
});

// Create new appointment (public)
app.post('/api/appointments', (req, res) => {
  const { name, email, phone, service, barber, date, time, notes } = req.body;

  // Validation
  if (!name || !email || !service || !date || !time) {
    return res.status(400).json({ 
      error: 'Name, email, service, date and time are required' 
    });
  }

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  // Check if slot is already booked
  db.get(
    'SELECT * FROM appointments WHERE date = ? AND time = ? AND status = "active"',
    [date, time],
    (err, existing) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (existing) {
        return res.status(409).json({ error: 'This time slot is already booked' });
      }

      // Create appointment
      db.run(
        `INSERT INTO appointments (name, email, phone, service, barber, date, time, notes) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, email, phone || '', service, barber || '', date, time, notes || ''],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to create appointment' });
          }

          res.status(201).json({
            id: this.lastID,
            message: 'Appointment created successfully',
            appointment: { name, email, service, barber, date, time }
          });
        }
      );
    }
  );
});

// Update appointment (admin only)
app.put('/api/appointments/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { name, email, phone, service, barber, date, time, notes } = req.body;

  db.run(
    `UPDATE appointments 
     SET name = ?, email = ?, phone = ?, service = ?, barber = ?, date = ?, time = ?, notes = ?
     WHERE id = ?`,
    [name, email, phone, service, barber, date, time, notes, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to update appointment' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Appointment not found' });
      }

      res.json({ message: 'Appointment updated successfully' });
    }
  );
});

// Delete appointment (admin only) - soft delete
app.delete('/api/appointments/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  db.run(
    'UPDATE appointments SET status = "deleted" WHERE id = ?',
    [id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to delete appointment' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Appointment not found' });
      }

      res.json({ message: 'Appointment deleted successfully' });
    }
  );
});

// Get appointment statistics (admin only)
app.get('/api/stats', authenticateToken, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  
  db.all(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN date >= ? THEN 1 ELSE 0 END) as upcoming,
      SUM(CASE WHEN date < ? THEN 1 ELSE 0 END) as past
    FROM appointments 
    WHERE status = "active"
  `, [today, today], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    // Get today's appointments
    db.all(
      'SELECT * FROM appointments WHERE date = ? AND status = "active" ORDER BY time ASC',
      [today],
      (err, todayAppointments) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        res.json({
          stats: rows[0],
          todayAppointments
        });
      }
    );
  });
});

// Serve static files from the dist folder in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../dist')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../dist/index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api`);
});

module.exports = app;
