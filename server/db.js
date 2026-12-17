const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DB_PATH = process.env.CINEVERSE_DB || path.join(__dirname, 'data', 'cineverse.db');

function open() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS movies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      year INTEGER NOT NULL,
      genre TEXT NOT NULL,
      rating REAL NOT NULL,
      runtime INTEGER NOT NULL,
      director TEXT NOT NULL,
      cast_members TEXT NOT NULL,
      language TEXT NOT NULL,
      release_date TEXT NOT NULL,
      box_office TEXT,
      poster TEXT NOT NULL,
      trailer TEXT,
      soundtrack TEXT,
      soundtrack_title TEXT,
      soundtrack_artist TEXT,
      synopsis TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      movie_slug TEXT NOT NULL,
      author TEXT NOT NULL,
      rating INTEGER NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (movie_slug) REFERENCES movies(slug)
    );

    CREATE INDEX IF NOT EXISTS idx_movies_genre ON movies(genre);
    CREATE INDEX IF NOT EXISTS idx_reviews_movie ON reviews(movie_slug);
  `);
  return db;
}

module.exports = { open, DB_PATH };
