/* CineVerse client: talks to the API in server/ and falls back to a bundled
   snapshot of the catalogue when the API is not running (for example on a
   plain static host). Shared by index.html, movies.html, movie-detail.html
   and review.html. */
(function () {
  'use strict';

  var API_BASE = window.CINEVERSE_API || '';

  function api(path, options) {
    var url = API_BASE + path;
    var opts = options || {};
    if (opts.body) {
      opts.headers = { 'Content-Type': 'application/json' };
      opts.body = JSON.stringify(opts.body);
    }
    return fetch(url, opts).then(function (res) {
      if (!res.ok) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          throw new Error(data.message || 'Request failed (' + res.status + ')');
        });
      }
      return res.json();
    });
  }

  function fallbackMovies() {
    return (window.CINEVERSE_FALLBACK && window.CINEVERSE_FALLBACK.movies) || [];
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function runtimeLabel(minutes) {
    var h = Math.floor(minutes / 60);
    var m = minutes % 60;
    return m ? h + 'h ' + m + 'm' : h + 'h';
  }

  function stars(rating) {
    var out = '';
    for (var i = 1; i <= 5; i++) {
      if (rating >= i * 2) out += '<i class="fas fa-star"></i>';
      else if (rating >= i * 2 - 1) out += '<i class="fas fa-star-half-alt"></i>';
      else out += '<i class="far fa-star"></i>';
    }
    return out;
  }

  // A single card, matching the markup the pages already used.
  function card(movie, options) {
    var compact = options && options.compact;
    var height = compact ? 200 : 300;
    var href = 'movie-detail.html?movie=' + encodeURIComponent(movie.slug);
    return '' +
      '<div class="col-6 col-md-4 col-lg-3 mb-4 movie-item" data-category="' + escapeHtml(movie.category) +
      '" data-title="' + escapeHtml(movie.title.toLowerCase()) + '">' +
        '<a href="' + href + '" style="text-decoration:none;color:inherit;">' +
          '<div class="movie-card">' +
            '<div style="position:relative;">' +
              '<img src="' + escapeHtml(movie.poster) + '" alt="' + escapeHtml(movie.title) +
              '" style="width:100%;height:' + height + 'px;object-fit:cover;">' +
              '<div class="movie-card-overlay">' +
                '<span class="rating-badge mb-2"><i class="fas fa-star mr-1"></i>' + movie.rating.toFixed(1) + '</span>' +
                '<p style="font-size:0.78rem;color:#ccc;margin:0;">' +
                  runtimeLabel(movie.runtime) + ' &middot; ' + escapeHtml(movie.director) +
                '</p>' +
              '</div>' +
            '</div>' +
            '<div class="movie-card-body">' +
              '<div class="movie-card-title">' + escapeHtml(movie.title) + '</div>' +
              '<div class="movie-card-meta">' + escapeHtml(movie.genre) + ' &middot; ' + movie.year + '</div>' +
            '</div>' +
          '</div>' +
        '</a>' +
      '</div>';
  }

  var moviesCache = null;

  function loadMovies() {
    if (moviesCache) return Promise.resolve(moviesCache);
    return api('/api/movies')
      .then(function (data) { moviesCache = { movies: data.movies, source: 'api' }; return moviesCache; })
      .catch(function () {
        moviesCache = { movies: fallbackMovies(), source: 'snapshot' };
        return moviesCache;
      });
  }

  function loadMovie(slug) {
    return api('/api/movies/' + encodeURIComponent(slug))
      .catch(function () {
        var movie = fallbackMovies().filter(function (m) { return m.slug === slug; })[0];
        if (!movie) throw new Error('Movie not found');
        return { movie: movie, reviews: [], source: 'snapshot' };
      });
  }

  function byCategory(movies, category) {
    if (!category || category === 'all') return movies;
    return movies.filter(function (m) { return m.category === category; });
  }

  function search(movies, query) {
    var q = (query || '').toLowerCase().trim();
    if (!q) return movies;
    return movies.filter(function (m) {
      return (m.title + ' ' + m.director + ' ' + m.cast + ' ' + m.genre).toLowerCase().indexOf(q) !== -1;
    });
  }

  function showSourceNote(source) {
    if (source !== 'snapshot') return;
    var note = document.getElementById('dataSourceNote');
    if (note) {
      note.style.display = 'block';
      note.textContent = 'Showing the bundled catalogue snapshot. Start the API (npm start in server/) to read the live database.';
    }
  }

  window.CineVerse = {
    api: api,
    card: card,
    stars: stars,
    escapeHtml: escapeHtml,
    runtimeLabel: runtimeLabel,
    loadMovies: loadMovies,
    loadMovie: loadMovie,
    byCategory: byCategory,
    search: search,
    showSourceNote: showSourceNote,
  };
})();
