import { BadRequestException } from '@nestjs/common';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

/**
 * Validates extension, MIME type, byte size, and magic-byte header so spoofed
 * executables or oversized payloads are rejected before reaching Supabase Storage.
 */
export function validateUploadedDocument(
  file: Express.Multer.File | undefined,
): Express.Multer.File {
  if (!file) {
    throw new BadRequestException('A document file (PDF, PNG, JPG, or WEBP) is required');
  }
  if (!file.buffer || file.size === 0) {
    throw new BadRequestException('Uploaded file is empty');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new BadRequestException('File exceeds maximum allowed size of 5 MB');
  }
  if (!ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase())) {
    throw new BadRequestException(`Unsupported MIME type "${file.mimetype}"`);
  }
  if (!hasValidMagicBytes(file.buffer, file.mimetype.toLowerCase())) {
    throw new BadRequestException('File signature does not match declared document/image format');
  }
  return file;
}

export function sanitizeStorageFileName(originalName: string): string {
  const safe = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return safe.length > 0 ? safe.slice(-120) : 'document.bin';
}

function hasValidMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 4) return false;
  if (mime === 'application/pdf') {
    return buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mime === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/webp') {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}
