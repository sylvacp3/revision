import { Router } from 'express'; import * as service from '../services/maintenanceService.js';
export const maintenancesRouter=Router();
maintenancesRouter.get('/',async(_q,r,n)=>{try{r.json(await service.lister())}catch(e){n(e)}});
maintenancesRouter.post('/',async(q,r,n)=>{try{r.status(201).json(await service.creer(q.body))}catch(e){n(e)}});
maintenancesRouter.patch('/:id/terminer',async(q,r,n)=>{try{const x=await service.terminer(q.params.id);x?r.json(x):r.status(404).json({message:'Maintenance active introuvable.'})}catch(e){n(e)}});
