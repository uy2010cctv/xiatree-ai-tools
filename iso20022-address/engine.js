/* C053 — SWIFT ISO 20022 Structured Postal Address Cleaner & XML Generator
 * Zero external dependencies. Runs identically in browser (window.ISO20022AddrEngine) and Node.
 * Reference: SWIFT CBPR+ / ISO 20022 Structured PstlAdr (Nov 2026 unstructured sunset).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ISO20022AddrEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Complete ISO 3166-1 alpha-2 country code set (249 official entries)
  const ISO2_CODES = new Set((
    'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
    'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
    'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
    'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ ' +
    'NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
    'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ ' +
    'UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'
  ).split(' '));

  const COUNTRY_NAME_MAP = {
    'united states': 'US', 'united states of america': 'US', 'usa': 'US', 'u.s.a.': 'US', 'u.s.': 'US',
    'united kingdom': 'GB', 'uk': 'GB', 'great britain': 'GB', 'england': 'GB', 'scotland': 'GB',
    'germany': 'DE', 'deutschland': 'DE',
    'france': 'FR', 'netherlands': 'NL', 'the netherlands': 'NL', 'holland': 'NL',
    'switzerland': 'CH', 'schweiz': 'CH', 'suisse': 'CH',
    'austria': 'AT', 'belgium': 'BE', 'italy': 'IT', 'italia': 'IT', 'spain': 'ES', 'espana': 'ES',
    'poland': 'PL', 'polska': 'PL', 'sweden': 'SE', 'denmark': 'DK', 'norway': 'NO', 'finland': 'FI',
    'ireland': 'IE', 'portugal': 'PT', 'luxembourg': 'LU', 'czech republic': 'CZ', 'czechia': 'CZ',
    'china': 'CN', 'p.r. china': 'CN', 'prc': 'CN', 'hong kong': 'HK', 'hong kong sar': 'HK',
    'taiwan': 'TW', 'singapore': 'SG', 'japan': 'JP', 'south korea': 'KR', 'korea': 'KR',
    'canada': 'CA', 'australia': 'AU', 'new zealand': 'NZ', 'india': 'IN', 'brazil': 'BR', 'mexico': 'MX',
    'united arab emirates': 'AE', 'uae': 'AE', 'saudi arabia': 'SA', 'israel': 'IL', 'turkey': 'TR',
    'malaysia': 'MY', 'thailand': 'TH', 'vietnam': 'VN', 'indonesia': 'ID', 'philippines': 'PH'
  };

  const POSTAL_REGEX = {
    US: /^\d{5}(?:-\d{4})?$/,
    GB: /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/i,
    DE: /^\d{5}$/,
    FR: /^\d{5}$/,
    NL: /^\d{4}\s?[A-Z]{2}$/i,
    CH: /^\d{4}$/,
    AT: /^\d{4}$/,
    BE: /^\d{4}$/,
    IT: /^\d{5}$/,
    ES: /^\d{5}$/,
    PL: /^\d{2}-\d{3}$/,
    SE: /^\d{3}\s?\d{2}$/,
    DK: /^\d{4}$/,
    NO: /^\d{4}$/,
    CA: /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i,
    AU: /^\d{4}$/,
    JP: /^\d{3}-?\d{4}$/,
    CN: /^\d{6}$/,
    SG: /^\d{6}$/,
    IN: /^\d{6}$/,
    KR: /^\d{5}$/,
    IE: /^[A-Z0-9]{3}\s?[A-Z0-9]{4}$/i
  };

  // SWIFT CBPR+ FinPlus allowed Latin character set
  const FINPLUS_BAD_CHARS = /[^A-Za-z0-9\/\-\?:\(\)\.,'\+ ]/g;

  const LIMITS = {
    StrtNm: 70,
    BldgNb: 16,
    PstCd: 16,
    TwnNm: 35,
    CtrySubDvsn: 35
  };

  function xmlEscape(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function sanitizeFinPlus(s) {
    return String(s || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ß/g, 'ss')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function resolveCountry(token) {
    const clean = String(token || '').trim();
    if (!clean) return null;
    const upper = clean.toUpperCase();
    if (upper.length === 2 && ISO2_CODES.has(upper)) return upper;
    const lower = clean.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
    if (COUNTRY_NAME_MAP[lower]) return COUNTRY_NAME_MAP[lower];
    const lowerWithDots = clean.toLowerCase().replace(/\s+/g, ' ').trim();
    if (COUNTRY_NAME_MAP[lowerWithDots]) return COUNTRY_NAME_MAP[lowerWithDots];
    return null;
  }

  function extractStreetAndBuilding(streetLine, ctry) {
    const clean = sanitizeFinPlus(streetLine);
    if (!clean) return { StrtNm: '', BldgNb: '' };
    // US/UK/FR/CA/AU/SG: leading building number e.g. "1600 Amphitheatre Parkway" or "221B Baker Street"
    const lead = clean.match(/^(\d+[A-Za-z]?(?:-\d+[A-Za-z]?)?)\s+(.+)$/);
    // DE/NL/CH/AT/PL/IT/ES: trailing building number e.g. "Friedrichstrasse 123A" or "Keizersgracht 45-47"
    const trail = clean.match(/^(.+?)\s+(\d+[A-Za-z]?(?:[-/]\d+[A-Za-z]?)?)$/);
    const euroTrailing = new Set(['DE', 'NL', 'CH', 'AT', 'BE', 'PL', 'IT', 'ES', 'SE', 'DK', 'NO']);

    if (euroTrailing.has(ctry) && trail) {
      return { StrtNm: trail[1].trim(), BldgNb: trail[2].trim() };
    }
    if (lead) {
      return { StrtNm: lead[2].trim(), BldgNb: lead[1].trim() };
    }
    if (trail) {
      return { StrtNm: trail[1].trim(), BldgNb: trail[2].trim() };
    }
    return { StrtNm: clean, BldgNb: '' };
  }

  function parseFreeTextAddress(raw) {
    const issues = [];
    const text = String(raw || '').trim();
    if (!text) {
      return {
        raw, status: 'INVALID',
        structured: { StrtNm: '', BldgNb: '', PstCd: '', TwnNm: '', CtrySubDvsn: '', Ctry: '' },
        issues: [{ severity: 'ERROR', code: 'EMPTY', message: 'Empty address input' }],
        xml: ''
      };
    }

    const parts = text.split(/[,\n]+/).map(p => sanitizeFinPlus(p)).filter(Boolean);
    let Ctry = '';
    let CtrySubDvsn = '';
    let PstCd = '';
    let TwnNm = '';
    let streetParts = parts.slice();

    // 1. Detect country from last token
    if (streetParts.length >= 1) {
      const maybeCtry = resolveCountry(streetParts[streetParts.length - 1]);
      if (maybeCtry) {
        Ctry = maybeCtry;
        streetParts.pop();
      } else {
        // Check if last token ends with country code after space (e.g. "Munich DE")
        const tokens = streetParts[streetParts.length - 1].split(' ');
        const lastWord = tokens[tokens.length - 1];
        const c2 = resolveCountry(lastWord);
        if (c2 && tokens.length >= 2) {
          Ctry = c2;
          streetParts[streetParts.length - 1] = tokens.slice(0, -1).join(' ');
        }
      }
    }

    // 2. Detect postal code + town + state from remaining trailing token(s)
    if (streetParts.length >= 1) {
      const tail = streetParts[streetParts.length - 1];
      // US/CA pattern: "CA 94043" or "NY 10001-1234" or "ON M5V 2T6"
      const usStateZip = tail.match(/^([A-Z]{2})\s+(\d{5}(?:-\d{4})?|[A-Z]\d[A-Z]\s?\d[A-Z]\d)$/i);
      // EU postal + city: "10117 Berlin" or "1015 CJ Amsterdam" or "00-001 Warsaw"
      const euZipCity = tail.match(/^(\d{2}-\d{3}|\d{4}\s?[A-Z]{2}|\d{4,6})\s+(.+)$/i);
      // UK/SG trailing postal: "London EC2N 2DB" or "Singapore 048624"
      const ukCityZip = tail.match(/^(.+?)\s+([A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}|\d{5}(?:-\d{4})?|\d{6})$/i);

      if (usStateZip) {
        CtrySubDvsn = usStateZip[1].toUpperCase();
        PstCd = usStateZip[2].toUpperCase();
        streetParts.pop();
        if (streetParts.length >= 1) {
          TwnNm = streetParts.pop();
        }
      } else if (euZipCity) {
        PstCd = euZipCity[1].toUpperCase();
        TwnNm = euZipCity[2].trim();
        streetParts.pop();
      } else if (ukCityZip) {
        TwnNm = ukCityZip[1].trim();
        PstCd = ukCityZip[2].toUpperCase();
        streetParts.pop();
      } else if (streetParts.length >= 2) {
        // Check if last token is standalone postal code
        const isStandaloneZip = (Ctry && POSTAL_REGEX[Ctry] && POSTAL_REGEX[Ctry].test(tail)) || /^\d{4,6}$/.test(tail);
        if (isStandaloneZip) {
          PstCd = tail.toUpperCase();
          streetParts.pop();
          if (streetParts.length >= 1) TwnNm = streetParts.pop();
        } else {
          TwnNm = streetParts.pop();
        }
      }
    }

    // Check if Ctry wasn't given but US state + 5-digit zip detected (flag warning, do NOT silently guess if ambiguous)
    if (!Ctry) {
      issues.push({ severity: 'ERROR', code: 'CTRY_MISSING', message: 'Mandatory <Ctry> (ISO 3166-1 alpha-2) missing — ISO 20022 requires Ctry + TwnNm' });
    }
    if (!TwnNm) {
      issues.push({ severity: 'ERROR', code: 'TWNNM_MISSING', message: 'Mandatory <TwnNm> (Town/City Name) could not be reliably extracted' });
    }

    const streetRaw = streetParts.join(', ');
    const { StrtNm, BldgNb } = extractStreetAndBuilding(streetRaw, Ctry);

    const structured = { StrtNm, BldgNb, PstCd, TwnNm, CtrySubDvsn, Ctry };

    // Validate postal code format against country regex when both exist
    if (Ctry && PstCd && POSTAL_REGEX[Ctry] && !POSTAL_REGEX[Ctry].test(PstCd)) {
      issues.push({
        severity: 'WARN',
        code: 'PSTCD_FORMAT',
        message: `Postal code "${PstCd}" does not match expected format for ${Ctry}`
      });
    }

    // Validate SWIFT FinPlus character set & field lengths
    for (const [k, maxLen] of Object.entries(LIMITS)) {
      const v = structured[k];
      if (!v) continue;
      if (v.length > maxLen) {
        issues.push({ severity: 'ERROR', code: `LEN_${k}`, message: `<${k}> exceeds SWIFT max ${maxLen} chars (${v.length})` });
      }
      const bad = v.match(FINPLUS_BAD_CHARS);
      if (bad) {
        issues.push({ severity: 'WARN', code: `CHAR_${k}`, message: `<${k}> contains non-SWIFT-FinPlus chars: ${Array.from(new Set(bad)).join(' ')}` });
      }
    }

    const errors = issues.filter(i => i.severity === 'ERROR').length;
    const warns = issues.filter(i => i.severity === 'WARN').length;
    const status = errors > 0 ? 'NEEDS_REVIEW' : (warns > 0 ? 'WARN' : 'VALID');

    const xmlLines = ['<PstlAdr>'];
    if (StrtNm) xmlLines.push(`  <StrtNm>${xmlEscape(StrtNm)}</StrtNm>`);
    if (BldgNb) xmlLines.push(`  <BldgNb>${xmlEscape(BldgNb)}</BldgNb>`);
    if (PstCd) xmlLines.push(`  <PstCd>${xmlEscape(PstCd)}</PstCd>`);
    if (TwnNm) xmlLines.push(`  <TwnNm>${xmlEscape(TwnNm)}</TwnNm>`);
    if (CtrySubDvsn) xmlLines.push(`  <CtrySubDvsn>${xmlEscape(CtrySubDvsn)}</CtrySubDvsn>`);
    if (Ctry) xmlLines.push(`  <Ctry>${xmlEscape(Ctry)}</Ctry>`);
    xmlLines.push('</PstlAdr>');

    return { raw: text, status, structured, issues, xml: xmlLines.join('\n') };
  }

  function processBatch(linesText) {
    const lines = String(linesText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const results = lines.map((line, idx) => ({ row: idx + 1, ...parseFreeTextAddress(line) }));
    const summary = {
      total: results.length,
      valid: results.filter(r => r.status === 'VALID').length,
      warn: results.filter(r => r.status === 'WARN').length,
      needs_review: results.filter(r => r.status === 'NEEDS_REVIEW').length
    };
    return { results, summary };
  }

  function exportStructuredCSV(results) {
    const esc = v => {
      const s = String(v == null ? '' : v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const header = ['row', 'status', 'StrtNm', 'BldgNb', 'PstCd', 'TwnNm', 'CtrySubDvsn', 'Ctry', 'issues', 'original_raw'].join(',');
    const rows = results.map(r => [
      r.row, r.status,
      r.structured.StrtNm, r.structured.BldgNb, r.structured.PstCd,
      r.structured.TwnNm, r.structured.CtrySubDvsn, r.structured.Ctry,
      r.issues.map(i => `[${i.severity}:${i.code}] ${i.message}`).join(' | '),
      r.raw
    ].map(esc).join(','));
    return [header, ...rows].join('\n') + '\n';
  }

  return {
    ISO2_CODES,
    POSTAL_REGEX,
    resolveCountry,
    parseFreeTextAddress,
    processBatch,
    exportStructuredCSV
  };
}));
