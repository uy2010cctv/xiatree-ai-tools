/* C066 — Academic / Research Report AI Hallucinated Citation & Identifier Auditor
 * Zero external dependencies. Runs identically in browser (window.CitationAuditEngine) and Node.
 * Deterministic checks: ISBN-10 Mod-11, ISBN-13 Mod-10, arXiv YYMM calendar bounds, DOI ISO 26324 syntax
 * & LLM placeholder detection, duplicate DOI collision, orphan inline citations, and future years.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CitationAuditEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PLACEHOLDER_DOI_PREFIXES = new Set(['10.1234', '10.0000', '10.9999', '10.5555', '10.11111']);
  const PLACEHOLDER_DOI_EXACT = new Set(['10.1000/182', '10.1000/xyz123', '10.1000/123456']);

  function validateISBN10(raw) {
    const clean = String(raw || '').toUpperCase().replace(/[^0-9X]/g, '');
    if (!/^\d{9}[\dX]$/.test(clean)) {
      return { ok: false, code: 'ISBN10_FORMAT', message: `ISBN-10 "${raw}" must have 9 digits + check char (0-9 or X)` };
    }
    let sum = 0;
    for (let i = 0; i < 10; i++) {
      const val = clean[i] === 'X' ? 10 : (clean.charCodeAt(i) - 48);
      sum += val * (10 - i);
    }
    if (sum % 11 !== 0) {
      let partial = 0;
      for (let i = 0; i < 9; i++) partial += (clean.charCodeAt(i) - 48) * (10 - i);
      const expNum = (11 - (partial % 11)) % 11;
      const expChar = expNum === 10 ? 'X' : String(expNum);
      return {
        ok: false,
        code: 'ISBN10_CHECKSUM',
        message: `ISBN-10 "${clean}" failed Mod-11 checksum (expected last char "${expChar}")`,
        expected: clean.slice(0, 9) + expChar
      };
    }
    return { ok: true, normalized: clean };
  }

  function validateISBN13(raw) {
    const clean = String(raw || '').replace(/[^0-9]/g, '');
    if (!/^(978|979)\d{10}$/.test(clean)) {
      return { ok: false, code: 'ISBN13_FORMAT', message: `ISBN-13 "${raw}" must be 13 digits starting with 978 or 979` };
    }
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      sum += (clean.charCodeAt(i) - 48) * (i % 2 === 0 ? 1 : 3);
    }
    const expected = (10 - (sum % 10)) % 10;
    const actual = clean.charCodeAt(12) - 48;
    if (expected !== actual) {
      return {
        ok: false,
        code: 'ISBN13_CHECKSUM',
        message: `ISBN-13 "${clean}" failed Mod-10 checksum (got ${actual}, expected ${expected})`,
        expected: clean.slice(0, 12) + String(expected)
      };
    }
    return { ok: true, normalized: clean };
  }

  function validateArxivId(raw, refYear, refMonth) {
    const nowYear = refYear || 2026;
    const nowMonth = refMonth || 12;
    const clean = String(raw || '').trim().replace(/^arXiv:/i, '');
    const modern = clean.match(/^(\d{2})(\d{2})\.(\d{4,5})(?:v(\d+))?$/);
    if (modern) {
      const yy = parseInt(modern[1], 10);
      const mm = parseInt(modern[2], 10);
      const num = modern[3];
      const fullYear = 2000 + yy;
      if (mm < 1 || mm > 12) {
        return { ok: false, code: 'ARXIV_BAD_MONTH', message: `arXiv ID "${clean}" has impossible month "${modern[2]}" (01-12)` };
      }
      if (fullYear < 2007 || (fullYear === 2007 && mm < 4)) {
        return { ok: false, code: 'ARXIV_PRE_2007_FORMAT', message: `arXiv modern YYMM format began in 2007-04; "${clean}" predates it` };
      }
      if (fullYear > nowYear || (fullYear === nowYear && mm > nowMonth)) {
        return { ok: false, code: 'ARXIV_FUTURE_DATE', message: `arXiv ID "${clean}" encodes future date ${fullYear}-${modern[2]}` };
      }
      if (fullYear >= 2015 && num.length === 4) {
        return { ok: false, code: 'ARXIV_DIGIT_LENGTH', message: `arXiv IDs since 2015-01 use 5 digits after dot, got 4 ("${clean}")` };
      }
      if (fullYear < 2015 && num.length === 5) {
        return { ok: false, code: 'ARXIV_DIGIT_LENGTH', message: `arXiv IDs before 2015-01 used 4 digits after dot, got 5 ("${clean}")` };
      }
      return { ok: true, normalized: clean, year: fullYear, month: mm };
    }
    const legacy = clean.match(/^([a-z-]+(?:\.[A-Z]{2})?)\/(\d{2})(\d{2})(\d{3})(?:v(\d+))?$/);
    if (legacy) {
      const yy = parseInt(legacy[2], 10);
      const mm = parseInt(legacy[3], 10);
      const fullYear = yy >= 91 ? 1900 + yy : 2000 + yy;
      if (mm < 1 || mm > 12) {
        return { ok: false, code: 'ARXIV_BAD_MONTH', message: `Legacy arXiv ID "${clean}" has impossible month "${legacy[3]}"` };
      }
      if (fullYear > 2007 || (fullYear === 2007 && mm > 3)) {
        return { ok: false, code: 'ARXIV_LEGACY_AFTER_2007', message: `Legacy archive/YYMMNNN format ended 2007-03 ("${clean}")` };
      }
      return { ok: true, normalized: clean, year: fullYear, month: mm };
    }
    return { ok: false, code: 'ARXIV_FORMAT', message: `Malformed arXiv identifier "${raw}"` };
  }

  function validateDOI(raw) {
    const clean = String(raw || '').trim()
      .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
      .replace(/^doi:\s*/i, '')
      .replace(/[.,;)\]]+$/, '');
    const m = clean.match(/^(10\.\d{4,9})\/(\S+)$/);
    if (!m) {
      return { ok: false, severity: 'ERROR', code: 'DOI_SYNTAX', message: `Invalid ISO 26324 DOI syntax "${raw}"` };
    }
    const prefix = m[1];
    const suffix = m[2];
    if (PLACEHOLDER_DOI_PREFIXES.has(prefix) || PLACEHOLDER_DOI_EXACT.has(clean.toLowerCase())) {
      return { ok: false, severity: 'ERROR', code: 'DOI_PLACEHOLDER', message: `Known placeholder/hallucinated DOI pattern "${clean}"` };
    }
    if (/^(12345|00000|abcdef|xxxxx|sample|example)/i.test(suffix)) {
      return { ok: false, severity: 'ERROR', code: 'DOI_FABRICATED_SUFFIX', message: `Suspicious fabricated DOI suffix in "${clean}"` };
    }
    if (suffix.length < 3 || /\s/.test(suffix)) {
      return { ok: false, severity: 'ERROR', code: 'DOI_SUFFIX_SHORT', message: `Truncated or malformed DOI suffix in "${clean}"` };
    }
    return { ok: true, normalized: clean, prefix, suffix };
  }

  function auditDocument(text, opts) {
    const options = opts || {};
    const currentYear = options.currentYear || 2026;
    const currentMonth = options.currentMonth || 12;
    const src = String(text || '');
    const lines = src.split(/\r?\n/);

    const findings = [];
    const extracted = { dois: [], isbns: [], arxivs: [], pmids: [] };
    const seenDoi = new Map();
    const refNumbers = new Set();
    const inlineCitations = new Set();
    let placeholderAuthorCount = 0;

    const add = (line, severity, code, identifier, message) => {
      findings.push({ line, severity, code, identifier, message });
    };

    lines.forEach((lineText, idx) => {
      const lineNo = idx + 1;
      const trimmed = lineText.trim();
      if (!trimmed) return;

      // Track bibliography numbered lines e.g. "[1] Author..." or "1. Author..."
      const refMatch = trimmed.match(/^\[(\d{1,3})\]\s+\S+/);
      if (refMatch) {
        const num = parseInt(refMatch[1], 10);
        if (refNumbers.has(num)) {
          add(lineNo, 'WARN', 'REF_DUPLICATE_NUM', `[${num}]`, `Duplicate bibliography number [${num}]`);
        }
        refNumbers.add(num);
      } else {
        // Inline [N] citations in prose
        const inlineRe = /\[(\d{1,3}(?:\s*,\s*\d{1,3})*)\]/g;
        let im;
        while ((im = inlineRe.exec(trimmed)) !== null) {
          im[1].split(',').forEach(n => inlineCitations.add(parseInt(n.trim(), 10)));
        }
      }

      // Check placeholder AI author tropes
      if (/\b(Smith,\s*J\.|Doe,\s*J\.|Johnson,\s*A\.)\s+et\s+al\./i.test(trimmed)) {
        placeholderAuthorCount++;
      }

      // Future year detection in parenthesized publication years e.g. (2028) or ", 2029."
      const yearRe = /(?:\(|\b)(20[2-9]\d)(?:\)|[.,;])/g;
      let ym;
      while ((ym = yearRe.exec(trimmed)) !== null) {
        const yr = parseInt(ym[1], 10);
        if (yr > currentYear) {
          add(lineNo, 'ERROR', 'YEAR_FUTURE', String(yr), `Citation references future publication year ${yr} (current year ${currentYear})`);
        }
      }

      // Extract DOIs
      const doiRe = /(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*|(?<![\d.])\b)(10\.\d{4,9}\/[^\s<>"'`]+)/gi;
      let dm;
      while ((dm = doiRe.exec(trimmed)) !== null) {
        const rawDoi = dm[1].replace(/[.,;)\]]+$/, '');
        const res = validateDOI(rawDoi);
        if (!res.ok) {
          add(lineNo, res.severity || 'ERROR', res.code, rawDoi, res.message);
        } else {
          extracted.dois.push({ line: lineNo, value: res.normalized });
          const key = res.normalized.toLowerCase();
          if (seenDoi.has(key) && seenDoi.get(key) !== lineNo) {
            add(lineNo, 'WARN', 'DOI_DUPLICATE', res.normalized, `DOI "${res.normalized}" already cited on line ${seenDoi.get(key)} — verify distinct works do not share one DOI`);
          } else {
            seenDoi.set(key, lineNo);
          }
        }
      }

      // Extract ISBNs (labeled)
      const isbnRe = /\bISBN(?:-1[03])?:?\s*([0-9X][0-9X\-\s]{8,16}[0-9X])\b/gi;
      let bm;
      while ((bm = isbnRe.exec(trimmed)) !== null) {
        const rawIsbn = bm[1].trim();
        const digits = rawIsbn.replace(/[^0-9X]/gi, '');
        const res = digits.length === 13 ? validateISBN13(rawIsbn) : validateISBN10(rawIsbn);
        if (!res.ok) {
          add(lineNo, 'ERROR', res.code, rawIsbn, res.message);
        } else {
          extracted.isbns.push({ line: lineNo, value: res.normalized });
        }
      }

      // Extract arXiv IDs
      const arxivRe = /\barXiv:\s*([a-z-]+(?:\.[A-Z]{2})?\/\d{7}(?:v\d+)?|\d{4}\.\d{4,5}(?:v\d+)?)/gi;
      let am;
      while ((am = arxivRe.exec(trimmed)) !== null) {
        const rawAx = am[1];
        const res = validateArxivId(rawAx, currentYear, currentMonth);
        if (!res.ok) {
          add(lineNo, 'ERROR', res.code, rawAx, res.message);
        } else {
          extracted.arxivs.push({ line: lineNo, value: res.normalized });
        }
      }

      // Extract PMIDs
      const pmidRe = /\bPMID:?\s*(\d{5,9})\b/gi;
      let pm;
      while ((pm = pmidRe.exec(trimmed)) !== null) {
        extracted.pmids.push({ line: lineNo, value: pm[1] });
      }
    });

    // Cross-check orphan inline citations when bibliography exists
    if (refNumbers.size > 0) {
      for (const n of inlineCitations) {
        if (!refNumbers.has(n)) {
          add(0, 'ERROR', 'CITATION_ORPHAN', `[${n}]`, `Inline citation [${n}] has no matching bibliography entry`);
        }
      }
    }
    if (placeholderAuthorCount >= 2) {
      add(0, 'WARN', 'PLACEHOLDER_AUTHOR_CLUSTER', 'Smith/Doe/Johnson', `Found ${placeholderAuthorCount} lines using generic placeholder authors ("Smith, J. et al." / "Doe, J. et al.")`);
    }

    const errors = findings.filter(f => f.severity === 'ERROR').length;
    const warnings = findings.filter(f => f.severity === 'WARN').length;
    return {
      status: errors > 0 ? 'FAIL' : (warnings > 0 ? 'WARN' : 'PASS'),
      summary: {
        dois: extracted.dois.length,
        isbns: extracted.isbns.length,
        arxivs: extracted.arxivs.length,
        pmids: extracted.pmids.length,
        errors,
        warnings
      },
      extracted,
      findings
    };
  }

  function generateVerifierScript(extracted) {
    const dois = Array.from(new Set((extracted.dois || []).map(x => x.value)));
    const arxivs = Array.from(new Set((extracted.arxivs || []).map(x => x.value)));
    return [
      '#!/usr/bin/env python3',
      '"""Zero-dependency live DOI (Crossref) & arXiv existence checker generated offline by LichenAgent C066."""',
      'import json, urllib.request, urllib.error, urllib.parse',
      `DOIS = ${JSON.stringify(dois, null, 2)}`,
      `ARXIVS = ${JSON.stringify(arxivs, null, 2)}`,
      'for doi in DOIS:',
      '    url = "https://api.crossref.org/works/" + urllib.parse.quote(doi, safe="")',
      '    try:',
      '        req = urllib.request.Request(url, headers={"User-Agent": "CitationAuditor/1.0"})',
      '        with urllib.request.urlopen(req, timeout=10) as r:',
      '            data = json.loads(r.read().decode())["message"]',
      '            title = (data.get("title") or ["?"])[0]',
      '            print(f"[OK DOI]   {doi} -> {title[:80]}")',
      '    except Exception as e:',
      '        print(f"[MISS DOI] {doi} -> {e}")',
      'for ax in ARXIVS:',
      '    url = "https://export.arxiv.org/api/query?id_list=" + urllib.parse.quote(ax)',
      '    try:',
      '        xml = urllib.request.urlopen(url, timeout=10).read().decode()',
      '        ok = "<title>" in xml and "Error" not in xml.split("<entry>")[1][:120] if "<entry>" in xml else False',
      '        print(f"[{\\"OK\\" if ok else \\"MISS\\"} arXiv] {ax}")',
      '    except Exception as e:',
      '        print(f"[ERR arXiv] {ax} -> {e}")'
    ].join('\n') + '\n';
  }

  function exportAuditCSV(findings) {
    const esc = v => {
      const s = String(v == null ? '' : v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const header = ['line', 'severity', 'code', 'identifier', 'message'].join(',');
    const rows = findings.map(f => [f.line, f.severity, f.code, f.identifier, f.message].map(esc).join(','));
    return [header, ...rows].join('\n') + '\n';
  }

  return {
    validateISBN10,
    validateISBN13,
    validateArxivId,
    validateDOI,
    auditDocument,
    generateVerifierScript,
    exportAuditCSV
  };
}));
