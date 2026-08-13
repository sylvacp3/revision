import React, { useState } from 'react';
import { Wrench, Plus, CircleCheck, Clock3, Banknote } from 'lucide-react';
import ModalOperation from '../components/ModalOperation';

const initial={materiel_id:'',type:'Corrective',description:'',prestataire:'',date_debut:new Date().toISOString().slice(0,10),cout:'',statut:'En cours',notes:''};
export default function Maintenances({materiels,affectations,maintenances,creer,terminer}){
  const [ouvert,setOuvert]=useState(false);const[form,setForm]=useState(initial);const change=e=>setForm({...form,[e.target.name]:e.target.value});
  const affectationsActives=affectations.filter(a=>a.statut==='En cours');
  const idsAffectes=new Set(affectationsActives.map(a=>Number(a.materiel_id)));
  const candidats=materiels.filter(m=>idsAffectes.has(Number(m.id))&&m.statut!=='En maintenance');
  const envoyer=async e=>{e.preventDefault();try{await creer(form);setOuvert(false);setForm(initial)}catch{/* L'alerte globale affiche déjà le message. */}};
  const cout=maintenances.reduce((s,m)=>s+Number(m.cout||0),0);
  return <section className="module-page"><div className="module-entete"><div><span className="sur-titre">SUIVI TECHNIQUE</span><h2>Maintenance</h2><p>Planifiez les interventions et suivez les équipements immobilisés.</p></div><button className="primaire" onClick={()=>setOuvert(true)} disabled={!candidats.length}><Plus/>Nouvelle intervention</button></div>
    <div className="resume-ligne"><div><Clock3/><span><b>{maintenances.filter(m=>m.statut!=='Terminée').length}</b>Interventions actives</span></div><div><CircleCheck/><span><b>{maintenances.filter(m=>m.statut==='Terminée').length}</b>Interventions terminées</span></div><div><Banknote/><span><b>{cout.toLocaleString('fr-FR')} Ar</b>Coût cumulé</span></div></div>
    <div className="table-wrap"><table><thead><tr><th>Matériel</th><th>Intervention</th><th>Prestataire</th><th>Début</th><th>Coût</th><th>Statut</th><th></th></tr></thead><tbody>{maintenances.map(m=><tr key={m.id}><td><b>{m.reference||materiels.find(x=>x.id===m.materiel_id)?.reference}</b><small className="sous-ligne">{m.designation||materiels.find(x=>x.id===m.materiel_id)?.designation}</small></td><td><b>{m.type}</b><small className="sous-ligne limite">{m.description}</small></td><td>{m.prestataire||'Interne'}</td><td>{new Date(m.date_debut).toLocaleDateString('fr-FR')}</td><td>{Number(m.cout||0).toLocaleString('fr-FR')} Ar</td><td><span className={`badge ${m.statut==='Terminée'?'disponible':'en-maintenance'}`}>{m.statut}</span></td><td>{m.statut!=='Terminée'&&<button className="action-texte" onClick={()=>terminer(m.id)}><CircleCheck/>Terminer</button>}</td></tr>)}</tbody></table>{!maintenances.length&&<div className="etat-vide"><Wrench/><b>Aucune intervention</b><span>Les maintenances enregistrées apparaîtront ici.</span></div>}</div>
    {ouvert&&<ModalOperation titre="Nouvelle maintenance" sousTitre="Décrivez l’intervention à réaliser." fermer={()=>setOuvert(false)} soumettre={envoyer} bouton="Créer l’intervention">
      <label>Matériel affecté *<select name="materiel_id" value={form.materiel_id} onChange={change} required><option value="">Sélectionner...</option>{candidats.map(m=>{const a=affectationsActives.find(x=>Number(x.materiel_id)===Number(m.id));return <option key={m.id} value={m.id}>{m.reference} — {m.designation} · {a?.employe_nom||a?.beneficiaire}</option>})}</select></label>
      <label>Type<select name="type" value={form.type} onChange={change}><option>Corrective</option><option>Préventive</option><option>Installation</option></select></label>
      <label className="pleine-largeur">Description *<textarea name="description" value={form.description} onChange={change} required placeholder="Panne constatée ou opération prévue..."/></label>
      <label>Prestataire<input name="prestataire" value={form.prestataire} onChange={change} placeholder="Équipe interne ou société"/></label><label>Date de début<input type="date" name="date_debut" value={form.date_debut} onChange={change}/></label>
      <label>Coût estimé (Ar)<input type="number" min="0" name="cout" value={form.cout} onChange={change}/></label><label>Observation<input name="notes" value={form.notes} onChange={change}/></label>
    </ModalOperation>}
  </section>;
}
