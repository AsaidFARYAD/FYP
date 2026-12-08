// File upload step of the middleware chain (SDD Figure 4.2 "file upload").
// multer reads multipart/form-data into memory with size and count limits; then each
// file's first bytes are checked, so a renamed .exe or .html is refused (SEC-3, D-33).
// Nothing is written to disk here: the service saves files only after all checks pass.
//
//   router.post('/me/photo', imageUpload([{ name: 'photo', maxCount: 1 }]), handler)
//
// Forms that send text fields together with the images (posting a job) pass
// { textFields: n }; the text then arrives in req.body as strings.
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { MAX_IMAGE_BYTES, IMAGE_TYPES } from '../constants/uploads.js';

const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: 'Each image must be at most 2 MB.',
  LIMIT_FILE_COUNT: 'Too many files.',
  LIMIT_UNEXPECTED_FILE: 'Too many files, or an unexpected file field.',
  LIMIT_FIELD_COUNT: 'Too many form fields.',
};

export function imageUpload(fields, { textFields = 0 } = {}) {
  const parse = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_BYTES, files: fields.reduce((n, f) => n + f.maxCount, 0), fields: textFields },
  }).fields(fields);

  return (req, res, next) => {
    parse(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        const field = err.field ?? 'file';
        return next(ApiError.badRequest(MULTER_MESSAGES[err.code] ?? 'Upload failed.', { [field]: MULTER_MESSAGES[err.code] ?? 'Upload failed.' }));
      }
      if (err) return next(err);

      for (const [field, files] of Object.entries(req.files ?? {})) {
        for (const file of files) {
          const type = IMAGE_TYPES.find((t) => t.matches(file.buffer));
          if (!type) {
            return next(ApiError.badRequest('Only JPG, PNG or WebP images are allowed.', { [field]: 'Only JPG, PNG or WebP images are allowed.' }));
          }
          file.ext = type.ext;
        }
      }
      next();
    });
  };
}
