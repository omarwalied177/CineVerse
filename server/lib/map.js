const CATEGORY_BY_GENRE = {
  Action: 'action',
  Romance: 'romantic',
  Drama: 'drama',
  Comedy: 'comedy',
  Horror: 'horror',
  'Sci-Fi': 'scifi',
  Thriller: 'thriller',
  Animation: 'animation',
  Crime: 'drama',
};

const rowToMovie = (row) => row && ({
  slug: row.slug,
  title: row.title,
  year: row.year,
  genre: row.genre,
  rating: row.rating,
  runtime: row.runtime,
  director: row.director,
  cast: row.cast_members,
  language: row.language,
  releaseDate: row.release_date,
  boxOffice: row.box_office,
  poster: row.poster,
  trailer: row.trailer,
  soundtrack: row.soundtrack ? { file: row.soundtrack, title: row.soundtrack_title, artist: row.soundtrack_artist } : null,
  synopsis: row.synopsis,
  featured: !!row.featured,
  category: CATEGORY_BY_GENRE[row.genre] || 'drama',
});

module.exports = { rowToMovie, CATEGORY_BY_GENRE };
