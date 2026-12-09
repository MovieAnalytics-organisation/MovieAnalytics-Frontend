
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';

import { apiRequest } from '../services/api';
import { filmsExemples } from '../data/filmsExemples';

type FilmDetail = {
  title: string;
  overview?: string | null;
  posterPath?: string | null;
  releaseDate?: string | null;
  voteAverage?: number | null;
  voteCount?: number | null;
  originalLanguage?: string | null;
  popularity?: number | null;
  genres?: (string | { name: string })[];
};

type ResultatApi = {
  id: string;
  film: FilmDetail | null;
  erreur: string;
};

export default function MovieDetailPage() {
  const { tmdbId } = useParams();

  const [resultat, setResultat] = useState<ResultatApi | null>(
    null
  );

  // Charger les vrais films quand le backend sera accessible
  useEffect(() => {
    if (!tmdbId) {
      return;
    }

    // Les films de démonstration ne font pas d'appel API
    if (!/^\d+$/.test(tmdbId)) {
      return;
    }

    let actif = true;

    apiRequest<FilmDetail>('/movies/' + tmdbId)
      .then((reponse) => {
        if (actif) {
          setResultat({
            id: tmdbId,
            film: reponse,
            erreur: '',
          });
        }
      })
      .catch(() => {
        if (actif) {
          setResultat({
            id: tmdbId,
            film: null,
            erreur: 'Impossible de charger ce film.',
          });
        }
      });

    return () => {
      actif = false;
    };
  }, [tmdbId]);

  let film: FilmDetail | null = null;
  let demonstration = false;
  let chargement = false;
  let erreur = '';

  // Lire un film fictif : demo-1, demo-2, etc.
  if (tmdbId && tmdbId.startsWith('demo-')) {
    demonstration = true;

    const numero = Number(tmdbId.slice(5));
    const exemple = filmsExemples[numero - 1];

    if (Number.isInteger(numero) && numero >= 1 && exemple) {
      film = {
        title: 'Film de démonstration ' + numero,
        overview:
          'Ce film est un exemple fictif utilisé pour tester ' +
          'la page détail de MovieAnalytics.',
        posterPath: null,
        releaseDate: null,
        voteAverage: exemple.note,
        voteCount: exemple.nombreVotes,
        originalLanguage: exemple.langue,
        popularity: exemple.popularite,
        genres: [exemple.genre],
      };
    } else {
      erreur = 'Film de démonstration introuvable.';
    }
  } else if (!tmdbId || !/^\d+$/.test(tmdbId)) {
    erreur = 'Identifiant du film invalide.';
  } else if (!resultat || resultat.id !== tmdbId) {
    chargement = true;
  } else if (resultat.erreur !== '') {
    erreur = resultat.erreur;
  } else {
    film = resultat.film;
  }

  // Chargement
  if (chargement) {
    return (
      <main className="simple-page detail-film-page">
        <p>Chargement du film...</p>
      </main>
    );
  }

  // Erreur ou film introuvable
  if (!film) {
    return (
      <main className="simple-page detail-film-page">
        <h1>Détail du film</h1>
        <p className="simple-error">
          {erreur || 'Film introuvable.'}
        </p>
        <Link to="/catalogue">← Retour au catalogue</Link>
      </main>
    );
  }

  // Préparer les genres pour l'affichage
  const nomsGenres: string[] = [];

  if (film.genres) {
    for (const genre of film.genres) {
      if (typeof genre === 'string') {
        nomsGenres.push(genre);
      } else {
        nomsGenres.push(genre.name);
      }
    }
  }

  return (
    <main className="simple-page detail-film-page">
      <Link to="/catalogue">
        ← Retour au catalogue
      </Link>

      {demonstration && (
        <p className="catalogue-demo-label">
          Données de démonstration
        </p>
      )}

      <div className="detail-film-layout">
        <div className="detail-film-image">
          {film.posterPath ? (
            <img
              src={
                'https://image.tmdb.org/t/p/w500' +
                film.posterPath
              }
              alt={'Affiche de ' + film.title}
            />
          ) : (
            <div className="detail-film-placeholder">
              🎬
            </div>
          )}
        </div>

        <div className="detail-film-info">
          <h1>{film.title}</h1>

          <div className="detail-film-genres">
            {nomsGenres.map((genre) => (
              <span className="detail-film-genre" key={genre}>
                {genre}
              </span>
            ))}
          </div>

          <h2>Synopsis</h2>
          <p>
            {film.overview || 'Aucun synopsis disponible.'}
          </p>

          <h2>Informations du film</h2>

          <p>
            <strong>Date de sortie : </strong>
            {film.releaseDate || 'Non disponible'}
          </p>

          <p>
            <strong>Langue originale : </strong>
            {film.originalLanguage || 'Non disponible'}
          </p>

          <p>
            <strong>Note moyenne : </strong>
            {film.voteAverage != null
              ? film.voteAverage.toFixed(1) + ' / 10'
              : 'Non disponible'}
          </p>

          <p>
            <strong>Nombre de votes : </strong>
            {film.voteCount != null
              ? film.voteCount
              : 'Non disponible'}
          </p>

          <p>
            <strong>Popularité : </strong>
            {film.popularity != null
              ? film.popularity
              : 'Non disponible'}
          </p>

          <p className="detail-film-source">
            Données fournies par TMDB pour les films réels.
          </p>
        </div>
      </div>
    </main>
  );
}
