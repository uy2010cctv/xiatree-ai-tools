/* C058 — EU ICS2 Release 3 Manifest Stop-Word, HS6 & EORI Pre-Checker Engine
 * Zero external dependencies. Runs identically in browser (window.ICS2Engine) and Node.
 * Reference: European Commission DG TAXUD ICS2 Stop Words & Goods Description Guidance.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ICS2Engine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Official EU DG TAXUD ICS2 unacceptable / vague goods descriptions (normalized lowercase)
  const EXACT_STOP_WORDS = new Set([
    'accessories', 'accessory', 'agricultural products', 'aid', 'apparel', 'appliances',
    'articles', 'auto parts', 'automobile parts', 'bag', 'bags', 'boxes', 'building materials',
    'cables', 'caps', 'car parts', 'cargo', 'cartons', 'chemicals', 'clothes', 'clothing',
    'components', 'computer parts', 'consolidated', 'consolidated cargo', 'consolidation',
    'consumer goods', 'cosmetics', 'daily necessities', 'decoration', 'decorations', 'device',
    'devices', 'documents', 'electronics', 'electronic goods', 'electronic parts',
    'electronic products', 'equipment', 'fak', 'fashion', 'fasteners', 'food', 'foodstuffs',
    'footwear', 'freight', 'furniture', 'gadgets', 'garments', 'general', 'general cargo',
    'general goods', 'general merchandise', 'gift', 'gifts', 'goods', 'hardware', 'home goods',
    'household', 'household goods', 'household items', 'industrial goods', 'industrial parts',
    'instrument', 'instruments', 'iron', 'item', 'items', 'jewelry', 'kitchenware', 'leather',
    'leather goods', 'lighting', 'machine', 'machine parts', 'machinery', 'material',
    'materials', 'medical supplies', 'merchandise', 'metal', 'metal parts', 'misc',
    'miscellaneous', 'n/a', 'none', 'novelties', 'office supplies', 'other', 'package',
    'packages', 'pallets', 'parts', 'personal effects', 'personal items', 'plastic',
    'plastic articles', 'plastic goods', 'plastic parts', 'plastic products', 'product',
    'products', 'promo items', 'promotional items', 'raw materials', 'rubber', 'said to contain',
    'sample', 'samples', 'scrap', 'shoes', 'spare', 'spare part', 'spare parts', 'spares',
    'sporting goods', 'stationery', 'stc', 'steel', 'stuff', 'sundries', 'supplies', 'tbd',
    'textile', 'textiles', 'things', 'tool', 'tools', 'toy', 'toys', 'various',
    'various goods', 'wearing apparel', 'wires', 'wood', 'wooden articles',
    // Common Chinese cargo manifest placeholders that trigger ICS2 rejection if machine-translated
    '配件', '电子产品', '电子配件', '样品', '礼品', '杂货', '日用品', '服装', '玩具',
    '塑料制品', '五金配件', '机械配件', '家居用品', '普货', '拼箱货', '其他'
  ]);

  const VAGUE_PREFIX_PATTERNS = [
    /^said to contain\b/i,
    /^s\.?t\.?c\.?\b/i,
    /^f\.?a\.?k\.?\b/i,
    /^freight of all kinds\b/i,
    /^general\s+(cargo|goods|merchandise)\b/i,
    /^misc(ellaneous)?\b/i,
    /^various\b/i,
    /^assorted\b/i,
    /^consolidated\b/i,
    /^parts\s+(and|&)\s+accessories$/i,
    /^electronic\s+(parts|accessories|products|goods)$/i,
    /^plastic\s+(parts|products|goods|items)$/i,
    /^metal\s+(parts|products|goods|items)$/i,
    /^auto(motive)?\s+parts$/i
  ];

  // EU27 + XI (Northern Ireland) + NO + CH + GB (for cross-check warnings)
  const EU_EORI_PREFIXES = new Set([
    'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'EL', 'ES', 'FI', 'FR', 'HR', 'HU',
    'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK', 'XI',
    'NO', 'CH'
  ]);

  // High-signal HS 2-digit chapter semantic rules to catch gross HS6 / description mismatches
  const CHAPTER_HINTS = {
    '39': { label: 'Plastics', conflict: /\b(lithium|battery|smartphone|laptop|cotton shirt|leather shoe|coffee bean)\b/i },
    '61': { label: 'Knitted Apparel', conflict: /\b(battery|pcb|router|charger|screw|bolt|steel pipe|microcontroller)\b/i },
    '62': { label: 'Woven Apparel', conflict: /\b(battery|pcb|router|charger|screw|bolt|steel pipe|microcontroller)\b/i },
    '64': { label: 'Footwear', conflict: /\b(battery|pcb|cable|router|laptop|furniture|chair)\b/i },
    '73': { label: 'Iron/Steel Articles', conflict: /\b(cotton|silk|t-shirt|sneaker|shampoo|coffee)\b/i },
    '84': { label: 'Machinery / Mechanical', conflict: /\b(t-shirt|jeans|sneaker|chocolate|coffee bean)\b/i },
    '85': { label: 'Electrical / Electronics', conflict: /\b(cotton|t-shirt|wooden chair|ceramic mug|fresh apple|leather jacket)\b/i },
    '94': { label: 'Furniture / Lamps', conflict: /\b(microchip|smartwatch|sneaker|t-shirt|coffee)\b/i },
    '95': { label: 'Toys / Games', conflict: /\b(steel bolt|industrial valve|power inverter|diesel)\b/i }
  };

  function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    const src = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (inQuotes) {
        if (ch === '"') {
          if (src[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(field.trim());
          field = '';
        } else if (ch === '\n') {
          row.push(field.trim());
          if (row.some(c => c.length > 0)) rows.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }
    row.push(field.trim());
    if (row.some(c => c.length > 0)) rows.push(row);
    return rows;
  }

  function normalizeHeader(h) {
    return String(h || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
  }

  function findColumnIndex(headers, aliases) {
    const norm = headers.map(normalizeHeader);
    for (const a of aliases) {
      const idx = norm.indexOf(a);
      if (idx !== -1) return idx;
    }
    for (let i = 0; i < norm.length; i++) {
      for (const a of aliases) {
        if (norm[i].includes(a)) return i;
      }
    }
    return -1;
  }

  function validateEORI(eori) {
    const clean = String(eori || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!clean) return { ok: false, code: 'EORI_MISSING', message: 'Missing consignee/declarant EORI' };
    if (!/^[A-Z]{2}[A-Z0-9]{1,15}$/.test(clean)) {
      return { ok: false, code: 'EORI_FORMAT', message: 'EORI must be 2-letter country prefix + 1-15 alphanumeric chars' };
    }
    const prefix = clean.slice(0, 2);
    if (!EU_EORI_PREFIXES.has(prefix)) {
      if (prefix === 'GB') {
        return { ok: false, code: 'EORI_GB_NON_EU', message: 'GB EORI is not valid for EU ICS2 (requires EU27/XI/NO/CH EORI)' };
      }
      return { ok: false, code: 'EORI_NON_EU_PREFIX', message: `Country prefix "${prefix}" is not an EU27/XI/NO/CH ICS2 EORI issuer` };
    }
    return { ok: true, normalized: clean };
  }

  function validateHS6(hsRaw) {
    const digits = String(hsRaw || '').replace(/[\.\-\s]/g, '');
    if (!digits) return { ok: false, code: 'HS6_MISSING', message: 'Missing mandatory 6-digit HS code (ICS2 ENS requires >=6 digits)' };
    if (!/^\d{6,10}$/.test(digits)) {
      return { ok: false, code: 'HS6_FORMAT', message: `Invalid HS code "${hsRaw}" (must be 6-10 numeric digits)` };
    }
    const ch = parseInt(digits.slice(0, 2), 10);
    if (ch < 1 || ch > 97 || ch === 77) {
      return { ok: false, code: 'HS6_INVALID_CHAPTER', message: `Invalid HS chapter "${digits.slice(0, 2)}" (valid 01-97 excluding 77)` };
    }
    return { ok: true, hs6: digits.slice(0, 6), chapter: digits.slice(0, 2) };
  }

  function validateDescription(descRaw) {
    const desc = String(descRaw || '').trim();
    const issues = [];
    if (!desc) {
      issues.push({ severity: 'ERROR', code: 'DESC_EMPTY', message: 'Empty goods description (auto-rejected by ICS2)' });
      return issues;
    }
    const norm = desc.toLowerCase().replace(/[.,;:!?()[\]{}"']/g, ' ').replace(/\s+/g, ' ').trim();
    if (EXACT_STOP_WORDS.has(norm)) {
      issues.push({
        severity: 'ERROR',
        code: 'ICS2_STOP_WORD',
        message: `Exact EU ICS2 stop-word "${desc}" — must specify exact item, material, and function`
      });
    } else {
      for (const rx of VAGUE_PREFIX_PATTERNS) {
        if (rx.test(norm)) {
          issues.push({
            severity: 'ERROR',
            code: 'ICS2_VAGUE_PHRASE',
            message: `Vague manifest phrasing "${desc}" triggers EU ICS2 Request for Information (RFI)`
          });
          break;
        }
      }
    }
    // Check ultra-short single generic word or pure SKU/model code
    if (issues.length === 0) {
      if (/^[A-Z0-9\-_\/]+$/i.test(desc) && /\d/.test(desc) && !/\s/.test(desc)) {
        issues.push({
          severity: 'ERROR',
          code: 'DESC_SKU_ONLY',
          message: `Looks like an internal SKU/part number "${desc}" rather than plain-language goods description`
        });
      } else if (desc.length < 5) {
        issues.push({
          severity: 'WARN',
          code: 'DESC_TOO_SHORT',
          message: `Description "${desc}" is under 5 chars; EU customs expects specific plain language`
        });
      } else if (/[\u4e00-\u9fa5]/.test(desc)) {
        issues.push({
          severity: 'ERROR',
          code: 'DESC_NON_LATIN',
          message: 'Contains Chinese characters — ICS2 ENS requires English or EU Member State official language'
        });
      }
    }
    return issues;
  }

  function checkRow(rec, rowNum) {
    const issues = [];
    const descIssues = validateDescription(rec.description);
    issues.push(...descIssues);

    const hsRes = validateHS6(rec.hs_code);
    if (!hsRes.ok) {
      issues.push({ severity: 'ERROR', code: hsRes.code, message: hsRes.message });
    } else if (rec.description && CHAPTER_HINTS[hsRes.chapter]) {
      const hint = CHAPTER_HINTS[hsRes.chapter];
      if (hint.conflict.test(rec.description)) {
        issues.push({
          severity: 'WARN',
          code: 'HS_DESC_MISMATCH',
          message: `HS chapter ${hsRes.chapter} (${hint.label}) appears inconsistent with description "${rec.description}"`
        });
      }
    }

    if (rec.eori !== undefined && rec.eori !== null && String(rec.eori).trim() !== '') {
      const eoriRes = validateEORI(rec.eori);
      if (!eoriRes.ok) {
        issues.push({ severity: 'ERROR', code: eoriRes.code, message: eoriRes.message });
      }
    } else if (rec.require_eori) {
      issues.push({ severity: 'WARN', code: 'EORI_BLANK', message: 'Consignee EORI blank (required for B2B EU shipments under ICS2 R3)' });
    }

    if (rec.gross_weight_kg !== undefined && String(rec.gross_weight_kg).trim() !== '') {
      const w = Number(rec.gross_weight_kg);
      if (!Number.isFinite(w) || w <= 0) {
        issues.push({ severity: 'ERROR', code: 'WEIGHT_INVALID', message: `Invalid gross weight "${rec.gross_weight_kg}" (must be > 0 kg)` });
      }
    }

    const errors = issues.filter(i => i.severity === 'ERROR').length;
    const warnings = issues.filter(i => i.severity === 'WARN').length;
    const status = errors > 0 ? 'REJECT_RISK' : (warnings > 0 ? 'REVIEW' : 'PASS');

    return {
      row: rowNum,
      awb_or_ref: rec.ref || `ROW-${rowNum}`,
      hs6: hsRes.ok ? hsRes.hs6 : String(rec.hs_code || ''),
      description: String(rec.description || ''),
      eori: String(rec.eori || '').trim().toUpperCase(),
      gross_weight_kg: String(rec.gross_weight_kg || ''),
      status,
      error_count: errors,
      warn_count: warnings,
      issues
    };
  }

  function analyzeManifestCSV(csvText) {
    const matrix = parseCSV(csvText);
    if (matrix.length < 2) {
      return { ok: false, error: 'CSV must include a header row and at least 1 manifest line.', results: [], summary: null };
    }
    const headers = matrix[0];
    const idxRef = findColumnIndex(headers, ['ref', 'hawb', 'awb', 'waybill', 'shipmentid', 'orderid', '单号', '运单号']);
    const idxDesc = findColumnIndex(headers, ['description', 'goodsdescription', 'desc', 'item', 'goods', '品名', '货物描述']);
    const idxHS = findColumnIndex(headers, ['hscode', 'hs6', 'hs', 'tariff', 'commoditycode', '税号', 'hs编码']);
    const idxEORI = findColumnIndex(headers, ['eori', 'consigneeeori', 'buyereori', 'importereori']);
    const idxWeight = findColumnIndex(headers, ['grossweight', 'weight', 'weightkg', 'kg', '毛重']);

    if (idxDesc === -1 && idxHS === -1) {
      return {
        ok: false,
        error: 'Could not detect description or hs_code column. Use headers like: ref,hs_code,description,eori,gross_weight_kg',
        results: [],
        summary: null
      };
    }

    const results = [];
    for (let i = 1; i < matrix.length; i++) {
      const r = matrix[i];
      const rec = {
        ref: idxRef !== -1 ? (r[idxRef] || `ROW-${i}`) : `ROW-${i}`,
        description: idxDesc !== -1 ? (r[idxDesc] || '') : '',
        hs_code: idxHS !== -1 ? (r[idxHS] || '') : '',
        eori: idxEORI !== -1 ? (r[idxEORI] || '') : '',
        require_eori: idxEORI !== -1,
        gross_weight_kg: idxWeight !== -1 ? (r[idxWeight] || '') : ''
      };
      results.push(checkRow(rec, i));
    }

    const summary = {
      total_rows: results.length,
      pass_rows: results.filter(r => r.status === 'PASS').length,
      review_rows: results.filter(r => r.status === 'REVIEW').length,
      reject_risk_rows: results.filter(r => r.status === 'REJECT_RISK').length,
      stop_word_hits: results.reduce((acc, r) => acc + r.issues.filter(x => x.code === 'ICS2_STOP_WORD' || x.code === 'ICS2_VAGUE_PHRASE').length, 0),
      hs_errors: results.reduce((acc, r) => acc + r.issues.filter(x => x.code.startsWith('HS6_') || x.code === 'HS_DESC_MISMATCH').length, 0),
      eori_errors: results.reduce((acc, r) => acc + r.issues.filter(x => x.code.startsWith('EORI_')).length, 0)
    };
    return { ok: true, results, summary };
  }

  function exportAuditCSV(results) {
    const esc = v => {
      const s = String(v == null ? '' : v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [['row', 'ref', 'status', 'hs6', 'description', 'eori', 'gross_weight_kg', 'issue_codes', 'issue_details'].join(',')];
    for (const r of results) {
      lines.push([
        r.row, r.awb_or_ref, r.status, r.hs6, r.description, r.eori, r.gross_weight_kg,
        r.issues.map(i => i.code).join('; '),
        r.issues.map(i => `[${i.severity}] ${i.message}`).join(' | ')
      ].map(esc).join(','));
    }
    return lines.join('\n') + '\n';
  }

  return {
    EXACT_STOP_WORDS,
    validateEORI,
    validateHS6,
    validateDescription,
    checkRow,
    analyzeManifestCSV,
    exportAuditCSV
  };
}));
