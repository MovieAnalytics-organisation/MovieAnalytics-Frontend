
export type FilmExemple = {
    genre: string;
    langue: string;
    note: number;
    popularite: number;
    nombreVotes: number;
  };
  
  export const genres = [
    'Action',
    'Comédie',
    'Drame',
    'Science-fiction',
    'Animation',
  ];
  
  export const langues = [
    'Anglais',
    'Français',
    'Espagnol',
    'Japonais',
    'Coréen',
  ];
  
  // Données fictives pour tester les filtres
  export const filmsExemples: FilmExemple[] = [
    { genre: 'Action', langue: 'Anglais', note: 7.5, popularite: 82, nombreVotes: 1450 },
    { genre: 'Action', langue: 'Anglais', note: 8.2, popularite: 92, nombreVotes: 2100 },
    { genre: 'Action', langue: 'Français', note: 6.9, popularite: 47, nombreVotes: 260 },
    { genre: 'Action', langue: 'Espagnol', note: 7.6, popularite: 64, nombreVotes: 480 },
  
    { genre: 'Comédie', langue: 'Français', note: 7.0, popularite: 40, nombreVotes: 180 },
    { genre: 'Comédie', langue: 'Anglais', note: 6.5, popularite: 68, nombreVotes: 800 },
    { genre: 'Comédie', langue: 'Espagnol', note: 7.2, popularite: 57, nombreVotes: 380 },
    { genre: 'Comédie', langue: 'Coréen', note: 7.8, popularite: 73, nombreVotes: 690 },
  
    { genre: 'Drame', langue: 'Japonais', note: 8.8, popularite: 76, nombreVotes: 1150 },
    { genre: 'Drame', langue: 'Français', note: 8.0, popularite: 58, nombreVotes: 620 },
    { genre: 'Drame', langue: 'Coréen', note: 8.4, popularite: 89, nombreVotes: 1900 },
    { genre: 'Drame', langue: 'Anglais', note: 7.9, popularite: 80, nombreVotes: 1600 },
  
    { genre: 'Science-fiction', langue: 'Anglais', note: 8.3, popularite: 95, nombreVotes: 2700 },
    { genre: 'Science-fiction', langue: 'Japonais', note: 7.6, popularite: 62, nombreVotes: 420 },
    { genre: 'Science-fiction', langue: 'Coréen', note: 7.9, popularite: 68, nombreVotes: 530 },
    { genre: 'Science-fiction', langue: 'Espagnol', note: 6.8, popularite: 39, nombreVotes: 90 },
  
    { genre: 'Animation', langue: 'Japonais', note: 8.6, popularite: 88, nombreVotes: 2400 },
    { genre: 'Animation', langue: 'Anglais', note: 7.8, popularite: 72, nombreVotes: 990 },
    { genre: 'Animation', langue: 'Français', note: 7.4, popularite: 51, nombreVotes: 300 },
    { genre: 'Animation', langue: 'Espagnol', note: 8.1, popularite: 66, nombreVotes: 710 },
  ];
  
  export function calculerNoteMoyenne(films: FilmExemple[]) {
    if (films.length === 0) {
      return 0;
    }
  
    let somme = 0;
  
    for (const film of films) {
      somme = somme + film.note;
    }
  
    return somme / films.length;
  }
  