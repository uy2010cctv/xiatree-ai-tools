/**
 * AI Hardware Bench Calc — Interactive Client-Side UI Controller (Zero-CDN ESM)
 */
import {
  HARDWARE_PROFILES,
  MODEL_PRESETS,
  QUANT_PRESETS,
  KV_QUANT_PRESETS,
  estimateHardwareRun,
  rankHardwareForWorkload,
  buildQuantizationMatrix,
} from './engine.mjs';

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function badgeForFit(fitStatus, offloadPct) {
  if (fitStatus === 'fits_vram') {
    return '<span class="badge badge-ok">FITS 100% VRAM</span>';
  }
  if (fitStatus === 'partial_offload') {
    return `<span class="badge badge-warn">PARTIAL (${offloadPct}% GPU)</span>`;
  }
  return '<span class="badge badge-oom">OOM / TOO LARGE</span>';
}

function fmtCtx(tokens) {
  if (!tokens || tokens <= 0) return '0';
  if (tokens >= 1024) return `${Math.round(tokens / 1024)}K`;
  return String(tokens);
}

function mountVramEstimator(root) {
  const defaultHw = root.dataset.defaultHardware || 'rtx-5090-32gb';
  const defaultModel = root.dataset.defaultModel || 'qwen-2.5-32b';
  const defaultQuant = root.dataset.defaultQuant || 'Q4_K_M';
  const defaultCtx = Number(root.dataset.defaultContext || 8192);
  const mode = root.dataset.mode || 'full'; // 'full' | 'guide'

  root.innerHTML = `
    <div class="preset-row" aria-label="Quick workload presets">
      <button type="button" class="preset-btn" data-preset="rtx5090-32b">RTX 5090 + Qwen 32B Q4</button>
      <button type="button" class="preset-btn" data-preset="dual4090-70b">2x RTX 4090 + Llama 70B Q4</button>
      <button type="button" class="preset-btn" data-preset="m4ultra-671b">M4 Ultra 512GB + DeepSeek-R1 671B</button>
      <button type="button" class="preset-btn" data-preset="h100-70b-fp8">H100 80GB + Llama 70B FP8</button>
      <button type="button" class="preset-btn" data-preset="l40s-32b-exl2">L40S 48GB + 32B EXL2 6bpw</button>
    </div>

    <div class="calc-grid">
      <div class="field">
        <label for="calc-hw">GPU / Apple Silicon Hardware</label>
        <select id="calc-hw">
          ${HARDWARE_PROFILES.map(
            (h) =>
              `<option value="${esc(h.id)}"${h.id === defaultHw ? ' selected' : ''}>${esc(h.name)} (${h.vramGb}GB · ${h.bandwidthGbs} GB/s)</option>`
          ).join('')}
        </select>
      </div>

      <div class="field">
        <label for="calc-model">LLM Model Preset</label>
        <select id="calc-model">
          ${MODEL_PRESETS.map(
            (m) =>
              `<option value="${esc(m.id)}"${m.id === defaultModel ? ' selected' : ''}>${esc(m.name)}</option>`
          ).join('')}
        </select>
      </div>

      <div class="field">
        <label for="calc-quant">Quantization Format (GGUF / EXL2 / FP8)</label>
        <select id="calc-quant">
          ${QUANT_PRESETS.map(
            (q) =>
              `<option value="${esc(q.id)}"${q.id === defaultQuant ? ' selected' : ''}>${esc(q.label)} (${q.bpw} bpw)</option>`
          ).join('')}
        </select>
      </div>

      <div class="field">
        <label for="calc-ctx">Context Length (Tokens)</label>
        <select id="calc-ctx">
          ${[4096, 8192, 16384, 32768, 65536, 131072].map(
            (c) => `<option value="${c}"${c === defaultCtx ? ' selected' : ''}>${c.toLocaleString()} tokens (${Math.round(c / 1024)}K)</option>`
          ).join('')}
        </select>
      </div>

      <div class="field">
        <label for="calc-kv">KV Cache Precision</label>
        <select id="calc-kv">
          ${Object.values(KV_QUANT_PRESETS)
            .map((kv) => `<option value="${esc(kv.id)}">${esc(kv.label)}</option>`)
            .join('')}
        </select>
      </div>

      <div class="field">
        <label for="calc-batch">Concurrent Streams (Batch Size)</label>
        <input id="calc-batch" type="number" min="1" max="32" value="1" />
      </div>
    </div>

    <div class="calc-output" aria-live="polite"></div>
  `;

  const hwSel = root.querySelector('#calc-hw');
  const modelSel = root.querySelector('#calc-model');
  const quantSel = root.querySelector('#calc-quant');
  const ctxSel = root.querySelector('#calc-ctx');
  const kvSel = root.querySelector('#calc-kv');
  const batchInp = root.querySelector('#calc-batch');
  const outEl = root.querySelector('.calc-output');

  const PRESETS = {
    'rtx5090-32b': { hw: 'rtx-5090-32gb', model: 'qwen-2.5-32b', quant: 'Q4_K_M', ctx: 16384, kv: 'Q8_0', batch: 1 },
    'dual4090-70b': { hw: 'dual-rtx-4090-48gb', model: 'llama-3.3-70b', quant: 'Q4_K_M', ctx: 8192, kv: 'Q8_0', batch: 1 },
    'm4ultra-671b': { hw: 'mac-studio-m4-ultra-512gb', model: 'deepseek-r1-671b-moe', quant: 'Q4_K_M', ctx: 16384, kv: 'FP16', batch: 1 },
    'h100-70b-fp8': { hw: 'nvidia-h100-80gb-sxm', model: 'llama-3.3-70b', quant: 'FP8', ctx: 16384, kv: 'FP16', batch: 4 },
    'l40s-32b-exl2': { hw: 'nvidia-l40s-48gb', model: 'qwen-2.5-32b', quant: 'EXL2_6.0bpw', ctx: 16384, kv: 'Q8_0', batch: 1 },
  };

  function render() {
    const params = {
      hardwareId: hwSel.value,
      modelId: modelSel.value,
      quantId: quantSel.value,
      contextLength: Number(ctxSel.value) || 8192,
      kvQuantId: kvSel.value,
      batchSize: Math.max(1, Math.min(32, Number(batchInp.value) || 1)),
    };

    const run = estimateHardwareRun(params);
    const totalBudget = Math.max(run.usableVramGb, run.vram.totalVramGb, 1);
    const wPct = Math.min(100, (run.vram.weightsGb / totalBudget) * 100);
    const kvPct = Math.min(100 - wPct, (run.vram.kvCacheGb / totalBudget) * 100);
    const ovhPct = Math.min(100 - wPct - kvPct, (run.vram.runtimeOverheadGb / totalBudget) * 100);

    const warningsHtml = run.warnings.length
      ? run.warnings.map((w) => `<div class="warning-box">${esc(w)}</div>`).join('')
      : '';

    let tableHtml = '';
    if (mode === 'full') {
      const ranked = rankHardwareForWorkload(params);
      tableHtml = `
        <h3>All 16 GPUs &amp; Apple Silicon Ranked for ${esc(run.vram.modelName)} (${esc(run.vram.quantLabel)})</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Hardware</th>
                <th>Memory</th>
                <th class="num">BW (GB/s)</th>
                <th>Fit Status</th>
                <th class="num">Decode (tok/s)</th>
                <th class="num">Prefill (tok/s)</th>
                <th class="num">Max Ctx</th>
              </tr>
            </thead>
            <tbody>
              ${ranked
                .map(
                  (r) => `
                <tr>
                  <td><a href="${esc(r.hardware.guideSlug)}">${esc(r.hardware.shortName)}</a></td>
                  <td>${r.hardware.vramGb} GB</td>
                  <td class="num">${r.hardware.bandwidthGbs.toLocaleString()}</td>
                  <td>${badgeForFit(r.fitStatus, r.gpuOffloadPct)}</td>
                  <td class="num"><strong>${r.perUserTokPerSec > 0 ? r.perUserTokPerSec.toFixed(1) : '—'}</strong></td>
                  <td class="num">${r.prefillTokPerSec > 0 ? r.prefillTokPerSec.toLocaleString() : '—'}</td>
                  <td class="num">${fmtCtx(r.maxContextTokens)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      const qMatrix = buildQuantizationMatrix(params);
      tableHtml = `
        <h3>Quantization Fit Matrix on ${esc(run.hardware.shortName)} (${esc(run.vram.modelName)})</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Quant</th>
                <th class="num">BPW</th>
                <th class="num">Total VRAM</th>
                <th>Fit Status</th>
                <th class="num">Decode (tok/s)</th>
                <th>Quality Tier</th>
              </tr>
            </thead>
            <tbody>
              ${qMatrix
                .map(
                  (row) => `
                <tr>
                  <td><strong>${esc(row.quant.label)}</strong></td>
                  <td class="num">${row.quant.bpw.toFixed(2)}</td>
                  <td class="num">${row.vram.totalVramGb.toFixed(1)} GB</td>
                  <td>${badgeForFit(row.fitStatus, row.gpuOffloadPct)}</td>
                  <td class="num"><strong>${row.perUserTokPerSec > 0 ? row.perUserTokPerSec.toFixed(1) : '—'}</strong></td>
                  <td>${esc(row.quant.qualityTier)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    outEl.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-title">Memory Fit</div>
          <div class="kpi-val">${badgeForFit(run.fitStatus, run.gpuOffloadPct)}</div>
          <div class="kpi-sub">${run.vram.totalVramGb.toFixed(1)} / ${run.usableVramGb.toFixed(1)} GB usable</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-title">Decode Speed (Per User)</div>
          <div class="kpi-val">${run.perUserTokPerSec > 0 ? `${run.perUserTokPerSec.toFixed(1)} tok/s` : 'OOM'}</div>
          <div class="kpi-sub">Total batch: ${run.totalGenTokPerSec.toFixed(1)} tok/s</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-title">Prompt Prefill</div>
          <div class="kpi-val">${run.prefillTokPerSec > 0 ? `${run.prefillTokPerSec.toLocaleString()} tok/s` : '—'}</div>
          <div class="kpi-sub">${run.hardware.fp16Tflops} FP16 TFLOPS</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-title">Max Context @ Quant</div>
          <div class="kpi-val">${fmtCtx(run.maxContextTokens)}</div>
          <div class="kpi-sub">Headroom: ${run.headroomGb >= 0 ? `+${run.headroomGb.toFixed(1)}` : run.headroomGb.toFixed(1)} GB</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-title">Recommended Engine</div>
          <div class="kpi-val" style="font-size:0.98rem;">${esc(run.recommendedEngine)}</div>
          <div class="kpi-sub">~${run.activeWatts}W · $${run.electricityCostPer1MTokensUsd.toFixed(4)}/1M tok</div>
        </div>
      </div>

      <div class="vram-bar-wrap">
        <div class="vram-bar-header">
          <span>VRAM Allocation Breakdown</span>
          <span>${run.vram.totalVramGb.toFixed(2)} GB required vs ${run.usableVramGb.toFixed(1)} GB usable (${run.hardware.vramGb} GB total)</span>
        </div>
        <div class="vram-bar" role="img" aria-label="VRAM utilization bar">
          <div class="vram-seg-weights" style="width:${wPct.toFixed(1)}%"></div>
          <div class="vram-seg-kv" style="width:${kvPct.toFixed(1)}%"></div>
          <div class="vram-seg-ovh" style="width:${ovhPct.toFixed(1)}%"></div>
        </div>
        <div class="legend-row">
          <span><span class="dot" style="background:var(--accent)"></span>Weights: ${run.vram.weightsGb.toFixed(2)} GB</span>
          <span><span class="dot" style="background:var(--purple)"></span>KV Cache (${run.vram.kvQuantId}): ${run.vram.kvCacheGb.toFixed(2)} GB</span>
          <span><span class="dot" style="background:var(--amber)"></span>Runtime Overhead: ${run.vram.runtimeOverheadGb.toFixed(2)} GB</span>
        </div>
      </div>

      ${warningsHtml}
      ${tableHtml}
    `;
  }

  root.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      hwSel.value = p.hw;
      modelSel.value = p.model;
      quantSel.value = p.quant;
      ctxSel.value = String(p.ctx);
      kvSel.value = p.kv;
      batchInp.value = String(p.batch);
      render();
    });
  });

  [hwSel, modelSel, quantSel, ctxSel, kvSel, batchInp].forEach((el) => {
    el.addEventListener('change', render);
    el.addEventListener('input', render);
  });

  render();
}

function mountQuantMatrix(root) {
  root.innerHTML = `
    <div class="calc-grid">
      <div class="field">
        <label for="qm-hw">Target Hardware</label>
        <select id="qm-hw">
          ${HARDWARE_PROFILES.map((h) => `<option value="${esc(h.id)}">${esc(h.name)} (${h.vramGb}GB)</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="qm-model">Model Preset</label>
        <select id="qm-model">
          ${MODEL_PRESETS.map(
            (m) => `<option value="${esc(m.id)}"${m.id === 'llama-3.3-70b' ? ' selected' : ''}>${esc(m.name)}</option>`
          ).join('')}
        </select>
      </div>
      <div class="field">
        <label for="qm-ctx">Context Window</label>
        <select id="qm-ctx">
          ${[4096, 8192, 16384, 32768, 65536].map(
            (c) => `<option value="${c}"${c === 8192 ? ' selected' : ''}>${c.toLocaleString()} tokens</option>`
          ).join('')}
        </select>
      </div>
      <div class="field">
        <label for="qm-kv">KV Cache Precision</label>
        <select id="qm-kv">
          ${Object.values(KV_QUANT_PRESETS)
            .map((kv) => `<option value="${esc(kv.id)}">${esc(kv.label)}</option>`)
            .join('')}
        </select>
      </div>
    </div>
    <div class="qm-output" aria-live="polite"></div>
  `;

  const hwSel = root.querySelector('#qm-hw');
  const modelSel = root.querySelector('#qm-model');
  const ctxSel = root.querySelector('#qm-ctx');
  const kvSel = root.querySelector('#qm-kv');
  const outEl = root.querySelector('.qm-output');

  function render() {
    const rows = buildQuantizationMatrix({
      hardwareId: hwSel.value,
      modelId: modelSel.value,
      contextLength: Number(ctxSel.value) || 8192,
      kvQuantId: kvSel.value,
    });

    outEl.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Quantization</th>
              <th>Format</th>
              <th class="num">BPW</th>
              <th class="num">Weights</th>
              <th class="num">KV + Ovh</th>
              <th class="num">Total VRAM</th>
              <th>Fit Status</th>
              <th class="num">Decode (tok/s)</th>
              <th class="num">PPL Delta</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `
              <tr>
                <td><strong>${esc(r.quant.label)}</strong></td>
                <td><span class="badge badge-info">${esc(r.quant.format)}</span></td>
                <td class="num">${r.quant.bpw.toFixed(2)}</td>
                <td class="num">${r.vram.weightsGb.toFixed(1)} GB</td>
                <td class="num">${(r.vram.kvCacheGb + r.vram.runtimeOverheadGb).toFixed(1)} GB</td>
                <td class="num"><strong>${r.vram.totalVramGb.toFixed(1)} GB</strong></td>
                <td>${badgeForFit(r.fitStatus, r.gpuOffloadPct)}</td>
                <td class="num"><strong>${r.perUserTokPerSec > 0 ? r.perUserTokPerSec.toFixed(1) : '—'}</strong></td>
                <td class="num">+${r.quant.pplDelta.toFixed(4)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  [hwSel, modelSel, ctxSel, kvSel].forEach((el) => el.addEventListener('change', render));
  render();
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-widget="vram-estimator"]').forEach(mountVramEstimator);
  document.querySelectorAll('[data-widget="quant-matrix"]').forEach(mountQuantMatrix);
});
