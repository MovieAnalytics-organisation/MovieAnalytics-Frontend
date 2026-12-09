
import { useState } from 'react';
import { Link } from 'react-router';

import KpiSection from '../components/KpiSection';

import {
  GraphiqueQ1,
  GraphiqueQ3,
} from '../components/GraphiquesQ1Q3';

import {
  GraphiqueQ2,
  GraphiqueQ4,
} from '../components/GraphiquesQ2Q4';

import {
  filmsExemples,
  genres,
  langues,
} from '../data/filmsExemples';

export default function DashboardPage() {
  const [genre, setGenre] = useState('Tous');
  const [langue, setLangue] = useState('Toutes');
  const [minVotes, setMinVotes] = useState(0);

  // Appliquer les filtres
  const filmsFiltres = filmsExemples.filter((film) => {
    if (genre !== 'Tous' && film.genre !== genre) {
      return false;
    }

    if (langue !== 'Toutes' && film.langue !== langue) {
      return false;
    }

    if (film.nombreVotes < minVotes) {
      return false;
    }

    return true;
  });

  function reinitialiserFiltres() {
    setGenre('Tous');
    setLangue('Toutes');
    setMinVotes(0);
  }

  return (
    <main className="dashboard">
      {/* Accueil */}
      <section className="hero">
        <span className="eyebrow">MOVIEANALYTICS</span>

        <h1>
          Le cinéma raconté
          <br />
          <span>par les données.</span>
        </h1>

        <p>
          Découvrez le cinéma autrement ! Explorez des milliers
          de films, comparez les notes et les genres, et plongez
          dans les tendances qui passionnent les cinéphiles.
        </p>

        <div className="hero-actions">
          <Link to="/catalogue" className="btn-primary">
            Explorer les films →
          </Link>

          <a href="#analyses" className="btn-secondary">
            Voir les analyses
          </a>
        </div>
      </section>

      {/* KPI */}
      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2>Vue d'ensemble</h2>
            <p>Les indicateurs clés du catalogue</p>
          </div>

          <span className="section-tag">
            Statistiques du cinéma
          </span>
        </div>

        <KpiSection films={filmsFiltres} />
      </section>

      {/* Graphiques */}
      <section id="analyses" className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2>Explorez les tendances du cinéma</h2>
            <p>
              Découvrez les statistiques et tendances
              de notre catalogue de films.
            </p>
          </div>
        </div>

        {/* Filtres */}
        <div className="filtres">
          <label htmlFor="filtre-genre">
            Genre
            <select
              id="filtre-genre"
              value={genre}
              onChange={(event) => setGenre(event.target.value)}
            >
              <option value="Tous">Tous les genres</option>

              {genres.map((nom) => (
                <option key={nom} value={nom}>
                  {nom}
                </option>
              ))}
            </select>
          </label>

          <label htmlFor="filtre-langue">
            Langue
            <select
              id="filtre-langue"
              value={langue}
              onChange={(event) => setLangue(event.target.value)}
            >
              <option value="Toutes">Toutes les langues</option>

              {langues.map((nom) => (
                <option key={nom} value={nom}>
                  {nom}
                </option>
              ))}
            </select>
          </label>

          <label htmlFor="filtre-votes">
            Nombre minimal de votes
            <select
              id="filtre-votes"
              value={minVotes}
              onChange={(event) =>
                setMinVotes(Number(event.target.value))
              }
            >
              <option value={0}>Tous les votes</option>
              <option value={100}>100 votes</option>
              <option value={500}>500 votes</option>
              <option value={1000}>1 000 votes</option>
            </select>
          </label>

          <button
            type="button"
            className="bouton-reinitialiser"
            onClick={reinitialiserFiltres}
          >
            Réinitialiser
          </button>
        </div>

        <p className="resultat-filtres">
          {filmsFiltres.length} film(s) correspondent aux filtres.
          Données de démonstration.
        </p>

        {filmsFiltres.length === 0 ? (
          <p className="message-vide">
            Aucun film ne correspond à ces filtres.
            Essayez de modifier vos critères.
          </p>
        ) : (
          <div className="charts-grid">
            {/* Q1 */}
            <article className="chart-card">
              <h3>Les genres les plus représentés</h3>
              <p>
                Nombre de films par genre.
              </p>
              <span className="section-tag">
                Données de démonstration
              </span>
              <GraphiqueQ1 films={filmsFiltres} />
            </article>

            {/* Q2 */}
            <article className="chart-card">
              <h3>Les langues des films les mieux notés</h3>
              <p>
                Notes moyennes selon la langue originale.
              </p>
              <span className="section-tag">
                Données de démonstration
              </span>
              <GraphiqueQ2 films={filmsFiltres} />
            </article>

            {/* Q3 */}
            <article className="chart-card">
              <h3>Les genres les mieux notés</h3>
              <p>
                Notes moyennes par genre comparées
                à la moyenne de référence.
              </p>
              <span className="section-tag">
                Données de démonstration
              </span>
              <GraphiqueQ3 films={filmsFiltres} />
            </article>

            {/* Q4 */}
            <article className="chart-card">
              <h3>Popularité et qualité des films</h3>
              <p>
                Relation entre popularité et note moyenne.
              </p>
              <span className="section-tag">
                Données de démonstration
              </span>
              <GraphiqueQ4 films={filmsFiltres} />
            </article>
          </div>
        )}
      </section>
    </main>
  );
}
