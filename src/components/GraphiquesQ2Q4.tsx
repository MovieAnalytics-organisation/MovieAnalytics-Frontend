
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    Tooltip,
    Legend,
  } from 'chart.js';
  
  import type { ChartOptions } from 'chart.js';
  import { Bar, Scatter } from 'react-chartjs-2';
  
  import {
    langues,
    calculerNoteMoyenne,
  } from '../data/filmsExemples';
  
  import type { FilmExemple } from '../data/filmsExemples';
  
  ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    Tooltip,
    Legend
  );
  
  // Q2 : Notes moyennes par langue
  export function GraphiqueQ2({ films }: { films: FilmExemple[] }) {
    const languesPresentes = langues.filter((langue) =>
      films.some((film) => film.langue === langue)
    );
  
    const donnees = {
      labels: languesPresentes,
      datasets: [
        {
          label: 'Note moyenne / 10',
          data: languesPresentes.map((langue) => {
            const filmsDeLaLangue = films.filter(
              (film) => film.langue === langue
            );
  
            return calculerNoteMoyenne(filmsDeLaLangue);
          }),
          backgroundColor: '#20c9b0',
          borderRadius: 5,
        },
      ],
    };
  
    const options: ChartOptions<'bar'> = {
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
  
    return (
      <div style={{ height: '230px', marginTop: '24px' }}>
        <Bar data={donnees} options={options} />
      </div>
    );
  }
  
  // Q4 : Popularité et note
  type PointFilm = {
    x: number;
    y: number;
  };
  
  function calculerCorrelation(points: PointFilm[]): number | null {
    if (points.length < 2) {
      return null;
    }
  
    let sommeX = 0;
    let sommeY = 0;
  
    for (const point of points) {
      sommeX = sommeX + point.x;
      sommeY = sommeY + point.y;
    }
  
    const moyenneX = sommeX / points.length;
    const moyenneY = sommeY / points.length;
  
    let sommeProduits = 0;
    let sommeCarresX = 0;
    let sommeCarresY = 0;
  
    for (const point of points) {
      const differenceX = point.x - moyenneX;
      const differenceY = point.y - moyenneY;
  
      sommeProduits =
        sommeProduits + differenceX * differenceY;
  
      sommeCarresX =
        sommeCarresX + differenceX * differenceX;
  
      sommeCarresY =
        sommeCarresY + differenceY * differenceY;
    }
  
    const denominateur = Math.sqrt(
      sommeCarresX * sommeCarresY
    );
  
    if (denominateur === 0) {
      return null;
    }
  
    return sommeProduits / denominateur;
  }
  
  export function GraphiqueQ4({ films }: { films: FilmExemple[] }) {
    const points = films.map((film) => ({
      x: film.popularite,
      y: film.note,
    }));
  
    const coefficient = calculerCorrelation(points);
  
    let texteCorrelation = 'Non calculable';
  
    if (coefficient !== null) {
      texteCorrelation = coefficient.toFixed(2);
    }
  
    const donnees = {
      datasets: [
        {
          label: 'Films',
          data: points,
          backgroundColor: '#20c9b0',
          pointRadius: 6,
        },
      ],
    };
  
    const options: ChartOptions<'scatter'> = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#f1f5f9' },
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Popularité',
            color: '#aebdd2',
          },
          ticks: { color: '#aebdd2' },
        },
        y: {
          beginAtZero: true,
          max: 10,
          title: {
            display: true,
            text: 'Note / 10',
            color: '#aebdd2',
          },
          ticks: { color: '#aebdd2' },
        },
      },
    };
  
    return (
      <>
        <div style={{ height: '230px', marginTop: '24px' }}>
          <Scatter data={donnees} options={options} />
        </div>
  
        <p>
          Coefficient de corrélation :{' '}
          <strong>{texteCorrelation}</strong>
        </p>
      </>
    );
  }
  