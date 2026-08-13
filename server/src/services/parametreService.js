import { pool, databaseDisponible } from '../db.js';

let memoire = { organisation:'Direction de la Comptabilité Publique', service:'Service de l’Organisation de l’Informatique', prefixe_reference:'DCP', seuil_alerte:'5' };

export async function lire() {
  if (!(await databaseDisponible())) return memoire;
  const lignes=(await pool.query('SELECT cle,valeur FROM parametres')).rows;
  return Object.fromEntries(lignes.map(x=>[x.cle,x.valeur]));
}
export async function enregistrer(data) {
  if (!(await databaseDisponible())) { memoire={...memoire,...data};return memoire; }
  for (const [cle,valeur] of Object.entries(data)) await pool.query(`INSERT INTO parametres(cle,valeur) VALUES($1,$2) ON CONFLICT(cle) DO UPDATE SET valeur=EXCLUDED.valeur,updated_at=NOW()`,[cle,String(valeur)]);
  return lire();
}
