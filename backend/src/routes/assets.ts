import { Router } from 'express';
import * as assetController from '../controllers/assetController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createAssetSchema,
  listAssetsQuerySchema,
  updateAssetSchema,
} from '../schemas/asset.js';

export const assetsRouter = Router();

assetsRouter.use(requireAuth);

assetsRouter.get('/', validate(listAssetsQuerySchema, 'query'), assetController.listAssets);
assetsRouter.get('/:id', assetController.getAsset);
assetsRouter.post('/', validate(createAssetSchema), assetController.createAsset);
assetsRouter.patch('/:id', validate(updateAssetSchema), assetController.updateAsset);
assetsRouter.delete('/:id', assetController.deleteAsset);
