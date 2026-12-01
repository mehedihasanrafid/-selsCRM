import { createRequire } from 'node:module';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve, dirname, extname, basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const modules = process.env.REPORT_NODE_MODULES;
const require = createRequire(modules ? join(dirname(resolve(modules)), 'package.json') : import.meta.url);
const { marked } = await import(pathToFileURL(require.resolve('marked')));
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun,
  WidthType, AlignmentType, HeadingLevel, Footer, PageNumber, BorderStyle,
  ExternalHyperlink, PageBreak, VerticalAlign,
} = require('docx');
const { chromium } = require('playwright');
const sharp = require('sharp');

const navy = '172348';
const dark = '253250';
const subdued = '53637A';
const border = 'D7DFEA';
const reports = [
  ['01_EXECUTIVE_PROJECT_REPORT.md', 'SalesDesk_CRM_V2_Executive_Report', 'Executive report'],
  ['02_TECHNICAL_ENGINEERING_REPORT.md', 'SalesDesk_CRM_V2_Technical_Report', 'Technical report'],
];
const diagramPath = join(here, 'diagrams');
const svgFiles = (await readdir(diagramPath)).filter((name) => name.endsWith('.mmd')).sort();
const figures = new Map();

async function prepareDiagrams() {
  const browser = await chromium.launch({
    executablePath: process.env.REPORT_CHROME || '/usr/bin/google-chrome',
    headless: true,
    args: ['--disable-background-networking', '--disable-dev-shm-usage'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1450, height: 1200 }, deviceScaleFactor: 2 });
    await page.route('http**', (route) => route.abort());
    await page.setContent('<html><head><meta charset="utf-8"></head><body style="margin:12px;background:white"><main></main></body></html>');
    const mermaidScript = process.env.REPORT_MERMAID || require.resolve('mermaid/dist/mermaid.min.js');
    await page.addScriptTag({ path: mermaidScript });
    await page.evaluate(() => window.mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      flowchart: { htmlLabels: false, useMaxWidth: false, curve: 'linear' },
      sequence: { useMaxWidth: false },
      er: { useMaxWidth: false },
      themeVariables: {
        fontFamily: 'Arial, sans-serif', fontSize: '16px', primaryColor: '#EEF3FB',
        primaryBorderColor: '#8292AF', primaryTextColor: '#172348',
        secondaryColor: '#F7F8FA', lineColor: '#53637A', edgeLabelBackground: '#FFF',
        actorBkg: '#EEF3FB', actorBorder: '#8292AF', activeTaskBkgColor: '#EEF3FB',
      },
    }));
    for (const [i, name] of svgFiles.entries()) {
      const source = await readFile(join(diagramPath, name), 'utf8');
      let result;
      try {
        result = await page.evaluate(async ({ source, number }) => {
          await window.mermaid.parse(source);
          const { svg } = await window.mermaid.render('salesdesk' + number, source);
          document.querySelector('main').innerHTML = svg;
          const svgElement = document.querySelector('main svg');
          const [, , width, height] = svgElement.getAttribute('viewBox').split(/\s+/).map(Number);
          svgElement.setAttribute('width', String(width));
          svgElement.setAttribute('height', String(height));
          svgElement.removeAttribute('style');
          return new XMLSerializer().serializeToString(svgElement);
        }, { source, number: i + 1 });
      } catch (error) {
        throw new Error('Invalid or unsupported diagram ' + name, { cause: error });
      }
      const target = join(diagramPath, name.replace(/\.mmd$/, '.svg'));
      await writeFile(target, result);
      const image = await page.locator('main svg').screenshot({ animations: 'disabled' });
      const { width, height } = await sharp(image).metadata();
      figures.set(target, { data: image, width, height });
    }
  } finally {
    await browser.close();
  }
}

const textRun = (text, extra = {}) => new TextRun({ text: String(text ?? ''), font: 'Liberation Sans', ...extra });
function runs(tokens, style = {}) {
  return (tokens || []).flatMap((token) => {
    switch (token.type) {
      case 'strong': return runs(token.tokens, { ...style, bold: true });
      case 'em': return runs(token.tokens, { ...style, italics: true });
      case 'codespan': return [textRun(token.text, { ...style, font: 'Liberation Mono', size: 18 })];
      case 'br': return [new TextRun({ break: 1 })];
      case 'link':
        return /^https?:\/\//i.test(token.href)
          ? [new ExternalHyperlink({ link: token.href, children: [textRun(token.text, { ...style, color: '304C80', underline: {} })] })]
          : [textRun(token.text, { ...style, color: '304C80' })];
      case 'text': return token.tokens ? runs(token.tokens, style) : [textRun(token.text, style)];
      default: return [textRun(token.text || token.raw, style)];
    }
  });
}

function table(token) {
  const count = token.header.length;
  const total = 9250;
  const fractions = count === 2 ? [0.34, 0.66] : count === 3 ? [0.28, 0.36, 0.36] : Array(count).fill(1 / count);
  if (count === 3 && token.header[2].text === 'Page') fractions.splice(0, 3, 0.25, 0.60, 0.15);
  const sizes = fractions.map((part) => Math.floor(part * total));
  const rows = [token.header, ...token.rows].map((row, index) => new TableRow({
    tableHeader: index === 0, cantSplit: true,
    children: row.map((cell, i) => new TableCell({
      width: { size: sizes[i], type: WidthType.DXA },
      verticalAlign: VerticalAlign.CENTER,
      shading: { fill: index === 0 ? 'E6ECF6' : index % 2 === 0 ? 'F6F8FB' : 'FFFFFF' },
      children: [new Paragraph({
        children: runs(cell.tokens, { size: 19, color: dark, bold: index === 0 }),
        spacing: { after: 0, line: 253 },
      })],
    })),
  }));
  return new Table({
    rows,
    columnWidths: sizes,
    width: { size: total, type: WidthType.DXA },
    margins: { top: 65, bottom: 65, left: 115, right: 115 },
    borders: Object.fromEntries(['top', 'bottom', 'left', 'right', 'insideHorizontal', 'insideVertical']
      .map((side) => [side, { style: BorderStyle.SINGLE, size: 4, color: border }])),
  });
}

async function figure(token) {
  const file = resolve(here, token.href);
  let data = figures.get(file);
  if (!data) {
    const bytes = await readFile(file);
    const { width, height } = await sharp(bytes).metadata();
    data = { data: bytes, width, height };
  }
  const scale = Math.min(580 / data.width, 340 / data.height, 1);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER, keepNext: true,
      spacing: { before: 100, after: 55 },
      children: [new ImageRun({
        data: data.data, type: extname(file) === '.jpg' ? 'jpg' : 'png',
        transformation: { width: Math.round(data.width * scale), height: Math.round(data.height * scale) },
        altText: { name: basename(file), title: 'Engineering evidence', description: token.text },
      })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: 145 },
      children: [textRun(token.text, { size: 18, italics: true, color: subdued })],
    }),
  ];
}

async function toDocument(pages, label) {
  const children = [];
  for (const [number, markdown] of pages.entries()) {
    if (number > 0) children.push(new Paragraph({ children: [new PageBreak()], spacing: { after: 0, line: 20 } }));
    for (const token of marked.lexer(markdown)) {
      if (token.type === 'heading') {
        children.push(new Paragraph({
          heading: token.depth === 1 ? HeadingLevel.TITLE : token.depth === 2 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2,
          keepNext: true,
          spacing: { before: token.depth === 1 ? 770 : 20, after: token.depth === 1 ? 175 : 225 },
          children: runs(token.tokens),
        }));
      } else if (token.type === 'table') {
        children.push(table(token));
        children.push(new Paragraph({ text: '', spacing: { line: 100, after: 80 } }));
      } else if (token.type === 'paragraph') {
        if (token.tokens.length === 1 && token.tokens[0].type === 'image') {
          children.push(...await figure(token.tokens[0]));
        } else {
          children.push(new Paragraph({ children: runs(token.tokens), spacing: { after: 145, line: 276 } }));
        }
      } else if (token.type === 'list') {
        for (const item of token.items)
          children.push(new Paragraph({ children: runs(item.tokens), bullet: { level: 0 } }));
      } else if (!['space', 'html'].includes(token.type)) {
        throw new Error('Unsupported report block ' + token.type);
      }
    }
  }
  return new Document({
    creator: 'SalesDesk CRM project documentation',
    title: `SalesDesk CRM V2 ${label}`,
    description: 'Supervisor review · V2 · d6c714aa',
    styles: {
      default: {
        document: { run: { font: 'Liberation Sans', size: 22, color: dark } },
        title: { run: { font: 'Liberation Sans', size: 56, bold: true, color: '000000' } },
        heading1: { run: { font: 'Liberation Sans', size: 34, bold: true, color: navy } },
        heading2: { run: { font: 'Liberation Sans', size: 25, bold: true, color: navy } },
      },
    },
    sections: [{
      children,
      properties: { page: {
        size: { width: 11906, height: 16838 },
        margin: { top: 1080, right: 1328, bottom: 1050, left: 1328, footer: 430 },
      } },
      footers: { default: new Footer({ children: [new Paragraph({
        alignment: AlignmentType.RIGHT,
        border: { top: { style: BorderStyle.SINGLE, color: border, size: 6, space: 9 } },
        children: [
          textRun('SALESDESK CRM V2  /  ' + label.toUpperCase() + '  /  V1.0  /  ', { size: 16, color: subdued }),
          new TextRun({ children: [PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES], size: 16, color: subdued }),
        ],
      })] }) },
    }],
  });
}

async function writeHtml(pages, name, label) {
  const body = pages.map((page, i) => `<section class="page">${marked.parse(page)}<footer>SalesDesk CRM V2 · ${label} · V1.0 · ${i + 1} / ${pages.length}</footer></section>`).join('\n');
  let content = body.replace(/<p>(<img src="[^"]+" alt="([^"]+)">)<\/p>/g,
    '<figure>$1<figcaption>$2</figcaption></figure>');
  for (const match of body.matchAll(/<img src="([^"]+)"/g)) {
    const relative = match[1];
    const file = resolve(here, relative);
    if (!file.startsWith(here + '/')) throw new Error('Image outside project report: ' + relative);
    const type = extname(file) === '.svg' ? 'image/svg+xml' : 'image/png';
    const data = (await readFile(file)).toString('base64');
    content = content.replaceAll(`src="${relative}"`, `src="data:${type};base64,${data}"`);
  }
  content = content.replaceAll(/href="([^":]+\.md)"/g, 'href="../$1"');
  const stylesheet = `
@page{size:A4;margin:16mm}
*{box-sizing:border-box}
body{font:11pt/1.4 "Liberation Sans",Arial,sans-serif;color:#253250;background:#edf0f5;margin:0}
.page{break-after:page;background:#fff;padding:19mm 23mm 15mm;margin:16px auto;max-width:210mm;min-height:290mm}
.page:last-child{break-after:auto}
h1{font-size:28pt;color:black;line-height:1.08;margin:16mm 0 7mm}
h2{font-size:17pt;color:#172348;margin:0 0 6mm}
p{margin:0 0 12px}
table{border-collapse:collapse;width:100%;margin:9px 0 16px;font-size:9.6pt}
td,th{border:1px solid #d7dfea;padding:5px 8px;text-align:left;vertical-align:top}
th{background:#e6ecf6}
tbody tr:nth-child(even){background:#f6f8fb}
img{display:block;width:auto;max-width:100%;max-height:85mm;margin:8px auto}
figure{margin:8px 0 14px}\nfigcaption{text-align:center;font-size:9pt;color:#53637a;font-style:italic}\na{color:#304c80}
footer{font-size:8pt;color:#53637a;border-top:1px solid #d7dfea;padding-top:5px;text-align:right;margin-top:22px}
@media print{.page{margin:0;padding:0;min-height:unset}body{background:white}}
@media(max-width:600px){.page{padding:20px;overflow:auto}h1{font-size:24pt}}
`;
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SalesDesk CRM V2 ${label}</title><style>${stylesheet}</style><body>${content}</body></html>`;
  await writeFile(join(here, 'export', name + '.html'), html);
}

await prepareDiagrams();
for (const [source, output, label] of reports) {
  const pages = (await readFile(join(here, source), 'utf8')).split(/\n<!-- page -->\n/);
  const doc = await toDocument(pages, label);
  await writeFile(join(here, 'export', output + '.docx'), await Packer.toBuffer(doc));
  await writeHtml(pages, output, label);
  console.log(`Generated ${output} DOCX and HTML (${pages.length} authored pages)`);
}
if (process.argv.includes('--pdf')) {
  const profile = await mkdtemp(join(tmpdir(), 'salesdesk-report-lo-'));
  try {
    const exportPath = join(here, 'export');
    execFileSync('soffice', [
      '-env:UserInstallation=' + pathToFileURL(profile), '--headless',
      '--convert-to', 'pdf:writer_pdf_Export', '--outdir', exportPath,
      ...reports.map(([, file]) => join(exportPath, file + '.docx')),
    ], { stdio: 'inherit', env: { ...process.env, XDG_CONFIG_HOME: profile, XDG_CACHE_HOME: profile } });
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}
