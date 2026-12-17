/* C096 — Zero-PII Synthetic Checksum-Valid Dataset Generator
 * Zero external dependencies. Runs identically in browser (window.SyntheticChecksumEngine) and Node.
 * Generates reproducible (seeded Mulberry32) synthetic records guaranteed free of real PII:
 * - Luhn Mod-10 test-BIN payment cards (400000/411111/555555)
 * - ISO 13616 Mod-97 IBANs (DE/GB/FR/NL/PL/ES)
 * - ISO 17442 Mod 97-10 LEIs (reserved synthetic prefix 999900)
 * - China GB 11643-1999 ISO 7064 Mod 11-2 IDs (non-existent admin code 990000)
 * - US SSA reserved unissued SSNs (area 900-999)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SyntheticChecksumEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function mulberry32(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randDigits(rng, len) {
    let s = '';
    for (let i = 0; i < len; i++) s += String(Math.floor(rng() * 10));
    return s;
  }

  function luhnCheckDigit(prefixDigits) {
    const d = String(prefixDigits || '').replace(/\D/g, '');
    let sum = 0;
    let dbl = true;
    for (let i = d.length - 1; i >= 0; i--) {
      let n = d.charCodeAt(i) - 48;
      if (dbl) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
      dbl = !dbl;
    }
    return String((10 - (sum % 10)) % 10);
  }

  function verifyLuhn(num) {
    const clean = String(num || '').replace(/\D/g, '');
    if (clean.length < 12) return false;
    return luhnCheckDigit(clean.slice(0, -1)) === clean.slice(-1);
  }

  function generateTestCard(rng) {
    const testBins = ['400000', '411111', '555555'];
    const bin = testBins[Math.floor(rng() * testBins.length)];
    const body = bin + randDigits(rng, 9);
    return body + luhnCheckDigit(body);
  }

  const IBAN_SPECS = {
    DE: { bbanLen: 18, numericOnly: true },
    GB: { bbanLen: 18, bankPrefix: 'TEST' },
    FR: { bbanLen: 23, numericOnly: true },
    NL: { bbanLen: 14, bankPrefix: 'TEST' },
    PL: { bbanLen: 24, numericOnly: true },
    ES: { bbanLen: 20, numericOnly: true }
  };

  function alnumToIbanDigits(str) {
    let out = '';
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c >= 48 && c <= 57) out += str[i];
      else if (c >= 65 && c <= 90) out += String(c - 55);
    }
    return out;
  }

  function verifyIBAN(iban) {
    const clean = String(iban || '').toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(clean)) return false;
    const rearranged = clean.slice(4) + clean.slice(0, 4);
    return BigInt(alnumToIbanDigits(rearranged)) % 97n === 1n;
  }

  function generateSyntheticIBAN(rng, country) {
    const ctry = IBAN_SPECS[country] ? country : 'DE';
    const spec = IBAN_SPECS[ctry];
    const bban = spec.bankPrefix
      ? spec.bankPrefix + randDigits(rng, spec.bbanLen - spec.bankPrefix.length)
      : randDigits(rng, spec.bbanLen);
    const num = alnumToIbanDigits(bban + ctry + '00');
    const rem = Number(BigInt(num) % 97n);
    const chk = String(98 - rem).padStart(2, '0');
    return `${ctry}${chk}${bban}`;
  }

  function generateSyntheticLEI(rng) {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let body = '999900'; // Synthetic reserved non-GLEIF LOU prefix
    for (let i = 0; i < 12; i++) body += chars[Math.floor(rng() * chars.length)];
    const rem = Number(BigInt(alnumToIbanDigits(body + '00')) % 97n);
    const chk = String(98 - rem).padStart(2, '0');
    return body + chk;
  }

  function verifyLEI(lei) {
    const clean = String(lei || '').toUpperCase().trim();
    if (!/^[0-9A-Z]{18}\d{2}$/.test(clean)) return false;
    return BigInt(alnumToIbanDigits(clean)) % 97n === 1n;
  }

  const CN_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const CN_MAP = '10X98765432';

  function verifyChinaId(id) {
    const clean = String(id || '').toUpperCase().trim();
    if (!/^\d{17}[\dX]$/.test(clean)) return false;
    let sum = 0;
    for (let i = 0; i < 17; i++) sum += (clean.charCodeAt(i) - 48) * CN_WEIGHTS[i];
    return CN_MAP[sum % 11] === clean[17];
  }

  function generateSyntheticChinaId(rng) {
    const year = 1972 + Math.floor(rng() * 30);
    const month = String(1 + Math.floor(rng() * 12)).padStart(2, '0');
    const day = String(1 + Math.floor(rng() * 28)).padStart(2, '0');
    const seq = randDigits(rng, 3);
    // 990000 is non-existent admin division prefix -> guaranteed 0 real citizen collision
    const base17 = `990000${year}${month}${day}${seq}`;
    let sum = 0;
    for (let i = 0; i < 17; i++) sum += (base17.charCodeAt(i) - 48) * CN_WEIGHTS[i];
    return base17 + CN_MAP[sum % 11];
  }

  function generateReservedUSSSN(rng) {
    // SSA never issues area numbers 900-999
    const area = 900 + Math.floor(rng() * 99);
    const group = String(1 + Math.floor(rng() * 98)).padStart(2, '0');
    const serial = String(1 + Math.floor(rng() * 9998)).padStart(4, '0');
    return `${area}-${group}-${serial}`;
  }

  const FIRST_NAMES = ['Alex', 'Jordan', 'Morgan', 'Taylor', 'Casey', 'Robin', 'Sam', 'Jamie', 'Riley', 'Quinn'];
  const LAST_NAMES = ['Synthetic', 'Fixture', 'Sandbox', 'Mockwell', 'Testford', 'Sampleton', 'Nullman', 'Stubbs'];

  function generateDataset(opts) {
    const options = opts || {};
    const count = Math.max(1, Math.min(500, parseInt(options.count, 10) || 10));
    const seed = parseInt(options.seed, 10) || 20261217;
    const ibanCountry = options.ibanCountry || 'DE';
    const rng = mulberry32(seed);
    const records = [];

    for (let i = 1; i <= count; i++) {
      const fn = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
      const ln = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
      records.push({
        record_id: `SYN-${String(i).padStart(4, '0')}`,
        synthetic_name: `${fn} ${ln}`,
        synthetic_email: `${fn.toLowerCase()}.${ln.toLowerCase()}.${i}@example.invalid`,
        luhn_test_card: generateTestCard(rng),
        iban_valid: generateSyntheticIBAN(rng, ibanCountry),
        lei_valid: generateSyntheticLEI(rng),
        cn_id_synthetic: generateSyntheticChinaId(rng),
        us_ssn_reserved: generateReservedUSSSN(rng)
      });
    }
    return { seed, count, ibanCountry, records };
  }

  function toCSV(records) {
    const keys = ['record_id', 'synthetic_name', 'synthetic_email', 'luhn_test_card', 'iban_valid', 'lei_valid', 'cn_id_synthetic', 'us_ssn_reserved'];
    const esc = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
    return [keys.join(','), ...records.map(r => keys.map(k => esc(r[k])).join(','))].join('\n') + '\n';
  }

  function toSQL(records, tableName) {
    const tbl = String(tableName || 'synthetic_qa_fixtures').replace(/[^a-zA-Z0-9_]/g, '_');
    const q = v => `'${String(v).replace(/'/g, "''")}'`;
    const lines = [
      `-- Zero-PII synthetic fixtures generated offline (C096)`,
      `CREATE TABLE IF NOT EXISTS ${tbl} (record_id TEXT PRIMARY KEY, synthetic_name TEXT, synthetic_email TEXT, luhn_test_card TEXT, iban_valid TEXT, lei_valid TEXT, cn_id_synthetic TEXT, us_ssn_reserved TEXT);`
    ];
    for (const r of records) {
      lines.push(`INSERT INTO ${tbl} VALUES (${q(r.record_id)}, ${q(r.synthetic_name)}, ${q(r.synthetic_email)}, ${q(r.luhn_test_card)}, ${q(r.iban_valid)}, ${q(r.lei_valid)}, ${q(r.cn_id_synthetic)}, ${q(r.us_ssn_reserved)});`);
    }
    return lines.join('\n') + '\n';
  }

  return {
    luhnCheckDigit,
    verifyLuhn,
    verifyIBAN,
    verifyLEI,
    verifyChinaId,
    generateDataset,
    toCSV,
    toSQL
  };
}));
