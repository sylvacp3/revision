import React, { useState } from 'react';
import { ArrowLeftRight, Plus, RotateCcw, UserRound, MapPin } from 'lucide-react';
import ModalOperation from '../components/ModalOperation';

const initial={materiel_id:'',employe_id:'',quantite:1,service:'Service de l’Organisation de l’Informatique',localisation:'Bureau SOI',date_affectation:new Date().toISOString().slice(0,10),notes:''};
export default function Affectations({ materiels, employes, affectations, creer, restituer }) {
  const [ouvert,setOuvert]=useState(false); const [form,setForm]=useState(initial);
  const [restitution,setRestitution]=useState(null); const [motDePasse,setMotDePasse]=useState('');
  const disponibles=materiels.filter(m=>Number(m.quantite_disponible)>0);
  const employesActifs=employes.filter(e=>e.actif);
  const materielSelectionne=disponibles.find(m=>m.id===Number(form.materiel_id));
  const change=e=>setForm({...form,[e.target.name]:e.target.value});
  const envoyer=async e=>{e.preventDefault();try{await creer(form);setOuvert(false);setForm(initial)}catch{/* L'alerte globale affiche déjà le message. */}};
  const confirmerRestitution=async e=>{e.preventDefault();try{await restituer(restitution.id,motDePasse);setRestitution(null);setMotDePasse('')}catch{/* La fenêtre reste ouverte et l'alerte globale affiche le message. */}};
  return <section className="module-page">
    <div className="module-entete"><div><span className="sur-titre">MOUVEMENTS DU PARC</span><h2>Affectations</h2><p>Attribuez un équipement à un agent et conservez son historique.</p></div><button className="primaire" disabled={!disponibles.length} onClick={()=>setOuvert(true)}><Plus/>Nouvelle affectation</button></div>
    <div className="resume-ligne"><div><ArrowLeftRight/><span><b>{affectations.filter(a=>a.statut==='En cours').reduce((s,a)=>s+Number(a.quantite||1),0)}</b>Unités affectées</span></div><div><UserRound/><span><b>{new Set(affectations.filter(a=>a.statut==='En cours').map(a=>a.employe_id||a.beneficiaire)).size}</b>Bénéficiaires</span></div><div><MapPin/><span><b>{materiels.reduce((s,m)=>s+Number(m.quantite_disponible||0),0)}</b>Unités au dépôt</span></div></div>
    <div className="table-wrap"><table><thead><tr><th>Matériel</th><th>Bénéficiaire</th><th>Quantité</th><th>Service</th><th>Date</th><th>Localisation</th><th>Statut</th><th></th></tr></thead><tbody>{affectations.map(a=><tr key={a.id}><td><b>{a.reference||materiels.find(m=>m.id===a.materiel_id)?.reference}</b><small className="sous-ligne">{a.designation||materiels.find(m=>m.id===a.materiel_id)?.designation}</small></td><td>{a.employe_nom||a.beneficiaire}</td><td><b>{a.quantite||1}</b></td><td>{a.service}</td><td>{new Date(a.date_affectation).toLocaleDateString('fr-FR')}</td><td>{a.localisation||'—'}</td><td><span className={`badge ${a.statut==='En cours'?'affecté':'disponible'}`}>{a.statut}</span></td><td>{a.statut==='En cours'&&<button className="action-texte" onClick={()=>setRestitution(a)}><RotateCcw/>Restituer</button>}</td></tr>)}</tbody></table>{!affectations.length&&<div className="etat-vide"><ArrowLeftRight/><b>Aucune affectation</b><span>Les nouvelles affectations apparaîtront ici.</span></div>}</div>
    {ouvert&&<ModalOperation titre="Nouvelle affectation" sousTitre="Sélectionnez le matériel et son bénéficiaire." fermer={()=>setOuvert(false)} soumettre={envoyer} bouton="Affecter">
      <label>Matériel disponible au dépôt *<select name="materiel_id" value={form.materiel_id} onChange={change} required><option value="">Sélectionner...</option>{disponibles.map(m=><option key={m.id} value={m.id}>{m.reference} — {m.designation} ({m.quantite_disponible} disponible(s))</option>)}</select></label>
      <label>Bénéficiaire SOI *<select name="employe_id" value={form.employe_id} onChange={change} required><option value="">Sélectionner un employé...</option>{employesActifs.map(e=><option key={e.id} value={e.id}>{e.prenom} {e.nom} — {e.poste}</option>)}</select></label>
      <label>Nombre à affecter *<input type="number" name="quantite" min="1" max={materielSelectionne?.quantite_disponible||1} value={form.quantite} onChange={change} required/><small className="aide-champ">Stock disponible : {materielSelectionne?.quantite_disponible||0}</small></label>
      <label>Service / Direction *<input name="service" value={form.service} onChange={change} required placeholder="Service d’affectation"/></label>
      <label>Localisation<input name="localisation" value={form.localisation} onChange={change} placeholder="Bureau, étage..."/></label>
      <label>Date d’affectation<input type="date" name="date_affectation" value={form.date_affectation} onChange={change}/></label>
      <label>Observation<input name="notes" value={form.notes} onChange={change}/></label>
    </ModalOperation>}
    {restitution&&<ModalOperation titre="Confirmer la restitution" sousTitre="Cette opération remettra le matériel au dépôt SOI." fermer={()=>{setRestitution(null);setMotDePasse('')}} soumettre={confirmerRestitution} bouton="Confirmer la restitution">
      <div className="pleine-largeur resume-restitution"><b>{restitution.reference} — {restitution.designation}</b><span>Bénéficiaire : {restitution.employe_nom||restitution.beneficiaire}</span><span>Quantité à restituer : {restitution.quantite||1}</span></div>
      <label className="pleine-largeur">Mot de passe administrateur *<input type="password" value={motDePasse} onChange={e=>setMotDePasse(e.target.value)} required autoFocus placeholder="Confirmez votre mot de passe"/><small className="aide-champ">Cette vérification protège les mouvements de stock.</small></label>
    </ModalOperation>}
  </section>;
}
