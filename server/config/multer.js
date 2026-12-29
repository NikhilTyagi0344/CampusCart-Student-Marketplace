import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

export const UPLOADS_ROOT = path.resolve(__dirname, '../uploads');
export const PRODUCTS_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'products');
export const AVATARS_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'avatars');

// Ensure upload directories exist on startup
for (const dir of [PRODUCTS_UPLOAD_DIR, AVATARS_UPLOAD_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

function createDiskStorage(targetDir) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.jpg';
      const uniqueName = `${Date.now()}-${crypto.randomUUID()}${safeExt}`;
      cb(null, uniqueName);
    },
  });
}

function imageFileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(new ApiError(400, 'Only JPG, JPEG, PNG, and WEBP images are allowed'));
  }
  cb(null, true);
}

/**
 * Multer uploader for product gallery images (max 6 images, 5MB each).
 */
export const uploadProductImages = multer({
  storage: createDiskStorage(PRODUCTS_UPLOAD_DIR),
  fileFilter: imageFileFilter,
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: env.maxProductImages,
  },
});

/**
 * Multer uploader for student profile pictures (single image, 5MB max).
 */
export const uploadAvatarImage = multer({
  storage: createDiskStorage(AVATARS_UPLOAD_DIR),
  fileFilter: imageFileFilter,
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 1,
  },
});

/**
 * Inspects leading file magic bytes on disk to guarantee uploaded files
 * are genuinely JPEG, PNG, or WEBP images rather than renamed executables.
 */
export async function verifyImageMagicBytes(filePath) {
  const fd = await fs.promises.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(12);
    await fd.read(buffer, 0, 12, 0);

    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng =
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a;
    const isWebp =
      buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';

    return isJpeg || isPng || isWebp;
  } finally {
    await fd.close();
  }
}

/**
 * Validates an array of Multer-uploaded files via magic bytes and removes any bad files.
 */
export async function assertValidUploadedImages(files = []) {
  for (const file of files) {
    const valid = await verifyImageMagicBytes(file.path);
    if (!valid) {
      // Remove invalid and sibling files from this request cleanly
      await Promise.all(
        files.map((f) => fs.promises.unlink(f.path).catch(() => {}))
      );
      throw new ApiError(400, `Uploaded file "${file.originalname}" is not a valid image`);
    }
  }
}

/**
 * Safely deletes a locally stored uploaded file when a listing or image is removed.
 */
export async function deleteLocalUploadByUrl(urlPath) {
  if (!urlPath || typeof urlPath !== 'string') return;
  if (!urlPath.startsWith('/uploads/products/') && !urlPath.startsWith('/uploads/avatars/')) {
    return;
  }
  const relative = urlPath.replace(/^\/uploads\//, '');
  const fullPath = path.resolve(UPLOADS_ROOT, relative);
  if (fullPath.startsWith(UPLOADS_ROOT)) {
    await fs.promises.unlink(fullPath).catch(() => {});
  }
}
