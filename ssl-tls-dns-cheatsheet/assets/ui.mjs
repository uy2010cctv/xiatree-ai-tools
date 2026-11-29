/**
 * SSL/TLS, SPF, DKIM, DMARC & DNS Cheatsheet Hub — Interactive Browser UI
 * Zero external dependencies. Imports pure functions from ./engine.mjs.
 */

import {
  PROVIDER_PRESETS,
  parseSpfRecord,
  buildSpfRecord,
  buildDmarcRecord,
  buildDkimRecord,
  buildCaaRecords,
  buildMtaStsBundle,
  buildDnsZoneBundle,
} from './engine.mjs';

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    const orig = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = orig;
    }, 1500);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}

function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function wireStaticCopyButtons() {
  document.querySelectorAll('[data-copy-target], [data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-copy-target');
      const rawText = btn.getAttribute('data-copy-text');
      const content = targetId ? document.getElementById(targetId)?.textContent || '' : rawText || '';
      if (content) copyText(content, btn);
    });
  });
}

function wireDirectoryFilter() {
  const searchInput = document.getElementById('guide-search');
  const pills = document.querySelectorAll('.filter-pill');
  const cards = document.querySelectorAll('.directory-card');
  if (!searchInput || cards.length === 0) return;

  let activeCat = 'all';

  const applyFilter = () => {
    const q = searchInput.value.trim().toLowerCase();
    cards.forEach((card) => {
      const cat = card.getAttribute('data-category') || '';
      const hay = (card.getAttribute('data-search') || card.textContent || '').toLowerCase();
      const catMatch = activeCat === 'all' || cat === activeCat;
      const textMatch = !q || hay.includes(q);
      card.style.display = catMatch && textMatch ? '' : 'none';
    });
  };

  searchInput.addEventListener('input', applyFilter);
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      pills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      activeCat = pill.getAttribute('data-cat') || 'all';
      applyFilter();
    });
  });
}

function initSpfCheckerWidget(root) {
  const inputEl = root.querySelector('#spf-raw-input');
  const kpiEl = root.querySelector('#spf-checker-kpis');
  const alertsEl = root.querySelector('#spf-checker-alerts');
  const tableEl = root.querySelector('#spf-checker-table');
  const copyBtn = root.querySelector('#spf-copy-json');
  const presetBtns = root.querySelectorAll('[data-spf-sample]');
  if (!inputEl) return;

  let lastAudit = null;

  const render = () => {
    const audit = parseSpfRecord(inputEl.value);
    lastAudit = audit;
    const statusClass =
      audit.status === 'pass' ? 'status-pass' : audit.status === 'warn' ? 'status-warn' : 'status-error';
    const statusLabel =
      audit.status === 'pass' ? 'PASS' : audit.status === 'warn' ? 'WARNING' : 'PERMERROR / INVALID';

    if (kpiEl) {
      kpiEl.innerHTML = `
        <div class="kpi"><div class="kpi-label">RFC 7208 Status</div><div class="kpi-val ${statusClass}">${statusLabel}</div></div>
        <div class="kpi"><div class="kpi-label">Direct Lookups</div><div class="kpi-val">${audit.directLookups} / 10</div></div>
        <div class="kpi"><div class="kpi-label">Est. Recursive Lookups</div><div class="kpi-val ${audit.estimatedTotalLookups > 10 ? 'status-error' : audit.estimatedTotalLookups >= 8 ? 'status-warn' : 'status-pass'}">${audit.estimatedTotalLookups} / 10</div></div>
        <div class="kpi"><div class="kpi-label">Remaining Budget</div><div class="kpi-val">${audit.remainingBudget}</div></div>
        <div class="kpi"><div class="kpi-label">Record Length</div><div class="kpi-val">${audit.byteLength} B</div></div>
      `;
    }

    if (alertsEl) {
      const items = [];
      for (const e of audit.errors) {
        items.push(`<li class="alert-item alert-error"><strong>Error:</strong> ${escHtml(e)}</li>`);
      }
      for (const w of audit.warnings) {
        items.push(`<li class="alert-item alert-warn"><strong>Warning:</strong> ${escHtml(w)}</li>`);
      }
      for (const r of audit.recommendations) {
        items.push(`<li class="alert-item"><strong>Fix Tip:</strong> ${escHtml(r)}</li>`);
      }
      if (items.length === 0) {
        items.push('<li class="alert-item alert-pass"><strong>Healthy:</strong> SPF syntax is valid and safely within the 10-DNS-lookup limit.</li>');
      }
      alertsEl.innerHTML = items.join('');
    }

    if (tableEl) {
      if (audit.mechanisms.length === 0) {
        tableEl.innerHTML = '<tr><td colspan="5">Enter a <code>v=spf1</code> record above to inspect mechanisms.</td></tr>';
      } else {
        tableEl.innerHTML = audit.mechanisms
          .map(
            (m) => `
            <tr>
              <td><code>${escHtml(m.token)}</code></td>
              <td>${escHtml(m.type.toUpperCase())}</td>
              <td>${escHtml(m.directLookup)}</td>
              <td><strong>${escHtml(m.estimatedLookups)}</strong></td>
              <td>${escHtml(m.note)}</td>
            </tr>`
          )
          .join('');
      }
    }
  };

  inputEl.addEventListener('input', render);
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      inputEl.value = btn.getAttribute('data-spf-sample') || '';
      render();
    });
  });
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      if (lastAudit) copyText(JSON.stringify(lastAudit, null, 2), copyBtn);
    });
  }

  render();
}

function initRecordBuilderWidget(root) {
  const domainEl = root.querySelector('#rb-domain');
  const providerBox = root.querySelector('#rb-providers');
  const customIncEl = root.querySelector('#rb-custom-includes');
  const ipv4El = root.querySelector('#rb-ipv4');
  const spfPolicyEl = root.querySelector('#rb-spf-policy');
  const dmarcPolicyEl = root.querySelector('#rb-dmarc-policy');
  const dmarcRuaEl = root.querySelector('#rb-dmarc-rua');
  const dmarcAdkimEl = root.querySelector('#rb-adkim');
  const dmarcAspfEl = root.querySelector('#rb-aspf');
  const dkimSelectorEl = root.querySelector('#rb-dkim-selector');
  const caaIssuerEl = root.querySelector('#rb-caa-issuer');

  const kpiEl = root.querySelector('#rb-kpis');
  const spfOutEl = root.querySelector('#rb-out-spf');
  const dmarcOutEl = root.querySelector('#rb-out-dmarc');
  const dkimOutEl = root.querySelector('#rb-out-dkim');
  const zoneOutEl = root.querySelector('#rb-out-zone');
  const alertsEl = root.querySelector('#rb-alerts');
  const exportZoneBtn = root.querySelector('#rb-export-zone');

  if (!domainEl || !providerBox) return;

  // Populate provider checkboxes
  const defaults = (root.getAttribute('data-default-providers') || 'google_workspace,resend')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const defaultSet = new Set(defaults);

  providerBox.innerHTML = Object.values(PROVIDER_PRESETS)
    .map(
      (p) => `
      <label class="check-item">
        <input type="checkbox" name="rb-provider" value="${escHtml(p.id)}" ${defaultSet.has(p.id) ? 'checked' : ''}>
        <span>${escHtml(p.name)}</span>
        <span class="check-weight">~${p.estimatedLookups}L</span>
      </label>`
    )
    .join('');

  let lastBundle = null;

  const render = () => {
    const domain = domainEl.value.trim() || 'example.com';
    const providers = [...providerBox.querySelectorAll('input[name="rb-provider"]:checked')].map((el) => el.value);
    const customIncludes = (customIncEl?.value || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const ipv4List = (ipv4El?.value || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const spfPolicy = spfPolicyEl?.value || '~all';
    const dmarcPolicy = dmarcPolicyEl?.value || 'quarantine';
    const rua = dmarcRuaEl?.value.trim() || `dmarc@${domain}`;
    const adkim = dmarcAdkimEl?.value || 'r';
    const aspf = dmarcAspfEl?.value || 'r';
    const selector = dkimSelectorEl?.value.trim() || 'google';
    const caaIssuer = caaIssuerEl?.value || 'letsencrypt.org';

    const spf = buildSpfRecord({ domain, providers, customIncludes, ipv4List, policy: spfPolicy });
    const dmarc = buildDmarcRecord({ domain, policy: dmarcPolicy, rua, adkim, aspf });
    const dkim = buildDkimRecord({ domain, selector, mode: 'TXT' });
    const caa = buildCaaRecords({ domain, issuers: [caaIssuer], iodefEmail: `security@${domain}` });
    const bundle = buildDnsZoneBundle({
      domain,
      providers,
      customIncludes,
      spfPolicy,
      dmarcPolicy,
      dmarcRua: rua,
      adkim,
      aspf,
      caaIssuers: [caaIssuer],
    });
    lastBundle = { spf, dmarc, dkim, caa, bundle };

    const lookupClass =
      spf.audit.estimatedTotalLookups > 10
        ? 'status-error'
        : spf.audit.estimatedTotalLookups >= 8
          ? 'status-warn'
          : 'status-pass';

    if (kpiEl) {
      kpiEl.innerHTML = `
        <div class="kpi"><div class="kpi-label">Est. SPF Lookups</div><div class="kpi-val ${lookupClass}">${spf.audit.estimatedTotalLookups} / 10</div></div>
        <div class="kpi"><div class="kpi-label">SPF Policy</div><div class="kpi-val">${escHtml(spfPolicy)}</div></div>
        <div class="kpi"><div class="kpi-label">DMARC Stage</div><div class="kpi-val">${escHtml(dmarcPolicy.toUpperCase())}</div></div>
        <div class="kpi"><div class="kpi-label">Alignment</div><div class="kpi-val">${adkim === 's' ? 'Strict' : 'Relaxed'} / ${aspf === 's' ? 'Strict' : 'Relaxed'}</div></div>
      `;
    }

    if (spfOutEl) spfOutEl.textContent = spf.value;
    if (dmarcOutEl) dmarcOutEl.textContent = dmarc.value;
    if (dkimOutEl) dkimOutEl.textContent = `${dkim.fqdn}  IN  ${dkim.type}  "${dkim.value}"`;
    if (zoneOutEl) zoneOutEl.textContent = bundle.zoneText;

    if (alertsEl) {
      const items = [];
      for (const e of spf.audit.errors) {
        items.push(`<li class="alert-item alert-error"><strong>SPF Error:</strong> ${escHtml(e)}</li>`);
      }
      for (const w of spf.audit.warnings) {
        items.push(`<li class="alert-item alert-warn"><strong>SPF Warning:</strong> ${escHtml(w)}</li>`);
      }
      for (const w of dmarc.warnings) {
        items.push(`<li class="alert-item alert-warn"><strong>DMARC Note:</strong> ${escHtml(w)}</li>`);
      }
      if (items.length === 0) {
        items.push('<li class="alert-item alert-pass"><strong>Ready to Publish:</strong> SPF, DMARC, and CAA records pass all RFC checks.</li>');
      }
      alertsEl.innerHTML = items.join('');
    }
  };

  root.querySelectorAll('input, select').forEach((el) => {
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });

  if (exportZoneBtn) {
    exportZoneBtn.addEventListener('click', () => {
      if (!lastBundle) return;
      downloadFile(`${lastBundle.bundle.domain}-dns-auth.zone`, lastBundle.bundle.zoneText);
    });
  }

  render();
}

function initMtaStsWidget(root) {
  const domainEl = root.querySelector('#sts-domain');
  const modeEl = root.querySelector('#sts-mode');
  const mxEl = root.querySelector('#sts-mx');
  const emailEl = root.querySelector('#sts-email');
  const dnsOut = root.querySelector('#sts-out-dns');
  const fileOut = root.querySelector('#sts-out-policy');
  if (!domainEl) return;

  const render = () => {
    const mxHosts = (mxEl?.value || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = buildMtaStsBundle({
      domain: domainEl.value,
      mode: modeEl?.value || 'testing',
      mxHosts: mxHosts.length ? mxHosts : ['aspmx.l.google.com'],
      tlsRptEmail: emailEl?.value || `tls-reports@${domainEl.value || 'example.com'}`,
    });
    if (dnsOut) {
      dnsOut.textContent = `${res.mtaStsRecord.bindLine}\n${res.tlsRptRecord.bindLine}`;
    }
    if (fileOut) {
      fileOut.textContent = `# Host at ${res.policyUrl}\n${res.policyFile}`;
    }
  };

  root.querySelectorAll('input, select, textarea').forEach((el) => {
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });
  render();
}

document.addEventListener('DOMContentLoaded', () => {
  wireStaticCopyButtons();
  wireDirectoryFilter();
  document.querySelectorAll('[data-tool="spf-checker"]').forEach(initSpfCheckerWidget);
  document.querySelectorAll('[data-tool="record-builder"]').forEach(initRecordBuilderWidget);
  document.querySelectorAll('[data-tool="mta-sts-builder"]').forEach(initMtaStsWidget);
});
