/**
 * Wi-Fi Guardian AI — Speed Monitor Module
 * Interactive demonstration speed gauge & sequential test runner,
 * structured for future FastAPI backend speed probes.
 */

import {
  Store,
  ApiClient,
  escapeHtml,
  formatDateTime,
  showToast,
  navigateTo,
} from './app.js';
import { openAddMeasurementModal } from './wifi-memory.js';

let isRunning = false;
let testTimerId = null;
let liveState = {
  phase: 'Ready to run demonstration speed test',
  progress: 0,
  download: 0,
  upload: 0,
  ping: 0,
  jitter: 0,
  lastCompleted: null,
};

export function renderSpeedMonitor(container) {
  const activeNet = Store.getActiveNetwork();
  const presets = Store.state.networks;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-copy">
        <span class="page-kicker">Demo Readings · Simulated Speed Engine (Ready for FastAPI Backend)</span>
        <h1 class="page-title">Speed Monitor</h1>
        <p class="page-subtitle">
          Measure download, upload, and ping latency for your current location, then save directly to Wi-Fi Memory to compare against past visits.
        </p>
      </div>
      <div class="page-actions">
        <span style="font-size: 12.5px; color: var(--text-muted);">Endpoint: <span class="tabular">${escapeHtml(ApiClient.endpoints.speedTest)}</span></span>
      </div>
    </div>

    <section class="surface">
      <div class="surface-header">
        <div>
          <h2 class="surface-title">Speed Test Bench</h2>
          <span class="surface-meta">Demonstration simulator · Select a scenario or network context</span>
        </div>
        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
          <label for="spd-target-select" style="font-size: 12.5px; color: var(--text-muted);">Test Context:</label>
          <select id="spd-target-select" class="form-select" style="width: auto; min-width: 240px; min-height: 36px;" ${isRunning ? 'disabled' : ''}>
            ${presets
              .map(
                (n) =>
                  `<option value="${escapeHtml(n.id)}" ${activeNet && n.id === activeNet.id ? 'selected' : ''}>${escapeHtml(n.ssid)} — ${escapeHtml(n.location)}</option>`
              )
              .join('')}
          </select>
        </div>
      </div>

      <div class="speed-stage">
        <!-- SVG Semicircular Arc Gauge -->
        <div class="gauge-wrap">
          <svg class="gauge-svg" viewBox="0 0 240 155" role="img" aria-label="Speed gauge">
            <defs>
              <linearGradient id="gaugeArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#3b82f6" />
                <stop offset="100%" stop-color="#22d3ee" />
              </linearGradient>
            </defs>
            <!-- Background Track Arc -->
            <path d="M 24 130 A 96 96 0 0 1 216 130" fill="none" stroke="rgba(148,163,184,0.14)" stroke-width="14" stroke-linecap="round" />
            <!-- Active Progress Arc -->
            <path id="spd-gauge-arc" d="M 24 130 A 96 96 0 0 1 216 130" fill="none" stroke="url(#gaugeArcGrad)" stroke-width="14" stroke-linecap="round" stroke-dasharray="301.6" stroke-dashoffset="${calcArcOffset(liveState.download)}" />
            <text id="spd-gauge-val" x="120" y="106" text-anchor="middle" fill="#f1f5f9" font-family="JetBrains Mono, monospace" font-size="34" font-weight="600">
              ${liveState.download > 0 ? liveState.download.toFixed(1) : '0.0'}
            </text>
            <text x="120" y="128" text-anchor="middle" fill="#8a9bb5" font-family="DM Sans, sans-serif" font-size="12">
              Mbps Download (Demo)
            </text>
          </svg>

          <div id="spd-phase-label" class="gauge-phase">${escapeHtml(liveState.phase)}</div>

          <div class="progress-track" aria-label="Test progress">
            <div id="spd-progress-bar" class="progress-fill" style="width: ${liveState.progress}%;"></div>
          </div>

          <div style="display: flex; gap: 10px; margin-top: 8px; flex-wrap: wrap; justify-content: center;">
            <button id="spd-start-btn" type="button" class="btn btn-primary" ${isRunning ? 'disabled' : ''}>
              ${isRunning ? 'Testing...' : 'Start Test'}
            </button>
            ${
              isRunning
                ? `<button id="spd-cancel-btn" type="button" class="btn btn-ghost">Cancel</button>`
                : liveState.lastCompleted
                  ? `<button id="spd-save-mem-btn" type="button" class="btn btn-secondary">Save to Wi-Fi Memory</button>`
                  : ''
            }
          </div>
        </div>

        <!-- Live Metrics Readout Grid -->
        <div style="display: flex; flex-direction: column; gap: 16px;">
          <div class="grid-2" style="gap: 14px;">
            <div class="kpi-card">
              <span class="kpi-label">Download Speed (Demo)</span>
              <div class="kpi-value-row">
                <span id="spd-val-down" class="kpi-value" style="color: var(--accent-cyan);">${liveState.download > 0 ? liveState.download.toFixed(1) : '—'}</span>
                <span class="kpi-unit">Mbps</span>
              </div>
            </div>

            <div class="kpi-card">
              <span class="kpi-label">Upload Speed (Demo)</span>
              <div class="kpi-value-row">
                <span id="spd-val-up" class="kpi-value">${liveState.upload > 0 ? liveState.upload.toFixed(1) : '—'}</span>
                <span class="kpi-unit">Mbps</span>
              </div>
            </div>

            <div class="kpi-card">
              <span class="kpi-label">Ping Latency (Demo)</span>
              <div class="kpi-value-row">
                <span id="spd-val-ping" class="kpi-value">${liveState.ping > 0 ? Math.round(liveState.ping) : '—'}</span>
                <span class="kpi-unit">ms</span>
              </div>
            </div>

            <div class="kpi-card">
              <span class="kpi-label">Jitter Variance (Demo)</span>
              <div class="kpi-value-row">
                <span id="spd-val-jitter" class="kpi-value">${liveState.jitter > 0 ? Math.round(liveState.jitter) : '—'}</span>
                <span class="kpi-unit">ms</span>
              </div>
            </div>
          </div>

          <p style="font-size: 12.5px; color: var(--text-muted); line-height: 1.5;">
            Notice: In this frontend prototype, speed readings are simulated locally to demonstrate historical comparison and alert workflows. In production, the Start Test button invokes FastAPI probe endpoints.
          </p>
        </div>
      </div>
    </section>

    <!-- Previous Speed Test Results -->
    <section class="surface">
      <div class="surface-header">
        <div>
          <h2 class="surface-title">Previous Test Results</h2>
          <span class="surface-meta">Demonstration speed log · Save any reading into Wi-Fi Memory</span>
        </div>
        <button id="spd-go-memory-btn" type="button" class="text-btn">Open Wi-Fi Memory</button>
      </div>

      ${renderSpeedHistoryTable()}
    </section>
  `;

  container.querySelector('#spd-target-select')?.addEventListener('change', (e) => {
    Store.setActiveNetwork(e.target.value);
  });

  container.querySelector('#spd-start-btn')?.addEventListener('click', () => {
    startSimulatedTest(container);
  });

  container.querySelector('#spd-cancel-btn')?.addEventListener('click', () => {
    stopSimulatedTest(container);
  });

  container.querySelector('#spd-save-mem-btn')?.addEventListener('click', () => {
    if (!liveState.lastCompleted) return;
    openAddMeasurementModal(liveState.lastCompleted);
  });

  container.querySelector('#spd-go-memory-btn')?.addEventListener('click', () => {
    navigateTo('wifi-memory');
  });

  container.querySelectorAll('[data-save-spd-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rec = Store.state.speedHistory.find((s) => s.id === btn.dataset.saveSpdId);
      if (!rec) return;
      openAddMeasurementModal({
        ssid: rec.ssid,
        location: rec.location,
        downloadMbps: rec.downloadMbps,
        uploadMbps: rec.uploadMbps,
        pingMs: rec.pingMs,
      });
    });
  });
}

function calcArcOffset(mbps) {
  const totalLen = 301.6;
  const clamped = Math.max(0, Math.min(100, mbps));
  return (totalLen * (1 - clamped / 100)).toFixed(1);
}

function renderSpeedHistoryTable() {
  const items = Store.state.speedHistory;
  if (!items.length) {
    return `<div class="empty-state"><p>No previous speed tests recorded yet. Click Start Test above.</p></div>`;
  }

  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Tested At</th>
            <th>Network</th>
            <th>Location</th>
            <th class="num">Download</th>
            <th class="num">Upload</th>
            <th class="num">Ping</th>
            <th class="num">Jitter</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${items
            .map(
              (item) => `
              <tr>
                <td class="tabular" style="font-size: 12.5px; color: var(--text-muted);">${escapeHtml(formatDateTime(item.timestamp))}</td>
                <td style="font-weight: 600; color: var(--text-primary);">${escapeHtml(item.ssid)}</td>
                <td>${escapeHtml(item.location)}</td>
                <td class="num" style="color: var(--accent-cyan); font-weight: 600;">${item.downloadMbps.toFixed(1)} Mbps</td>
                <td class="num">${item.uploadMbps.toFixed(1)} Mbps</td>
                <td class="num">${item.pingMs} ms</td>
                <td class="num">${item.jitterMs} ms</td>
                <td>
                  <button type="button" class="text-btn" data-save-spd-id="${escapeHtml(item.id)}">Log to Memory</button>
                </td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function startSimulatedTest(container) {
  if (isRunning) return;
  const activeNet = Store.getActiveNetwork();
  if (!activeNet) return;

  isRunning = true;
  liveState = {
    phase: `Connecting to ${activeNet.ssid} demo probe...`,
    progress: 5,
    download: 0,
    upload: 0,
    ping: 0,
    jitter: 0,
    lastCompleted: null,
  };
  renderSpeedMonitor(container);

  // Target realistic demo readings based on selected context (so Sambhram shows slow congestion vs ThirdWave fast)
  const isSambhram = activeNet.ssid.toLowerCase().includes('sambhram');
  const targetDown = isSambhram ? +(4.5 + Math.random() * 4.5).toFixed(1) : +(18 + Math.random() * 42).toFixed(1);
  const targetUp = isSambhram ? +(2.2 + Math.random() * 2.1).toFixed(1) : +(7 + Math.random() * 16).toFixed(1);
  const targetPing = isSambhram ? Math.round(98 + Math.random() * 34) : Math.round(18 + Math.random() * 36);
  const targetJitter = isSambhram ? Math.round(18 + Math.random() * 12) : Math.round(3 + Math.random() * 8);

  let step = 0;
  const totalSteps = 26;

  testTimerId = setInterval(() => {
    step += 1;
    const pct = Math.min(100, Math.round((step / totalSteps) * 100));

    if (step <= 6) {
      liveState.phase = 'Measuring ping latency (demo)...';
      liveState.ping = Math.round(targetPing * (0.85 + Math.random() * 0.3));
      liveState.jitter = Math.round(targetJitter * (0.8 + Math.random() * 0.4));
    } else if (step <= 17) {
      const t = (step - 6) / 11;
      liveState.phase = 'Testing download throughput (demo)...';
      liveState.download = +(targetDown * (0.55 + 0.45 * t) + (Math.random() - 0.5) * 1.4).toFixed(1);
      if (liveState.download < 1) liveState.download = 1.2;
    } else {
      const t = (step - 17) / 9;
      liveState.phase = 'Testing upload throughput (demo)...';
      liveState.download = targetDown;
      liveState.upload = +(targetUp * (0.55 + 0.45 * t) + (Math.random() - 0.5) * 0.8).toFixed(1);
      if (liveState.upload < 0.8) liveState.upload = 1.0;
    }

    liveState.progress = pct;
    updateLiveDom(container);

    if (step >= totalSteps) {
      clearInterval(testTimerId);
      testTimerId = null;
      isRunning = false;
      liveState = {
        phase: 'Demo test complete',
        progress: 100,
        download: targetDown,
        upload: targetUp,
        ping: targetPing,
        jitter: targetJitter,
        lastCompleted: {
          networkId: activeNet.id,
          ssid: activeNet.ssid,
          location: activeNet.location,
          downloadMbps: targetDown,
          uploadMbps: targetUp,
          pingMs: targetPing,
        },
      };

      Store.state.speedHistory.unshift({
        id: `spd-${Date.now()}`,
        timestamp: new Date().toISOString(),
        ssid: activeNet.ssid,
        location: activeNet.location,
        downloadMbps: targetDown,
        uploadMbps: targetUp,
        pingMs: targetPing,
        jitterMs: targetJitter,
        savedToMemory: false,
      });
      Store.save();

      renderSpeedMonitor(container);
      showToast(`Demo speed test finished: ${targetDown} Mbps down / ${targetPing} ms ping.`);
    }
  }, 130);
}

function stopSimulatedTest(container) {
  if (testTimerId) {
    clearInterval(testTimerId);
    testTimerId = null;
  }
  isRunning = false;
  liveState.phase = 'Test cancelled';
  liveState.progress = 0;
  renderSpeedMonitor(container);
}

function updateLiveDom(container) {
  const arc = container.querySelector('#spd-gauge-arc');
  const gaugeVal = container.querySelector('#spd-gauge-val');
  const phaseEl = container.querySelector('#spd-phase-label');
  const barEl = container.querySelector('#spd-progress-bar');
  const downEl = container.querySelector('#spd-val-down');
  const upEl = container.querySelector('#spd-val-up');
  const pingEl = container.querySelector('#spd-val-ping');
  const jitterEl = container.querySelector('#spd-val-jitter');

  if (arc) arc.setAttribute('stroke-dashoffset', calcArcOffset(liveState.download));
  if (gaugeVal) gaugeVal.textContent = liveState.download > 0 ? liveState.download.toFixed(1) : '0.0';
  if (phaseEl) phaseEl.textContent = liveState.phase;
  if (barEl) barEl.style.width = `${liveState.progress}%`;
  if (downEl) downEl.textContent = liveState.download > 0 ? liveState.download.toFixed(1) : '—';
  if (upEl) upEl.textContent = liveState.upload > 0 ? liveState.upload.toFixed(1) : '—';
  if (pingEl) pingEl.textContent = liveState.ping > 0 ? String(Math.round(liveState.ping)) : '—';
  if (jitterEl) jitterEl.textContent = liveState.jitter > 0 ? String(Math.round(liveState.jitter)) : '—';
}
