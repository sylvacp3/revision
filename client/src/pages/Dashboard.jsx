import React from 'react';
import { Package, CircleCheck, UserCheck, Wrench, Search, Plus, SlidersHorizontal, MoreHorizontal, Pencil, Trash2, ArrowUpRight } from 'lucide-react';
import StatCard from '../components/StatCard';
export default function Dashboard({ materiels, recherche, setRecherche, ajouter, modifier, supprimer }) {
  const comptes = s => materiels.filter(m => m.statut === s).length;
  const totalUnites=materiels.reduce((s,m)=>s+Number(m.quantite_total||1),0);
  const disponibles=materiels.reduce((s,m)=>s+Number(m.quantite_disponible??1),0);
  const affectes=materiels.reduce((s,m)=>s+Math.max(0,Number(m.quantite_total||1)-Number(m.quantite_disponible??1)),0);
  const filtres = materiels.filter(m => [m.reference,m.designation,m.categorie,m.marque,m.localisation].some(v => v?.toLowerCase().includes(recherche.toLowerCase())));
  return <>
    <section className="stats">
      <StatCard titre="Total matériels" valeur={totalUnites} note={`${materiels.length} références`} icone={Package} couleur="vert"/>
      <StatCard titre="Au dépôt" valeur={disponibles} note="Unités disponibles" icone={CircleCheck} couleur="jaune"/>
      <StatCard titre="Affectés" valeur={affectes} note="Unités en utilisation" icone={UserCheck} couleur="bleu"/>
      <StatCard titre="En maintenance" valeur={comptes('En maintenance')} note="À suivre" icone={Wrench} couleur="rouge"/>
    </section>
    <section className="inventaire"><div className="section-titre"><div><h2>Inventaire récent</h2><p>Consultez et gérez l’ensemble des équipements</p></div><button className="primaire" onClick={ajouter}><Plus/>Ajouter un matériel</button></div>
      <div className="outils"><div className="recherche"><Search/><input value={recherche} onChange={e=>setRecherche(e.target.value)} placeholder="Rechercher par référence, matériel, marque..."/></div><button className="secondaire"><SlidersHorizontal/>Filtrer</button></div>
      <div className="table-wrap"><table><thead><tr><th>Référence</th><th>Matériel</th><th>Catégorie</th><th>Localisation</th><th>Stock dépôt</th><th>Statut</th><th>Valeur unitaire</th><th></th></tr></thead><tbody>{filtres.map(m => <tr key={m.id}>
        <td><b className="reference">{m.reference}</b></td><td><div className="materiel"><div className="mini"><Package/></div><div><b>{m.designation}</b><small>{m.marque} {m.modele}</small></div></div></td><td>{m.categorie}</td><td>{m.localisation || 'Dépôt SOI'}</td><td><b className="stock-valeur">{m.quantite_disponible??1}</b> / {m.quantite_total||1}</td><td><span className={`badge ${m.statut.toLowerCase().replace(' ', '-')}`}>{m.statut}</span></td><td>{Number(m.valeur || 0).toLocaleString('fr-FR')} Ar</td><td><div className="ligne-actions"><button title="Modifier" onClick={()=>modifier(m)}><Pencil/></button><button title="Supprimer" onClick={()=>supprimer(m)}><Trash2/></button></div></td>
      </tr>)}</tbody></table>{!filtres.length && <div className="vide">Aucun matériel trouvé.</div>}</div>
      <div className="pied-table"><span>{filtres.length} matériel{filtres.length > 1 ? 's' : ''} affiché{filtres.length > 1 ? 's' : ''}</span><button>Voir tout l’inventaire <ArrowUpRight/></button></div>
    </section>
  </>;
}
