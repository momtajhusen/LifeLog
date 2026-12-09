import { Router } from 'express';
import * as documentController from '../controllers/documentController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createDocumentSchema,
  listDocumentsQuerySchema,
  updateDocumentSchema,
} from '../schemas/document.js';

export const documentsRouter = Router();

documentsRouter.use(requireAuth);

documentsRouter.get(
  '/',
  validate(listDocumentsQuerySchema, 'query'),
  documentController.listDocuments,
);
documentsRouter.get('/:id', documentController.getDocument);
documentsRouter.post('/', validate(createDocumentSchema), documentController.createDocument);
documentsRouter.patch('/:id', validate(updateDocumentSchema), documentController.updateDocument);
documentsRouter.delete('/:id', documentController.deleteDocument);
