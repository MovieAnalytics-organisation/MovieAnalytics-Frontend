import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { apiRequest } from '../services/api';
import { formatDate, apiError, type Movie } from '../services/types';

export default function MovieDetailPage() {
  const { tmdbId } = useParams();
  const [film, setFilm] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    if (!tmdbId || !/^\d+$/.test(tmdbId)) {
      Promise.resolve().then(() => { if (active) { setError('Identifiant TMDB invalide.'); setLoading(false); } });
      return () => { active = false; };
    }
    apiRequest<Movie>('/movies/' + tmdbId)
      .then(movie => { if (active) { setFilm(movie); setError(''); } })
      .catch(err => { if (active) { setError(apiError(err)); setFilm(null); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tmdbId]);
  return <main className="simple-page detail-film-page">
    <Link to="/catalogue">← Retour au catalogue</Link>
    {loading && <p>Chargement du film…</p>}
    {error && !loading && <p role="alert" className="simple-error">{error}</p>}
    {film && !loading && <div className="detail-film-layout">
      <div className="detail-film-image">{film.posterPath ? <img src={'https://image.tmdb.org/t/p/w500' + film.posterPath} alt={'Affiche de ' + film.title} /> : <div className="detail-film-placeholder">🎬</div>}</div>
      <div className="detail-film-info"><h1>{film.title}</h1>
        <div className="detail-film-genres">{(film.genres ?? []).map(g => <span key={g} className="detail-film-genre">{g}</span>)}</div>
        <h2>Synopsis</h2><p>{film.overview || 'Aucun synopsis disponible dans Silver.'}</p>
        <h2>Informations du film</h2>
        <p><strong>Identifiant TMDB : </strong>{film.tmdbId}</p>
        <p><strong>Sortie : </strong>{formatDate(film.releaseDate)}</p>
        <p><strong>Langue : </strong>{film.language || '—'}</p>
        <p><strong>Note : </strong>{film.voteAverage?.toFixed(1) ?? '—'} / 10</p>
        <p><strong>Votes : </strong>{film.voteCount?.toLocaleString('fr-CA') ?? '—'}</p>
        <p><strong>Popularité : </strong>{film.popularity?.toFixed(2) ?? '—'}</p>
        <p className="detail-film-source">Source TMDB, via MovieAnalytics. Ce site n'est ni approuvé ni certifié par TMDB.</p>
      </div>
    </div>}
  </main>;
}
