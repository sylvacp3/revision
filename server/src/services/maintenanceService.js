import { pool, databaseDisponible } from '../db.js';
import { changerSituation } from './materielService.js';

let memoire = [];

export async function lister() {
  if (!(await databaseDisponible())) return memoire;
  return (await pool.query(`SELECT x.*, m.reference, m.designation, m.marque, m.modele FROM maintenances x JOIN materiels m ON m.id=x.materiel_id ORDER BY x.created_at DESC`)).rows;
}

export async function creer(data) {
  if (!data.materiel_id || !data.description) throw new Error('Matériel et description sont obligatoires.');
  const item = { materiel_id:Number(data.materiel_id), type:data.type||'Corrective', description:data.description, prestataire:data.prestataire||'', date_debut:data.date_debut||new Date().toISOString().slice(0,10), date_fin:null, cout:Number(data.cout)||0, statut:data.statut||'En cours', notes:data.notes||'' };
  if (!(await databaseDisponible())) { const{lister}=await import('./affectationService.js');const affecte=(await lister()).some(a=>a.materiel_id===item.materiel_id&&a.statut==='En cours');if(!affecte)throw new Error('La maintenance doit concerner un matériel actuellement affecté.');const resultat={id:Date.now(),...item,created_at:new Date().toISOString()}; memoire.unshift(resultat); await changerSituation(item.materiel_id,{statut:'En maintenance'}); return resultat; }
  const client=await pool.connect();
  try { await client.query('BEGIN'); const affecte=(await client.query(`SELECT 1 FROM affectations WHERE materiel_id=$1 AND statut='En cours' LIMIT 1`,[item.materiel_id])).rowCount;if(!affecte)throw new Error('La maintenance doit concerner un matériel actuellement affecté.');const resultat=(await client.query(`INSERT INTO maintenances (materiel_id,type,description,prestataire,date_debut,cout,statut,notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,[item.materiel_id,item.type,item.description,item.prestataire,item.date_debut,item.cout,item.statut,item.notes])).rows[0]; await client.query(`UPDATE materiels SET statut='En maintenance',updated_at=NOW() WHERE id=$1`,[item.materiel_id]); await client.query('COMMIT'); return resultat; } catch(e){await client.query('ROLLBACK');throw e;} finally{client.release();}
}

export async function terminer(id) {
  if (!(await databaseDisponible())) { const item=memoire.find(x=>x.id===Number(id)); if(!item)return null; item.statut='Terminée';item.date_fin=new Date().toISOString().slice(0,10);await changerSituation(item.materiel_id,{statut:'Disponible'});return item; }
  const client=await pool.connect();
  try { await client.query('BEGIN'); const item=(await client.query(`UPDATE maintenances SET statut='Terminée',date_fin=CURRENT_DATE WHERE id=$1 AND statut<>'Terminée' RETURNING *`,[id])).rows[0]; if(!item){await client.query('ROLLBACK');return null;} await client.query(`UPDATE materiels SET statut='Disponible',updated_at=NOW() WHERE id=$1`,[item.materiel_id]);await client.query('COMMIT');return item;}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}
