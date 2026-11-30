/**
 * Wi-Fi Guardian AI — Dashboard Module
 * Displays current network overview, key telemetry metrics, interactive performance chart,
 * recent Bengaluru Wi-Fi activity, and quick workflow actions.
 */

import {
  Store,
  escapeHtml,
  formatDateTime,
  formatShortDate,
  computeNetworkStats,
  getAlertCount,
  renderStatusLabel,
  safetyTone,
  navigateTo,
} from './app.js';

let chartMode = 'comparison'; // 'comparison' | 'timeline'

export function renderDashboard(container) {
  const { user, networks } = Store.state;
  const activeNet = Store.getActiveNetwork();
  const stats = activeNet ? computeNetworkStats(activeNet) : null;
  const latest = stats?.latest || null;
  const alertCount = getAlertCount();

  const downloadDisplay = latest ? latest.downloadMbps.toFixed(1) : '—';
  const uploadDisplay = latest ? latest.uploadMbps.toFixed(1) : '—';
  const pingDisplay = latest ? String(latest.pingMs) : '—';
  const safetyLabel = latest ? latest.safetyLevel : 'Unverified';
  const safetySemantic = latest ? safetyTone(latest.safetyLevel) : 'info';

  const downDeltaText =
    stats && stats.changePct !== null
      ? `${stats.changePct >= 0 ? '+' : ''}${stats.changePct.toFixed(1)}% vs previous visit`
      : 'First baseline recorded';

  const downDeltaTone =
    stats && stats.changePct !== null && stats.changePct <= -Store.state.settings.speedDropThresholdPct
      ? 'danger'
      : 'safe';

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-copy">
        <span class="page-kicker">Demonstration Data · Bengaluru Commuter Workspace</span>
        <h1 class="page-title">Welcome back, ${escapeHtml(user.name)}</h1>
        <p class="page-subtitle">
          Monitor location-based Wi-Fi memory, spot sudden speed degradation across campuses and transit hubs, and verify network safety before logging in.
        </p>
      </div>
      <div class="page-actions">
        <button id="dash-add-measurement" type="button" class="btn btn-primary">Log Measurement</button>
        <button id="dash-run-speed" type="button" class="btn btn-secondary">Run Speed Test</button>
        <button id="dash-safety-check" type="button" class="btn btn-ghost">Safety Checker</button>
      </div>
    </div>

    <!-- Active Network Context Selector -->
    <section class="network-context-bar" aria-label="Current network context">
      <div class="network-context-info">
        <div class="network-context-title">
          Current Network: <span style="color: var(--accent-cyan);">${activeNet ? escapeHtml(activeNet.ssid) : 'No network selected'}</span>
        </div>
        <div class="network-context-meta">
          <span>${activeNet ? escapeHtml(activeNet.location) : '—'}</span>
          <span aria-hidden="true">·</span>
          <span>${activeNet ? `${stats.visits.length} recorded visit(s)` : '0 visits'}</span>
          <span aria-hidden="true">·</span>
          <span>Saved Networks: <strong class="tabular" style="color: var(--text-primary);">${networks.length}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Active Alerts: <strong class="tabular" style="color: ${alertCount > 0 ? 'var(--status-danger)' : 'var(--status-safe)'};">${alertCount}</strong></span>
        </div>
      </div>

      <div class="network-context-controls">
        <label for="dash-network-select" class="form-label" style="font-size: 12.5px; color: var(--text-muted);">Switch Context:</label>
        <select id="dash-network-select" class="form-select" style="width: auto; min-width: 230px; min-height: 36px;">
          ${networks
            .map(
              (n) =>
                `<option value="${escapeHtml(n.id)}" ${activeNet && n.id === activeNet.id ? 'selected' : ''}>${escapeHtml(n.ssid)} — ${escapeHtml(n.location)}</option>`
            )
            .join('')}
        </select>
        <button id="dash-inspect-memory" type="button" class="btn btn-secondary btn-sm">Inspect Memory</button>
      </div>
    </section>

    <!-- 4-Column KPI Strip -->
    <section class="grid-4" aria-label="Latest network metrics">
      <article class="kpi-card">
        <span class="kpi-label">Latest Download Speed</span>
        <div class="kpi-value-row">
          <span class="kpi-value">${escapeHtml(downloadDisplay)}</span>
          <span class="kpi-unit">Mbps</span>
        </div>
        <div class="kpi-delta">
          ${renderStatusLabel(downDeltaText, downDeltaTone)}
        </div>
      </article>

      <article class="kpi-card">
        <span class="kpi-label">Latest Upload Speed</span>
        <div class="kpi-value-row">
          <span class="kpi-value">${escapeHtml(uploadDisplay)}</span>
          <span class="kpi-unit">Mbps</span>
        </div>
        <div class="kpi-delta">
          <span>${
            stats && stats.uploadChangePct !== null
              ? `${stats.uploadChangePct >= 0 ? '+' : ''}${stats.uploadChangePct.toFixed(1)}% vs previous`
              : 'Baseline upload rate'
          }</span>
        </div>
      </article>

      <article class="kpi-card">
        <span class="kpi-label">Ping Latency</span>
        <div class="kpi-value-row">
          <span class="kpi-value">${escapeHtml(pingDisplay)}</span>
          <span class="kpi-unit">ms</span>
        </div>
        <div class="kpi-delta">
          ${
            stats && stats.pingDelta !== null
              ? renderStatusLabel(
                  `${stats.pingDelta > 0 ? `+${stats.pingDelta}` : stats.pingDelta} ms vs last visit`,
                  stats.pingDelta > 30 ? 'warn' : 'safe'
                )
              : '<span>Baseline latency</span>'
          }
        </div>
      </article>

      <article class="kpi-card">
        <span class="kpi-label">Latest Safety Assessment</span>
        <div class="kpi-value-row" style="min-height: 30px; align-items: center;">
          ${renderStatusLabel(safetyLabel, safetySemantic)}
        </div>
        <div class="kpi-delta">
          <span>${latest ? escapeHtml(latest.safetySummary) : 'Run Safety Checker'}</span>
        </div>
      </article>
    </section>

    <!-- Intelligent Alert Highlight (if active network has a speed drop or high risk) -->
    ${
      stats && (stats.statusTone === 'danger' || stats.statusTone === 'warn')
        ? `
        <section class="alert-callout ${stats.statusTone}">
          <div style="color: var(--status-${stats.statusTone}); flex-shrink: 0; margin-top: 2px;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
              <path d="M12 9v4"/><path d="M12 17h.01"/>
            </svg>
          </div>
          <div class="alert-callout-content" style="flex: 1;">
            <div class="alert-callout-title">Intelligent Performance Alert · ${escapeHtml(activeNet.ssid)} (${escapeHtml(stats.status)})</div>
            <div class="alert-callout-desc">${escapeHtml(stats.alertExplanation)}</div>
          </div>
          <button id="dash-alert-view-btn" type="button" class="btn btn-secondary btn-sm">View History</button>
        </section>
      `
        : ''
    }

    <!-- Chart + Quick Actions Split -->
    <div class="grid-dashboard-main">
      <section class="surface">
        <div class="surface-header">
          <div>
            <h2 class="surface-title">Performance &amp; Location Comparison</h2>
            <span class="surface-meta">Demonstration telemetry across saved Bengaluru hotspots</span>
          </div>
          <div class="segmented-control" role="tablist" aria-label="Chart view mode">
            <button type="button" class="segment-btn ${chartMode === 'comparison' ? 'active' : ''}" data-chart-mode="comparison">All Locations</button>
            <button type="button" class="segment-btn ${chartMode === 'timeline' ? 'active' : ''}" data-chart-mode="timeline">Selected History</button>
          </div>
        </div>
        <div id="dash-chart-container" class="chart-container"></div>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-swatch" style="background: var(--accent-cyan);"></span> Latest Download (Mbps)</span>
          <span class="legend-item"><span class="legend-swatch" style="background: var(--accent-blue);"></span> ${chartMode === 'comparison' ? 'Previous / Baseline (Mbps)' : 'Upload Speed (Mbps)'}</span>
        </div>
      </section>

      <section class="surface" style="display: flex; flex-direction: column; justify-content: space-between; gap: 18px;">
        <div>
          <div class="surface-header" style="margin-bottom: 12px;">
            <h2 class="surface-title">Quick Actions</h2>
            <span class="surface-meta">Workflows</span>
          </div>
          <p style="font-size: 13.5px; color: var(--text-muted); margin-bottom: 14px;">
            Combine location memory with AI-assisted risk checks before transmitting college credentials or payments.
          </p>
          <div style="display: flex; flex-direction: column; gap: 10px;">
            <button type="button" class="btn btn-secondary" style="justify-content: space-between;" data-quick="wifi-memory">
              <span>Compare Saved Location History</span>
              <span class="tabular" style="font-size: 12px; color: var(--accent-cyan);">${networks.length} saved</span>
            </button>
            <button type="button" class="btn btn-secondary" style="justify-content: space-between;" data-quick="speed-monitor">
              <span>Run Simulated Speed Monitor</span>
              <span style="font-size: 12px; color: var(--text-muted);">Demo gauge</span>
            </button>
            <button type="button" class="btn btn-secondary" style="justify-content: space-between;" data-quick="safety-checker">
              <span>Assess Captive Portal Safety</span>
              <span style="font-size: 12px; color: var(--text-muted);">Risk check</span>
            </button>
            <button type="button" class="btn btn-secondary" style="justify-content: space-between;" data-quick="assistant">
              <span>Ask Wi-Fi Guardian AI Assistant</span>
              <span style="font-size: 12px; color: var(--accent-cyan);">Gemini Ready</span>
            </button>
          </div>
        </div>

        <div style="border-top: 1px solid var(--border-hairline); padding-top: 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px;">
          <span style="font-size: 12.5px; color: var(--text-muted);">Device Security Checklist</span>
          <button type="button" class="text-btn" data-quick="security">Open Security Centre</button>
        </div>
      </section>
    </div>

    <!-- Recent Wi-Fi Activity Table -->
    <section class="surface">
      <div class="surface-header">
        <div>
          <h2 class="surface-title">Recent Wi-Fi Activity</h2>
          <span class="surface-meta">Click any row to inspect full historical comparison in Wi-Fi Memory</span>
        </div>
        <button id="dash-view-all-mem" type="button" class="text-btn">View all in Wi-Fi Memory</button>
      </div>
      ${renderRecentActivityTable(networks)}
    </section>
  `;

  // Wire listeners
  container.querySelector('#dash-network-select')?.addEventListener('change', (e) => {
    Store.setActiveNetwork(e.target.value);
    renderDashboard(container);
  });

  container.querySelector('#dash-add-measurement')?.addEventListener('click', () => {
    window.dispatchEvent(new CustomEvent('wga:open-add-measurement', { detail: { networkId: activeNet?.id } }));
  });

  container.querySelector('#dash-run-speed')?.addEventListener('click', () => navigateTo('speed-monitor'));
  container.querySelector('#dash-safety-check')?.addEventListener('click', () => navigateTo('safety-checker'));
  container.querySelector('#dash-inspect-memory')?.addEventListener('click', () =>
    navigateTo('wifi-memory', { networkId: activeNet?.id })
  );
  container.querySelector('#dash-alert-view-btn')?.addEventListener('click', () =>
    navigateTo('wifi-memory', { networkId: activeNet?.id })
  );
  container.querySelector('#dash-view-all-mem')?.addEventListener('click', () => navigateTo('wifi-memory'));

  container.querySelectorAll('[data-quick]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.quick));
  });

  container.querySelectorAll('[data-chart-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      chartMode = btn.dataset.chartMode;
      renderDashboard(container);
    });
  });

  container.querySelectorAll('tr[data-net-id]').forEach((row) => {
    row.addEventListener('click', () => {
      navigateTo('wifi-memory', { networkId: row.dataset.netId });
    });
  });

  renderDashboardChart(container.querySelector('#dash-chart-container'), activeNet, networks);
}

function renderRecentActivityTable(networks) {
  const rows = [];
  for (const net of networks) {
    const stats = computeNetworkStats(net);
    if (!stats.latest) continue;
    rows.push({
      networkId: net.id,
      ssid: net.ssid,
      location: net.location,
      visitCount: stats.visits.length,
      latest: stats.latest,
      status: stats.status,
      statusTone: stats.statusTone,
      changePct: stats.changePct,
    });
  }

  rows.sort((a, b) => new Date(b.latest.timestamp) - new Date(a.latest.timestamp));

  if (!rows.length) {
    return `<div class="empty-state"><p>No Wi-Fi measurements logged yet.</p></div>`;
  }

  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Network (SSID)</th>
            <th>Location</th>
            <th>Recorded</th>
            <th class="num">Download</th>
            <th class="num">Upload</th>
            <th class="num">Ping</th>
            <th>Performance Status</th>
            <th>Safety</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map((r) => {
              const deltaSuffix =
                r.changePct !== null
                  ? ` (${r.changePct >= 0 ? '+' : ''}${r.changePct.toFixed(0)}%)`
                  : '';
              return `
                <tr class="clickable-row" data-net-id="${escapeHtml(r.networkId)}">
                  <td style="font-weight: 600; color: var(--text-primary);">${escapeHtml(r.ssid)}</td>
                  <td>${escapeHtml(r.location)}</td>
                  <td class="tabular" style="font-size: 12.5px; color: var(--text-muted);">${escapeHtml(formatDateTime(r.latest.timestamp))}</td>
                  <td class="num">${r.latest.downloadMbps.toFixed(1)} Mbps</td>
                  <td class="num">${r.latest.uploadMbps.toFixed(1)} Mbps</td>
                  <td class="num">${r.latest.pingMs} ms</td>
                  <td>${renderStatusLabel(r.status + deltaSuffix, r.statusTone)}</td>
                  <td>${renderStatusLabel(r.latest.safetyLevel, safetyTone(r.latest.safetyLevel))}</td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderDashboardChart(host, activeNet, networks) {
  if (!host) return;

  const width = 680;
  const height = 250;
  const pad = { top: 20, right: 20, bottom: 42, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  let items = [];
  if (chartMode === 'timeline' && activeNet) {
    const visits = computeNetworkStats(activeNet).visits;
    items = visits.map((v, idx) => ({
      label: `Visit ${idx + 1} (${formatShortDate(v.timestamp)})`,
      primary: v.downloadMbps,
      secondary: v.uploadMbps,
      sub: `${v.pingMs} ms ping`,
    }));
  } else {
    items = networks.slice(0, 6).map((n) => {
      const s = computeNetworkStats(n);
      return {
        label: n.ssid,
        primary: s.latest ? s.latest.downloadMbps : 0,
        secondary: s.previous ? s.previous.downloadMbps : s.latest ? s.latest.downloadMbps : 0,
        sub: n.location,
      };
    });
  }

  if (!items.length) {
    host.innerHTML = `<div class="empty-state"><p>No telemetry points to plot.</p></div>`;
    return;
  }

  const maxVal = Math.max(
    10,
    ...items.map((i) => Math.max(i.primary, i.secondary))
  );
  const yMax = Math.ceil(maxVal / 10) * 10 + 10;
  const gridTicks = 4;

  const barGroupW = plotW / items.length;
  const barW = Math.min(26, Math.max(12, barGroupW * 0.28));

  const gridLines = Array.from({ length: gridTicks + 1 }, (_, i) => {
    const val = Math.round((yMax / gridTicks) * i);
    const y = pad.top + plotH - (val / yMax) * plotH;
    return `
      <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="rgba(148,163,184,0.12)" stroke-dasharray="3 3" />
      <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="#64748b" font-size="11" font-family="JetBrains Mono, monospace">${val}</text>
    `;
  }).join('');

  const barsSvg = items
    .map((item, idx) => {
      const cx = pad.left + barGroupW * idx + barGroupW / 2;
      const h1 = (item.primary / yMax) * plotH;
      const h2 = (item.secondary / yMax) * plotH;
      const y1 = pad.top + plotH - h1;
      const y2 = pad.top + plotH - h2;

      return `
        <g class="chart-bar-group" data-idx="${idx}" style="cursor: pointer;">
          <rect x="${cx - barW - 2}" y="${y2}" width="${barW}" height="${h2}" rx="3" fill="#3b82f6" opacity="0.72" />
          <rect x="${cx + 2}" y="${y1}" width="${barW}" height="${h1}" rx="3" fill="#22d3ee" />
          <text x="${cx}" y="${height - 14}" text-anchor="middle" fill="#94a3b8" font-size="11" font-family="DM Sans, sans-serif">
            ${escapeHtml(item.label.length > 15 ? item.label.slice(0, 14) + '…' : item.label)}
          </text>
        </g>
      `;
    })
    .join('');

  host.innerHTML = `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Wi-Fi speed comparison chart">
      ${gridLines}
      ${barsSvg}
    </svg>
    <div class="chart-tooltip hidden" id="dash-chart-tooltip"></div>
  `;

  const tooltip = host.querySelector('#dash-chart-tooltip');
  host.querySelectorAll('.chart-bar-group').forEach((grp) => {
    grp.addEventListener('mouseenter', (e) => {
      const item = items[Number(grp.dataset.idx)];
      if (!item || !tooltip) return;
      const secLabel = chartMode === 'comparison' ? 'Previous' : 'Upload';
      const priLabel = chartMode === 'comparison' ? 'Latest' : 'Download';
      tooltip.innerHTML = `
        <div style="font-weight: 600; margin-bottom: 3px;">${escapeHtml(item.label)}</div>
        <div style="color: var(--text-muted); margin-bottom: 4px;">${escapeHtml(item.sub)}</div>
        <div class="tabular">${priLabel}: <strong style="color: var(--accent-cyan);">${item.primary.toFixed(1)} Mbps</strong></div>
        <div class="tabular">${secLabel}: <strong style="color: var(--accent-blue);">${item.secondary.toFixed(1)} Mbps</strong></div>
      `;
      tooltip.classList.remove('hidden');
      const rect = host.getBoundingClientRect();
      tooltip.style.left = `${Math.min(rect.width - 180, Math.max(10, e.clientX - rect.left + 12))}px`;
      tooltip.style.top = `${Math.max(8, e.clientY - rect.top - 36)}px`;
    });
    grp.addEventListener('mouseleave', () => {
      tooltip?.classList.add('hidden');
    });
  });
}
