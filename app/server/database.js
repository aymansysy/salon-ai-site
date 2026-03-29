const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Initialize database tables
db.serialize(() => {
  // Appointments table
  db.run(`CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    service TEXT NOT NULL,
    barber TEXT,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'active'
  )`);

  // Add barber column if it doesn't exist (for existing databases)
  db.run(`ALTER TABLE appointments ADD COLUMN barber TEXT`, (err) => {
    // Ignore error if column already exists
    if (err && !err.message.includes('duplicate column')) {
      console.log('Note: barber column may already exist');
    }
  });

  // Users table for admin
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'admin'
  )`, (err) => {
    if (err) {
      console.error('Error creating users table:', err);
      return;
    }
    
    // Create default admin user if not exists
    const defaultPassword = bcrypt.hashSync('admin123', 10);
    db.get('SELECT * FROM users WHERE username = ?', ['admin'], (err, row) => {
      if (err) {
        console.error('Error checking admin user:', err);
        return;
      }
      if (!row) {
        db.run('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', 
          ['admin', defaultPassword, 'admin'], 
          (err) => {
            if (err) {
              console.error('Error creating admin user:', err);
            } else {
              console.log('Default admin user created (username: admin, password: admin123)');
            }
          }
        );
      }
    });
  });
});

module.exports = db;
