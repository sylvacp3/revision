import { pool, databaseDisponible } from '../db.js';
import { demoMateriels } from '../data/demo.js';

let memoire = structuredClone(demoMateriels);
const champs = ['reference', 'designation', 'categorie', 'marque', 'modele', 'numero_serie', 'statut', 'localisation', 'beneficiaire', 'date_acquisition', 'valeur', 'notes', 'quantite_total', 'quantite_disponible'];

export async function lister() {
  if (!(await databaseDisponible())) return memoire;
  return (await pool.query('SELECT * FROM materiels ORDER BY created_at DESC')).rows;
}

export async function creer(data) {
  if (!data.reference || !data.designation || !data.categorie) throw new Error('Référence, désignation et catégorie sont obligatoires.');
  const objet = Object.fromEntries(champs.map(c => [c, data[c] ?? null]));
  // Une création de matériel représente toujours une entrée au dépôt.
  objet.statut = 'Disponible'; objet.valeur ||= 0; objet.localisation = 'Dépôt SOI'; objet.beneficiaire = null;
  objet.quantite_total = Math.max(1, Number(data.quantite_total) || 1);
  objet.quantite_disponible = objet.quantite_total;
  if (!(await databaseDisponible())) { const item = { id: Date.now(), ...objet }; memoire.unshift(item); return item; }
  const noms = champs.join(', '); const params = champs.map((_, i) => `$${i + 1}`).join(', ');
  return (await pool.query(`INSERT INTO materiels (${noms}) VALUES (${params}) RETURNING *`, champs.map(c => objet[c]))).rows[0];
}

export async function modifier(id, data) {
  if (!(await databaseDisponible())) {
    const index = memoire.findIndex(m => m.id === Number(id)); if (index < 0) return null;
    const ancien=memoire[index];const affectee=Number(ancien.quantite_total||1)-Number(ancien.quantite_disponible??1);const nouveauTotal=Math.max(affectee,Number(data.quantite_total)||1);
    data={...data,statut:ancien.statut,localisation:ancien.localisation,beneficiaire:ancien.beneficiaire,quantite_total:nouveauTotal,quantite_disponible:nouveauTotal-affectee};
    memoire[index] = { ...memoire[index], ...data }; return memoire[index];
  }
  const ancien=(await pool.query('SELECT statut,localisation,beneficiaire,quantite_total,quantite_disponible FROM materiels WHERE id=$1',[id])).rows[0];
  if(!ancien)return null;
  const affectee=Number(ancien.quantite_total)-Number(ancien.quantite_disponible);const nouveauTotal=Math.max(affectee,Number(data.quantite_total)||1);
  data={...data,statut:ancien.statut,localisation:ancien.localisation,beneficiaire:ancien.beneficiaire,quantite_total:nouveauTotal,quantite_disponible:nouveauTotal-affectee};
  const valeurs = champs.map(c => data[c] ?? null);
  const clause = champs.map((c, i) => `${c} = $${i + 1}`).join(', ');
  return (await pool.query(`UPDATE materiels SET ${clause}, updated_at = NOW() WHERE id = $${champs.length + 1} RETURNING *`, [...valeurs, id])).rows[0] || null;
}

export async function supprimer(id) {
  if (!(await databaseDisponible())) { const avant = memoire.length; memoire = memoire.filter(m => m.id !== Number(id)); return avant !== memoire.length; }
  return (await pool.query('DELETE FROM materiels WHERE id = $1', [id])).rowCount > 0;
}

export async function changerSituation(id, changements) {
  const autorises = ['statut', 'beneficiaire', 'localisation', 'quantite_disponible'];
  const entrees = Object.entries(changements).filter(([cle]) => autorises.includes(cle));
  if (!(await databaseDisponible())) {
    const index = memoire.findIndex(m => m.id === Number(id));
    if (index < 0) return null;
    memoire[index] = { ...memoire[index], ...Object.fromEntries(entrees) };
    return memoire[index];
  }
  const clause = entrees.map(([cle], i) => `${cle} = $${i + 1}`).join(', ');
  const valeurs = entrees.map(([, valeur]) => valeur);
  return (await pool.query(`UPDATE materiels SET ${clause}, updated_at = NOW() WHERE id = $${valeurs.length + 1} RETURNING *`, [...valeurs, id])).rows[0] || null;
}
