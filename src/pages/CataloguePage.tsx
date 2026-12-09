
import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link } from 'react-router';

import { apiRequest } from '../services/api';
import { filmsExemples } from '../data/filmsExemples';

// Mettre false quand le backend sera disponible
const MODE_DEMO = true;
const FILMS_PAR_PAGE = 8;

type Film = {
  tmdbId?: number | null;
  demoId?: number;
  title: string;
  genre?: string | null;
  originalLanguage?: string | null;
  releaseDate?: string | null;
  voteAverage?: number | null;
  voteCount?: number | null;
};

type Reponse = {
  data: Film[];
  meta: {
    totalPages: number;
    updatedAt?: string;
  };
};

// Convertir le nom de la langue en code
function codeLangue(langue: string) {
  if (langue === 'Anglais') return 'en';
  if (langue === 'Français') return 'fr';
  if (langue === 'Espagnol') return 'es';
  if (langue === 'Japonais') return 'ja';
  if (langue === 'Coréen') return 'ko';

  return langue;
}

// Afficher le nom de la langue
function afficherLangue(code: string | null | undefined) {
  if (code === 'en') return 'Anglais';
  if (code === 'fr') return 'Français';
  if (code === 'es') return 'Espagnol';
  if (code === 'ja') return 'Japonais';
  if (code === 'ko') return 'Coréen';

  if (code) return code;

  return '—';
}

// Données fictives provenant de l'issue #64
const filmsDemo: Film[] = filmsExemples.map((film, index) => {
  return {
    tmdbId: null,
    demoId: index + 1,
    title: 'Film de démonstration ' + (index + 1),
    genre: film.genre,
    originalLanguage: codeLangue(film.langue),
    releaseDate: null,
    voteAverage: film.note,
    voteCount: film.nombreVotes,
  };
});

export default function CataloguePage() {
  const [recherche, setRecherche] = useState('');
  const [motCle, setMotCle] = useState('');
  const [genre, setGenre] = useState('');
  const [langue, setLangue] = useState('');

  const [page, setPage] = useState(1);
  const [filmsApi, setFilmsApi] = useState<Film[]>([]);
  const [totalPagesApi, setTotalPagesApi] = useState(1);

  const [dateMiseAJour, setDateMiseAJour] = useState<
    string | null
  >(null);

  const [chargement, setChargement] = useState(!MODE_DEMO);
  const [erreur, setErreur] = useState('');
  const [relance, setRelance] = useState(0);

  // Charger les films depuis le backend en mode réel
  useEffect(() => {
    if (MODE_DEMO) {
      return;
    }

    let actif = true;

    const params = new URLSearchParams();

    params.set('page', String(page));
    params.set('limit', String(FILMS_PAR_PAGE));

    if (motCle !== '') {
      params.set('q', motCle);
    }

    if (genre !== '') {
      params.set('genre', genre);
    }

    if (langue !== '') {
      params.set('language', langue);
    }

    apiRequest<Reponse>('/movies?' + params.toString())
      .then((reponse) => {
        if (actif) {
          setFilmsApi(reponse.data);
          setTotalPagesApi(reponse.meta.totalPages);
          setDateMiseAJour(reponse.meta.updatedAt ?? null);
          setErreur('');
          setChargement(false);
        }
      })
      .catch(() => {
        if (actif) {
          setErreur('Impossible de charger les films.');
          setChargement(false);
        }
      });

    return () => {
      actif = false;
    };
  }, [page, motCle, genre, langue, relance]);

  // Rechercher un film
  function chercher(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setMotCle(recherche.trim());
    setPage(1);
    setRelance(relance + 1);

    if (!MODE_DEMO) {
      setChargement(true);
    }
  }

  // Changer de page
  function changerPage(nouvellePage: number) {
    if (nouvellePage < 1) {
      return;
    }

    setPage(nouvellePage);

    if (!MODE_DEMO) {
      setChargement(true);
    }
  }

  // Sélectionner les films à afficher
  let filmsAffiches = filmsApi;
  let totalPages = totalPagesApi;
  let totalFilms: number | null = null;

  if (MODE_DEMO) {
    const filmsFiltres = filmsDemo.filter((film) => {
      if (motCle !== '') {
        const titre = film.title.toLowerCase();

        if (!titre.includes(motCle.toLowerCase())) {
          return false;
        }
      }

      if (genre !== '') {
        if (film.genre !== genre) {
          return false;
        }
      }

      if (langue !== '') {
        if (film.originalLanguage !== langue) {
          return false;
        }
      }

      return true;
    });

    totalFilms = filmsFiltres.length;

    totalPages = Math.max(
      1,
      Math.ceil(filmsFiltres.length / FILMS_PAR_PAGE)
    );

    const debut = (page - 1) * FILMS_PAR_PAGE;
    const fin = debut + FILMS_PAR_PAGE;

    filmsAffiches = filmsFiltres.slice(debut, fin);
  }

  // Date de dernière mise à jour
  let texteMiseAJour = 'Non disponible';

  if (!MODE_DEMO && dateMiseAJour) {
    const date = new Date(dateMiseAJour);

    if (!Number.isNaN(date.getTime())) {
      texteMiseAJour = date.toLocaleString('fr-CA');
    }
  }

  return (
    <main className="simple-page catalogue-page">
      <h1>Catalogue de films</h1>

      <p>
        Recherchez un film et explorez les données du catalogue.
      </p>

      {MODE_DEMO && (
        <p className="catalogue-demo-label">
          Données de démonstration
        </p>
      )}

      {/* Recherche et filtres */}
      <form className="simple-filters" onSubmit={chercher}>
        <input
          type="text"
          placeholder="Titre du film"
          aria-label="Rechercher un film"
          value={recherche}
          onChange={(event) => setRecherche(event.target.value)}
        />

        <select
          aria-label="Genre"
          value={genre}
          onChange={(event) => {
            setGenre(event.target.value);
            setPage(1);

            if (!MODE_DEMO) {
              setChargement(true);
            }
          }}
        >
          <option value="">Tous les genres</option>
          <option value="Action">Action</option>
          <option value="Comédie">Comédie</option>
          <option value="Drame">Drame</option>
          <option value="Science-fiction">
            Science-fiction
          </option>
          <option value="Animation">Animation</option>
        </select>

        <select
          aria-label="Langue"
          value={langue}
          onChange={(event) => {
            setLangue(event.target.value);
            setPage(1);

            if (!MODE_DEMO) {
              setChargement(true);
            }
          }}
        >
          <option value="">Toutes les langues</option>
          <option value="en">Anglais</option>
          <option value="fr">Français</option>
          <option value="es">Espagnol</option>
          <option value="ja">Japonais</option>
          <option value="ko">Coréen</option>
        </select>

        <button
          type="submit"
          className="simple-button"
        >
          Rechercher
        </button>
      </form>

      {/* Informations du catalogue */}
      <div className="catalogue-infos">
        <p>
          Dernière mise à jour des données :{' '}
          <strong>{texteMiseAJour}</strong>
        </p>

        {totalFilms !== null && (
          <p>
            <strong>{totalFilms}</strong> film(s) trouvé(s)
          </p>
        )}
      </div>

      {/* Messages */}
      {chargement && (
        <p>Chargement des films...</p>
      )}

      {erreur !== '' && !chargement && (
        <p className="simple-error">
          {erreur}
        </p>
      )}

      {!chargement &&
        erreur === '' &&
        filmsAffiches.length === 0 && (
          <p>Aucun film trouvé.</p>
        )}

      {/* Tableau paginé */}
      {!chargement &&
        erreur === '' &&
        filmsAffiches.length > 0 && (
          <div className="catalogue-table-container">
            <table className="catalogue-table">
              <thead>
                <tr>
                  <th>Film</th>
                  <th>Genre</th>
                  <th>Langue</th>
                  <th>Sortie</th>
                  <th>Note</th>
                  <th>Votes</th>
                  <th>Détail</th>
                </tr>
              </thead>

              <tbody>
                {filmsAffiches.map((film, index) => (
                  <tr
                    key={
                      String(film.demoId) +
                      '-' +
                      String(film.tmdbId) +
                      '-' +
                      index
                    }
                  >
                    <td className="catalogue-titre">
                      {film.title}
                    </td>

                    <td>
                      {film.genre ?? '—'}
                    </td>

                    <td>
                      {afficherLangue(film.originalLanguage)}
                    </td>

                    <td>
                      {film.releaseDate
                        ? film.releaseDate.slice(0, 4)
                        : '—'}
                    </td>

                    <td>
                      {film.voteAverage != null
                        ? '⭐ ' + film.voteAverage.toFixed(1)
                        : '—'}
                    </td>

                    <td>
                      {film.voteCount != null
                        ? film.voteCount
                        : '—'}
                    </td>

                    {/* Lien vers la page détail */}
                    <td>
                      {film.demoId != null && (
                        <Link
                          to={'/movies/demo-' + film.demoId}
                        >
                          Voir (démo)
                        </Link>
                      )}

                      {film.tmdbId != null && (
                        <Link
                          to={'/movies/' + film.tmdbId}
                        >
                          Voir
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      {/* Pagination */}
      {!chargement &&
        erreur === '' &&
        totalPages > 1 && (
          <div className="simple-pagination">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => changerPage(page - 1)}
            >
              Précédent
            </button>

            <span>
              Page {page} sur {totalPages}
            </span>

            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => changerPage(page + 1)}
            >
              Suivant
            </button>
          </div>
        )}
    </main>
  );
}
