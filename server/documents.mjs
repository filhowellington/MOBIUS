import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { extname } from 'node:path';
import geometry from '../vendor/geometry/geometry.cjs';
import sax from '../vendor/sax/sax.cjs';
import { chunks, MAX_FILE, requireValid } from './storage.mjs';
import { uid } from './seed.mjs';
import { readZip } from './archive.mjs';

function decode(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('windows-1252').decode(bytes); }
}

function readDocx(bytes, append) {
  const zip = readZip(bytes);
  try {
    const parser = sax.parser(true, { xmlns: true, strictEntities: true });
    const wordNS = new Set(['http://schemas.openxmlformats.org/wordprocessingml/2006/main', 'http://purl.oclc.org/ooxml/wordprocessingml/main']);
    let paragraph = 0, reading = false, text = '';
    const stack = [];
    parser.onopentag = node => {
      const tag = wordNS.has(node.uri) ? node.local : '';
      stack.push(tag);
      if (tag === 'p') { paragraph++; text = ''; }
      if (tag === 't') reading = true;
      if (tag === 'tab' || tag === 'br') text += ' ';
    };
    parser.ontext = parser.oncdata = value => { if (reading) text += value; };
    parser.onclosetag = () => {
      const tag = stack.pop();
      if (tag === 't') reading = false;
      if (tag === 'p') append(text, 'Parágrafo ' + paragraph);
    };
    parser.ondoctype = () => { throw new Error('DTD não suportada em DOCX.'); };
    parser.write(decode(zip.get('word/document.xml', MAX_FILE))).close();
  } finally { zip.close(); }
}

async function parse(name, bytes) {
  const result = { id: uid(), name, status: 'Pronto', message: '', chunks: [] };
  function append(text, loc) {
    for (const part of chunks(text, loc)) result.chunks.push(part);
  }
  try {
    const ext = extname(name).toLowerCase();
    if (ext === '.docx') readDocx(bytes, append);
    else if (ext === '.txt') decode(bytes).split(/\r\n|[\n\r\u2028\u2029]/u).forEach((s, i) => append(s, 'Linha ' + (i + 1)));
    else {
      globalThis.DOMMatrix ??= geometry.DOMMatrix;
      const { getDocument } = await import('../vendor/pdfjs/pdf.mjs');
      const loading = getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, useSystemFonts: false,
        cMapUrl: fileURLToPath(new URL('../vendor/pdfjs/cmaps/', import.meta.url)).replaceAll('\\','/'), cMapPacked: true,
        useWorkerFetch: false, verbosity: 0 });
      try {
        const pdf = await loading.promise;
        const missing = [];
        for (let n = 1; n <= pdf.numPages; n++) {
          const page = await pdf.getPage(n);
          const content = await page.getTextContent();
          const text = content.items.map(v => v.str ?? '').join(' ').trim();
          if (text) append(text, 'Página ' + n);
          else missing.push(n);
          page.cleanup();
        }
        if (missing.length) {
          result.status = result.chunks.length ? 'Parcial · requer OCR' : 'Requer OCR';
          result.message = 'Páginas sem texto selecionável: ' + missing.join(', ');
        }
      } finally { await loading.destroy(); }
    }
    if (!result.chunks.length && result.status === 'Pronto') result.status = 'Sem texto';
  } catch (error) {
    result.status = 'Erro';
    result.message = 'Falha na extração: ' + String(error.message).slice(0, 160);
    result.chunks = [];
  }
  return result;
}

export async function extract(name, bytes) {
  requireValid(['.pdf','.txt','.docx'].includes(extname(name).toLowerCase()), 'Use um PDF, DOCX ou TXT.');
  const worker = new Worker(new URL(import.meta.url), { workerData: { name, bytes } });
  try {
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Tempo de leitura excedido.')), 120000);
      worker.once('message', result => { clearTimeout(timer); resolve(result); });
      worker.once('error', error => { clearTimeout(timer); reject(error); });
      worker.once('exit', code => { clearTimeout(timer); if (code) reject(new Error('Leitor interrompido.')); });
    });
  } catch (error) {
    return { id: uid(), name, chunks: [], status: 'Erro', message: 'Falha na extração: ' + error.message };
  } finally { await worker.terminate(); }
}

if (!isMainThread && workerData?.bytes) parentPort.postMessage(await parse(workerData.name, Buffer.from(workerData.bytes)));
