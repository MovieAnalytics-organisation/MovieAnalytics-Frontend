import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { apiRequest } from '../services/api';
import { apiError, formatDate } from '../services/types';
import type { Movie } from '../services/types';

export default function MovieDetailPage() {
  const { tmdbId } = useParams();
  const [film, setFilm] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!tmdbId || !/^\d+$/.test(tmdbId)) return;
    apiRequest<Movie>('/movies/' + tmdbId)
      .then(movie => { if (active) { setFilm(movie); setLoading(false); setError(''); } })
      .catch(err => { if (active) { setError(apiError(err)); setLoading(false); } });
    return () => { active = false; };
  }, [tmdbId]);

  if (!tmdbId || !/^\d+$/.test(tmdbId)) {
    return <main className="simple-page"><h1>Identifiant TMDB invalide</h1><Link to="/catalogue">Retour au catalogue</Link></main>;
  }
  if (loading) return <main className="simple-page"><p>Chargement du film…</p></main>;
  if (error || !film) return <main className="simple-page"><h1>Film introuvable</h1><p className="simple-error">{error}</p><Link to="/catalogue">Retour au catalogue</Link></main>;

  return <main className="simple-page detail-film-page">
    <Link to="/catalogue">← Retour au catalogue</Link>
    <div className="detail-film-layout">
      <div className="detail-film-image">
        {film.posterPath
          ? <img src={'https://image.tmdb.org/t/p/w500' + film.posterPath} alt={'Affiche de ' + film.title} />
          : <div className="detail-film-placeholder">🎬</div>}
      </div>
      <div className="detail-film-info">
        <h1>{film.title}</h1>
        <div className="detail-film-genres">{film.genres?.map(g => <span className="detail-film-genre" key={g}>{g}</span>)}</div>
        <h2>Synopsis</h2><p>{film.overview || 'Aucun synopsis disponible dans les données Silver.'}</p>
        <h2>Informations du film</h2>
        <p><strong>Sortie : </strong>{formatDate(film.releaseDate)}</p>
        <p><strong>Langue originale : </strong>{film.language || '—'}</p>
        <p><strong>Note : </strong>{film.voteAverage == null ? '—' : film.voteAverage.toFixed(1) + ' / 10'}</p>
        <p><strong>Votes : </strong>{film.voteCount?.toLocaleString('fr-CA') ?? '—'}</p>
        <p><strong>Popularité : </strong>{film.popularity ?? '—'}</p>
        <p><strong>Réalisateur : </strong>{film.director || '—'}</p>
        <p><strong>Durée : </strong>{film.runtime == null ? '—' : film.runtime + ' min'}</p>
        <p className="detail-film-source">Données provenant de TMDB, traitées par MovieAnalytics.</p>
      </div>
    </div>
  </main>;
}
