
import {
    calculerNoteMoyenne,
  } from '../data/filmsExemples';
  
  import type { FilmExemple } from '../data/filmsExemples';
  
  export default function KpiSection({
    films,
  }: {
    films: FilmExemple[];
  }) {
    const nombreFilms = films.length;
  
    let filmsBienNotes = 0;
  
    for (const film of films) {
      if (film.note >= 8) {
        filmsBienNotes = filmsBienNotes + 1;
      }
    }
  
    let noteAffichee = '—';
  
    if (nombreFilms > 0) {
      const moyenne = calculerNoteMoyenne(films);
      noteAffichee = moyenne.toFixed(1) + ' / 10';
    }
  
    return (
      <>
        <p className="section-tag">
          Données de démonstration
        </p>
  
        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-icon">🎬</span>
            <h3>Films analysés</h3>
  
            <div className="kpi-value">
              {nombreFilms}
            </div>
  
            <p>Nombre de films correspondant aux filtres</p>
          </div>
  
          <div className="kpi-card">
            <span className="kpi-icon">⭐</span>
            <h3>Note moyenne</h3>
  
            <div className="kpi-value">
              {noteAffichee}
            </div>
  
            <p>Moyenne des évaluations des films filtrés</p>
          </div>
  
          <div className="kpi-card">
            <span className="kpi-icon">🏆</span>
            <h3>Films bien notés</h3>
  
            <div className="kpi-value">
              {filmsBienNotes}
            </div>
  
            <p>Films ayant une note de 8/10 ou plus</p>
          </div>
        </div>
      </>
    );
  }
  