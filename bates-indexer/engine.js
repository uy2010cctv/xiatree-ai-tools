/* C074 — Solo Counsel Offline Evidence Deduplicator, Chronology Builder & Bates Indexer
 * Zero external dependencies. Runs identically in browser (window.BatesPackEngine) and Node.
 * Implements: Pure-JS RFC 6234 SHA-256, PDF page-count parser, multi-format chronology date
 * extractor, collision-free Bates range allocator, CSV Exhibit Index & Concordance .DAT export.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BatesPackEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ==================== PURE-JS RFC 6234 SHA-256 ====================
  const K256 = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

  function sha256Bytes(input) {
    const data = input instanceof Uint8Array ? input : new Uint8Array(input);
    const bitLenHi = Math.floor((data.length * 8) / 0x100000000);
    const bitLenLo = (data.length * 8) >>> 0;
    const padLen = ((data.length + 9 + 63) & ~63);
    const buf = new Uint8Array(padLen);
    buf.set(data);
    buf[data.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(padLen - 8, bitLenHi, false);
    view.setUint32(padLen - 4, bitLenLo, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < padLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map(x => x.toString(16).padStart(8, '0')).join('');
  }

  function sha256Text(str) {
    const bytes = typeof TextEncoder !== 'undefined'
      ? new TextEncoder().encode(String(str || ''))
      : new Uint8Array(Buffer.from(String(str || ''), 'utf8'));
    return sha256Bytes(bytes);
  }

  // ==================== PDF PAGE COUNT & DATE EXTRACTION ====================
  function countPdfPages(bytes) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let raw = '';
    const chunk = 0x8000;
    for (let i = 0; i < u8.length; i += chunk) raw += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    if (!raw.startsWith('%PDF-')) return 1;
    // Count explicit /Type /Page leaf objects (excluding /Type /Pages)
    const leafMatches = raw.match(/\/Type\s*\/Page\b(?!s)/g) || [];
    if (leafMatches.length > 0) return leafMatches.length;
    // Fallback to highest /Count N in /Type /Pages
    const counts = [];
    const re = /\/Type\s*\/Pages[\s\S]{0,200}?\/Count\s+(\d+)/g;
    let m;
    while ((m = re.exec(raw)) !== null) counts.push(parseInt(m[1], 10));
    return counts.length > 0 ? Math.max(...counts) : 1;
  }

  const MONTHS = {
    jan: '01', january: '01', feb: '02', february: '02', mar: '03', march: '03',
    apr: '04', april: '04', may: '05', jun: '06', june: '06', jul: '07', july: '07',
    aug: '08', august: '08', sep: '09', sept: '09', september: '09',
    oct: '10', october: '10', nov: '11', november: '11', dec: '12', december: '12'
  };

  function extractDocumentDate(text) {
    const s = String(text || '');
    let m = s.match(/(?:^|[^0-9])(19\d{2}|20\d{2})[-/.年](0?[1-9]|1[0-2])[-/.月](0?[1-9]|[12]\d|3[01])日?(?:[^0-9]|$)/);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = s.match(/(?:^|[^0-9])(19\d{2}|20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:[^0-9]|$)/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = s.match(/\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2}),?\s+(19\d{2}|20\d{2})(?:[^0-9]|$)/i);
    if (m) return `${m[3]}-${MONTHS[m[1].toLowerCase()]}-${m[2].padStart(2, '0')}`;
    m = s.match(/(?:^|[^0-9])(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])\/(19\d{2}|20\d{2})(?:[^0-9]|$)/);
    if (m) return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
    return '';
  }

  function formatBates(prefix, num, padWidth) {
    const cleanPrefix = String(prefix || 'EXH').trim().replace(/-+$/, '');
    const w = Math.max(4, Math.min(10, parseInt(padWidth, 10) || 6));
    return `${cleanPrefix}-${String(num).padStart(w, '0')}`;
  }

  function buildDiscoveryBundle(docs, opts) {
    const options = opts || {};
    const prefix = options.prefix || 'DEF';
    const startNumber = Math.max(1, parseInt(options.startNumber, 10) || 1);
    const padWidth = Math.max(4, Math.min(10, parseInt(options.padWidth, 10) || 6));

    // Normalize + compute SHA-256 + extract date + pages
    const enriched = (docs || []).map((d, idx) => {
      const hash = d.sha256 || (d.bytes ? sha256Bytes(d.bytes) : sha256Text(d.content || `${d.name}|${d.size || 0}`));
      const pages = Math.max(1, parseInt(d.pages, 10) || (d.bytes ? countPdfPages(d.bytes) : 1));
      const docDate = d.date || extractDocumentDate(`${d.name || ''} ${d.notes || ''}`);
      return {
        input_index: idx + 1,
        name: String(d.name || `document_${idx + 1}.pdf`),
        size_bytes: d.size_bytes || (d.bytes ? d.bytes.length : 0),
        pages,
        doc_date: docDate,
        sha256: hash,
        custodian: String(d.custodian || ''),
        notes: String(d.notes || '')
      };
    });

    // Sort chronologically (dated ascending, undated last, tie-break by filename)
    enriched.sort((a, b) => {
      if (a.doc_date && b.doc_date) {
        if (a.doc_date !== b.doc_date) return a.doc_date < b.doc_date ? -1 : 1;
      } else if (a.doc_date && !b.doc_date) return -1;
      else if (!a.doc_date && b.doc_date) return 1;
      return a.name.localeCompare(b.name);
    });

    const hashToPrimary = new Map();
    let cursor = startNumber;
    let totalUniquePages = 0;
    let duplicateCount = 0;

    const items = enriched.map((doc, idx) => {
      if (hashToPrimary.has(doc.sha256)) {
        duplicateCount++;
        const primary = hashToPrimary.get(doc.sha256);
        return {
          ...doc,
          exhibit_no: '',
          status: 'DUPLICATE',
          duplicate_of: primary.bates_begin,
          duplicate_primary_name: primary.name,
          bates_begin: '',
          bates_end: ''
        };
      }
      const batesBegin = formatBates(prefix, cursor, padWidth);
      const batesEnd = formatBates(prefix, cursor + doc.pages - 1, padWidth);
      cursor += doc.pages;
      totalUniquePages += doc.pages;
      const entry = {
        ...doc,
        exhibit_no: `EX-${String(hashToPrimary.size + 1).padStart(3, '0')}`,
        status: 'UNIQUE',
        duplicate_of: '',
        duplicate_primary_name: '',
        bates_begin: batesBegin,
        bates_end: batesEnd
      };
      hashToPrimary.set(doc.sha256, entry);
      return entry;
    });

    return {
      summary: {
        total_files: items.length,
        unique_files: items.length - duplicateCount,
        duplicate_files: duplicateCount,
        total_produced_pages: totalUniquePages,
        first_bates: totalUniquePages > 0 ? formatBates(prefix, startNumber, padWidth) : '',
        last_bates: totalUniquePages > 0 ? formatBates(prefix, cursor - 1, padWidth) : ''
      },
      items
    };
  }

  function exportExhibitCSV(items) {
    const esc = v => {
      const s = String(v == null ? '' : v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const header = ['exhibit_no', 'status', 'bates_begin', 'bates_end', 'pages', 'doc_date', 'filename', 'custodian', 'duplicate_of', 'sha256'].join(',');
    const rows = items.map(r => [
      r.exhibit_no, r.status, r.bates_begin, r.bates_end, r.pages, r.doc_date,
      r.name, r.custodian, r.duplicate_of, r.sha256
    ].map(esc).join(','));
    return [header, ...rows].join('\n') + '\n';
  }

  function exportConcordanceDAT(items) {
    const Q = '\u00FE';
    const D = '\u0014';
    const cols = ['BEGBATES', 'ENDBATES', 'PGCOUNT', 'DOCDATE', 'FILENAME', 'CUSTODIAN', 'SHA256'];
    const rowLine = vals => vals.map(v => `${Q}${String(v == null ? '' : v).replace(/[\r\n]+/g, ' ')}${Q}`).join(D);
    const produced = items.filter(i => i.status === 'UNIQUE');
    const lines = [rowLine(cols)];
    for (const r of produced) {
      lines.push(rowLine([r.bates_begin, r.bates_end, r.pages, r.doc_date, r.name, r.custodian, r.sha256]));
    }
    return lines.join('\r\n') + '\r\n';
  }

  return {
    sha256Bytes,
    sha256Text,
    countPdfPages,
    extractDocumentDate,
    formatBates,
    buildDiscoveryBundle,
    exportExhibitCSV,
    exportConcordanceDAT
  };
}));
