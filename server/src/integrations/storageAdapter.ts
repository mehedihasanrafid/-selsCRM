import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env';
import { AppError } from '../core/errors';

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // Exact 10 MB (10,485,760 bytes)

interface AllowedFileSpec {
  extensions: string[];
  mimes: string[];
  validateMagic: (buf: Buffer) => boolean;
  canonicalMime: string;
}

const ALLOWED_FILE_SPECS: AllowedFileSpec[] = [
  {
    extensions: ['.pdf'],
    mimes: ['application/pdf'],
    canonicalMime: 'application/pdf',
    validateMagic: (buf) => buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-',
  },
  {
    extensions: ['.png'],
    mimes: ['image/png'],
    canonicalMime: 'image/png',
    validateMagic: (buf) =>
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a,
  },
  {
    extensions: ['.jpg', '.jpeg'],
    mimes: ['image/jpeg'],
    canonicalMime: 'image/jpeg',
    validateMagic: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  {
    extensions: ['.xlsx'],
    mimes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/octet-stream',
      'application/zip',
    ],
    canonicalMime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    validateMagic: (buf) =>
      buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04,
  },
  {
    extensions: ['.docx'],
    mimes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/octet-stream',
      'application/zip',
    ],
    canonicalMime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    validateMagic: (buf) =>
      buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04,
  },
  {
    extensions: ['.xls'],
    mimes: [
      'application/vnd.ms-excel',
      'application/octet-stream',
      'text/xml',
      'application/xml',
    ],
    canonicalMime: 'application/vnd.ms-excel',
    validateMagic: (buf) => {
      if (buf.length < 4) return false;
      // OLE2 Compound Document header D0 CF 11 E0 OR XML/SpreadsheetML/Tab-delimited XLS
      const isOle2 = buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0;
      if (isOle2) return true;
      const head = buf.subarray(0, Math.min(buf.length, 256)).toString('utf8');
      return head.includes('<?xml') || head.includes('<Workbook') || head.includes('<table');
    },
  },
  {
    extensions: ['.csv', '.txt'],
    mimes: ['text/csv', 'text/plain', 'application/csv', 'application/vnd.ms-excel'],
    canonicalMime: 'text/csv',
    validateMagic: (buf) => {
      if (buf.length === 0) return false;
      // Reject binary NUL bytes or executable headers (MZ, ELF, #!)
      if (buf.subarray(0, 2).toString('ascii') === 'MZ') return false;
      if (buf.subarray(0, 4).toString('ascii') === '\x7fELF') return false;
      if (buf.subarray(0, 2).toString('ascii') === '#!') return false;
      for (let i = 0; i < Math.min(buf.length, 512); i++) {
        if (buf[i] === 0x00) return false;
      }
      return true;
    },
  },
];

export function sanitizeDisplayFileName(rawName: string): string {
  // Reject or strip path traversal sequences and directory separators
  const base = path.posix.basename(rawName.replace(/\\/g, '/')).trim();
  const cleaned = base.replace(/[\x00-\x1f\x7f"<>|:*?]/g, '_').replace(/^\.+/, '');
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw AppError.badRequest('Invalid file name.');
  }
  return cleaned.slice(0, 200);
}

export function validateUploadedFile(params: {
  originalName: string;
  mimeType: string;
  buffer: Buffer;
  maxBytes?: number;
}): { sanitizedFileName: string; canonicalMime: string; fileSize: number } {
  const limit = params.maxBytes ?? MAX_ATTACHMENT_BYTES;
  if (!params.buffer || params.buffer.length === 0) {
    throw AppError.badRequest('Uploaded file cannot be empty.');
  }
  if (params.buffer.length > limit) {
    throw new AppError({
      statusCode: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: `File size (${params.buffer.length} bytes) exceeds the 10 MB limit (${limit} bytes).`,
    });
  }

  // Detect obvious path traversal attempts in raw filename if caller tries ../../etc/passwd
  if (params.originalName.includes('..') || params.originalName.includes('/') || params.originalName.includes('\\')) {
    const sanitized = sanitizeDisplayFileName(params.originalName);
    const extCheck = path.extname(sanitized).toLowerCase();
    if (!extCheck) {
      throw AppError.badRequest('Path traversal or missing extension in filename is not permitted.');
    }
  }

  const sanitizedFileName = sanitizeDisplayFileName(params.originalName);
  const ext = path.extname(sanitizedFileName).toLowerCase();
  const spec = ALLOWED_FILE_SPECS.find((s) => s.extensions.includes(ext));

  if (!spec) {
    throw new AppError({
      statusCode: 422,
      code: 'UNSUPPORTED_FILE_TYPE',
      message: `Unsupported file extension "${ext || 'none'}". Allowed types: PDF, XLSX, XLS, DOCX, PNG, JPG, CSV.`,
    });
  }

  if (!spec.validateMagic(params.buffer)) {
    throw new AppError({
      statusCode: 422,
      code: 'UNSUPPORTED_FILE_TYPE',
      message: `File content signature does not match extension "${ext}" (spoofed or corrupted file rejected).`,
    });
  }

  return {
    sanitizedFileName,
    canonicalMime: spec.canonicalMime,
    fileSize: params.buffer.length,
  };
}

export function getStorageDirectory(): string {
  const dir = path.resolve(process.cwd(), env.STORAGE_LOCAL_DIR);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export async function writePrivateStorageObject(buffer: Buffer, prefix = 'att'): Promise<string> {
  const storageKey = `${prefix}_${crypto.randomUUID()}.bin`;
  const fullPath = path.join(getStorageDirectory(), storageKey);
  await fs.promises.writeFile(fullPath, buffer, { mode: 0o600 });
  return storageKey;
}

export async function readPrivateStorageObject(storageKey: string): Promise<Buffer> {
  if (!/^[a-zA-Z0-9_.-]+$/.test(storageKey) || storageKey.includes('..')) {
    throw AppError.badRequest('Invalid storage key.');
  }
  const fullPath = path.join(getStorageDirectory(), storageKey);
  if (!fs.existsSync(fullPath)) {
    throw AppError.notFound('Stored file artifact is no longer available.');
  }
  return fs.promises.readFile(fullPath);
}

export async function deletePrivateStorageObject(storageKey?: string | null): Promise<void> {
  if (!storageKey || !/^[a-zA-Z0-9_.-]+$/.test(storageKey) || storageKey.includes('..')) return;
  const fullPath = path.join(getStorageDirectory(), storageKey);
  try {
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
    }
  } catch {
    // ignore cleanup error
  }
}
