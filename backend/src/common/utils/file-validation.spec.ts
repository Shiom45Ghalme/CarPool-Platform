import { BadRequestException } from '@nestjs/common';
import { sanitizeStorageFileName, validateUploadedDocument } from './file-validation';

function makeFile(partial: Partial<Express.Multer.File> & { buffer: Buffer }): Express.Multer.File {
  return {
    fieldname: 'file',
    originalname: 'test.pdf',
    encoding: '7bit',
    mimetype: 'application/pdf',
    size: partial.buffer.length,
    stream: undefined as unknown as Express.Multer.File['stream'],
    destination: '',
    filename: '',
    path: '',
    ...partial,
  };
}

describe('file-validation', () => {
  it('accepts valid PDF magic bytes', () => {
    const file = makeFile({
      originalname: 'pan_card.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.from('%PDF-1.7 sample pdf'),
    });
    expect(validateUploadedDocument(file)).toBe(file);
  });

  it('rejects spoofed executable masquerading as PDF', () => {
    const file = makeFile({
      originalname: 'evil.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.from('MZ\x90\x00not a pdf'),
    });
    expect(() => validateUploadedDocument(file)).toThrow(BadRequestException);
  });

  it('sanitizes dangerous storage filenames', () => {
    expect(sanitizeStorageFileName('../../secret doc?.png')).toBe('.._.._secret_doc_.png');
  });
});
