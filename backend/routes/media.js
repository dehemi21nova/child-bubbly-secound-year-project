const express = require('express');
const router = express.Router();
const multer = require('multer');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const mediaController = require('../controllers/mediaController');

// Configure multer for file uploads
const upload = multer({ storage: multer.memoryStorage(), limits: {files: 10, fileSize: 8*1024*1024},
  fileFilter(req,file,cb) {
    cb(null, ['image/png','image/jpeg','image/webp','video/mp4','video/webm'].includes(file.mimetype));
  } });

router.use(authMiddleware);
router.get('/', mediaController.listMediaItems);
router.get('/:id', mediaController.getMediaItem);

// Admin protected create, update & delete
router.post('/', roleMiddleware(['admin']), mediaController.createMediaItem);
router.put('/:id', roleMiddleware(['admin']), mediaController.updateMediaItem);
router.delete('/:id', roleMiddleware(['admin']), mediaController.deleteMediaItem);
router.delete('/:mediaId/files/:fileIndex', roleMiddleware(['admin']), mediaController.deleteFileFromMediaItem);

// File upload to existing media item
router.post('/:mediaId/files', roleMiddleware(['admin']), upload.array('files', 10), mediaController.uploadFilesToMediaItem);

module.exports = router;
