import pg from 'pg';
import 'dotenv/config';
import { readFile } from 'node:fs/promises';

const { Pool } = pg;
export const pool = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 1500 });

export async function databaseDisponible() {
  try { await pool.query('SELECT 1'); return true; }
  catch { return false; }
}

/**
 * Applique les créations de tables manquantes sans effacer les données.
 * Le fichier SQL utilise IF NOT EXISTS et ON CONFLICT pour rester réexécutable.
 */
export async function initialiserDatabase() {
  if (!(await databaseDisponible())) return false;
  const cheminSchema = new URL('../database/schema.sql', import.meta.url);
  const schema = await readFile(cheminSchema, 'utf8');
  await pool.query(schema);
  return true;
}
