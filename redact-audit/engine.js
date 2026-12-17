/* C078 — M&A Virtual Data Room PDF Fake-Redaction Underlying Text Exposure Auditor
 * Zero external dependencies. Runs identically in browser (window.VdrRedactionEngine) and Node.
 * Parses binary PDF bytes, incremental %%EOF saves, /Subtype /Redact & dark /Square annotations,
 * FlateDecode streams, dark rectangle drawing ops (re f), and text-under-box 2D intersections.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VdrRedactionEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function bytesToLatin1(bytes) {
    let out = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return out;
  }

  function latin1ToBytes(str) {
    const u8 = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) u8[i] = str.charCodeAt(i) & 0xff;
    return u8;
  }

  async function inflateBytes(compressed) {
    // Node path
    if (typeof process !== 'undefined' && process.versions && process.versions.node) {
      try {
        const zlib = require('zlib');
        return new Uint8Array(zlib.inflateSync(Buffer.from(compressed)));
      } catch (_) {
        try {
          const zlib = require('zlib');
          return new Uint8Array(zlib.inflateRawSync(Buffer.from(compressed)));
        } catch (__) {
          return null;
        }
      }
    }
    // Browser native DecompressionStream path
    if (typeof DecompressionStream !== 'undefined') {
      for (const fmt of ['deflate', 'deflate-raw']) {
        try {
          const ds = new DecompressionStream(fmt);
          const writer = ds.writable.getWriter();
          writer.write(compressed);
          writer.close();
          const buf = await new Response(ds.readable).arrayBuffer();
          return new Uint8Array(buf);
        } catch (_) {}
      }
    }
    return null;
  }

  function unescapePdfString(s) {
    return String(s || '')
      .replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t')
      .replace(/\\\(/g, '(').replace(/\\\)/g, ')').replace(/\\\\/g, '\\');
  }

  function extractTextRunsAndBlackBoxes(streamStr) {
    const boxes = [];
    const texts = [];
    const lines = streamStr.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

    let isDarkFill = false;
    let inText = false;
    let tx = 0;
    let ty = 0;
    let fontSize = 12;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      // Track fill color state: RGB (r g b rg), Gray (g g), CMYK (c m y k k)
      const rgb = line.match(/([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+rg\b/);
      if (rgb) {
        const lum = 0.299 * parseFloat(rgb[1]) + 0.587 * parseFloat(rgb[2]) + 0.114 * parseFloat(rgb[3]);
        isDarkFill = lum <= 0.18;
      }
      const gray = line.match(/(?:^|\s)([\d.]+)\s+g\b/);
      if (gray) {
        isDarkFill = parseFloat(gray[1]) <= 0.18;
      }
      const cmyk = line.match(/([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+k\b/);
      if (cmyk) {
        isDarkFill = parseFloat(cmyk[4]) >= 0.82 || (parseFloat(cmyk[1]) + parseFloat(cmyk[2]) + parseFloat(cmyk[3]) >= 2.5);
      }

      // Detect rectangle + fill on same or consecutive lines
      const rectRe = /(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+re\b/g;
      let rm;
      while ((rm = rectRe.exec(line)) !== null) {
        const x = parseFloat(rm[1]);
        const y = parseFloat(rm[2]);
        const w = parseFloat(rm[3]);
        const h = parseFloat(rm[4]);
        const hasFill = /\b(f|F|f\*|B|B\*|b|b\*)\b/.test(line.slice(rm.index));
        if (isDarkFill && (hasFill || line.endsWith('re'))) {
          const x0 = Math.min(x, x + w);
          const y0 = Math.min(y, y + h);
          const rw = Math.abs(w);
          const rh = Math.abs(h);
          if (rw >= 12 && rh >= 6) {
            boxes.push({ x: x0, y: y0, w: rw, h: rh });
          }
        }
      }

      // Track text state
      if (/\bBT\b/.test(line)) { inText = true; tx = 0; ty = 0; }
      if (inText) {
        const tf = line.match(/\/\S+\s+([\d.]+)\s+Tf\b/);
        if (tf) fontSize = parseFloat(tf[1]) || 12;

        const tm = line.match(/(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+Tm\b/);
        if (tm) { tx = parseFloat(tm[5]); ty = parseFloat(tm[6]); }

        const td = line.match(/(-?[\d.]+)\s+(-?[\d.]+)\s+T[dD]\b/);
        if (td) { tx += parseFloat(td[1]); ty += parseFloat(td[2]); }

        // Literal string Tj
        const tj = line.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj\b/);
        if (tj) {
          const txt = unescapePdfString(tj[1]).trim();
          if (txt) texts.push({ x: tx, y: ty, w: Math.max(txt.length * fontSize * 0.5, 10), h: fontSize, text: txt });
        }
        // Array TJ
        const tja = line.match(/\[(.*?)\]\s*TJ\b/);
        if (tja) {
          const parts = [];
          const pRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
          let pm;
          while ((pm = pRe.exec(tja[1])) !== null) parts.push(unescapePdfString(pm[1]));
          const joined = parts.join('').trim();
          if (joined) texts.push({ x: tx, y: ty, w: Math.max(joined.length * fontSize * 0.5, 10), h: fontSize, text: joined });
        }
      }
      if (/\bET\b/.test(line)) inText = false;
    }

    return { boxes, texts };
  }

  function boxesOverlap(a, b) {
    // Allow small baseline margin (3pt) because PDF text y is baseline
    const pad = 3;
    return (
      a.x < b.x + b.w + pad &&
      a.x + a.w + pad > b.x &&
      a.y - pad < b.y + b.h + pad &&
      a.y + a.h + pad > b.y
    );
  }

  async function auditPdfBytes(inputBytes, fileName) {
    const bytes = inputBytes instanceof Uint8Array ? inputBytes : new Uint8Array(inputBytes);
    const findings = [];
    const add = (severity, code, location, detail, exposed_sample) => {
      findings.push({ severity, code, location, detail, exposed_sample: exposed_sample || '' });
    };

    const raw = bytesToLatin1(bytes);
    if (!raw.startsWith('%PDF-')) {
      add('ERROR', 'NOT_A_PDF', 'Header', 'File does not start with %PDF- signature');
      return { fileName: fileName || 'upload.pdf', risk: 'INVALID', stats: null, findings };
    }

    const version = (raw.match(/^%PDF-(\d\.\d)/) || ['', '?'])[1];
    const eofMatches = raw.match(/%%EOF/g) || [];
    const incrementalUpdates = Math.max(0, eofMatches.length - 1);
    if (incrementalUpdates > 0) {
      add('HIGH', 'INCREMENTAL_REVISIONS', 'File Trailer',
        `Detected ${eofMatches.length} %%EOF markers (${incrementalUpdates} incremental save revision(s)). Prior unredacted text objects may still exist in earlier byte ranges.`);
    }

    // Check un-applied /Subtype /Redact or dark /Square overlay annotations
    const redactAnnots = raw.match(/\/Subtype\s*\/Redact\b/g) || [];
    if (redactAnnots.length > 0) {
      add('CRITICAL', 'UNAPPLIED_REDACT_ANNOT', 'Annotations',
        `Found ${redactAnnots.length} un-applied /Subtype /Redact annotation(s). Redaction marks were drawn as overlays without permanently flattening/scrubbing underlying content.`);
    }

    const darkSquareRe = /\/Subtype\s*\/(?:Square|Rectangle|Highlight)[\s\S]{0,400}?\/(?:IC|C)\s*\[\s*0(?:\.0+)?\s+0(?:\.0+)?\s+0(?:\.0+)?\s*\]/g;
    const darkSquares = raw.match(darkSquareRe) || [];
    if (darkSquares.length > 0) {
      add('CRITICAL', 'DARK_OVERLAY_ANNOTATION', 'Annotations',
        `Found ${darkSquares.length} black annotation shape(s) (/Square or /Highlight with RGB [0 0 0]). Annotation shapes sit on a separate layer above intact underlying text.`);
    }

    // Metadata leakage audit
    const metaFields = {};
    for (const key of ['Producer', 'Creator', 'Author', 'Title', 'Subject', 'Keywords']) {
      const mm = raw.match(new RegExp(`\\/${key}\\s*\\(([^()\\\\]*(?:\\\\.[^()\\\\]*)*)\\)`));
      if (mm) metaFields[key] = unescapePdfString(mm[1]);
    }
    const riskyMeta = Object.entries(metaFields).filter(([k, v]) => v && (k === 'Author' || k === 'Title' || k === 'Subject' || k === 'Keywords'));
    if (riskyMeta.length > 0) {
      add('WARN', 'METADATA_PRESENT', '/Info Dictionary',
        `Unstripped document metadata found: ${riskyMeta.map(([k, v]) => `${k}="${v}"`).join('; ')}`);
    }

    // Extract & inspect all PDF streams (both plain & FlateDecode)
    const streamRe = /<<([\s\S]*?)>>\s*stream\r?\n/g;
    let sm;
    let streamIdx = 0;
    let totalBlackBoxes = 0;
    let totalExposedRuns = 0;
    let flateSkipped = 0;

    while ((sm = streamRe.exec(raw)) !== null) {
      const dict = sm[1];
      const startPos = sm.index + sm[0].length;
      const endPos = raw.indexOf('endstream', startPos);
      if (endPos === -1) break;
      streamIdx++;

      // Skip image XObjects
      if (/\/Subtype\s*\/Image\b/.test(dict)) continue;

      let endTrim = endPos;
      while (endTrim > startPos && (bytes[endTrim - 1] === 0x0a || bytes[endTrim - 1] === 0x0d)) endTrim--;
      const slice = bytes.subarray(startPos, endTrim);

      let decodedStr = null;
      if (/\/Filter\s*(?:\[\s*)?\/FlateDecode\b/.test(dict)) {
        const inflated = await inflateBytes(slice);
        if (inflated) decodedStr = bytesToLatin1(inflated);
        else flateSkipped++;
      } else if (!/\/Filter\b/.test(dict)) {
        decodedStr = bytesToLatin1(slice);
      }

      if (!decodedStr) continue;
      const { boxes, texts } = extractTextRunsAndBlackBoxes(decodedStr);
      totalBlackBoxes += boxes.length;

      for (const box of boxes) {
        const hiddenTexts = texts.filter(t => boxesOverlap(t, box));
        if (hiddenTexts.length > 0) {
          totalExposedRuns += hiddenTexts.length;
          const sample = hiddenTexts.map(t => t.text).join(' | ').slice(0, 140);
          add(
            'CRITICAL',
            'FAKE_REDACTION_TEXT_UNDER_BOX',
            `Stream #${streamIdx} (rect ${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.w)}x${Math.round(box.h)}pt)`,
            `Black rectangle covers ${hiddenTexts.length} intact underlying text draw command(s) — copy/paste or PDF text extraction exposes hidden data.`,
            sample
          );
        }
      }
    }

    const critical = findings.filter(f => f.severity === 'CRITICAL').length;
    const high = findings.filter(f => f.severity === 'HIGH').length;
    const warn = findings.filter(f => f.severity === 'WARN').length;
    const risk = critical > 0 ? 'CRITICAL_LEAK' : (high > 0 ? 'HIGH_RISK' : (warn > 0 ? 'REVIEW' : 'CLEAN'));

    return {
      fileName: fileName || 'document.pdf',
      pdfVersion: version,
      risk,
      metadata: metaFields,
      stats: {
        bytes: bytes.length,
        eof_markers: eofMatches.length,
        streams_scanned: streamIdx,
        flate_skipped: flateSkipped,
        black_boxes_found: totalBlackBoxes,
        exposed_text_runs: totalExposedRuns,
        critical,
        high,
        warn
      },
      findings
    };
  }

  // Build real spec-valid PDF-1.4 samples (fake-redacted vs cleanly scrubbed) for instant testing
  function assemblePdf(contentStream, extraMeta, addRedactAnnot) {
    const objs = [];
    objs.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    objs.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    const annotsEntry = addRedactAnnot ? ' /Annots [6 0 R]' : '';
    objs.push(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R${annotsEntry} >>\nendobj\n`);
    objs.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
    objs.push(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`);
    if (addRedactAnnot) {
      objs.push('6 0 obj\n<< /Type /Annot /Subtype /Redact /Rect [70 690 380 712] /IC [0 0 0] >>\nendobj\n');
    }
    if (extraMeta) {
      objs.push(`${objs.length + 1} 0 obj\n<< ${extraMeta} >>\nendobj\n`);
    }

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (const o of objs) {
      offsets.push(pdf.length);
      pdf += o;
    }
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i++) {
      pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    const infoRef = extraMeta ? ` /Info ${objs.length} 0 R` : '';
    pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R${infoRef} >>\nstartxref\n${xrefPos}\n%%EOF\n`;
    return latin1ToBytes(pdf);
  }

  function buildSampleFakeRedactedPDF() {
    const stream = [
      'BT /F1 12 Tf 72 720 Td (M&A Executive Compensation Schedule - Draft) Tj ET',
      'BT /F1 12 Tf 72 695 Td (CONFIDENTIAL_CEO_SALARY: USD 420,000 / SSN 900-12-3456) Tj ET',
      '0 0 0 rg',
      '68 690 360 18 re f',
      'BT /F1 12 Tf 72 660 Td (Public Summary: Standard retention agreement applies.) Tj ET'
    ].join('\n');
    return assemblePdf(stream, '/Author (Deal Team Internal) /Title (Project Cobalt Unredacted Draft)', true);
  }

  function buildSampleCleanPDF() {
    const stream = [
      'BT /F1 12 Tf 72 720 Td (M&A Executive Compensation Schedule - Redacted Release) Tj ET',
      '0 0 0 rg',
      '68 690 180 18 re f',
      'BT /F1 12 Tf 72 660 Td (Public Summary: Standard retention agreement applies.) Tj ET'
    ].join('\n');
    return assemblePdf(stream, '', false);
  }

  return {
    auditPdfBytes,
    buildSampleFakeRedactedPDF,
    buildSampleCleanPDF
  };
}));
