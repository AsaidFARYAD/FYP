// The same image rules as the server (D-33), checked first so the member gets a quick
// message. The server checks again, because the browser can be bypassed.
export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_WORK_PHOTOS = 6; // FR-1.7

// Returns a translation key, or null when the file is fine.
export function imageError(file) {
  if (!IMAGE_ACCEPT.split(',').includes(file.type)) return 'images.wrongType';
  if (file.size > MAX_IMAGE_BYTES) return 'images.tooBig';
  return null;
}

// The message key for a failed upload: a 400 means the server refused the file itself.
export function uploadErrorKey(error) {
  const status = error?.response?.status;
  if (status === 400) return 'images.rejected';
  if (!error?.response || status >= 500) return 'auth.errors.network';
  return 'images.failed';
}
