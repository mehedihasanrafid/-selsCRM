import path from 'node:path';
import zlib from 'node:zlib';
import { AppError } from '../core/errors';

export const MAX_IMPORT_ROWS = 10000;

export interface ParsedSpreadsheet {
  headers: string[];
  rows: Record<string, string>[];
}

/**
 * Parses CSV, XLSX (OpenXML ZIP), and XLS (XML/TSV/SpreadsheetML) buffers into headers and row objects.
 * Enforces the 10,000-row limit.
 */
export function parseSpreadsheetBuffer(fileName: string, buffer: Buffer): ParsedSpreadsheet {
  if (!buffer || buffer.length === 0) {
    throw AppError.badRequest('Uploaded import file is empty.');
  }

  const ext = path.extname(fileName).toLowerCase();
  let grid: string[][] = [];

  if (ext === '.csv' || ext === '.txt') {
    grid = parseCsvString(buffer.toString('utf8'));
  } else if (ext === '.xlsx') {
    grid = parseXlsxBuffer(buffer);
  } else if (ext === '.xls') {
    grid = parseXlsBuffer(buffer);
  } else {
    throw AppError.validation(`Unsupported import file format "${ext}". Use .csv, .xlsx, or .xls.`);
  }

  // Filter completely blank rows
  const nonEmptyRows = grid.filter((row) => row.some((cell) => cell.trim().length > 0));
  if (nonEmptyRows.length < 2) {
    throw AppError.validation('Import file must contain a header row and at least one data row.');
  }

  const headers = nonEmptyRows[0].map((h) => h.trim());
  if (headers.some((header) => !header) || new Set(headers.map((h) => h.toLowerCase())).size !== headers.length) {
    throw AppError.validation('Every column needs a unique, non-empty header.');
  }
  if (headers.length === 0) {
    throw AppError.validation('Import file header row is empty.');
  }

  const dataRows = nonEmptyRows.slice(1);
  if (dataRows.length > MAX_IMPORT_ROWS) {
    throw AppError.validation(
      `Import file contains ${dataRows.length} data rows, exceeding the maximum allowed ${MAX_IMPORT_ROWS} rows.`
    );
  }

  const rows: Record<string, string>[] = dataRows.map((cells) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = (cells[idx] ?? '').trim();
    });
    return obj;
  });

  return { headers, rows };
}

export function parseCsvString(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentCell);
        currentCell = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentCell);
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentCell);
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }

  if (inQuotes) throw AppError.validation('CSV contains an unterminated quoted value.');
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function extractZipEntries(buffer: Buffer): Map<string, Buffer> {
  const invalid = (message: string): never => { throw AppError.validation(`Invalid XLSX file: ${message}`); };
  const maxInflated = 32 * 1024 * 1024;
  // The central directory has authoritative sizes, including ZIPs with streaming data descriptors.
  let end = -1;
  for (let offset = buffer.length - 22; offset >= Math.max(0, buffer.length - 65557); offset--) {
    if (buffer.readUInt32LE(offset) === 0x06054b50 && offset + 22 + buffer.readUInt16LE(offset + 20) === buffer.length) { end = offset; break; }
  }
  if (end < 0) return invalid('ZIP directory not found.');
  const count = buffer.readUInt16LE(end + 10);
  const directorySize = buffer.readUInt32LE(end + 12);
  let offset = buffer.readUInt32LE(end + 16);
  if (count > 1024 || count === 0 || buffer.readUInt16LE(end + 4) || buffer.readUInt16LE(end + 6) || offset + directorySize > end) return invalid('unsupported archive size or format.');
  const entries = new Map<string, Buffer>();
  let inflatedBytes = 0;
  for (let index = 0; index < count; index++) {
    if (offset + 46 > end || buffer.readUInt32LE(offset) !== 0x02014b50) return invalid('damaged ZIP directory.');
    const flags = buffer.readUInt16LE(offset + 8);
    const compression = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const uncompressedSize = buffer.readUInt32LE(offset + 24);
    const fileNameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    if (offset + 46 + fileNameLen + extraLen + commentLen > end || flags & 1 || ![0, 8].includes(compression)) return invalid('encrypted or unsupported ZIP entry.');
    const name = buffer.subarray(offset + 46, offset + 46 + fileNameLen).toString('utf8');
    if (entries.has(name) || uncompressedSize > maxInflated - inflatedBytes || localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== 0x04034b50) return invalid('duplicate entry or archive expansion limit exceeded.');
    const dataStart = localOffset + 30 + buffer.readUInt16LE(localOffset + 26) + buffer.readUInt16LE(localOffset + 28);
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buffer.length || dataEnd > buffer.readUInt32LE(end + 16)) return invalid('truncated ZIP entry.');
    const compressed = buffer.subarray(dataStart, dataEnd);
    let data: Buffer;
    try { data = compression === 0 ? compressed : zlib.inflateRawSync(compressed, {maxOutputLength: Math.max(1, maxInflated - inflatedBytes)}); }
    catch { return invalid('damaged or excessively expanded ZIP entry.'); }
    if (data.length !== uncompressedSize) return invalid('incorrect ZIP entry size.');
    inflatedBytes += data.length;
    entries.set(name, data);
    offset += 46 + fileNameLen + extraLen + commentLen;
  }
  return entries;
}

function colRefToIndex(cellRef: string): number {
  const letters = cellRef.replace(/[^A-Z]/gi, '').toUpperCase();
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

export function parseXlsxBuffer(buffer: Buffer): string[][] {
  const entries = extractZipEntries(buffer);
  const sharedStringsXml = entries.get('xl/sharedStrings.xml')?.toString('utf8') || '';
  const sharedStrings: string[] = [];

  if (sharedStringsXml) {
    const siMatches = sharedStringsXml.match(/<si[\s\S]*?<\/si>/g) || [];
    for (const si of siMatches) {
      const tMatches = si.match(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g) || [];
      const combined = tMatches
        .map((t) => decodeXmlEntities(t.replace(/<[^>]+>/g, '')))
        .join('');
      sharedStrings.push(combined);
    }
  }

  const sheetEntry =
    entries.get('xl/worksheets/sheet1.xml') ||
    Array.from(entries.entries()).find(([k]) => k.startsWith('xl/worksheets/sheet') && k.endsWith('.xml'))?.[1];

  if (!sheetEntry) {
    throw AppError.validation('Invalid XLSX file: worksheet XML not found.');
  }

  const sheetXml = sheetEntry.toString('utf8');
  const rowMatches = sheetXml.match(/<row[\s\S]*?<\/row>/g) || [];
  const grid: string[][] = [];

  if (rowMatches.length > MAX_IMPORT_ROWS + 1) throw AppError.validation('Import exceeds the 10,000-row limit.');
  for (const rowXml of rowMatches) {
    const cellMatches = rowXml.match(/<c\b[\s\S]*?(?:\/>|<\/c>)/g) || [];
    const rowCells: string[] = [];
    for (const cellXml of cellMatches) {
      const refMatch = cellXml.match(/\br="([A-Z]+\d+)"/i);
      const typeMatch = cellXml.match(/\bt="([^"]+)"/);
      const colIdx = refMatch ? colRefToIndex(refMatch[1]) : rowCells.length;
      if (colIdx > 255) throw AppError.validation('Imports support a maximum of 256 columns.');
      const cellType = typeMatch ? typeMatch[1] : '';

      let val = '';
      if (cellType === 'inlineStr') {
        const tMatch = cellXml.match(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/);
        val = tMatch ? decodeXmlEntities(tMatch[1]) : '';
      } else {
        const vMatch = cellXml.match(/<v>([\s\S]*?)<\/v>/);
        const rawV = vMatch ? decodeXmlEntities(vMatch[1]) : '';
        if (cellType === 's') {
          const sIdx = Number(rawV);
          val = sharedStrings[sIdx] ?? rawV;
        } else {
          val = rawV;
        }
      }
      while (rowCells.length <= colIdx) rowCells.push('');
      rowCells[colIdx] = val;
    }
    grid.push(rowCells);
  }

  return grid;
}

/**
 * Helper to create a valid minimal OpenXML .xlsx Buffer from a 2D string grid (useful for tests & exports).
 */
export function buildXlsxBuffer(grid: string[][]): Buffer {
  const escapeXml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const indexToCol = (idx: number): string => {
    let n = idx + 1;
    let col = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      col = String.fromCharCode(65 + rem) + col;
      n = Math.floor((n - 1) / 26);
    }
    return col;
  };

  const rowsXml = grid
    .map((row, rIdx) => {
      const cellsXml = row
        .map((cell, cIdx) => {
          const ref = `${indexToCol(cIdx)}${rIdx + 1}`;
          return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(String(cell ?? ''))}</t></is></c>`;
        })
        .join('');
      return `<row r="${rIdx + 1}">${cellsXml}</row>`;
    })
    .join('');

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowsXml}</sheetData></worksheet>`;

  const files: Array<{ name: string; data: Buffer }> = [
    {
      name: '[Content_Types].xml',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
        'utf8'
      ),
    },
    {
      name: 'xl/worksheets/sheet1.xml',
      data: Buffer.from(sheetXml, 'utf8'),
    },
  ];

  // Build valid ZIP archive with uncompressed (store) local file headers + central directory
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const f of files) {
    const nameBuf = Buffer.from(f.name, 'utf8');
    const compressed = zlib.deflateRawSync(f.data);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(8, 8); // deflate
    localHeader.writeUInt32LE(0, 14); // crc32 optional for our reader
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(f.data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(f.data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt32LE(offset, 42);

    localParts.push(localHeader, nameBuf, compressed);
    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

export function parseXlsBuffer(buffer: Buffer): string[][] {
  const text = buffer.toString('utf8');
  if (text.includes('<Row') && text.includes('<Cell')) {
    const rowMatches = text.match(/<Row[\s\S]*?<\/Row>/gi) || [];
    return rowMatches.map((r) => {
      const cells = r.match(/<Data[^>]*>([\s\S]*?)<\/Data>/gi) || [];
      return cells.map((c) => decodeXmlEntities(c.replace(/<[^>]+>/g, '')));
    });
  }
  if (text.includes('<tr') && text.includes('<td')) {
    const rowMatches = text.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    return rowMatches.map((r) => {
      const cells = r.match(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi) || [];
      return cells.map((c) => decodeXmlEntities(c.replace(/<[^>]+>/g, '')));
    });
  }
  if (buffer.length >= 4 && buffer[0] === 0xd0 && buffer[1] === 0xcf) {
    throw AppError.validation(
      'Legacy binary BIFF8 .xls files must be saved as .xlsx or .csv (or XML Spreadsheet .xls) before import.'
    );
  }
  return parseCsvString(text);
}
