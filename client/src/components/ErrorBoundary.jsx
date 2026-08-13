import React from 'react';
import { TriangleAlert } from 'lucide-react';

/**
 * Empêche un composant défaillant d'afficher une page entièrement blanche.
 * En développement, le détail technique est conservé pour faciliter le diagnostic.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { erreur: null };
  }

  static getDerivedStateFromError(erreur) {
    return { erreur };
  }

  componentDidCatch(erreur, informations) {
    console.error('Erreur dans l’interface SOI Trésor Madagascar :', erreur, informations);
  }

  render() {
    if (!this.state.erreur) return this.props.children;

    return (
      <div className="erreur-fatale">
        <div className="erreur-fatale-carte">
          <TriangleAlert />
          <h1>L’interface a rencontré un problème</h1>
          <p>{this.state.erreur.message || 'Une erreur inattendue est survenue.'}</p>
          <button onClick={() => window.location.reload()}>Recharger l’application</button>
        </div>
      </div>
    );
  }
}
