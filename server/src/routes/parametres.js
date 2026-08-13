import { Router } from 'express'; import * as service from '../services/parametreService.js';
export const parametresRouter=Router();
parametresRouter.get('/',async(_q,r,n)=>{try{r.json(await service.lire())}catch(e){n(e)}});
parametresRouter.put('/',async(q,r,n)=>{try{r.json(await service.enregistrer(q.body))}catch(e){n(e)}});
