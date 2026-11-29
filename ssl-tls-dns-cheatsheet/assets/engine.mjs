/**
 * SSL/TLS, SPF, DKIM, DMARC & DNS Record Builder Engine
 * Pure ESM, zero external dependencies, runs identically in Node.js and browsers.
 */

export const PROVIDER_PRESETS = {
  google_workspace: {
    id: 'google_workspace',
    name: 'Google Workspace / Gmail',
    include: '_spf.google.com',
    estimatedLookups: 4, // _spf.google.com -> _netblocks, _netblocks2, _netblocks3
    dkimSelector: 'google',
    dkimType: 'TXT',
    notes: 'Expands into 3 nested _netblocks records (4 total DNS lookups). Supports 2048-bit RSA DKIM.',
  },
  microsoft_365: {
    id: 'microsoft_365',
    name: 'Microsoft 365 / Exchange Online',
    include: 'spf.protection.outlook.com',
    estimatedLookups: 2,
    dkimSelector: 'selector1',
    dkimType: 'CNAME',
    notes: 'Uses two CNAME selectors (selector1 & selector2) for automated key rotation.',
  },
  cloudflare_routing: {
    id: 'cloudflare_routing',
    name: 'Cloudflare Email Routing',
    include: '_spf.mx.cloudflare.net',
    estimatedLookups: 1,
    dkimSelector: 'cf2024-1',
    dkimType: 'TXT',
    notes: 'Inbound forwarding only; keep DNS proxy (orange cloud) OFF for all MX/SPF/DKIM records.',
  },
  resend: {
    id: 'resend',
    name: 'Resend',
    include: 'amazonses.com',
    estimatedLookups: 1,
    dkimSelector: 'resend',
    dkimType: 'TXT',
    notes: 'Uses a dedicated send.<domain> Return-Path subdomain so SPF stays isolated from root apex.',
  },
  amazon_ses: {
    id: 'amazon_ses',
    name: 'Amazon SES',
    include: 'amazonses.com',
    estimatedLookups: 1,
    dkimSelector: 'ses-easy-dkim',
    dkimType: 'CNAME',
    notes: 'Easy DKIM publishes 3 CNAME tokens. Configure a Custom MAIL FROM subdomain for SPF alignment.',
  },
  postmark: {
    id: 'postmark',
    name: 'Postmark',
    include: 'spf.mtasv.net',
    estimatedLookups: 1,
    dkimSelector: '202601pm',
    dkimType: 'TXT',
    notes: 'Uses Custom Return-Path CNAME (pm-bounces) for strict SPF alignment without adding root include.',
  },
  sendgrid: {
    id: 'sendgrid',
    name: 'SendGrid',
    include: 'sendgrid.net',
    estimatedLookups: 1,
    dkimSelector: 's1',
    dkimType: 'CNAME',
    notes: 'Automated Security uses 3 CNAME records (s1, s2, emXXXX) so root SPF include is optional.',
  },
  mailgun: {
    id: 'mailgun',
    name: 'Mailgun',
    include: 'mailgun.org',
    estimatedLookups: 2,
    dkimSelector: 'k1',
    dkimType: 'TXT',
    notes: 'Recommended to send from mg.<domain> subdomain to isolate reputation and SPF lookups.',
  },
  zendesk: {
    id: 'zendesk',
    name: 'Zendesk Support',
    include: 'mail.zendesk.com',
    estimatedLookups: 3,
    dkimSelector: 'zendesk1',
    dkimType: 'CNAME',
    notes: 'Consumes ~3 lookups including nested includes; enable DKIM CNAMEs for DMARC alignment.',
  },
  hubspot: {
    id: 'hubspot',
    name: 'HubSpot',
    include: 'spf.hubspotemail.net',
    estimatedLookups: 2,
    dkimSelector: 'hs1',
    dkimType: 'CNAME',
    notes: 'Use HubSpot Email Sending Domain CNAMEs for DKIM alignment.',
  },
  salesforce: {
    id: 'salesforce',
    name: 'Salesforce',
    include: '_spf.salesforce.com',
    estimatedLookups: 1,
    dkimSelector: 'sf1',
    dkimType: 'CNAME',
    notes: 'Publish dual CNAME selectors in Salesforce DKIM Keys for zero-downtime rotation.',
  },
  mailchimp: {
    id: 'mailchimp',
    name: 'Mailchimp',
    include: 'servers.mcsv.net',
    estimatedLookups: 1,
    dkimSelector: 'k2',
    dkimType: 'CNAME',
    notes: 'Mailchimp enforces DKIM authentication (k2/k3 CNAMEs); root SPF include is no longer required.',
  },
  stripe: {
    id: 'stripe',
    name: 'Stripe Billing Emails',
    include: 'spf.stripe.com',
    estimatedLookups: 1,
    dkimSelector: 'stripe',
    dkimType: 'CNAME',
    notes: 'Add Stripe custom email domain CNAMEs in Billing -> Customer emails.',
  },
  shopify: {
    id: 'shopify',
    name: 'Shopify Storefront',
    include: 'shops.shopify.com',
    estimatedLookups: 1,
    dkimSelector: 'mailer',
    dkimType: 'CNAME',
    notes: 'Authenticate your domain in Shopify Settings -> Notifications via 4 CNAME records.',
  },
  zoho: {
    id: 'zoho',
    name: 'Zoho Mail',
    include: 'zoho.com',
    estimatedLookups: 2,
    dkimSelector: 'zmail',
    dkimType: 'TXT',
    notes: 'Region-specific includes exist (zoho.eu, zoho.in, zoho.com.au).',
  },
  fastmail: {
    id: 'fastmail',
    name: 'Fastmail',
    include: 'spf.messagingengine.com',
    estimatedLookups: 1,
    dkimSelector: 'fm1',
    dkimType: 'CNAME',
    notes: 'Publishes 3 CNAME selectors (fm1, fm2, fm3) for automatic DKIM key rotation.',
  },
};

// Known nested lookup weights for common third-party SPF include targets
export const KNOWN_INCLUDE_WEIGHTS = {
  '_spf.google.com': 4,
  'spf.protection.outlook.com': 2,
  '_spf.mx.cloudflare.net': 1,
  'amazonses.com': 1,
  'spf.mtasv.net': 1,
  'sendgrid.net': 1,
  'mailgun.org': 2,
  'mail.zendesk.com': 3,
  'spf.hubspotemail.net': 2,
  '_spf.salesforce.com': 1,
  'servers.mcsv.net': 1,
  'spf.stripe.com': 1,
  'shops.shopify.com': 1,
  'zoho.com': 2,
  'zoho.eu': 2,
  'spf.messagingengine.com': 1,
  '_spf.atlassian.net': 3,
  'spf.mandrillapp.com': 2,
  'spf.brevo.com': 2,
  'spf.sendinblue.com': 2,
  'spf.helpscoutemail.com': 2,
  'spf.intercom.io': 2,
  'spf.freshdesk.com': 2,
};

const IPV4_CIDR_RE = /^(?:\d{1,3}\.){3}\d{1,3}(?:\/(?:[0-9]|[12][0-9]|3[0-2]))?$/;
const IPV6_CIDR_RE = /^[0-9a-fA-F:]+(?:\/(?:[0-9]|[1-9][0-9]|1[01][0-9]|12[0-8]))?$/;
const DOMAIN_RE = /^(?:[a-z0-9](?:[a-z0-9-_]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;

/**
 * Normalize a domain name input into a clean lowercase apex/subdomain string.
 */
export function normalizeDomain(input, fallback = 'example.com') {
  const cleaned = String(input || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/\.+$/, '');
  return cleaned || fallback;
}

/**
 * Split a DNS TXT value longer than 255 octets into RFC 1035 quoted chunks.
 */
export function splitDnsTxtString(value, chunkSize = 255) {
  const str = String(value || '');
  if (str.length <= chunkSize) {
    return {
      needsSplit: false,
      chunks: [str],
      bindFormatted: `"${str}"`,
      byteLength: str.length,
    };
  }
  const chunks = [];
  for (let i = 0; i < str.length; i += chunkSize) {
    chunks.push(str.slice(i, i + chunkSize));
  }
  return {
    needsSplit: true,
    chunks,
    bindFormatted: `( ${chunks.map((c) => `"${c}"`).join(' ')} )`,
    byteLength: str.length,
  };
}

/**
 * Parse and audit an SPF TXT record per RFC 7208.
 * Calculates direct DNS lookups, estimated recursive lookups (using known provider weights),
 * and surfaces errors/warnings (PermError >10 lookups, +all, ptr, duplicate includes, syntax issues).
 */
export function parseSpfRecord(rawSpf) {
  const cleaned = String(rawSpf || '')
    .trim()
    .replace(/^"+|"+$/g, '')
    .replace(/"\s+"/g, '')
    .replace(/\s+/g, ' ');

  const errors = [];
  const warnings = [];
  const recommendations = [];
  const mechanisms = [];

  if (!cleaned) {
    return {
      valid: false,
      status: 'error',
      record: '',
      directLookups: 0,
      estimatedTotalLookups: 0,
      remainingBudget: 10,
      byteLength: 0,
      mechanisms: [],
      allQualifier: null,
      errors: ['SPF record is empty. Start with "v=spf1".'],
      warnings: [],
      recommendations: ['Use v=spf1 include:_spf.google.com ~all or -all as a baseline.'],
    };
  }

  const tokens = cleaned.split(' ').filter(Boolean);
  if (tokens[0].toLowerCase() !== 'v=spf1') {
    errors.push(`SPF record must start with "v=spf1" (found "${tokens[0]}").`);
  }

  let directLookups = 0;
  let estimatedTotalLookups = 0;
  let allCount = 0;
  let allQualifier = null;
  let redirectCount = 0;
  const seenIncludes = new Set();

  for (let i = 1; i < tokens.length; i += 1) {
    const rawToken = tokens[i];
    const lower = rawToken.toLowerCase();

    // Modifiers (redirect=, exp=)
    if (lower.startsWith('redirect=')) {
      redirectCount += 1;
      const target = rawToken.slice(9).toLowerCase();
      const weight = KNOWN_INCLUDE_WEIGHTS[target] ?? 1;
      directLookups += 1;
      estimatedTotalLookups += weight;
      mechanisms.push({
        token: rawToken,
        qualifier: '',
        type: 'redirect',
        value: target,
        directLookup: 1,
        estimatedLookups: weight,
        note: 'Replaces evaluation with target domain SPF record.',
      });
      if (redirectCount > 1) {
        errors.push('Multiple redirect= modifiers found; RFC 7208 allows at most one.');
      }
      continue;
    }

    if (lower.startsWith('exp=')) {
      mechanisms.push({
        token: rawToken,
        qualifier: '',
        type: 'exp',
        value: rawToken.slice(4),
        directLookup: 0,
        estimatedLookups: 0,
        note: 'Explanation modifier (does not count toward 10-lookup limit).',
      });
      continue;
    }

    // Qualifier extraction
    let qualifier = '+';
    let body = rawToken;
    if (/^[+\-~?]/.test(rawToken)) {
      qualifier = rawToken[0];
      body = rawToken.slice(1);
    }

    const colonIdx = body.indexOf(':');
    const slashIdx = body.indexOf('/');
    let type = body.toLowerCase();
    let value = '';

    if (colonIdx !== -1) {
      type = body.slice(0, colonIdx).toLowerCase();
      value = body.slice(colonIdx + 1);
    } else if (slashIdx !== -1) {
      type = body.slice(0, slashIdx).toLowerCase();
      value = body.slice(slashIdx);
    }

    if (type === 'include') {
      const target = value.toLowerCase();
      if (!target) {
        errors.push(`Malformed include mechanism "${rawToken}" (missing domain).`);
      } else if (seenIncludes.has(target)) {
        warnings.push(`Duplicate include "${target}" wastes DNS lookup budget.`);
      } else {
        seenIncludes.add(target);
      }
      const weight = KNOWN_INCLUDE_WEIGHTS[target] ?? 1;
      directLookups += 1;
      estimatedTotalLookups += weight;
      mechanisms.push({
        token: rawToken,
        qualifier,
        type: 'include',
        value: target,
        directLookup: 1,
        estimatedLookups: weight,
        note:
          weight > 1
            ? `Known nested expansion: ~${weight} total DNS lookups.`
            : '1 DNS lookup (may expand further if target has nested includes).',
      });
    } else if (type === 'a' || type === 'mx') {
      directLookups += 1;
      estimatedTotalLookups += 1;
      mechanisms.push({
        token: rawToken,
        qualifier,
        type,
        value: value || '(current domain)',
        directLookup: 1,
        estimatedLookups: 1,
        note: `Queries DNS ${type.toUpperCase()} record (1 lookup).`,
      });
    } else if (type === 'ptr') {
      directLookups += 1;
      estimatedTotalLookups += 1;
      warnings.push('The "ptr" mechanism is deprecated by RFC 7208 (slow, unreliable, and rejected by strict receivers).');
      mechanisms.push({
        token: rawToken,
        qualifier,
        type: 'ptr',
        value: value || '(current domain)',
        directLookup: 1,
        estimatedLookups: 1,
        note: 'Deprecated by RFC 7208. Replace with explicit ip4/ip6 or include.',
      });
    } else if (type === 'exists') {
      directLookups += 1;
      estimatedTotalLookups += 1;
      mechanisms.push({
        token: rawToken,
        qualifier,
        type: 'exists',
        value,
        directLookup: 1,
        estimatedLookups: 1,
        note: 'Macro-capable A-record existence check (1 lookup).',
      });
    } else if (type === 'ip4') {
      if (!IPV4_CIDR_RE.test(value)) {
        errors.push(`Invalid IPv4 address/CIDR in "${rawToken}".`);
      }
      mechanisms.push({
        token: rawToken,
        qualifier,
        type: 'ip4',
        value,
        directLookup: 0,
        estimatedLookups: 0,
        note: 'Zero DNS lookups (best for staying under the 10-lookup limit).',
      });
    } else if (type === 'ip6') {
      if (!IPV6_CIDR_RE.test(value)) {
        errors.push(`Invalid IPv6 address/CIDR in "${rawToken}".`);
      }
      mechanisms.push({
        token: rawToken,
        qualifier,
        type: 'ip6',
        value,
        directLookup: 0,
        estimatedLookups: 0,
        note: 'Zero DNS lookups.',
      });
    } else if (type === 'all') {
      allCount += 1;
      allQualifier = qualifier;
      if (i !== tokens.length - 1) {
        warnings.push(`Mechanisms after "${rawToken}" are ignored because "all" always matches.`);
      }
      if (qualifier === '+') {
        errors.push('Dangerous "+all" mechanism authorizes the entire internet to spoof your domain!');
      } else if (qualifier === '?') {
        warnings.push('Neutral "?all" provides no spoofing protection; prefer "~all" or "-all".');
      }
      mechanisms.push({
        token: rawToken,
        qualifier,
        type: 'all',
        value: '',
        directLookup: 0,
        estimatedLookups: 0,
        note:
          qualifier === '-'
            ? 'HardFail: unauthorized senders fail SPF.'
            : qualifier === '~'
              ? 'SoftFail: unauthorized senders are marked suspicious (recommended with DMARC).'
              : qualifier === '?'
                ? 'Neutral: no policy assertion.'
                : 'Pass all: UNSAFE!',
      });
    } else {
      errors.push(`Unknown or malformed SPF mechanism "${rawToken}".`);
    }
  }

  if (allCount === 0 && redirectCount === 0) {
    warnings.push('Missing terminal "all" mechanism (defaults to "?all" neutral). Append "~all" or "-all".');
  }
  if (allCount > 1) {
    errors.push('Multiple "all" mechanisms detected; keep only one at the end of the record.');
  }
  if (allCount > 0 && redirectCount > 0) {
    warnings.push('Using both "redirect=" and "all" causes redirect= to be ignored.');
  }

  // RFC 7208 10-DNS-lookup limit check
  if (directLookups > 10 || estimatedTotalLookups > 10) {
    errors.push(
      `SPF 10-DNS-lookup limit exceeded (${directLookups} direct, ~${estimatedTotalLookups} estimated recursive lookups). Receivers will return SPF PermError.`
    );
    recommendations.push(
      'Move transactional/marketing senders (Resend, SES, Mailgun, SendGrid) to dedicated subdomains (e.g. send.yourdomain.com) so their SPF records do not share the root apex budget.'
    );
    recommendations.push(
      'Remove unused SaaS includes (e.g. Mailchimp or SendGrid when using DKIM-only CNAME authentication).'
    );
  } else if (estimatedTotalLookups >= 8) {
    warnings.push(
      `High lookup usage (~${estimatedTotalLookups}/10 estimated lookups). Adding one more nested SaaS provider could trigger PermError.`
    );
    recommendations.push(
      'Keep at least 2 lookups of headroom because providers like Google Workspace or Zendesk can add nested includes without notice.'
    );
  }

  const txtInfo = splitDnsTxtString(cleaned);
  if (txtInfo.needsSplit) {
    warnings.push(
      `SPF string is ${txtInfo.byteLength} bytes (>255 bytes). Split into multiple quoted strings in DNS/BIND so resolvers concatenate them cleanly.`
    );
  }
  if (txtInfo.byteLength > 450) {
    warnings.push(
      `SPF record exceeds 450 bytes (${txtInfo.byteLength}B), risking UDP packet truncation (512-byte limit).`
    );
  }

  const status = errors.length > 0 ? 'error' : warnings.length > 0 ? 'warn' : 'pass';

  return {
    valid: errors.length === 0,
    status,
    record: cleaned,
    directLookups,
    estimatedTotalLookups,
    remainingBudget: Math.max(0, 10 - estimatedTotalLookups),
    byteLength: txtInfo.byteLength,
    bindFormatted: txtInfo.bindFormatted,
    mechanisms,
    allQualifier,
    errors,
    warnings,
    recommendations,
  };
}

/**
 * Build an SPF record from structured options and immediately audit it.
 */
export function buildSpfRecord({
  domain = 'example.com',
  providers = ['google_workspace'],
  customIncludes = [],
  ipv4List = [],
  ipv6List = [],
  allowMx = false,
  allowA = false,
  policy = '~all',
} = {}) {
  const cleanDomain = normalizeDomain(domain);
  const parts = ['v=spf1'];

  if (allowA) parts.push('a');
  if (allowMx) parts.push('mx');

  for (const ip of ipv4List) {
    const trimmed = String(ip || '').trim();
    if (trimmed) parts.push(`ip4:${trimmed}`);
  }
  for (const ip of ipv6List) {
    const trimmed = String(ip || '').trim();
    if (trimmed) parts.push(`ip6:${trimmed}`);
  }

  const addedIncludes = new Set();
  for (const key of providers) {
    const preset = PROVIDER_PRESETS[key];
    if (preset && preset.include && !addedIncludes.has(preset.include)) {
      addedIncludes.add(preset.include);
      parts.push(`include:${preset.include}`);
    }
  }
  for (const inc of customIncludes) {
    const cleaned = String(inc || '').trim().toLowerCase().replace(/^include:/, '');
    if (cleaned && !addedIncludes.has(cleaned)) {
      addedIncludes.add(cleaned);
      parts.push(`include:${cleaned}`);
    }
  }

  const validPolicies = new Set(['-all', '~all', '?all']);
  parts.push(validPolicies.has(policy) ? policy : '~all');

  const value = parts.join(' ');
  const audit = parseSpfRecord(value);

  return {
    domain: cleanDomain,
    host: '@',
    fqdn: cleanDomain,
    type: 'TXT',
    ttl: 3600,
    value,
    bindLine: `${cleanDomain}. 3600 IN TXT ${audit.bindFormatted}`,
    audit,
  };
}

/**
 * Build a DMARC TXT record (_dmarc.<domain>) with rollout safety analysis.
 */
export function buildDmarcRecord({
  domain = 'example.com',
  policy = 'none',
  subdomainPolicy = '',
  pct = 100,
  adkim = 'r',
  aspf = 'r',
  rua = '',
  ruf = '',
  fo = '0',
  ri = 86400,
} = {}) {
  const cleanDomain = normalizeDomain(domain);
  const validPolicies = new Set(['none', 'quarantine', 'reject']);
  const p = validPolicies.has(policy) ? policy : 'none';
  const sp = validPolicies.has(subdomainPolicy) ? subdomainPolicy : '';
  const safePct = Math.max(1, Math.min(100, Math.round(Number(pct) || 100)));
  const safeAdkim = adkim === 's' ? 's' : 'r';
  const safeAspf = aspf === 's' ? 's' : 'r';
  const safeRi = Math.max(3600, Math.round(Number(ri) || 86400));

  const tags = ['v=DMARC1', `p=${p}`];
  if (sp) tags.push(`sp=${sp}`);
  if (safePct < 100) tags.push(`pct=${safePct}`);
  tags.push(`adkim=${safeAdkim}`);
  tags.push(`aspf=${safeAspf}`);

  const warnings = [];
  const normalizeMailtoList = (raw) =>
    String(raw || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((addr) => (addr.toLowerCase().startsWith('mailto:') ? addr : `mailto:${addr}`));

  const ruaList = normalizeMailtoList(rua);
  const rufList = normalizeMailtoList(ruf);

  if (ruaList.length > 0) {
    tags.push(`rua=${ruaList.join(',')}`);
  } else {
    warnings.push('No aggregate report address (rua=) set. Add a mailbox or DMARC monitor to catch broken senders.');
  }

  if (rufList.length > 0) {
    tags.push(`ruf=${rufList.join(',')}`);
    if (fo && ['0', '1', 'd', 's'].includes(String(fo))) {
      tags.push(`fo=${fo}`);
    }
  }

  if (safeRi !== 86400) {
    tags.push(`ri=${safeRi}`);
  }

  if (p === 'reject' && ruaList.length === 0) {
    warnings.push('Deploying p=reject without rua= reporting makes silent delivery failures hard to diagnose.');
  }
  if (p === 'none') {
    warnings.push('p=none is monitoring-only. Once aggregate reports show 99%+ alignment, step up to p=quarantine and p=reject.');
  }
  if (safeAdkim === 's' || safeAspf === 's') {
    warnings.push('Strict alignment (s) requires exact domain matches — verify all subdomain senders before enforcing.');
  }

  const value = `${tags.join('; ')};`;
  const host = '_dmarc';
  const fqdn = `_dmarc.${cleanDomain}`;
  const securityStage =
    p === 'reject' && safePct === 100
      ? 'Enforced (Maximum Protection)'
      : p === 'quarantine'
        ? 'Quarantine Rollout'
        : 'Monitoring Only (Phase 1)';

  return {
    domain: cleanDomain,
    host,
    fqdn,
    type: 'TXT',
    ttl: 3600,
    value,
    bindLine: `${fqdn}. 3600 IN TXT "${value}"`,
    securityStage,
    warnings,
  };
}

/**
 * Build a DKIM DNS record (TXT or CNAME) with 255-byte TXT chunk splitting.
 */
export function buildDkimRecord({
  domain = 'example.com',
  selector = 'google',
  mode = 'TXT',
  publicKey = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA...',
  cnameTarget = '',
  keyType = 'rsa',
  testingMode = false,
} = {}) {
  const cleanDomain = normalizeDomain(domain);
  const cleanSelector = String(selector || 'default').trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'default';
  const host = `${cleanSelector}._domainkey`;
  const fqdn = `${host}.${cleanDomain}`;

  if (String(mode).toUpperCase() === 'CNAME') {
    const target = normalizeDomain(cnameTarget || `${cleanSelector}.domainkey.provider.example.com`);
    return {
      domain: cleanDomain,
      host,
      fqdn,
      type: 'CNAME',
      ttl: 3600,
      value: target,
      bindLine: `${fqdn}. 3600 IN CNAME ${target}.`,
      txtSplit: null,
      notes: 'CNAME delegation lets your ESP rotate 2048-bit DKIM keys automatically without manual DNS edits.',
    };
  }

  const cleanKey = String(publicKey || '').replace(/\s+/g, '');
  const parts = ['v=DKIM1', `k=${keyType === 'ed25519' ? 'ed25519' : 'rsa'}`];
  if (testingMode) parts.push('t=y');
  parts.push(`p=${cleanKey}`);
  const value = parts.join('; ');
  const txtSplit = splitDnsTxtString(value, 255);

  return {
    domain: cleanDomain,
    host,
    fqdn,
    type: 'TXT',
    ttl: 3600,
    value,
    bindLine: `${fqdn}. 3600 IN TXT ${txtSplit.bindFormatted}`,
    txtSplit,
    notes: txtSplit.needsSplit
      ? `2048-bit DKIM key (${txtSplit.byteLength} bytes) split into ${txtSplit.chunks.length} quoted strings for BIND/DNS compliance.`
      : 'Fits inside a single 255-byte DNS TXT string.',
  };
}

/**
 * Build CAA DNS records to restrict which Certificate Authorities can issue SSL/TLS certs.
 */
export function buildCaaRecords({
  domain = 'example.com',
  issuers = ['letsencrypt.org'],
  wildcardIssuers = [],
  iodefEmail = '',
} = {}) {
  const cleanDomain = normalizeDomain(domain);
  const records = [];

  const uniqueIssuers = [...new Set(issuers.map((s) => String(s || '').trim().toLowerCase()).filter(Boolean))];
  const uniqueWildcards = [...new Set(wildcardIssuers.map((s) => String(s || '').trim().toLowerCase()).filter(Boolean))];

  for (const ca of uniqueIssuers) {
    records.push({
      host: '@',
      fqdn: cleanDomain,
      type: 'CAA',
      ttl: 3600,
      flags: 0,
      tag: 'issue',
      value: ca,
      bindLine: `${cleanDomain}. 3600 IN CAA 0 issue "${ca}"`,
    });
  }

  for (const ca of uniqueWildcards) {
    records.push({
      host: '@',
      fqdn: cleanDomain,
      type: 'CAA',
      ttl: 3600,
      flags: 0,
      tag: 'issuewild',
      value: ca,
      bindLine: `${cleanDomain}. 3600 IN CAA 0 issuewild "${ca}"`,
    });
  }

  if (iodefEmail && String(iodefEmail).trim()) {
    const mail = String(iodefEmail).trim();
    const uri = mail.startsWith('mailto:') || mail.startsWith('https://') ? mail : `mailto:${mail}`;
    records.push({
      host: '@',
      fqdn: cleanDomain,
      type: 'CAA',
      ttl: 3600,
      flags: 0,
      tag: 'iodef',
      value: uri,
      bindLine: `${cleanDomain}. 3600 IN CAA 0 iodef "${uri}"`,
    });
  }

  return {
    domain: cleanDomain,
    records,
    bindBlock: records.map((r) => r.bindLine).join('\n'),
  };
}

/**
 * Build MTA-STS DNS TXT record, TLS-RPT TXT record, and HTTPS policy file body.
 */
export function buildMtaStsBundle({
  domain = 'example.com',
  mode = 'testing',
  mxHosts = ['aspmx.l.google.com', '*.aspmx.l.google.com'],
  maxAge = 604800,
  policyId = '2026112901',
  tlsRptEmail = 'tls-reports@example.com',
} = {}) {
  const cleanDomain = normalizeDomain(domain);
  const validMode = ['enforce', 'testing', 'none'].includes(mode) ? mode : 'testing';
  const safeMaxAge = Math.max(86400, Math.min(31557600, Math.round(Number(maxAge) || 604800)));
  const cleanMx = mxHosts.map((m) => String(m || '').trim().toLowerCase()).filter(Boolean);

  const stsTxtValue = `v=STSv1; id=${String(policyId || '2026112901').replace(/[^a-zA-Z0-9]/g, '')}`;
  const rptTarget = String(tlsRptEmail || '').trim();
  const rptUri = rptTarget.startsWith('mailto:') || rptTarget.startsWith('https://') ? rptTarget : `mailto:${rptTarget}`;
  const tlsRptValue = `v=TLSRPTv1; rua=${rptUri}`;

  const policyFileLines = [
    'version: STSv1',
    `mode: ${validMode}`,
    ...cleanMx.map((mx) => `mx: ${mx}`),
    `max_age: ${safeMaxAge}`,
  ];

  return {
    domain: cleanDomain,
    mtaStsRecord: {
      host: '_mta-sts',
      fqdn: `_mta-sts.${cleanDomain}`,
      type: 'TXT',
      value: stsTxtValue,
      bindLine: `_mta-sts.${cleanDomain}. 3600 IN TXT "${stsTxtValue}"`,
    },
    tlsRptRecord: {
      host: '_smtp._tls',
      fqdn: `_smtp._tls.${cleanDomain}`,
      type: 'TXT',
      value: tlsRptValue,
      bindLine: `_smtp._tls.${cleanDomain}. 3600 IN TXT "${tlsRptValue}"`,
    },
    policyUrl: `https://mta-sts.${cleanDomain}/.well-known/mta-sts.txt`,
    policyFile: policyFileLines.join('\n'),
  };
}

/**
 * Validate domain string format.
 */
export function isValidDomain(domain) {
  return DOMAIN_RE.test(normalizeDomain(domain, ''));
}

/**
 * Generate a complete BIND zone snippet combining SPF, DMARC, and CAA records.
 */
export function buildDnsZoneBundle({
  domain = 'example.com',
  providers = ['google_workspace'],
  customIncludes = [],
  spfPolicy = '~all',
  dmarcPolicy = 'quarantine',
  dmarcRua = '',
  adkim = 'r',
  aspf = 'r',
  caaIssuers = ['letsencrypt.org'],
} = {}) {
  const cleanDomain = normalizeDomain(domain);
  const spf = buildSpfRecord({ domain: cleanDomain, providers, customIncludes, policy: spfPolicy });
  const dmarc = buildDmarcRecord({
    domain: cleanDomain,
    policy: dmarcPolicy,
    rua: dmarcRua || `dmarc@${cleanDomain}`,
    adkim,
    aspf,
  });
  const caa = buildCaaRecords({ domain: cleanDomain, issuers: caaIssuers });

  const lines = [
    `; Email Authentication & SSL/TLS DNS Zone Snippet for ${cleanDomain}`,
    `; Generated offline by SSL/TLS & DNS Cheatsheet Hub`,
    '',
    '; 1. SPF Record (Root Apex)',
    spf.bindLine,
    '',
    '; 2. DMARC Policy Record',
    dmarc.bindLine,
    '',
    '; 3. SSL/TLS CAA Governance Records',
    caa.bindBlock,
  ];

  return {
    domain: cleanDomain,
    spf,
    dmarc,
    caa,
    zoneText: lines.join('\n'),
  };
}
