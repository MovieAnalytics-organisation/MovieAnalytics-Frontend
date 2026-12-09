import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { apiRequest, formatDate, formatNombre } from '../services/api';
import type { Movie } from '../services/api';

export default function MovieDetailPage() {
  const { tmdbId } = useParams();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tmdbId || !/^\d+$/.test(tmdbId)) return;
    let active = true;
    apiRequest<Movie>('/movies/' + encodeURIComponent(tmdbId))
      .then(data => { if (active) { setMovie(data); setError(''); } })
      .catch(err => { if (active) { setMovie(null); setError(err instanceof Error ? err.message : 'Film introuvable.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tmdbId]);

  if (!tmdbId || !/^\d+$/.test(tmdbId)) return <main className="simple-page"><h1>Film introuvable</h1><Link to="/catalogue">Retour au catalogue</Link></main>;
  if (loading) return <main className="simple-page"><p role="status">Chargement du film…</p></main>;
  if (!movie) return <main className="simple-page"><h1>Film introuvable</h1><p className="simple-error" role="alert">{error}</p><Link to="/catalogue">Retour au catalogue</Link></main>;

  return <main className="simple-page detail-film-page">
    <Link to="/catalogue">← Retour au catalogue</Link>
    <div className="detail-film-layout">
      <div className="detail-film-image">
        {movie.posterPath
          ? <img src={'https://image.tmdb.org/t/p/w500' + movie.posterPath} alt={'Affiche de ' + movie.title}/>
          : <div className="detail-film-placeholder">🎬</div>}
      </div>
      <div className="detail-film-info">
        <h1>{movie.title}</h1>
        <div className="detail-film-genres">{(movie.genres ?? []).map(genre => <span className="detail-film-genre" key={genre}>{genre}</span>)}</div>
        <h2>Synopsis</h2>
        <p>{movie.overview || 'Aucun synopsis disponible dans les données Silver.'}</p>
        <h2>Informations du film</h2>
        <p><strong>Identifiant TMDB : </strong>{movie.tmdbId}</p>
        <p><strong>Date de sortie : </strong>{movie.releaseDate ? movie.releaseDate.slice(0, 10) : '—'}</p>
        <p><strong>Langue originale : </strong>{movie.language ?? '—'}</p>
        <p><strong>Note moyenne : </strong>{movie.voteAverage == null ? '—' : movie.voteAverage.toFixed(1) + ' / 10'}</p>
        <p><strong>Nombre de votes : </strong>{formatNombre(movie.voteCount)}</p>
        <p><strong>Popularité : </strong>{movie.popularity == null ? '—' : movie.popularity.toFixed(2)}</p>
        <p><strong>Réalisation : </strong>{movie.director ?? '—'}</p>
        <p><strong>Durée : </strong>{movie.runtime == null ? '—' : movie.runtime + ' min'}</p>
        <p><strong>Mise à jour : </strong>{formatDate(movie.updatedAt)}</p>
        <p className="detail-film-source">Données provenant du catalogue Silver, source TMDB. Ce produit utilise l'API TMDB mais n'est ni approuvé ni certifié par TMDB.</p>
      </div>
    </div>
  </main>;
}
