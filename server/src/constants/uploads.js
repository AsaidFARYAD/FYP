// Upload limits. The SDD asks for "file type and size checks on uploads" (SEC-3) and
// allows up to 6 work photos (FR-1.7); the type list and size are decision D-33.
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB per image
export const MAX_WORK_PHOTOS = 6; // FR-1.7
export const MAX_SHOP_PHOTOS = 6; // FR-5.1, same limit as work photos (D-66)

// Allowed image types, recognised by the first bytes of the file (its "signature"),
// not by the name or the type the browser claims.
export const IMAGE_TYPES = [
  { ext: 'jpg', matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'webp', matches: (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' },
];
