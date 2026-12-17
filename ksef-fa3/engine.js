/* C031 — Poland KSeF 2.0 FA(3) XML Offline Pre-Validator & NIP/IBAN/Arithmetic Engine
 * Zero external dependencies. Runs identically in browser (window.KSeFEngine) and Node.
 * Reference: Poland Ministry of Finance KSeF 2.0 Logical Structure FA(3) (2026/2027 mandate).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.KSeFEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const NIP_WEIGHTS = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  const VALID_INVOICE_TYPES = new Set(['VAT', 'KOR', 'ZAL', 'ROZ', 'UPR', 'KOR_ZAL', 'KOR_ROZ']);

  function computeNIPCheckDigit(first9) {
    const d = String(first9 || '').replace(/\D/g, '');
    if (d.length !== 9) return null;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += (d.charCodeAt(i) - 48) * NIP_WEIGHTS[i];
    const rem = sum % 11;
    return rem === 10 ? null : String(rem);
  }

  function validateNIP(raw) {
    const clean = String(raw || '').trim().toUpperCase().replace(/^PL/, '').replace(/[\s\-]/g, '');
    if (!/^\d{10}$/.test(clean)) {
      return { ok: false, code: 'NIP_FORMAT', message: `Polish NIP "${raw}" must be exactly 10 digits` };
    }
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += (clean.charCodeAt(i) - 48) * NIP_WEIGHTS[i];
    const rem = sum % 11;
    const actual = clean.charCodeAt(9) - 48;
    if (rem === 10 || rem !== actual) {
      return {
        ok: false,
        code: 'NIP_CHECKSUM',
        message: `Polish NIP "${clean}" failed Mod-11 checksum (rem=${rem}, last digit=${actual})`
      };
    }
    return { ok: true, nip: clean };
  }

  function computePolishIBAN(bban24) {
    const clean = String(bban24 || '').replace(/\D/g, '');
    if (clean.length !== 24) return null;
    // PL = 25 21, check digits placeholder 00
    const rearranged = clean + '252100';
    const rem = Number(BigInt(rearranged) % 97n);
    const chk = String(98 - rem).padStart(2, '0');
    return 'PL' + chk + clean;
  }

  function validatePolishIBAN(raw) {
    let clean = String(raw || '').trim().toUpperCase().replace(/[\s\-]/g, '');
    if (/^\d{26}$/.test(clean)) clean = 'PL' + clean;
    if (!/^PL\d{26}$/.test(clean)) {
      return { ok: false, code: 'IBAN_FORMAT', message: `Polish NRB/IBAN "${raw}" must be 26 digits (or PL + 26 digits)` };
    }
    // Move PLxx to end: P=25, L=21
    const rearranged = clean.slice(4) + '2521' + clean.slice(2, 4);
    const mod = BigInt(rearranged) % 97n;
    if (mod !== 1n) {
      return { ok: false, code: 'IBAN_CHECKSUM', message: `Polish IBAN "${clean}" failed ISO 13616 Mod-97 checksum` };
    }
    return { ok: true, iban: clean, nrb: clean.slice(2) };
  }

  function validateISODate(s) {
    const str = String(s || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
    const [y, m, d] = str.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function validateKSeFId(raw) {
    const clean = String(raw || '').trim().toUpperCase();
    const m = clean.match(/^(\d{10})-(\d{4})(\d{2})(\d{2})-([A-F0-9]{12})-([A-F0-9]{2})$/);
    if (!m) {
      return { ok: false, code: 'KSEF_ID_FORMAT', message: `KSeF number "${clean}" must match NNNNNNNNNN-YYYYMMDD-XXXXXXXXXXXX-XX` };
    }
    const nipRes = validateNIP(m[1]);
    if (!nipRes.ok) {
      return { ok: false, code: 'KSEF_ID_NIP', message: `KSeF ID embeds invalid seller NIP ${m[1]}` };
    }
    const isoDate = `${m[2]}-${m[3]}-${m[4]}`;
    if (!validateISODate(isoDate)) {
      return { ok: false, code: 'KSEF_ID_DATE', message: `KSeF ID embeds invalid date ${isoDate}` };
    }
    return { ok: true, ksef_id: clean, seller_nip: m[1], date: isoDate };
  }

  // Lightweight pure-JS XML well-formedness & block extractor (runs identically in Node and Browser)
  function checkXmlWellFormed(xml) {
    const cleaned = String(xml || '')
      .replace(/<\?[\s\S]*?\?>/g, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
    const tagRe = /<\/?([A-Za-z_][\w:.-]*)(?:\s[^<>]*?)?(\/?)>/g;
    const stack = [];
    let match;
    while ((match = tagRe.exec(cleaned)) !== null) {
      const full = match[0];
      const name = match[1];
      const selfClose = match[2] === '/';
      if (selfClose) continue;
      if (full.startsWith('</')) {
        if (stack.length === 0) return { ok: false, message: `Unexpected closing tag </${name}>` };
        const top = stack.pop();
        if (top !== name) return { ok: false, message: `Mismatched XML tags: opened <${top}> but closed </${name}>` };
      } else {
        stack.push(name);
      }
    }
    if (stack.length > 0) return { ok: false, message: `Unclosed XML tag <${stack[stack.length - 1]}>` };
    return { ok: true };
  }

  function extractBlocks(xml, localName) {
    const re = new RegExp(`<(?:[A-Za-z0-9_.-]+:)?${localName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[A-Za-z0-9_.-]+:)?${localName}>`, 'g');
    const out = [];
    let m;
    while ((m = re.exec(xml)) !== null) out.push(m[1]);
    return out;
  }

  function extractFirst(xml, localName) {
    const arr = extractBlocks(xml, localName);
    return arr.length > 0 ? arr[0].trim() : '';
  }

  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  function validateFA3Xml(xmlText) {
    const issues = [];
    const add = (severity, code, field, message) => issues.push({ severity, code, field, message });

    const xml = String(xmlText || '').trim();
    if (!xml) {
      add('ERROR', 'XML_EMPTY', 'root', 'Empty XML payload');
      return { status: 'FAIL', summary: null, issues };
    }

    const wf = checkXmlWellFormed(xml);
    if (!wf.ok) {
      add('ERROR', 'XML_MALFORMED', 'root', wf.message);
      return { status: 'FAIL', summary: null, issues };
    }

    const rootBlock = extractBlocks(xml, 'Faktura');
    if (rootBlock.length === 0) {
      add('ERROR', 'MISSING_FAKTURA_ROOT', 'Faktura', 'Missing <Faktura> root element');
      return { status: 'FAIL', summary: null, issues };
    }

    // 1. Header (<Naglowek>)
    const naglowek = extractFirst(xml, 'Naglowek');
    if (!naglowek) {
      add('ERROR', 'MISSING_NAGLOWEK', 'Naglowek', 'Missing <Naglowek> header block');
    } else {
      const wariant = extractFirst(naglowek, 'WariantFormularza');
      if (wariant !== '3') {
        add('ERROR', 'FA_VARIANT_NOT_3', 'WariantFormularza', `Expected KSeF 2.0 <WariantFormularza>3</WariantFormularza>, got "${wariant || '(empty)'}"`);
      }
      if (!/kodSystemowy\s*=\s*["']FA\s*\(3\)["']/.test(naglowek)) {
        add('WARN', 'KOD_SYSTEMOWY_CHECK', 'KodFormularza', 'Expected kodSystemowy="FA (3)" attribute on <KodFormularza>');
      }
    }

    // 2. Seller (<Podmiot1>)
    const podmiot1 = extractFirst(xml, 'Podmiot1');
    let sellerNip = '';
    if (!podmiot1) {
      add('ERROR', 'MISSING_PODMIOT1', 'Podmiot1', 'Missing mandatory seller <Podmiot1> section');
    } else {
      sellerNip = extractFirst(podmiot1, 'NIP');
      const nipRes = validateNIP(sellerNip);
      if (!nipRes.ok) add('ERROR', nipRes.code, 'Podmiot1/NIP', `Seller: ${nipRes.message}`);
      else sellerNip = nipRes.nip;
      if (!extractFirst(podmiot1, 'Nazwa')) {
        add('ERROR', 'MISSING_SELLER_NAME', 'Podmiot1/Nazwa', 'Missing seller <Nazwa>');
      }
    }

    // 3. Buyer (<Podmiot2>)
    const podmiot2 = extractFirst(xml, 'Podmiot2');
    let buyerNip = '';
    if (!podmiot2) {
      add('ERROR', 'MISSING_PODMIOT2', 'Podmiot2', 'Missing mandatory buyer <Podmiot2> section');
    } else {
      buyerNip = extractFirst(podmiot2, 'NIP');
      const brakId = extractFirst(podmiot2, 'BrakID');
      const nrVatUE = extractFirst(podmiot2, 'NrVatUE');
      if (buyerNip) {
        const bRes = validateNIP(buyerNip);
        if (!bRes.ok) add('ERROR', bRes.code, 'Podmiot2/NIP', `Buyer: ${bRes.message}`);
        else buyerNip = bRes.nip;
      } else if (!nrVatUE && brakId !== '1') {
        add('ERROR', 'BUYER_ID_MISSING', 'Podmiot2', 'Buyer must specify valid <NIP>, <NrVatUE>, or <BrakID>1</BrakID>');
      }
    }

    // 4. Invoice Body (<Fa>)
    const fa = extractFirst(xml, 'Fa');
    let currency = '';
    let issueDate = '';
    let invoiceNo = '';
    let declaredGross = null;
    let lineCount = 0;

    if (!fa) {
      add('ERROR', 'MISSING_FA', 'Fa', 'Missing <Fa> invoice body');
    } else {
      currency = extractFirst(fa, 'KodWaluty').toUpperCase();
      if (!/^[A-Z]{3}$/.test(currency)) {
        add('ERROR', 'CURRENCY_INVALID', 'Fa/KodWaluty', `Invalid ISO 4217 <KodWaluty> "${currency}"`);
      }
      issueDate = extractFirst(fa, 'P_1');
      if (!validateISODate(issueDate)) {
        add('ERROR', 'ISSUE_DATE_INVALID', 'Fa/P_1', `Invalid issue date <P_1> "${issueDate}" (expected YYYY-MM-DD)`);
      }
      invoiceNo = extractFirst(fa, 'P_2');
      if (!invoiceNo) add('ERROR', 'INVOICE_NO_MISSING', 'Fa/P_2', 'Missing sequential invoice number <P_2>');

      const rodzaj = extractFirst(fa, 'RodzajFaktury');
      if (!VALID_INVOICE_TYPES.has(rodzaj)) {
        add('ERROR', 'INVOICE_TYPE_INVALID', 'Fa/RodzajFaktury', `Invalid <RodzajFaktury> "${rodzaj}"`);
      }

      // Check declared tax summary boxes
      const readNum = tag => {
        const raw = extractFirst(fa, tag);
        if (!raw) return null;
        const n = Number(raw.replace(',', '.'));
        if (!Number.isFinite(n)) {
          add('ERROR', 'NUMBER_INVALID', `Fa/${tag}`, `Non-numeric amount "${raw}" in <${tag}>`);
          return null;
        }
        return n;
      };

      const p13_1 = readNum('P_13_1'); const p14_1 = readNum('P_14_1'); // 23%
      const p13_2 = readNum('P_13_2'); const p14_2 = readNum('P_14_2'); // 8%
      const p13_3 = readNum('P_13_3'); const p14_3 = readNum('P_14_3'); // 5%
      const p13_6 = readNum('P_13_6_1') ?? readNum('P_13_6');           // 0%
      const p13_7 = readNum('P_13_7');                                  // zw
      declaredGross = readNum('P_15');

      if (declaredGross === null) {
        add('ERROR', 'MISSING_P15', 'Fa/P_15', 'Missing mandatory total gross amount <P_15>');
      }

      // Verify rate math on summary boxes
      const checkVatBox = (net, vat, rate, netTag, vatTag) => {
        if (net !== null && vat !== null) {
          const expectedVat = round2(net * rate);
          if (Math.abs(expectedVat - vat) > 0.02) {
            add('ERROR', 'VAT_MATH_MISMATCH', `Fa/${vatTag}`, `<${vatTag}> (${vat.toFixed(2)}) does not match <${netTag}> (${net.toFixed(2)}) * ${Math.round(rate * 100)}% = ${expectedVat.toFixed(2)}`);
          }
        }
      };
      checkVatBox(p13_1, p14_1, 0.23, 'P_13_1', 'P_14_1');
      checkVatBox(p13_2, p14_2, 0.08, 'P_13_2', 'P_14_2');
      checkVatBox(p13_3, p14_3, 0.05, 'P_13_3', 'P_14_3');

      const sumDeclaredNet = [p13_1, p13_2, p13_3, p13_6, p13_7].reduce((a, b) => a + (b || 0), 0);
      const sumDeclaredVat = [p14_1, p14_2, p14_3].reduce((a, b) => a + (b || 0), 0);
      const expectedGross = round2(sumDeclaredNet + sumDeclaredVat);
      if (declaredGross !== null && Math.abs(expectedGross - declaredGross) > 0.01) {
        add('ERROR', 'GROSS_TOTAL_MISMATCH', 'Fa/P_15', `<P_15> (${declaredGross.toFixed(2)}) != sum(P_13_* + P_14_*) (${expectedGross.toFixed(2)})`);
      }

      // Line items (<FaWiersz>) reconciliation
      const lines = extractBlocks(fa, 'FaWiersz');
      lineCount = lines.length;
      if (lineCount === 0) {
        add('WARN', 'NO_LINE_ITEMS', 'Fa/FaWiersz', 'No <FaWiersz> line items found');
      } else {
        const bucketNet = { '23': 0, '8': 0, '5': 0, '0': 0, 'zw': 0 };
        lines.forEach((blk, idx) => {
          const lineNo = extractFirst(blk, 'NrWierszaFa') || String(idx + 1);
          const qtyRaw = extractFirst(blk, 'P_8B');
          const unitRaw = extractFirst(blk, 'P_9A');
          const netRaw = extractFirst(blk, 'P_11');
          const rateRaw = extractFirst(blk, 'P_12').toLowerCase();
          if (netRaw !== '') {
            const netVal = Number(netRaw.replace(',', '.'));
            if (!Number.isFinite(netVal)) {
              add('ERROR', 'LINE_NET_INVALID', `FaWiersz[${lineNo}]/P_11`, `Invalid line net value "${netRaw}"`);
            } else {
              if (qtyRaw && unitRaw) {
                const expectedLineNet = round2(Number(qtyRaw.replace(',', '.')) * Number(unitRaw.replace(',', '.')));
                if (Number.isFinite(expectedLineNet) && Math.abs(expectedLineNet - netVal) > 0.01) {
                  add('ERROR', 'LINE_MATH_MISMATCH', `FaWiersz[${lineNo}]/P_11`, `Line ${lineNo}: P_8B (${qtyRaw}) * P_9A (${unitRaw}) = ${expectedLineNet.toFixed(2)} != P_11 (${netVal.toFixed(2)})`);
                }
              }
              if (rateRaw in bucketNet) bucketNet[rateRaw] = round2(bucketNet[rateRaw] + netVal);
            }
          }
        });
        const compareBucket = (rateKey, declaredBox, boxTag) => {
          if (bucketNet[rateKey] > 0 || declaredBox !== null) {
            const decl = declaredBox || 0;
            if (Math.abs(bucketNet[rateKey] - decl) > 0.01) {
              add('ERROR', 'SUMMARY_VS_LINES_MISMATCH', `Fa/${boxTag}`, `Sum of ${rateKey}% line nets (${bucketNet[rateKey].toFixed(2)}) != <${boxTag}> (${decl.toFixed(2)})`);
            }
          }
        };
        compareBucket('23', p13_1, 'P_13_1');
        compareBucket('8', p13_2, 'P_13_2');
        compareBucket('5', p13_3, 'P_13_3');
        compareBucket('0', p13_6, 'P_13_6');
        compareBucket('zw', p13_7, 'P_13_7');
      }

      // Bank account (<NrRB>) check
      const bankAccounts = extractBlocks(fa, 'NrRB');
      for (const acc of bankAccounts) {
        const res = validatePolishIBAN(acc);
        if (!res.ok) add('ERROR', res.code, 'Platnosc/NrRB', res.message);
      }

      // Optional KSeF references (correction invoices / 2027 payment reference)
      for (const tag of ['NrKSeF', 'NrKSeFFaKorygowanej']) {
        const vals = extractBlocks(fa, tag);
        for (const v of vals) {
          if (v.trim()) {
            const kRes = validateKSeFId(v);
            if (!kRes.ok) add('ERROR', kRes.code, `Fa/${tag}`, kRes.message);
          }
        }
      }
    }

    const errors = issues.filter(i => i.severity === 'ERROR').length;
    const warnings = issues.filter(i => i.severity === 'WARN').length;
    return {
      status: errors > 0 ? 'FAIL' : (warnings > 0 ? 'WARN' : 'PASS'),
      summary: {
        seller_nip: sellerNip,
        buyer_nip: buyerNip,
        invoice_no: invoiceNo,
        issue_date: issueDate,
        currency,
        gross_total: declaredGross,
        line_count: lineCount,
        errors,
        warnings
      },
      issues
    };
  }

  return {
    computeNIPCheckDigit,
    validateNIP,
    computePolishIBAN,
    validatePolishIBAN,
    validateKSeFId,
    validateFA3Xml
  };
}));
