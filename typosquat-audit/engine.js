/* C099 — Brand Typosquatting & IDN Homoglyph Permutation Risk Generator
 * Zero external dependencies. Runs identically in browser (window.TyposquatEngine) and Node.
 * Implements: Pure-JS RFC 3492 Punycode encoder (xn--...), 9 domain permutation classes
 * (omission, transposition, duplication, QWERTY adjacency, vowel swap, hyphenation,
 * bitsquatting, IDN Cyrillic/Latin homoglyphs, TLD swap), risk scoring, CSV & DNS script export.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TyposquatEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ==================== PURE-JS RFC 3492 PUNYCODE ENCODER ====================
  function encodePunycode(input) {
    const BASE = 36, TMIN = 1, TMAX = 26, SKEW = 38, DAMP = 700, INITIAL_BIAS = 72, INITIAL_N = 128;
    const encodeDigit = d => String.fromCharCode(d + 22 + 75 * (d < 26 ? 1 : 0));
    const adapt = (delta, numPoints, firstTime) => {
      delta = firstTime ? Math.floor(delta / DAMP) : (delta >> 1);
      delta += Math.floor(delta / numPoints);
      let k = 0;
      while (delta > (((BASE - TMIN) * TMAX) >> 1)) {
        delta = Math.floor(delta / (BASE - TMIN));
        k += BASE;
      }
      return Math.floor(k + (((BASE - TMIN + 1) * delta) / (delta + SKEW)));
    };

    const codePoints = Array.from(input).map(ch => ch.codePointAt(0));
    let output = '';
    let basicCount = 0;
    for (const cp of codePoints) {
      if (cp < 0x80) { output += String.fromCharCode(cp); basicCount++; }
    }
    let handled = basicCount;
    if (basicCount > 0 && basicCount < codePoints.length) output += '-';
    if (basicCount === codePoints.length) return input;

    let n = INITIAL_N, delta = 0, bias = INITIAL_BIAS;
    while (handled < codePoints.length) {
      let m = 0x10FFFF;
      for (const cp of codePoints) if (cp >= n && cp < m) m = cp;
      delta += (m - n) * (handled + 1);
      n = m;
      for (const cp of codePoints) {
        if (cp < n) delta++;
        if (cp === n) {
          let q = delta;
          for (let k = BASE; ; k += BASE) {
            const t = k <= bias ? TMIN : (k >= bias + TMAX ? TMAX : k - bias);
            if (q < t) break;
            output += encodeDigit(t + ((q - t) % (BASE - t)));
            q = Math.floor((q - t) / (BASE - t));
          }
          output += encodeDigit(q);
          bias = adapt(delta, handled + 1, handled === basicCount);
          delta = 0;
          handled++;
        }
      }
      delta++;
      n++;
    }
    return 'xn--' + output;
  }

  function toASCII(domain) {
    return String(domain || '').toLowerCase().split('.').map(lbl => /[^\x00-\x7F]/.test(lbl) ? encodePunycode(lbl) : lbl).join('.');
  }

  const QWERTY_NEAR = {
    a: 'qwsz', b: 'vghn', c: 'xdfv', d: 'erfcxs', e: 'wsdr', f: 'rtgvcd', g: 'tyhbvf',
    h: 'yujnbg', i: 'ujko', j: 'uikmnh', k: 'iolmj', l: 'opk', m: 'njk', n: 'bhjm',
    o: 'iklp', p: 'ol', q: 'wa', r: 'edft', s: 'wedxza', t: 'rfgy', u: 'yhji',
    v: 'cfgb', w: 'qase', x: 'zsdc', y: 'tghu', z: 'asx'
  };

  const VOWELS = ['a', 'e', 'i', 'o', 'u'];

  // High-danger Cyrillic / Latin IDN confusables
  const HOMOGLYPHS = {
    a: ['\u0430'], // Cyrillic a
    c: ['\u0441'], // Cyrillic es
    e: ['\u0435'], // Cyrillic ie
    i: ['\u0456', 'l', '1'], // Cyrillic byelorussian-ukrainian i
    l: ['1', 'i'],
    o: ['\u043E', '0'], // Cyrillic o
    p: ['\u0440'], // Cyrillic er
    s: ['\u0455'], // Cyrillic dze
    x: ['\u0445'], // Cyrillic ha
    m: ['rn'],
    w: ['vv']
  };

  const ALT_TLDS = ['com', 'co', 'io', 'ai', 'net', 'org', 'app', 'dev', 'shop', 'cn'];

  const RISK_BASE = {
    homoglyph_idn: 95,
    tld_swap: 88,
    omission: 82,
    transposition: 80,
    duplication: 76,
    keyboard_qwerty: 72,
    vowel_swap: 68,
    hyphenation: 65,
    bitsquatting: 58
  };

  function parseDomain(raw) {
    const clean = String(raw || '').trim().toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/^www\./, '');
    const parts = clean.split('.').filter(Boolean);
    if (parts.length < 2) return null;
    const tld = parts.slice(1).join('.');
    const sld = parts[0];
    if (!/^[a-z0-9-]{2,63}$/.test(sld) || !/^[a-z0-9.-]{2,30}$/.test(tld)) return null;
    return { domain: `${sld}.${tld}`, sld, tld };
  }

  function generatePermutations(rawDomain) {
    const parsed = parseDomain(rawDomain);
    if (!parsed) {
      return { ok: false, error: 'Enter a valid ASCII domain such as example.com', items: [], summary: null };
    }
    const { domain, sld, tld } = parsed;
    const seen = new Map();
    const add = (kind, candidateSld, candidateTld, note) => {
      if (!candidateSld || candidateSld.startsWith('-') || candidateSld.endsWith('-') || candidateSld.includes('--')) return;
      const fullUnicode = `${candidateSld}.${candidateTld}`;
      if (fullUnicode === domain) return;
      const puny = toASCII(fullUnicode);
      if (seen.has(puny)) return;
      const isIdn = puny !== fullUnicode;
      let score = RISK_BASE[kind] || 60;
      if (candidateTld === 'com' || candidateTld === 'co') score = Math.min(100, score + 4);
      if (isIdn) score = Math.min(100, score + 3);
      seen.set(puny, {
        kind,
        unicode_domain: fullUnicode,
        ascii_punycode: puny,
        is_idn: isIdn,
        risk_score: score,
        note: note || ''
      });
    };

    // 1. Omission
    for (let i = 0; i < sld.length; i++) {
      add('omission', sld.slice(0, i) + sld.slice(i + 1), tld, `Dropped char "${sld[i]}" at pos ${i + 1}`);
    }
    // 2. Transposition
    for (let i = 0; i < sld.length - 1; i++) {
      if (sld[i] !== sld[i + 1]) {
        add('transposition', sld.slice(0, i) + sld[i + 1] + sld[i] + sld.slice(i + 2), tld, `Swapped "${sld[i]}${sld[i + 1]}"`);
      }
    }
    // 3. Duplication
    for (let i = 0; i < sld.length; i++) {
      add('duplication', sld.slice(0, i) + sld[i] + sld.slice(i), tld, `Doubled "${sld[i]}"`);
    }
    // 4. QWERTY adjacency
    for (let i = 0; i < sld.length; i++) {
      const near = QWERTY_NEAR[sld[i]] || '';
      for (const ch of near) add('keyboard_qwerty', sld.slice(0, i) + ch + sld.slice(i + 1), tld, `QWERTY "${sld[i]}" -> "${ch}"`);
    }
    // 5. Vowel swap
    for (let i = 0; i < sld.length; i++) {
      if (VOWELS.includes(sld[i])) {
        for (const v of VOWELS) if (v !== sld[i]) add('vowel_swap', sld.slice(0, i) + v + sld.slice(i + 1), tld, `Vowel "${sld[i]}" -> "${v}"`);
      }
    }
    // 6. Hyphenation
    for (let i = 1; i < sld.length; i++) {
      add('hyphenation', sld.slice(0, i) + '-' + sld.slice(i), tld, `Inserted hyphen at pos ${i}`);
    }
    // 7. Bitsquatting (single bit flip in ASCII char)
    for (let i = 0; i < sld.length; i++) {
      const code = sld.charCodeAt(i);
      for (let bit = 0; bit < 7; bit++) {
        const flipped = String.fromCharCode(code ^ (1 << bit));
        if (/^[a-z0-9-]$/.test(flipped) && flipped !== sld[i]) {
          add('bitsquatting', sld.slice(0, i) + flipped + sld.slice(i + 1), tld, `Bit ${bit} flip "${sld[i]}" -> "${flipped}"`);
        }
      }
    }
    // 8. IDN Homoglyphs & ASCII visual lookalikes (single char replacement + all-Cyrillic combo)
    for (let i = 0; i < sld.length; i++) {
      const reps = HOMOGLYPHS[sld[i]];
      if (reps) {
        for (const r of reps) {
          add('homoglyph_idn', sld.slice(0, i) + r + sld.slice(i + 1), tld, `Visual spoof "${sld[i]}" -> "${r}"`);
        }
      }
    }
    // 9. TLD swap
    for (const alt of ALT_TLDS) {
      if (alt !== tld) add('tld_swap', sld, alt, `TLD swap .${tld} -> .${alt}`);
    }

    const items = Array.from(seen.values()).sort((a, b) => b.risk_score - a.risk_score || a.ascii_punycode.localeCompare(b.ascii_punycode));
    const countsByKind = {};
    for (const it of items) countsByKind[it.kind] = (countsByKind[it.kind] || 0) + 1;

    return {
      ok: true,
      target: domain,
      items,
      summary: {
        total_variants: items.length,
        high_risk_80plus: items.filter(i => i.risk_score >= 80).length,
        idn_punycode_count: items.filter(i => i.is_idn).length,
        counts_by_kind: countsByKind
      }
    };
  }

  function exportCSV(items) {
    const esc = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
    const header = ['risk_score', 'kind', 'unicode_domain', 'ascii_punycode', 'is_idn', 'note'].join(',');
    const rows = items.map(i => [i.risk_score, i.kind, i.unicode_domain, i.ascii_punycode, i.is_idn, i.note].map(esc).join(','));
    return [header, ...rows].join('\n') + '\n';
  }

  function generateDnsProbeScript(items, limit) {
    const top = (items || []).slice(0, limit || 40).map(i => i.ascii_punycode);
    return [
      '#!/usr/bin/env python3',
      '"""Zero-dependency local DNS A-record check for generated typosquat candidates (C099)."""',
      'import socket',
      `DOMAINS = ${JSON.stringify(top, null, 2)}`,
      'for d in DOMAINS:',
      '    try:',
      '        ips = sorted({r[4][0] for r in socket.getaddrinfo(d, None)})',
      '        print(f"[REGISTERED] {d} -> {ips[:3]}")',
      '    except socket.gaierror:',
      '        pass'
    ].join('\n') + '\n';
  }

  return {
    encodePunycode,
    toASCII,
    generatePermutations,
    exportCSV,
    generateDnsProbeScript
  };
}));
