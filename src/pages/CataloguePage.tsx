import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import { apiRequest } from '../services/api';
import { apiError, formatDate } from '../services/types';
import type { Movie, Paginated } from '../services/types';

const PAGE_SIZE = 12;
const genres = ['Action', 'Aventure', 'Animation', 'Comédie', 'Documentaire', 'Drame', 'Horreur', 'Science-Fiction', 'Thriller'];
const langues = [['fr','Français'],['en','Anglais'],['es','Espagnol'],['ja','Japonais'],['ko','Coréen']];
const langueNom = (code?: string | null) => langues.find(l => l[0] === code)?.[1] ?? code ?? '—';

export default function CataloguePage() {
  const [recherche, setRecherche] = useState('');
  const [motCle, setMotCle] = useState('');
  const [genre, setGenre] = useState('');
  const [langue, setLangue] = useState('');
  const [page, setPage] = useState(1);
  const [resultat, setResultat] = useState<Paginated<Movie> | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    let actif = true;
    const params = new URLSearchParams({page:String(page),limit:String(PAGE_SIZE)});
    if (motCle) params.set('q',motCle);
    if (genre) params.set('genre',genre);
    if (langue) params.set('language',langue);
    void Promise.resolve().then(() => { if (actif) setChargement(true); });
    apiRequest<Paginated<Movie>>('/movies?' + params)
      .then(data => { if (actif) { setResultat(data); setErreur(''); } })
      .catch(e => { if (actif) { setErreur(apiError(e)); setResultat(null); } })
      .finally(() => { if (actif) setChargement(false); });
    return () => { actif = false; };
  }, [page,motCle,genre,langue]);

  function chercher(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setChargement(true); setPage(1); setMotCle(recherche.trim());
  }

  return <main className="simple-page catalogue-page">
    <h1>Catalogue de films</h1>
    <p>Consultez les films réels de la collection Silver, avec filtres et pagination côté serveur.</p>
    <form className="simple-filters" onSubmit={chercher}>
      <input aria-label="Rechercher un titre" placeholder="Titre du film" value={recherche} onChange={e=>setRecherche(e.target.value)}/>
      <select aria-label="Genre" value={genre} onChange={e=>{setChargement(true);setGenre(e.target.value);setPage(1);}}>
        <option value="">Tous les genres</option>{genres.map(g=><option key={g} value={g}>{g}</option>)}
      </select>
      <select aria-label="Langue" value={langue} onChange={e=>{setChargement(true);setLangue(e.target.value);setPage(1);}}>
        <option value="">Toutes les langues</option>{langues.map(([code,label])=><option key={code} value={code}>{label}</option>)}
      </select>
      <button type="submit" className="simple-button">Rechercher</button>
    </form>
    <div className="catalogue-infos">
      <p>Dernière mise à jour : <strong>{formatDate(resultat?.meta.updatedAt)}</strong></p>
      <p><strong>{resultat?.meta.total.toLocaleString('fr-CA') ?? '—'}</strong> film(s)</p>
    </div>
    {chargement && <p role="status">Chargement des films…</p>}
    {erreur && !chargement && <p role="alert" className="simple-error">Erreur du backend : {erreur}</p>}
    {!chargement && !erreur && resultat?.data.length === 0 && <p>Aucun film trouvé.</p>}
    {!chargement && !erreur && Boolean(resultat?.data.length) && <div className="catalogue-table-container">
      <table className="catalogue-table">
        <thead><tr><th>Film</th><th>Genres</th><th>Langue</th><th>Sortie</th><th>Note</th><th>Votes</th><th>Détail</th></tr></thead>
        <tbody>{resultat?.data.map(film => <tr key={film.tmdbId}>
          <td className="catalogue-titre">{film.title}</td>
          <td>{film.genres?.join(', ') || '—'}</td>
          <td>{langueNom(film.language)}</td>
          <td>{film.releaseDate ? film.releaseDate.slice(0,4) : film.year ?? '—'}</td>
          <td>{film.voteAverage == null ? '—' : film.voteAverage.toFixed(1) + ' / 10'}</td>
          <td>{film.voteCount?.toLocaleString('fr-CA') ?? '—'}</td>
          <td><Link to={'/movies/' + film.tmdbId}>Voir</Link></td>
        </tr>)}</tbody>
      </table>
    </div>}
    {!chargement && !erreur && (resultat?.meta.totalPages ?? 0) > 1 && <div className="simple-pagination">
      <button type="button" disabled={page <= 1} onClick={()=>{setChargement(true);setPage(p=>Math.max(1,p-1));}}>Précédent</button>
      <span>Page {page} sur {resultat?.meta.totalPages}</span>
      <button type="button" disabled={page >= (resultat?.meta.totalPages ?? 0)} onClick={()=>{setChargement(true);setPage(p=>p+1);}}>Suivant</button>
    </div>}
  </main>;
}
