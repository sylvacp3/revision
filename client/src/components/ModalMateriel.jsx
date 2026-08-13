import { X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
const vide = { reference:'', designation:'', categorie:'Informatique', marque:'', modele:'', numero_serie:'', statut:'Disponible', localisation:'Dépôt SOI', beneficiaire:'', date_acquisition:'', valeur:'', quantite_total:1, quantite_disponible:1 };
export default function ModalMateriel({ materiel, fermer, enregistrer }) {
  const [form, setForm] = useState(vide);
  useEffect(() => setForm(materiel ? { ...vide, ...materiel, date_acquisition: materiel.date_acquisition?.slice(0,10) || '' } : vide), [materiel]);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  return <div className="overlay" onMouseDown={e => e.target === e.currentTarget && fermer()}><form className="modal" onSubmit={async e => { e.preventDefault(); try { await enregistrer(form); } catch { /* L’alerte globale affiche déjà le message. */ } }}>
    <div className="modal-titre"><div><h2>{materiel ? 'Modifier le matériel' : 'Nouveau matériel'}</h2><p>Renseignez les informations d’identification.</p></div><button type="button" className="icone" onClick={fermer}><X/></button></div>
    <div className="grille-form">
      <label>Référence *<input name="reference" value={form.reference} onChange={change} required placeholder="DCP-INFO-001"/></label>
      <label>Désignation *<input name="designation" value={form.designation} onChange={change} required placeholder="Ordinateur portable"/></label>
      <label>Catégorie *<select name="categorie" value={form.categorie} onChange={change}><option>Informatique</option><option>Impression</option><option>Réseau</option><option>Mobile</option><option>Énergie</option><option>Mobilier</option></select></label>
      <label>Marque<input name="marque" value={form.marque || ''} onChange={change}/></label><label>Modèle<input name="modele" value={form.modele || ''} onChange={change}/></label>
      <label>N° de série<input name="numero_serie" value={form.numero_serie || ''} onChange={change}/></label><label>Date d’acquisition<input type="date" name="date_acquisition" value={form.date_acquisition || ''} onChange={change}/></label>
      <label>Valeur (Ar)<input type="number" name="valeur" value={form.valeur || ''} onChange={change}/></label>
      <label>Quantité entrée au dépôt *<input type="number" min="1" name="quantite_total" value={form.quantite_total || 1} onChange={change} required/></label>
      {!materiel&&<div className="info-depot">Ce matériel sera enregistré au <b>Dépôt SOI</b>, sans bénéficiaire.</div>}
    </div><div className="modal-actions"><button type="button" className="secondaire" onClick={fermer}>Annuler</button><button className="primaire">{materiel ? 'Enregistrer' : 'Ajouter au dépôt'}</button></div>
  </form></div>;
}
