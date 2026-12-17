/* C080 — Industrial CAN Bus / EV BMS / Modbus RTU Log Offline Anomaly & Waveform Diagnostics
 * Zero external dependencies. Runs identically in browser (window.CanBmsEngine) and Node.
 * Implements: Modbus RTU CRC-16 (0xA001), Linux candump & Vector .ASC parser with gap/jitter checks,
 * BMS cell-imbalance/over-voltage/thermal-spike analyzer, and pure-SVG multi-trace waveform renderer.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CanBmsEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function computeModbusCRC16(bytes) {
    let crc = 0xFFFF;
    for (let i = 0; i < bytes.length; i++) {
      crc ^= (bytes[i] & 0xFF);
      for (let b = 0; b < 8; b++) {
        if (crc & 0x0001) crc = (crc >>> 1) ^ 0xA001;
        else crc >>>= 1;
      }
    }
    return crc & 0xFFFF;
  }

  function verifyModbusFrame(hexStr) {
    const clean = String(hexStr || '').replace(/[^0-9a-fA-F]/g, '').toUpperCase();
    if (clean.length < 8 || clean.length % 2 !== 0) {
      return { ok: false, code: 'FRAME_LENGTH', message: 'Modbus RTU frame must be at least 4 bytes (even hex length).' };
    }
    const bytes = [];
    for (let i = 0; i < clean.length; i += 2) bytes.push(parseInt(clean.slice(i, i + 2), 16));
    const payload = bytes.slice(0, -2);
    const actualLo = bytes[bytes.length - 2];
    const actualHi = bytes[bytes.length - 1];
    const calc = computeModbusCRC16(payload);
    const expLo = calc & 0xFF;
    const expHi = (calc >>> 8) & 0xFF;
    const expectedHex = expLo.toString(16).padStart(2, '0').toUpperCase() + expHi.toString(16).padStart(2, '0').toUpperCase();
    const actualHex = actualLo.toString(16).padStart(2, '0').toUpperCase() + actualHi.toString(16).padStart(2, '0').toUpperCase();
    if (actualLo !== expLo || actualHi !== expHi) {
      return {
        ok: false,
        code: 'CRC16_MISMATCH',
        slave_addr: bytes[0],
        func_code: bytes[1],
        actual_crc: actualHex,
        expected_crc: expectedHex,
        message: `Modbus CRC-16 mismatch: got ${actualHex}, expected ${expectedHex}`
      };
    }
    return {
      ok: true,
      slave_addr: bytes[0],
      func_code: bytes[1],
      byte_count: bytes.length,
      crc: actualHex
    };
  }

  function parseCanLog(text) {
    const lines = String(text || '').split(/\r?\n/);
    const frames = [];
    const errors = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('//') || line.startsWith('date ') || line.startsWith('base ')) continue;

      // Linux candump: (1700000000.012345) can0 18FF50E5#0102030405060708
      const cd = line.match(/^\(([\d.]+)\)\s+(\S+)\s+([0-9A-Fa-f]{3,8})#([0-9A-Fa-f]*)/);
      if (cd) {
        const ts = parseFloat(cd[1]);
        const id = cd[3].toUpperCase();
        const dataHex = cd[4].toUpperCase();
        if (id.length === 8 && (parseInt(id[0], 16) & 0x2)) {
          errors.push({ line: i + 1, ts, id, code: 'CAN_ERROR_FRAME', message: `CAN error frame flag on ID 0x${id}` });
        }
        frames.push({ line: i + 1, ts, channel: cd[2], id, dlc: Math.floor(dataHex.length / 2), data: dataHex });
        continue;
      }

      // Vector .ASC: 0.012500 1 123 Rx d 8 01 02 03 04 05 06 07 08
      const asc = line.match(/^([\d.]+)\s+(\d+)\s+([0-9A-Fa-fxX]+)\s+(Rx|Tx)\s+d\s+(\d+)\s*(.*)$/i);
      if (asc) {
        const ts = parseFloat(asc[1]);
        const id = asc[3].replace(/x$/i, '').toUpperCase();
        const dlc = parseInt(asc[5], 10);
        const dataHex = asc[6].replace(/\s+/g, '').toUpperCase();
        frames.push({ line: i + 1, ts, channel: `ch${asc[2]}`, id, dlc, data: dataHex });
        continue;
      }

      if (/ErrorFrame/i.test(line)) {
        errors.push({ line: i + 1, ts: 0, id: 'ERR', code: 'CAN_ERROR_FRAME', message: `Vector ErrorFrame detected: ${line.slice(0, 80)}` });
      }
    }

    // Group by CAN ID to compute period, frequency, and dropout gaps
    const byId = new Map();
    for (const f of frames) {
      if (!byId.has(f.id)) byId.set(f.id, []);
      byId.get(f.id).push(f);
    }

    const idStats = [];
    const dropouts = [];
    for (const [id, list] of byId.entries()) {
      const diffs = [];
      for (let i = 1; i < list.length; i++) {
        const dtMs = (list[i].ts - list[i - 1].ts) * 1000;
        if (dtMs >= 0) diffs.push({ dtMs, line: list[i].line, ts: list[i].ts });
      }
      const sortedDt = diffs.map(d => d.dtMs).sort((a, b) => a - b);
      const medianMs = sortedDt.length ? sortedDt[Math.floor(sortedDt.length / 2)] : 0;
      const maxMs = sortedDt.length ? sortedDt[sortedDt.length - 1] : 0;
      for (const d of diffs) {
        if (medianMs > 0 && d.dtMs > Math.max(medianMs * 3, 50)) {
          dropouts.push({
            id, line: d.line, ts: d.ts, gap_ms: Math.round(d.dtMs * 10) / 10,
            median_ms: Math.round(medianMs * 10) / 10
          });
        }
      }
      idStats.push({
        id,
        count: list.length,
        dlc: list[0].dlc,
        median_period_ms: Math.round(medianMs * 10) / 10,
        max_gap_ms: Math.round(maxMs * 10) / 10
      });
    }
    idStats.sort((a, b) => b.count - a.count);

    return {
      total_frames: frames.length,
      unique_ids: idStats.length,
      error_frames: errors.length,
      dropout_count: dropouts.length,
      idStats,
      dropouts,
      errors
    };
  }

  function analyzeBmsCsv(csvText, thresholds) {
    const cfg = Object.assign({
      maxDeltaMv: 50,
      maxCellV: 4.20,
      minCellV: 2.80,
      maxTempC: 55,
      maxTempJumpC: 3.0,
      maxCurrentA: 150
    }, thresholds || {});

    const lines = String(csvText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      return { ok: false, error: 'Provide BMS CSV with header row and at least 1 telemetry row.', rows: [], anomalies: [], summary: null };
    }
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const idx = nameList => {
      for (const n of nameList) {
        const k = headers.indexOf(n);
        if (k !== -1) return k;
      }
      return -1;
    };
    const iTs = idx(['timestamp', 'time', 't', 'ts']);
    const iMin = idx(['cell_v_min', 'vmin', 'min_v']);
    const iMax = idx(['cell_v_max', 'vmax', 'max_v']);
    const iPack = idx(['pack_v', 'pack_voltage', 'vpack']);
    const iCurr = idx(['current_a', 'current', 'amps']);
    const iTemp = idx(['temp_c', 'temp', 'temperature']);
    const iSoc = idx(['soc', 'soc_pct']);

    if (iMin === -1 || iMax === -1) {
      return { ok: false, error: 'CSV must include cell_v_min and cell_v_max columns.', rows: [], anomalies: [], summary: null };
    }

    const rows = [];
    const anomalies = [];
    let prevTemp = null;
    let peakDeltaMv = 0;
    let peakTempC = -Infinity;

    for (let r = 1; r < lines.length; r++) {
      const cols = lines[r].split(',').map(c => c.trim());
      const ts = iTs !== -1 ? cols[iTs] : String(r);
      const vmin = parseFloat(cols[iMin]);
      const vmax = parseFloat(cols[iMax]);
      const packV = iPack !== -1 ? parseFloat(cols[iPack]) : NaN;
      const curr = iCurr !== -1 ? parseFloat(cols[iCurr]) : NaN;
      const temp = iTemp !== -1 ? parseFloat(cols[iTemp]) : NaN;
      const soc = iSoc !== -1 ? parseFloat(cols[iSoc]) : NaN;
      if (!Number.isFinite(vmin) || !Number.isFinite(vmax)) continue;

      const deltaMv = Math.round((vmax - vmin) * 10000) / 10;
      if (deltaMv > peakDeltaMv) peakDeltaMv = deltaMv;
      if (Number.isFinite(temp) && temp > peakTempC) peakTempC = temp;

      const rec = { row: r, ts, cell_v_min: vmin, cell_v_max: vmax, delta_mv: deltaMv, pack_v: packV, current_a: curr, temp_c: temp, soc };
      rows.push(rec);

      if (deltaMv > cfg.maxDeltaMv) {
        anomalies.push({ row: r, ts, severity: 'HIGH', code: 'CELL_IMBALANCE', value: `${deltaMv} mV`, message: `Cell delta ${deltaMv} mV exceeds ${cfg.maxDeltaMv} mV limit` });
      }
      if (vmax > cfg.maxCellV) {
        anomalies.push({ row: r, ts, severity: 'CRITICAL', code: 'CELL_OVERVOLTAGE', value: `${vmax.toFixed(3)} V`, message: `Max cell ${vmax.toFixed(3)} V exceeds ${cfg.maxCellV} V cutoff` });
      }
      if (vmin < cfg.minCellV) {
        anomalies.push({ row: r, ts, severity: 'CRITICAL', code: 'CELL_UNDERVOLTAGE', value: `${vmin.toFixed(3)} V`, message: `Min cell ${vmin.toFixed(3)} V below ${cfg.minCellV} V cutoff` });
      }
      if (Number.isFinite(temp) && temp > cfg.maxTempC) {
        anomalies.push({ row: r, ts, severity: 'CRITICAL', code: 'OVER_TEMP', value: `${temp.toFixed(1)} C`, message: `Pack temp ${temp.toFixed(1)} C exceeds ${cfg.maxTempC} C threshold` });
      }
      if (Number.isFinite(temp) && prevTemp !== null && (temp - prevTemp) > cfg.maxTempJumpC) {
        anomalies.push({ row: r, ts, severity: 'HIGH', code: 'THERMAL_SPIKE', value: `+${(temp - prevTemp).toFixed(1)} C`, message: `Sudden thermal jump +${(temp - prevTemp).toFixed(1)} C between consecutive samples` });
      }
      if (Number.isFinite(curr) && Math.abs(curr) > cfg.maxCurrentA) {
        anomalies.push({ row: r, ts, severity: 'HIGH', code: 'OVER_CURRENT', value: `${curr.toFixed(1)} A`, message: `Pack current ${curr.toFixed(1)} A exceeds +/-${cfg.maxCurrentA} A limit` });
      }
      if (Number.isFinite(temp)) prevTemp = temp;
    }

    return {
      ok: true,
      rows,
      anomalies,
      summary: {
        samples: rows.length,
        anomaly_count: anomalies.length,
        critical_count: anomalies.filter(a => a.severity === 'CRITICAL').length,
        peak_delta_mv: peakDeltaMv,
        peak_temp_c: Number.isFinite(peakTempC) ? peakTempC : null
      }
    };
  }

  function renderWaveformSVG(rows) {
    const W = 760, H = 220, padL = 48, padR = 48, padT = 18, padB = 28;
    if (!rows || rows.length < 2) return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 220"></svg>';
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const vMin = Math.min(...rows.map(r => r.cell_v_min)) - 0.05;
    const vMax = Math.max(...rows.map(r => r.cell_v_max)) + 0.05;
    const temps = rows.map(r => r.temp_c).filter(Number.isFinite);
    const tMin = temps.length ? Math.min(...temps) - 2 : 0;
    const tMax = temps.length ? Math.max(...temps) + 2 : 60;

    const xAt = i => padL + (i / (rows.length - 1)) * plotW;
    const yV = v => padT + plotH - ((v - vMin) / Math.max(vMax - vMin, 0.01)) * plotH;
    const yT = t => padT + plotH - ((t - tMin) / Math.max(tMax - tMin, 1)) * plotH;

    const poly = pts => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const pVmax = poly(rows.map((r, i) => [xAt(i), yV(r.cell_v_max)]));
    const pVmin = poly(rows.map((r, i) => [xAt(i), yV(r.cell_v_min)]));
    const pTemp = temps.length === rows.length ? poly(rows.map((r, i) => [xAt(i), yT(r.temp_c)])) : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="BMS Cell Voltage and Temperature Waveform">
      <rect width="${W}" height="${H}" fill="#FFFFFF"/>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="#D5DBD7"/>
      <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#D5DBD7"/>
      <polyline fill="none" stroke="#1F6B4F" stroke-width="2" points="${pVmax}"/>
      <polyline fill="none" stroke="#4D8B74" stroke-width="2" stroke-dasharray="4 3" points="${pVmin}"/>
      ${pTemp ? `<polyline fill="none" stroke="#B45309" stroke-width="2" points="${pTemp}"/>` : ''}
      <text x="${padL + 6}" y="${padT + 12}" font-family="monospace" font-size="11" fill="#1F6B4F">Vmax (${vMax.toFixed(2)}V top)</text>
      <text x="${padL + 150}" y="${padT + 12}" font-family="monospace" font-size="11" fill="#4D8B74">Vmin (${vMin.toFixed(2)}V base)</text>
      <text x="${W - padR - 140}" y="${padT + 12}" font-family="monospace" font-size="11" fill="#B45309">Temp (${tMin.toFixed(0)}-${tMax.toFixed(0)}C)</text>
    </svg>`;
  }

  return {
    computeModbusCRC16,
    verifyModbusFrame,
    parseCanLog,
    analyzeBmsCsv,
    renderWaveformSVG
  };
}));
