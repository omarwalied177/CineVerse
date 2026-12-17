// Fills the SQLite database from data/movies.json. Safe to run again: it replaces
// the movie rows and leaves the reviews alone unless --reset is passed.
const fs = require('fs');
const path = require('path');
const { open } = require('../db');

const movies = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'movies.json'), 'utf8'));
const db = open();

if (process.argv.includes('--reset')) {
  db.exec('DELETE FROM reviews');
}

const insert = db.prepare(`
  INSERT INTO movies (slug, title, year, genre, rating, runtime, director, cast_members, language,
                      release_date, box_office, poster, trailer, soundtrack, soundtrack_title,
                      soundtrack_artist, synopsis, featured)
  VALUES (@slug, @title, @year, @genre, @rating, @runtime, @director, @cast, @language,
          @release_date, @box_office, @poster, @trailer, @soundtrack, @soundtrack_title,
          @soundtrack_artist, @synopsis, @featured)
  ON CONFLICT(slug) DO UPDATE SET
    title=excluded.title, year=excluded.year, genre=excluded.genre, rating=excluded.rating,
    runtime=excluded.runtime, director=excluded.director, cast_members=excluded.cast_members,
    language=excluded.language, release_date=excluded.release_date, box_office=excluded.box_office,
    poster=excluded.poster, trailer=excluded.trailer, soundtrack=excluded.soundtrack,
    soundtrack_title=excluded.soundtrack_title, soundtrack_artist=excluded.soundtrack_artist,
    synopsis=excluded.synopsis, featured=excluded.featured
`);

const run = db.transaction((rows) => {
  for (const m of rows) {
    insert.run({
      ...m,
      cast: m.cast,
      trailer: m.trailer || null,
      soundtrack: m.soundtrack || null,
      soundtrack_title: m.soundtrack_title || null,
      soundtrack_artist: m.soundtrack_artist || null,
      box_office: m.box_office || null,
    });
  }
});

run(movies);
const count = db.prepare('SELECT COUNT(*) AS n FROM movies').get().n;
console.log(`Seeded ${count} movies.`);
db.close();
