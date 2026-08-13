import { pool, databaseDisponible } from '../db.js';
import { changerSituation, lister as listerMateriels } from './materielService.js';
import { obtenirEmploye } from './employeService.js';

let memoire = [];

export async function lister() {
  if (!(await databaseDisponible())) return memoire;
  const sql = `SELECT a.*, m.reference, m.designation, m.marque, m.modele,
    COALESCE(e.nom || ' ' || COALESCE(e.prenom,''), a.beneficiaire) AS employe_nom
    FROM affectations a JOIN materiels m ON m.id = a.materiel_id
    LEFT JOIN employes e ON e.id = a.employe_id
    ORDER BY a.created_at DESC`;
  return (await pool.query(sql)).rows;
}

export async function creer(data) {
  if (!data.materiel_id || !data.employe_id) throw new Error('Matériel et employé bénéficiaire sont obligatoires.');
  const quantite = Math.max(1, Number(data.quantite) || 1);
  const employe = await obtenirEmploye(data.employe_id);
  if (!employe) throw new Error('L’employé sélectionné est introuvable ou inactif.');
  const nomEmploye = `${employe.nom} ${employe.prenom || ''}`.trim();
  const item = {
    materiel_id: Number(data.materiel_id), employe_id:Number(data.employe_id), quantite,
    beneficiaire: nomEmploye, service: data.service || 'Service de l’Organisation de l’Informatique', localisation: data.localisation || 'Bureau SOI',
    date_affectation: data.date_affectation || new Date().toISOString().slice(0, 10),
    date_restitution: null, statut: 'En cours', notes: data.notes || ''
  };
  if (!(await databaseDisponible())) {
    const materiel=(await listerMateriels()).find(m=>m.id===item.materiel_id);
    if(!materiel||Number(materiel.quantite_disponible)<quantite)throw new Error(`Stock insuffisant. Quantité disponible : ${materiel?.quantite_disponible||0}.`);
    const restant=Number(materiel.quantite_disponible)-quantite;
    const resultat = { id: Date.now(), ...item, employe_nom:nomEmploye, reference:materiel.reference, designation:materiel.designation, created_at: new Date().toISOString() };
    memoire.unshift(resultat);
    await changerSituation(item.materiel_id, { statut: restant===0?'Affecté':'Disponible', quantite_disponible:restant });
    return resultat;
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const materiel=(await client.query('SELECT * FROM materiels WHERE id=$1 FOR UPDATE',[item.materiel_id])).rows[0];
    if(!materiel||Number(materiel.quantite_disponible)<quantite)throw new Error(`Stock insuffisant. Quantité disponible : ${materiel?.quantite_disponible||0}.`);
    const resultat = (await client.query(`INSERT INTO affectations
      (materiel_id, employe_id, quantite, beneficiaire, service, localisation, date_affectation, statut, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,'En cours',$8) RETURNING *`,
      [item.materiel_id,item.employe_id,quantite,item.beneficiaire,item.service,item.localisation,item.date_affectation,item.notes])).rows[0];
    await client.query(`UPDATE materiels SET quantite_disponible=quantite_disponible-$1, statut=CASE WHEN quantite_disponible-$1=0 THEN 'Affecté' ELSE 'Disponible' END, updated_at=NOW() WHERE id=$2`, [quantite,item.materiel_id]);
    await client.query('COMMIT'); return resultat;
  } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
}

export async function restituer(id) {
  if (!(await databaseDisponible())) {
    const item = memoire.find(a => a.id === Number(id)); if (!item) return null;
    item.statut = 'Restituée'; item.date_restitution = new Date().toISOString().slice(0,10);
    const materiel=(await listerMateriels()).find(m=>m.id===item.materiel_id);const disponible=Math.min(Number(materiel.quantite_total),Number(materiel.quantite_disponible)+Number(item.quantite||1));
    await changerSituation(item.materiel_id, { statut: 'Disponible', quantite_disponible:disponible }); return item;
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const item = (await client.query(`UPDATE affectations SET statut='Restituée', date_restitution=CURRENT_DATE WHERE id=$1 AND statut='En cours' RETURNING *`, [id])).rows[0];
    if (!item) { await client.query('ROLLBACK'); return null; }
    await client.query(`UPDATE materiels SET quantite_disponible=LEAST(quantite_total,quantite_disponible+$1), statut='Disponible', updated_at=NOW() WHERE id=$2`, [item.quantite||1,item.materiel_id]);
    await client.query('COMMIT'); return item;
  } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
}
