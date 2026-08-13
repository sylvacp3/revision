import React, { useEffect, useState } from 'react';
import { LogIn, LockKeyhole, UserRound, UserPlus, ArrowLeft } from 'lucide-react';
import { api } from '../services/api';
import Logo from '../components/Logo';

const vide = { matricule: '', nom: '', prenom: '', poste: '', role_id: '', email: '', telephone: '', mot_de_passe: '' };

export default function Connexion({ connecter }) {
  const [mode, setMode] = useState('connexion');
  const [nom, setNom] = useState('');
  const [mot, setMot] = useState('');
  const [form, setForm] = useState(vide);
  const [roles, setRoles] = useState([]);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');
  const [charge, setCharge] = useState(false);

  useEffect(() => { api.listerRolesPublics().then(setRoles).catch(() => {}); }, []);

  const connexion = async evenement => {
    evenement.preventDefault(); setCharge(true); setErreur('');
    try { await connecter(nom, mot); } catch (cause) { setErreur(cause.message); } finally { setCharge(false); }
  };

  const inscription = async evenement => {
    evenement.preventDefault(); setCharge(true); setErreur('');
    try {
      const resultat = await api.inscription(form);
      setMessage(`Demande envoyée. Votre identifiant sera « ${resultat.nom_utilisateur} » après validation de l’administrateur.`);
      setForm(vide);
    } catch (cause) { setErreur(cause.message); } finally { setCharge(false); }
  };

  return <div className="connexion-page">
    <div className="connexion-brand"><Logo grand /><h1>SOI Trésor Madagascar</h1><p>Direction de la Comptabilité Publique</p><span>Gestion des ressources matérielles — SOI</span></div>
    {mode === 'connexion' ? <form className="connexion-carte" onSubmit={connexion}>
      <div className="connexion-icone"><LockKeyhole /></div><h2>Connexion à SOI Trésor Madagascar</h2><p>Utilisez votre compte administrateur ou employé.</p>
      {erreur && <div className="erreur-login">{erreur}</div>}
      <label>Nom d’utilisateur<div><UserRound /><input value={nom} onChange={e => setNom(e.target.value)} required autoFocus placeholder="Votre identifiant" /></div></label>
      <label>Mot de passe<div><LockKeyhole /><input type="password" value={mot} onChange={e => setMot(e.target.value)} required placeholder="Votre mot de passe" /></div></label>
      <button disabled={charge}><LogIn />{charge ? 'Connexion...' : 'Se connecter'}</button>
      <button type="button" className="creer-compte" onClick={() => { setMode('inscription'); setErreur(''); }}><UserPlus />Créer un compte employé</button>
      <small>Administrateur initial : admin / Admin@123</small>
    </form> : <form className="connexion-carte inscription-carte" onSubmit={inscription}>
      <button type="button" className="retour-login" onClick={() => { setMode('connexion'); setMessage(''); setErreur(''); }}><ArrowLeft />Retour à la connexion</button>
      <h2>Demander un compte</h2><p>Réservé aux employés du SOI. L’administrateur devra approuver votre demande.</p>
      {erreur && <div className="erreur-login">{erreur}</div>}{message && <div className="succes-login">{message}</div>}
      <div className="inscription-grille">
        <label>Matricule *<input value={form.matricule} onChange={e => setForm({ ...form, matricule: e.target.value })} required /></label>
        <label>Nom *<input value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} required /></label>
        <label>Prénom<input value={form.prenom} onChange={e => setForm({ ...form, prenom: e.target.value })} /></label>
        <label>Poste *<input value={form.poste} onChange={e => setForm({ ...form, poste: e.target.value })} required /></label>
        <label>Rôle *<select value={form.role_id} onChange={e => setForm({ ...form, role_id: e.target.value })} required><option value="">Sélectionner...</option>{roles.map(role => <option key={role.id} value={role.id}>{role.nom}</option>)}</select></label>
        <label>E-mail<input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
        <label>Téléphone<input value={form.telephone} onChange={e => setForm({ ...form, telephone: e.target.value })} /></label>
        <label className="pleine-largeur">Mot de passe souhaité *<input type="password" minLength="8" value={form.mot_de_passe} onChange={e => setForm({ ...form, mot_de_passe: e.target.value })} required /><small>Au moins 8 caractères</small></label>
      </div>
      <button disabled={charge}><UserPlus />{charge ? 'Envoi...' : 'Envoyer la demande'}</button>
    </form>}
  </div>;
}
