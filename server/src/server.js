import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { materielsRouter } from './routes/materiels.js';
import { affectationsRouter } from './routes/affectations.js';
import { maintenancesRouter } from './routes/maintenances.js';
import { parametresRouter } from './routes/parametres.js';
import { employesRouter } from './routes/employes.js';
import { rolesRouter } from './routes/roles.js';
import { authRouter } from './routes/auth.js';
import { demandesRouter } from './routes/demandes.js';
import { archivesRouter } from './routes/archives.js';
import { authentifier, exigerAdmin } from './middleware/auth.js';
import { initialiserAdmin } from './services/authService.js';
import { databaseDisponible, initialiserDatabase } from './db.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.get('/api/sante', async (_req, res) => res.json({ statut: 'ok', base: (await databaseDisponible()) ? 'postgresql' : 'demo' }));
app.use('/api/auth', authRouter);
app.use('/api/demandes', demandesRouter);
app.use('/api/materiels', authentifier, exigerAdmin, materielsRouter);
app.use('/api/affectations', authentifier, exigerAdmin, affectationsRouter);
app.use('/api/maintenances', authentifier, exigerAdmin, maintenancesRouter);
app.use('/api/parametres', authentifier, exigerAdmin, parametresRouter);
app.use('/api/employes', authentifier, exigerAdmin, employesRouter);
app.use('/api/roles', authentifier, exigerAdmin, rolesRouter);
app.use('/api/archives', authentifier, exigerAdmin, archivesRouter);
app.use((err, _req, res, _next) => res.status(400).json({ message: err.message || 'Une erreur est survenue.' }));
const port = process.env.PORT || 4000;
try {
  const initialise = await initialiserDatabase();
  await initialiserAdmin();
  console.log(initialise ? 'Schéma PostgreSQL vérifié.' : 'PostgreSQL indisponible : mode démonstration activé.');
} catch (erreur) {
  console.error(`Initialisation PostgreSQL impossible : ${erreur.message}`);
}
app.listen(port, () => console.log(`API SOI Trésor Madagascar active sur http://localhost:${port}`));
