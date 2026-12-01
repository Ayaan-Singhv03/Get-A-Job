import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';
import { asyncHandler, HttpError } from '../utils/http.js';
export const singleUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 15,
    parts: 16,
    fieldSize: 20000,
  },
}).single('file');
export const validateFile = (kind) =>
  asyncHandler(async (req, _res, next) => {
    if (req.file) {
      const detected = await fileTypeFromBuffer(req.file.buffer);
      const allowed =
        kind === 'resume' ? ['application/pdf'] : ['image/jpeg', 'image/png', 'image/webp'];
      if (!detected || !allowed.includes(detected.mime) || req.file.mimetype !== detected.mime)
        throw new HttpError(
          400,
          kind === 'resume'
            ? 'Upload a valid PDF resume'
            : 'Upload a valid JPG, PNG, or WebP image',
        );
      req.file.detectedType = detected;
    }
    next();
  });
