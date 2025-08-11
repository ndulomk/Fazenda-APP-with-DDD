import express from 'express';
import multer from 'multer';
import { ProductController } from "../../application/controllers/ProductController.js"

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Apenas arquivos de imagem são permitidos'), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Product CRUD routes
router.post('/', upload.single('image'), ProductController.create);
router.get('/', ProductController.findAll);
router.get('/search', ProductController.search);
router.get('/category/:categoryId', ProductController.findByCategory);
router.get('/:id', ProductController.findById);
router.put('/:id', upload.single('image'), ProductController.update);
router.patch('/:id/stock', ProductController.updateStock);
router.delete('/:id', ProductController.delete);

export { router as productRoutes };
