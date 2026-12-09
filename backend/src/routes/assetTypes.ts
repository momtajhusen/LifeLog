import { Router } from 'express';
import * as assetTypeController from '../controllers/assetTypeController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createAssetTypeSchema, updateAssetTypeSchema } from '../schemas/assetType.js';

export const assetTypesRouter = Router();

assetTypesRouter.use(requireAuth);

assetTypesRouter.get('/', assetTypeController.listAssetTypes);
assetTypesRouter.get('/:id', assetTypeController.getAssetType);
assetTypesRouter.post('/', validate(createAssetTypeSchema), assetTypeController.createAssetType);
assetTypesRouter.patch('/:id', validate(updateAssetTypeSchema), assetTypeController.updateAssetType);
assetTypesRouter.delete('/:id', assetTypeController.deleteAssetType);
