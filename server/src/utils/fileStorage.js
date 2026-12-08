// Saves and deletes uploaded images (SDD 4.4, REL-2: only the path goes in MongoDB).
// Public photos are served at /uploads/...; private CNIC images are never served
// directly (SEC-5). File names are random, so they cannot be guessed or collide.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

const baseDir = (isPrivate) => (isPrivate ? env.uploadPrivateDir : env.uploadPublicDir);

// Returns the stored path, e.g. "providers/3f9a....jpg".
export async function saveImage(file, { folder, isPrivate = false }) {
  const relative = `${folder}/${crypto.randomBytes(16).toString('hex')}.${file.ext}`;
  const absolute = path.join(baseDir(isPrivate), relative);
  await fs.mkdir(path.dirname(absolute), { recursive: true });
  await fs.writeFile(absolute, file.buffer, { flag: 'wx' }); // wx: never overwrite
  return relative;
}

// Deleting a file that is already gone is not an error.
export async function deleteImage(relative, { isPrivate = false } = {}) {
  if (!relative) return;
  await fs.rm(path.join(baseDir(isPrivate), relative), { force: true });
}

// The browser address of a public photo.
export const publicUrl = (relative) => (relative ? `/uploads/${relative}` : null);
