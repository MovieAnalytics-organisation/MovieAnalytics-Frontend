import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { apiRequest } from '../services/api';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  async function sinscrire(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (password !== confirmation) {
      setErreur('Les mots de passe ne sont pas identiques.');
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setErreur('Le mot de passe doit contenir au maximum 72 octets.');
      return;
    }

    setErreur('');
    setChargement(true);
    try {
      // Le DTO NestJS CreateUserDto n'accepte que email et password.
      await apiRequest('/users', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      navigate('/login');
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : 'Inscription impossible. Vérifiez la connexion au serveur.'
      );
    } finally {
      setChargement(false);
    }
  }

  return (
    <main className="simple-page">
      <div className="simple-card">
        <h1>Créer un compte</h1>
        <p>Inscrivez-vous pour accéder à MovieAnalytics.</p>
        <form className="simple-form" onSubmit={sinscrire}>
          <label htmlFor="register-email">Adresse courriel</label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="register-password">Mot de passe</label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />

          <label htmlFor="register-confirm">Confirmer le mot de passe</label>
          <input
            id="register-confirm"
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            minLength={8}
            required
          />

          {erreur && <p className="simple-error" role="alert">{erreur}</p>}
          <button type="submit" className="simple-button" disabled={chargement}>
            {chargement ? 'Inscription…' : "S'inscrire"}
          </button>
        </form>

        <p>Déjà un compte ? <Link to="/login">Se connecter</Link></p>
      </div>
    </main>
  );
}
