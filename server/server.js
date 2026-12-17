// CineVerse API: movies, genres and reviews from a SQLite file.
const path = require('path');
const express = require('express');
const cors = require('cors');
const { open } = require('./db');

const PORT = process.env.PORT || 4000;
const db = open();
const app = express();

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '64kb' }));

// The site itself is plain HTML next to this folder, so serve it too.
app.use(express.static(path.join(__dirname, '..')));

const { rowToMovie } = require('./lib/map');

app.get('/api/health', (req, res) => {
  const movies = db.prepare('SELECT COUNT(*) AS n FROM movies').get().n;
  res.json({ status: 'ok', movies });
});

app.get('/api/movies', (req, res) => {
  const search = (req.query.search || '').toString().trim();
  const genre = (req.query.genre || '').toString().trim();
  const featured = req.query.featured === '1' || req.query.featured === 'true';

  const where = [];
  const params = {};
  if (search) {
    where.push('(title LIKE @search OR director LIKE @search OR cast_members LIKE @search)');
    params.search = `%${search}%`;
  }
  if (genre) {
    where.push('genre = @genre');
    params.genre = genre;
  }
  if (featured) {
    where.push('featured = 1');
  }

  const sql = `SELECT * FROM movies ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY rating DESC, title ASC`;
  const rows = db.prepare(sql).all(params);
  res.json({ count: rows.length, movies: rows.map(rowToMovie) });
});

app.get('/api/genres', (req, res) => {
  const rows = db.prepare('SELECT genre, COUNT(*) AS count FROM movies GROUP BY genre ORDER BY genre').all();
  res.json({ genres: rows });
});

app.get('/api/movies/:slug', (req, res) => {
  const row = db.prepare('SELECT * FROM movies WHERE slug = ?').get(req.params.slug);
  if (!row) return res.status(404).json({ message: 'Movie not found' });
  const reviews = db.prepare('SELECT id, author, rating, body, created_at AS createdAt FROM reviews WHERE movie_slug = ? ORDER BY created_at DESC').all(req.params.slug);
  return res.json({ movie: rowToMovie(row), reviews });
});

app.post('/api/movies/:slug/reviews', (req, res) => {
  const row = db.prepare('SELECT slug FROM movies WHERE slug = ?').get(req.params.slug);
  if (!row) return res.status(404).json({ message: 'Movie not found' });

  const author = (req.body.author || '').toString().trim();
  const body = (req.body.body || '').toString().trim();
  const rating = Number(req.body.rating);

  if (author.length < 2 || author.length > 60) return res.status(400).json({ message: 'Name must be 2 to 60 characters' });
  if (body.length < 10 || body.length > 2000) return res.status(400).json({ message: 'Review must be 10 to 2000 characters' });
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) return res.status(400).json({ message: 'Rating must be a whole number from 1 to 10' });

  const info = db.prepare('INSERT INTO reviews (movie_slug, author, rating, body) VALUES (?, ?, ?, ?)')
    .run(req.params.slug, author, rating, body);
  return res.status(201).json({ id: info.lastInsertRowid });
});

// The standalone review page asks for a movie title rather than a slug.
app.post('/api/reviews', (req, res) => {
  const title = (req.body.movieTitle || '').toString().trim();
  const author = (req.body.author || '').toString().trim();
  const body = (req.body.body || '').toString().trim();
  const rating = Number(req.body.rating);

  if (title.length < 2) return res.status(400).json({ message: 'Pick a movie title' });
  if (author.length < 2 || author.length > 60) return res.status(400).json({ message: 'Name must be 2 to 60 characters' });
  if (body.length < 10 || body.length > 2000) return res.status(400).json({ message: 'Review must be 10 to 2000 characters' });
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) return res.status(400).json({ message: 'Rating must be a whole number from 1 to 10' });

  const movie = db.prepare('SELECT slug, title FROM movies WHERE title = ? COLLATE NOCASE').get(title)
    || db.prepare('SELECT slug, title FROM movies WHERE title LIKE ? ORDER BY title LIMIT 1').get(`%${title}%`);
  if (!movie) return res.status(404).json({ message: `No movie called "${title}" is in the catalogue` });

  const info = db.prepare('INSERT INTO reviews (movie_slug, author, rating, body) VALUES (?, ?, ?, ?)')
    .run(movie.slug, author, rating, body);
  return res.status(201).json({ id: info.lastInsertRowid, slug: movie.slug, title: movie.title });
});

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

app.listen(PORT, () => console.log(`CineVerse API on http://localhost:${PORT}`));
