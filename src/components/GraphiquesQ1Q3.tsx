
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Tooltip,
    Legend,
  } from 'chart.js';
  
  import type { ChartOptions } from 'chart.js';
  import { Bar } from 'react-chartjs-2';
  
  import {
    genres,
    filmsExemples,
    calculerNoteMoyenne,
  } from '../data/filmsExemples';
  
  import type { FilmExemple } from '../data/filmsExemples';
  
  ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Tooltip,
    Legend
  );
  
  const optionsQ1: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: '#f1f5f9' },
      },
    },
    scales: {
      x: {
        ticks: { color: '#aebdd2' },
      },
      y: {
        beginAtZero: true,
        ticks: {
          color: '#aebdd2',
          precision: 0,
        },
      },
    },
  };
  
  const optionsQ3: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: '#f1f5f9' },
      },
    },
    scales: {
      x: {
        ticks: { color: '#aebdd2' },
      },
      y: {
        beginAtZero: true,
        max: 10,
        ticks: { color: '#aebdd2' },
      },
    },
  };
  
  // Q1 : Nombre de films par genre
  export function GraphiqueQ1({ films }: { films: FilmExemple[] }) {
    const genresPresents = genres.filter((genre) =>
      films.some((film) => film.genre === genre)
    );
  
    const donnees = {
      labels: genresPresents,
      datasets: [
        {
          label: 'Nombre de films',
          data: genresPresents.map((genre) =>
            films.filter((film) => film.genre === genre).length
          ),
          backgroundColor: '#20c9b0',
          borderRadius: 5,
        },
      ],
    };
  
    return (
      <div style={{ height: '230px', marginTop: '24px' }}>
        <Bar data={donnees} options={optionsQ1} />
      </div>
    );
  }
  
  // Q3 : Notes moyennes par genre
  export function GraphiqueQ3({ films }: { films: FilmExemple[] }) {
    const genresPresents = genres.filter((genre) =>
      films.some((film) => film.genre === genre)
    );
  
    const reference = calculerNoteMoyenne(filmsExemples);
  
    const donnees = {
      labels: genresPresents,
      datasets: [
        {
          label: 'Note moyenne du genre',
          data: genresPresents.map((genre) => {
            const filmsDuGenre = films.filter(
              (film) => film.genre === genre
            );
  
            return calculerNoteMoyenne(filmsDuGenre);
          }),
          backgroundColor: '#20c9b0',
          borderRadius: 5,
        },
        {
          label: 'Référence : tous les films',
          data: genresPresents.map(() => reference),
          backgroundColor: '#71839c',
          borderRadius: 5,
        },
      ],
    };
  
    return (
      <div style={{ height: '230px', marginTop: '24px' }}>
        <Bar data={donnees} options={optionsQ3} />
      </div>
    );
  }
  