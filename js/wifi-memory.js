/**
 * Wi-Fi Guardian AI — Signature Feature: Location-Based Wi-Fi Memory
 * Remembers visited networks by (SSID, Location), compares previous vs. current speeds,
 * plots historical trends, and surfaces intelligent speed-drop alerts.
 */

import {
  Store,
  escapeHtml,
  formatDateTime,
  formatShortDate,
  computeNetworkStats,
  renderStatusLabel,
  safetyTone,
  openModal,
  closeModal,
  showToast,
  navigateTo,
  refreshCurrentView,
} from './app.js';

let memoryFilter = 'all'; // 'all' | 'alerts' | 'stable' | 'high-risk'
let memoryQuery = '';
let showFullHistoryTable = true;

export function renderWifiMemory(container, options = {}) {
  if (options.networkId) {
    Store.setActiveNetwork(options.networkId);
  }

  const allNetworks = Store.state.networks;
  const filtered = allNetworks.filter((net) => {
    const stats = computeNetworkStats(net);
    const q = memoryQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      net.ssid.toLowerCase().includes(q) ||
      net.location.toLowerCase().includes(q) ||
      net.category.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (memoryFilter === 'alerts') return stats.statusTone === 'danger' || stats.statusTone === 'warn';
    if (memoryFilter === 'stable') return stats.statusTone === 'safe';
    if (memoryFilter === 'high-risk') return stats.latest?.safetyLevel === 'High Risk';
    return true;
  });

  const selected =
    filtered.find((n) => n.id === Store.state.activeNetworkId) || filtered[0] || null;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-copy">
        <span class="page-kicker">Signature Capability · Location-Based Historical Comparison</span>
        <h1 class="page-title">Wi-Fi Memory</h1>
        <p class="page-subtitle">
          Compare current measurements against your previous visits at the exact same location to detect sudden bandwidth drops and unverified network changes.
        </p>
      </div>
      <div class="page-actions">
        <button id="mem-add-new-btn" type="button" class="btn btn-primary">Add New Measurement</button>
      </div>
    </div>

    <!-- Filter & Search Bar -->
    <section class="surface" style="padding: 14px 18px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap;">
      <div style="display: flex; align-items: center; gap: 12px; flex: 1; min-width: 240px;">
        <input
          id="mem-search-input"
          type="search"
          class="form-input"
          style="max-width: 340px; min-height: 36px;"
          placeholder="Filter by network or Bengaluru location..."
          value="${escapeHtml(memoryQuery)}"
          aria-label="Filter saved Wi-Fi memory records"
        />
      </div>

      <div class="segmented-control" role="tablist" aria-label="Filter network memory">
        <button type="button" class="segment-btn ${memoryFilter === 'all' ? 'active' : ''}" data-mem-filter="all">All (${allNetworks.length})</button>
        <button type="button" class="segment-btn ${memoryFilter === 'alerts' ? 'active' : ''}" data-mem-filter="alerts">Alerts Triggered</button>
        <button type="button" class="segment-btn ${memoryFilter === 'stable' ? 'active' : ''}" data-mem-filter="stable">Stable</button>
        <button type="button" class="segment-btn ${memoryFilter === 'high-risk' ? 'active' : ''}" data-mem-filter="high-risk">High Risk</button>
      </div>
    </section>

    <div class="grid-memory-split">
      <!-- Left Column: Saved Network Locations -->
      <section class="surface" style="padding: 0; overflow: hidden;">
        <div style="padding: 16px 18px; border-bottom: 1px solid var(--border-hairline); display: flex; justify-content: space-between; align-items: center;">
          <h2 class="surface-title">Saved Locations</h2>
          <span class="surface-meta tabular">${filtered.length} shown</span>
        </div>

        ${
          filtered.length
            ? `<div class="memory-list">
                ${filtered
                  .map((net) => {
                    const st = computeNetworkStats(net);
                    const isSelected = selected && net.id === selected.id;
                    const downText = st.latest ? `${st.latest.downloadMbps.toFixed(1)} Mbps` : '—';
                    const changeBadge =
                      st.changePct !== null
                        ? `${st.changePct >= 0 ? '+' : ''}${st.changePct.toFixed(1)}%`
                        : 'Baseline';

                    return `
                      <button type="button" class="memory-list-item ${isSelected ? 'active' : ''}" data-select-net="${escapeHtml(net.id)}">
                        <div class="memory-item-top">
                          <span class="memory-item-ssid">${escapeHtml(net.ssid)}</span>
                          ${renderStatusLabel(st.status, st.statusTone)}
                        </div>
                        <div class="memory-item-meta">
                          <span>${escapeHtml(net.location)}</span>
                          <span aria-hidden="true">·</span>
                          <span>${st.visits.length} visit(s)</span>
                        </div>
                        <div class="memory-item-metrics">
                          <span class="tabular" style="color: var(--accent-cyan);">Latest: ${escapeHtml(downText)}</span>
                          <span class="tabular" style="color: ${st.changePct !== null && st.changePct < -25 ? 'var(--status-danger)' : 'var(--text-muted)'};">${escapeHtml(changeBadge)}</span>
                        </div>
                      </button>
                    `;
                  })
                  .join('')}
              </div>`
            : `<div class="empty-state">
                <p>No saved Wi-Fi networks match your current filter.</p>
                <button id="mem-clear-filter-btn" type="button" class="btn btn-secondary btn-sm">Clear Filter</button>
              </div>`
        }
      </section>

      <!-- Right Column: Detailed Comparison, Graph & Visit History -->
      <section class="surface" id="mem-detail-panel">
        ${selected ? renderSelectedNetworkDetail(selected) : renderEmptyDetail()}
      </section>
    </div>
  `;

  // Search & filters
  const searchEl = container.querySelector('#mem-search-input');
  searchEl?.addEventListener('input', (e) => {
    memoryQuery = e.target.value;
    renderWifiMemory(container);
    const updatedSearch = container.querySelector('#mem-search-input');
    if (updatedSearch) {
      updatedSearch.focus();
      updatedSearch.setSelectionRange(memoryQuery.length, memoryQuery.length);
    }
  });

  container.querySelectorAll('[data-mem-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      memoryFilter = btn.dataset.memFilter;
      renderWifiMemory(container);
    });
  });

  container.querySelector('#mem-clear-filter-btn')?.addEventListener('click', () => {
    memoryFilter = 'all';
    memoryQuery = '';
    renderWifiMemory(container);
  });

  container.querySelector('#mem-add-new-btn')?.addEventListener('click', () => {
    openAddMeasurementModal({ networkId: selected?.id });
  });

  container.querySelectorAll('[data-select-net]').forEach((btn) => {
    btn.addEventListener('click', () => {
      Store.setActiveNetwork(btn.dataset.selectNet);
      renderWifiMemory(container);
    });
  });

  if (selected) {
    wireDetailPanelHandlers(container, selected);
    drawMemoryHistoryChart(container.querySelector('#mem-history-chart'), selected);
  }
}

function renderEmptyDetail() {
  return `
    <div class="empty-state">
      <h3 style="font-size: 16px;">Select or Log a Wi-Fi Network</h3>
      <p style="max-width: 44ch;">Record a network measurement with its physical location to build historical speed baselines and detect performance drops.</p>
      <button id="mem-empty-add-btn" type="button" class="btn btn-primary btn-sm">Add First Measurement</button>
    </div>
  `;
}

function renderSelectedNetworkDetail(net) {
  const stats = computeNetworkStats(net);
  const { visits, latest, previous, changePct, uploadChangePct, pingDelta, status, statusTone, alertExplanation } = stats;

  const prevDown = previous ? `${previous.downloadMbps.toFixed(1)} Mbps` : '—';
  const currDown = latest ? `${latest.downloadMbps.toFixed(1)} Mbps` : '—';
  const prevUp = previous ? `${previous.uploadMbps.toFixed(1)} Mbps` : '—';
  const currUp = latest ? `${latest.uploadMbps.toFixed(1)} Mbps` : '—';
  const prevPing = previous ? `${previous.pingMs} ms` : '—';
  const currPing = latest ? `${latest.pingMs} ms` : '—';

  const reductionSummary =
    changePct !== null
      ? changePct < 0
        ? `${Math.abs(changePct).toFixed(1)}% speed reduction`
        : `+${changePct.toFixed(1)}% speed increase`
      : 'Single visit baseline';

  return `
    <div class="surface-header" style="margin-bottom: 14px;">
      <div>
        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
          <h2 class="surface-title" style="font-size: 19px;">${escapeHtml(net.ssid)}</h2>
          ${renderStatusLabel(status, statusTone)}
        </div>
        <div class="memory-item-meta" style="margin-top: 4px;">
          <span>${escapeHtml(net.location)}</span>
          <span aria-hidden="true">·</span>
          <span>${escapeHtml(net.category)}</span>
          <span aria-hidden="true">·</span>
          <span>${latest ? escapeHtml(latest.safetyLevel) : 'Unchecked'}</span>
        </div>
      </div>

      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button id="mem-detail-add-btn" type="button" class="btn btn-primary btn-sm">Add Measurement</button>
        <button id="mem-detail-toggle-history" type="button" class="btn btn-secondary btn-sm">
          ${showFullHistoryTable ? 'Hide History' : 'View Network History'}
        </button>
      </div>
    </div>

    <!-- Previous vs Current Comparison -->
    <div class="comparison-grid" aria-label="Previous versus current speed comparison">
      <div class="comparison-col">
        <span class="comparison-label">Download (Previous vs Current)</span>
        <div class="comparison-values">
          ${previous ? `<span class="comparison-prev">${escapeHtml(prevDown)}</span>` : ''}
          <span class="comparison-curr" style="color: ${changePct !== null && changePct < -25 ? 'var(--status-danger)' : 'var(--accent-cyan)'};">${escapeHtml(currDown)}</span>
        </div>
        <span style="font-size: 12.5px; color: ${changePct !== null && changePct < -25 ? 'var(--status-danger)' : 'var(--text-muted)'};">
          ${escapeHtml(reductionSummary)}
        </span>
      </div>

      <div class="comparison-col">
        <span class="comparison-label">Upload (Previous vs Current)</span>
        <div class="comparison-values">
          ${previous ? `<span class="comparison-prev">${escapeHtml(prevUp)}</span>` : ''}
          <span class="comparison-curr">${escapeHtml(currUp)}</span>
        </div>
        <span style="font-size: 12.5px; color: var(--text-muted);">
          ${
            uploadChangePct !== null
              ? `${uploadChangePct >= 0 ? '+' : ''}${uploadChangePct.toFixed(1)}% vs previous visit`
              : 'Baseline upload rate'
          }
        </span>
      </div>

      <div class="comparison-col">
        <span class="comparison-label">Ping Latency</span>
        <div class="comparison-values">
          ${previous ? `<span class="comparison-prev">${escapeHtml(prevPing)}</span>` : ''}
          <span class="comparison-curr">${escapeHtml(currPing)}</span>
        </div>
        <span style="font-size: 12.5px; color: ${pingDelta !== null && pingDelta > 30 ? 'var(--status-warn)' : 'var(--text-muted)'};">
          ${
            pingDelta !== null
              ? `${pingDelta > 0 ? `+${pingDelta}` : pingDelta} ms latency shift`
              : 'Baseline latency'
          }
        </span>
      </div>
    </div>

    <!-- Intelligent Alert Explaining the Change -->
    <div class="alert-callout ${statusTone === 'info' ? 'safe' : statusTone}" style="margin: 18px 0;">
      <div style="color: var(--status-${statusTone === 'info' ? 'safe' : statusTone}); flex-shrink: 0; margin-top: 2px;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
      </div>
      <div class="alert-callout-content">
        <div class="alert-callout-title">Intelligent Performance Analysis</div>
        <div class="alert-callout-desc">${escapeHtml(alertExplanation)}</div>
      </div>
    </div>

    <!-- Historical Trend Chart -->
    <div style="margin-bottom: 18px;">
      <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px;">
        <h3 style="font-size: 14.5px; font-weight: 600;">Historical Speed Graph (${visits.length} Visit${visits.length === 1 ? '' : 's'})</h3>
        <span style="font-size: 12px; color: var(--text-muted);">Download &amp; Upload trend at ${escapeHtml(net.location)}</span>
      </div>
      <div id="mem-history-chart" class="chart-container" style="min-height: 210px;"></div>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-swatch" style="background: var(--accent-cyan);"></span> Download (Mbps)</span>
        <span class="legend-item"><span class="legend-swatch" style="background: var(--accent-blue);"></span> Upload (Mbps)</span>
      </div>
    </div>

    <!-- Visit History Table -->
    ${
      showFullHistoryTable
        ? `
        <hr class="hairline-divider" />
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 10px;">
          <h3 style="font-size: 14.5px; font-weight: 600;">Recorded Visit History</h3>
          <div style="display: flex; gap: 10px;">
            <button id="mem-run-safety-btn" type="button" class="text-btn">Run Safety Check for ${escapeHtml(net.ssid)}</button>
            <button id="mem-ask-ai-btn" type="button" class="text-btn">Ask AI about drop</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th class="num">Download</th>
                <th class="num">Upload</th>
                <th class="num">Ping</th>
                <th>Safety Assessment</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              ${[...visits]
                .reverse()
                .map(
                  (v) => `
                  <tr>
                    <td class="tabular" style="font-size: 12.5px; white-space: nowrap;">${escapeHtml(formatDateTime(v.timestamp))}</td>
                    <td class="num" style="color: var(--text-primary); font-weight: 600;">${v.downloadMbps.toFixed(1)} Mbps</td>
                    <td class="num">${v.uploadMbps.toFixed(1)} Mbps</td>
                    <td class="num">${v.pingMs} ms</td>
                    <td>${renderStatusLabel(v.safetyLevel, safetyTone(v.safetyLevel))}</td>
                    <td style="font-size: 12.5px; color: var(--text-muted);">${escapeHtml(v.notes || v.safetySummary)}</td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `
        : ''
    }
  `;
}

function wireDetailPanelHandlers(container, selected) {
  container.querySelector('#mem-detail-add-btn')?.addEventListener('click', () => {
    openAddMeasurementModal({ networkId: selected.id });
  });

  container.querySelector('#mem-detail-toggle-history')?.addEventListener('click', () => {
    showFullHistoryTable = !showFullHistoryTable;
    renderWifiMemory(container);
  });

  container.querySelector('#mem-run-safety-btn')?.addEventListener('click', () => {
    navigateTo('safety-checker', {
      prefillSsid: selected.ssid,
      prefillLocation: selected.location,
    });
  });

  container.querySelector('#mem-ask-ai-btn')?.addEventListener('click', () => {
    navigateTo('assistant', {
      prefillQuestion: `Why did ${selected.ssid} at ${selected.location} experience a Wi-Fi speed decrease?`,
    });
  });
}

function drawMemoryHistoryChart(host, net) {
  if (!host) return;
  const visits = computeNetworkStats(net).visits;
  if (!visits.length) return;

  const width = 620;
  const height = 210;
  const pad = { top: 20, right: 24, bottom: 38, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxSpeed = Math.max(15, ...visits.map((v) => Math.max(v.downloadMbps, v.uploadMbps)));
  const yMax = Math.ceil(maxSpeed / 10) * 10 + 10;

  const xFor = (i) =>
    visits.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (visits.length - 1)) * plotW;
  const yFor = (val) => pad.top + plotH - (val / yMax) * plotH;

  const downPoints = visits.map((v, i) => `${xFor(i)},${yFor(v.downloadMbps)}`).join(' ');
  const upPoints = visits.map((v, i) => `${xFor(i)},${yFor(v.uploadMbps)}`).join(' ');

  const areaPoints =
    visits.length > 1
      ? `${pad.left},${pad.top + plotH} ${downPoints} ${xFor(visits.length - 1)},${pad.top + plotH}`
      : '';

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const val = Math.round(yMax * ratio);
      const y = yFor(val);
      return `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="rgba(148,163,184,0.12)" stroke-dasharray="3 3" />
        <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="#64748b" font-size="11" font-family="JetBrains Mono, monospace">${val}</text>
      `;
    })
    .join('');

  const pointsSvg = visits
    .map((v, i) => {
      const cx = xFor(i);
      const cyDown = yFor(v.downloadMbps);
      const cyUp = yFor(v.uploadMbps);
      return `
        <g>
          <circle cx="${cx}" cy="${cyDown}" r="4.5" fill="#070d19" stroke="#22d3ee" stroke-width="2.5" />
          <text x="${cx}" y="${cyDown - 10}" text-anchor="middle" fill="#e2e8f0" font-size="11" font-family="JetBrains Mono, monospace">${v.downloadMbps} Mbps</text>
          <circle cx="${cx}" cy="${cyUp}" r="3.5" fill="#070d19" stroke="#3b82f6" stroke-width="2" />
          <text x="${cx}" y="${height - 12}" text-anchor="middle" fill="#94a3b8" font-size="11" font-family="DM Sans, sans-serif">
            Visit ${i + 1} (${escapeHtml(formatShortDate(v.timestamp))})
          </text>
        </g>
      `;
    })
    .join('');

  host.innerHTML = `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Historical download and upload trend chart">
      <defs>
        <linearGradient id="memAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#22d3ee" stop-opacity="0" />
        </linearGradient>
      </defs>
      ${gridLines}
      ${areaPoints ? `<polygon points="${areaPoints}" fill="url(#memAreaGrad)" />` : ''}
      ${visits.length > 1 ? `<polyline points="${upPoints}" fill="none" stroke="#3b82f6" stroke-width="2" stroke-dasharray="4 3" />` : ''}
      ${visits.length > 1 ? `<polyline points="${downPoints}" fill="none" stroke="#22d3ee" stroke-width="2.5" />` : ''}
      ${pointsSvg}
    </svg>
  `;
}

export function openAddMeasurementModal(prefill = {}) {
  const existingNet = prefill.networkId
    ? Store.state.networks.find((n) => n.id === prefill.networkId)
    : null;

  const defaultSsid = prefill.ssid ?? existingNet?.ssid ?? '';
  const defaultLoc = prefill.location ?? existingNet?.location ?? '';
  const defaultDown = prefill.downloadMbps ?? '';
  const defaultUp = prefill.uploadMbps ?? '';
  const defaultPing = prefill.pingMs ?? '';

  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

  const datalistOptions = Store.state.networks
    .map((n) => `<option value="${escapeHtml(n.ssid)}">${escapeHtml(n.location)}</option>`)
    .join('');

  openModal(
    'Save Wi-Fi Memory Measurement',
    `
      <form id="add-measurement-form" class="form-grid">
        <div class="form-field full">
          <label class="form-label" for="m-ssid">Wi-Fi Network Name (SSID)</label>
          <input id="m-ssid" list="saved-ssid-list" class="form-input" type="text" placeholder="e.g. Sambhram_WiFi" value="${escapeHtml(defaultSsid)}" required />
          <datalist id="saved-ssid-list">${datalistOptions}</datalist>
          <span class="form-hint">Matching an existing network + location automatically compares speed history.</span>
        </div>

        <div class="form-field full">
          <label class="form-label" for="m-location">Location</label>
          <input id="m-location" class="form-input" type="text" placeholder="e.g. Sambhram College, Jalahalli East" value="${escapeHtml(defaultLoc)}" required />
        </div>

        <div class="form-field">
          <label class="form-label" for="m-datetime">Date &amp; Time</label>
          <input id="m-datetime" class="form-input tabular" type="datetime-local" value="${nowLocal}" required />
        </div>

        <div class="form-field">
          <label class="form-label" for="m-safety">Safety Assessment</label>
          <select id="m-safety" class="form-select">
            <option value="Low Risk">Low Risk</option>
            <option value="Medium Risk" selected>Medium Risk</option>
            <option value="High Risk">High Risk</option>
          </select>
        </div>

        <div class="form-field">
          <label class="form-label" for="m-down">Download Speed (Mbps)</label>
          <input id="m-down" class="form-input tabular" type="number" step="0.1" min="0.1" max="2000" placeholder="e.g. 5" value="${escapeHtml(defaultDown)}" required />
        </div>

        <div class="form-field">
          <label class="form-label" for="m-up">Upload Speed (Mbps)</label>
          <input id="m-up" class="form-input tabular" type="number" step="0.1" min="0.1" max="2000" placeholder="e.g. 3" value="${escapeHtml(defaultUp)}" required />
        </div>

        <div class="form-field">
          <label class="form-label" for="m-ping">Ping Latency (ms)</label>
          <input id="m-ping" class="form-input tabular" type="number" step="1" min="1" max="2000" placeholder="e.g. 120" value="${escapeHtml(defaultPing)}" required />
        </div>

        <div class="form-field">
          <label class="form-label" for="m-category">Venue Type</label>
          <select id="m-category" class="form-select">
            <option value="Campus">Campus</option>
            <option value="Transit">Transit</option>
            <option value="Cafe">Cafe</option>
            <option value="Library">Library</option>
            <option value="Public">Public</option>
          </select>
        </div>

        <div class="form-field full">
          <label class="form-label" for="m-notes">Session Notes (Optional)</label>
          <input id="m-notes" class="form-input" type="text" placeholder="e.g. Afternoon lecture block, slow response" />
        </div>

        <div id="m-form-error" class="form-error full hidden"></div>

        <div class="form-field full" style="display: flex; flex-direction: row; justify-content: flex-end; gap: 10px; margin-top: 6px;">
          <button type="button" id="m-cancel-btn" class="btn btn-ghost">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Measurement</button>
        </div>
      </form>
    `,
    (modalBody) => {
      // Auto-fill location when user selects a known SSID
      const ssidInput = modalBody.querySelector('#m-ssid');
      const locInput = modalBody.querySelector('#m-location');
      ssidInput?.addEventListener('change', () => {
        const match = Store.state.networks.find(
          (n) => n.ssid.toLowerCase() === ssidInput.value.trim().toLowerCase()
        );
        if (match && !locInput.value.trim()) {
          locInput.value = match.location;
        }
      });

      modalBody.querySelector('#m-cancel-btn')?.addEventListener('click', closeModal);

      modalBody.querySelector('#add-measurement-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const ssid = ssidInput.value.trim();
        const location = locInput.value.trim();
        const timestamp = modalBody.querySelector('#m-datetime').value;
        const downloadMbps = Number(modalBody.querySelector('#m-down').value);
        const uploadMbps = Number(modalBody.querySelector('#m-up').value);
        const pingMs = Number(modalBody.querySelector('#m-ping').value);
        const safetyLevel = modalBody.querySelector('#m-safety').value;
        const category = modalBody.querySelector('#m-category').value;
        const notes = modalBody.querySelector('#m-notes').value.trim();
        const errBox = modalBody.querySelector('#m-form-error');

        if (!ssid || !location || downloadMbps <= 0 || uploadMbps <= 0 || pingMs <= 0) {
          errBox.textContent = 'Please fill out valid network name, location, and positive speed/ping values.';
          errBox.classList.remove('hidden');
          return;
        }

        const result = Store.addMeasurement({
          ssid,
          location,
          timestamp: timestamp ? new Date(timestamp).toISOString() : new Date().toISOString(),
          downloadMbps,
          uploadMbps,
          pingMs,
          safetyLevel,
          category,
          notes,
          safetySummary: `${safetyLevel} · Manual measurement logged`,
        });

        closeModal();
        refreshCurrentView();

        if (result.comparison && result.comparison.changePct <= -Store.state.settings.speedDropThresholdPct) {
          showToast(
            `Alert: ${result.network.ssid} speed dropped by ${Math.abs(result.comparison.changePct).toFixed(1)}% vs previous visit.`
          );
        } else {
          showToast(`Saved ${result.network.ssid} measurement to Wi-Fi Memory.`);
        }
      });
    }
  );
}
