import { Router } from 'express';
import * as service from '../services/materielService.js';

export const materielsRouter = Router();
materielsRouter.get('/', async (_req, res, next) => { try { res.json(await service.lister()); } catch (e) { next(e); } });
materielsRouter.post('/', async (req, res, next) => { try { res.status(201).json(await service.creer(req.body)); } catch (e) { next(e); } });
materielsRouter.put('/:id', async (req, res, next) => { try { const r = await service.modifier(req.params.id, req.body); r ? res.json(r) : res.status(404).json({ message: 'Matériel introuvable.' }); } catch (e) { next(e); } });
materielsRouter.delete('/:id', async (req, res, next) => { try { (await service.supprimer(req.params.id)) ? res.status(204).end() : res.status(404).json({ message: 'Matériel introuvable.' }); } catch (e) { next(e); } });

