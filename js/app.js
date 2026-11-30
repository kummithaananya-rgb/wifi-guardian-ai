/**
 * Wi-Fi Guardian AI — Core Application Controller & State Store
 * Vanilla ES6+ Module architecture structured for future Python/FastAPI + MySQL + Gemini integration.
 * No API secrets are stored or exposed in frontend code.
 */

import { renderDashboard } from './dashboard.js';
import { renderWifiMemory, openAddMeasurementModal } from './wifi-memory.js';
import { renderSpeedMonitor } from './speed-monitor.js';
import { renderSafetyChecker } from './safety-checker.js';
import { renderAssistant } from './assistant.js';
import { renderSecurityCentre } from './security.js';

const STORAGE_KEY = 'wifi_guardian_ai_state_v1';

/**
 * Clean API Integration Layer for Future Backend (Python + FastAPI + MySQL + Gemini)
 * Currently runs in Demonstration Mode using local browser state.
 */
export const ApiClient = {
  baseUrl: '/api/v1',
  mode: 'demo', // Switch to 'fastapi' when backend server is connected

  endpoints: {
    networks: '/api/v1/wifi-memory',
    measurements: '/api/v1/wifi-memory/measurements',
    speedTest: '/api/v1/speed-monitor/run',
    safetyAssess: '/api/v1/safety-checker/assess',
    assistantChat: '/api/v1/assistant/chat',
    alerts: '/api/v1/notifications',
  },

  async request(path, options = {}) {
    if (this.mode === 'demo') {
      return { ok: true, source: 'demonstration-data', path, options };
    }
    const response = await fetch(`${this.baseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    if (!response.ok) {
      throw new Error(`API request failed (${response.status})`);
    }
    return response.json();
  },
};

function daysAgoIso(days, hour = 10, minute = 30) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function getInitialData() {
  return {
    user: {
      name: 'Arjun Rao',
      role: 'B.E. CSE Student · Bengaluru',
      email: 'arjun.rao@bengaluru-campus.edu',
      city: 'Bengaluru, Karnataka',
    },
    settings: {
      speedDropThresholdPct: 30,
      highPingThresholdMs: 90,
      autoWarnPublicBanking: true,
      backendEndpoint: 'http://localhost:8000/api/v1',
    },
    activeNetworkId: 'net-sambhram',
    networks: [
      {
        id: 'net-sambhram',
        ssid: 'Sambhram_WiFi',
        location: 'Sambhram College, Jalahalli East',
        category: 'Campus',
        isOfficial: 'Not sure',
        passwordProtected: 'Yes',
        portalPresent: 'Yes',
        visits: [
          {
            id: 'vis-sambhram-1',
            timestamp: daysAgoIso(2, 10, 15),
            downloadMbps: 45,
            uploadMbps: 15,
            pingMs: 25,
            safetyLevel: 'Medium Risk',
            safetySummary: 'Captive portal present · Identity unverified',
            notes: 'Library 2nd floor morning session. Fast and steady throughput.',
          },
          {
            id: 'vis-sambhram-2',
            timestamp: daysAgoIso(0, 9, 40),
            downloadMbps: 5,
            uploadMbps: 3,
            pingMs: 120,
            safetyLevel: 'Medium Risk',
            safetySummary: 'Captive portal present · High latency & bandwidth drop',
            notes: 'Same block, two days later. Noticeable packet delay and slow page loads.',
          },
        ],
      },
      {
        id: 'net-metro',
        ssid: 'NammaMetro_Free',
        location: 'Majestic Metro Interchange, Bengaluru',
        category: 'Transit',
        isOfficial: 'Yes',
        passwordProtected: 'No',
        portalPresent: 'Yes',
        visits: [
          {
            id: 'vis-metro-1',
            timestamp: daysAgoIso(5, 8, 50),
            downloadMbps: 28,
            uploadMbps: 11,
            pingMs: 34,
            safetyLevel: 'Medium Risk',
            safetySummary: 'Open Wi-Fi with OTP login portal',
            notes: 'Off-peak morning commute near concourse.',
          },
          {
            id: 'vis-metro-2',
            timestamp: daysAgoIso(1, 18, 20),
            downloadMbps: 19,
            uploadMbps: 8,
            pingMs: 48,
            safetyLevel: 'Medium Risk',
            safetySummary: 'Open Wi-Fi · Evening commuter congestion',
            notes: 'Peak evening rush hour. Moderate slowdown.',
          },
        ],
      },
      {
        id: 'net-thirdwave',
        ssid: 'ThirdWave_Guest',
        location: 'Indiranagar 100ft Road, Bengaluru',
        category: 'Cafe',
        isOfficial: 'Yes',
        passwordProtected: 'Yes',
        portalPresent: 'No',
        visits: [
          {
            id: 'vis-tw-1',
            timestamp: daysAgoIso(6, 15, 10),
            downloadMbps: 62,
            uploadMbps: 24,
            pingMs: 18,
            safetyLevel: 'Low Risk',
            safetySummary: 'WPA2/WPA3 password verified by staff',
            notes: 'Smooth video call and Git push.',
          },
          {
            id: 'vis-tw-2',
            timestamp: daysAgoIso(1, 14, 5),
            downloadMbps: 58,
            uploadMbps: 22,
            pingMs: 21,
            safetyLevel: 'Low Risk',
            safetySummary: 'WPA2/WPA3 password verified · Consistent performance',
            notes: 'Minimal variance compared to previous visit.',
          },
        ],
      },
      {
        id: 'net-bmtc',
        ssid: 'BMTC_Public_WiFi',
        location: 'Kempegowda Bus Terminal, Majestic',
        category: 'Transit',
        isOfficial: 'Not sure',
        passwordProtected: 'No',
        portalPresent: 'No',
        visits: [
          {
            id: 'vis-bmtc-1',
            timestamp: daysAgoIso(3, 17, 45),
            downloadMbps: 12,
            uploadMbps: 4,
            pingMs: 85,
            safetyLevel: 'High Risk',
            safetySummary: 'Open unencrypted network · No verification portal',
            notes: 'Avoided banking and sensitive logins.',
          },
        ],
      },
      {
        id: 'net-koramangala',
        ssid: 'Bengaluru_Civic_Net',
        location: 'Koramangala Public Study Hub',
        category: 'Library',
        isOfficial: 'Yes',
        passwordProtected: 'Yes',
        portalPresent: 'Yes',
        visits: [
          {
            id: 'vis-kora-1',
            timestamp: daysAgoIso(4, 11, 20),
            downloadMbps: 36,
            uploadMbps: 14,
            pingMs: 29,
            safetyLevel: 'Low Risk',
            safetySummary: 'Official portal verified at desk',
            notes: 'Good study session bandwidth.',
          },
          {
            id: 'vis-kora-2',
            timestamp: daysAgoIso(0, 11, 10),
            downloadMbps: 14,
            uploadMbps: 5,
            pingMs: 94,
            safetyLevel: 'Medium Risk',
            safetySummary: 'Significant speed drop · Possible AP saturation',
            notes: 'Afternoon study crowd impacted throughput.',
          },
        ],
      },
    ],
    speedHistory: [
      {
        id: 'spd-1',
        timestamp: daysAgoIso(0, 9, 40),
        ssid: 'Sambhram_WiFi',
        location: 'Sambhram College, Jalahalli East',
        downloadMbps: 5.0,
        uploadMbps: 3.0,
        pingMs: 120,
        jitterMs: 24,
        savedToMemory: true,
      },
      {
        id: 'spd-2',
        timestamp: daysAgoIso(1, 18, 20),
        ssid: 'NammaMetro_Free',
        location: 'Majestic Metro Interchange, Bengaluru',
        downloadMbps: 19.2,
        uploadMbps: 8.1,
        pingMs: 48,
        jitterMs: 9,
        savedToMemory: true,
      },
      {
        id: 'spd-3',
        timestamp: daysAgoIso(1, 14, 5),
        ssid: 'ThirdWave_Guest',
        location: 'Indiranagar 100ft Road, Bengaluru',
        downloadMbps: 58.4,
        uploadMbps: 22.0,
        pingMs: 21,
        jitterMs: 4,
        savedToMemory: true,
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        type: 'danger',
        title: 'Wi-Fi speed dropped significantly',
        message: 'Sambhram_WiFi at Sambhram College fell from 45 Mbps to 5 Mbps (-88.9%) with 120 ms ping.',
        timestamp: '18 mins ago',
        read: false,
        targetRoute: 'wifi-memory',
        networkId: 'net-sambhram',
      },
      {
        id: 'notif-2',
        type: 'info',
        title: 'Previously visited network detected in saved history',
        message: 'Sambhram_WiFi matches your recorded baseline from 2 days ago at Sambhram College.',
        timestamp: '22 mins ago',
        read: false,
        targetRoute: 'wifi-memory',
        networkId: 'net-sambhram',
      },
      {
        id: 'notif-3',
        type: 'warn',
        title: 'Network identity needs verification',
        message: 'Captive portal on Sambhram_WiFi and NammaMetro_Free could not be cryptographically verified.',
        timestamp: '2 hours ago',
        read: false,
        targetRoute: 'safety-checker',
      },
      {
        id: 'notif-4',
        type: 'danger',
        title: 'Banking on an unverified public network is not recommended',
        message: 'Switch to cellular 4G/5G before using UPI, NetBanking, or college fee payment portals.',
        timestamp: 'Yesterday',
        read: false,
        targetRoute: 'security',
      },
    ],
    checklist: {
      'chk-https': true,
      'chk-autoconnect': true,
      'chk-mfa': true,
      'chk-updates': false,
      'chk-sharing': true,
      'chk-verify-ssid': false,
      'chk-banking-cellular': true,
      'chk-forget-net': false,
    },
    chatMessages: [
      {
        id: 'msg-welcome',
        sender: 'ai',
        timestamp: '09:45 AM',
        text: 'Hello Arjun. I am Wi-Fi Guardian AI. Ask me about public Wi-Fi risks, diagnosing sudden speed drops like Sambhram_WiFi (45 Mbps to 5 Mbps), or how to protect your accounts while commuting in Bengaluru.',
      },
    ],
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialData();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.networks)) return getInitialData();
    return parsed;
  } catch {
    return getInitialData();
  }
}

export const Store = {
  state: loadState(),

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors in restricted preview contexts
    }
    updateChromeCounters();
  },

  resetDemoData() {
    this.state = getInitialData();
    this.save();
  },

  getActiveNetwork() {
    return (
      this.state.networks.find((n) => n.id === this.state.activeNetworkId) ||
      this.state.networks[0] ||
      null
    );
  },

  setActiveNetwork(networkId) {
    this.state.activeNetworkId = networkId;
    this.save();
  },

  addMeasurement(payload) {
    const ssidClean = payload.ssid.trim();
    const locClean = payload.location.trim();
    const existing = this.state.networks.find(
      (n) =>
        n.ssid.toLowerCase() === ssidClean.toLowerCase() &&
        n.location.toLowerCase() === locClean.toLowerCase()
    );

    const newVisit = {
      id: `vis-${Date.now()}`,
      timestamp: payload.timestamp || new Date().toISOString(),
      downloadMbps: Number(payload.downloadMbps),
      uploadMbps: Number(payload.uploadMbps),
      pingMs: Number(payload.pingMs),
      safetyLevel: payload.safetyLevel || 'Medium Risk',
      safetySummary: payload.safetySummary || 'Manual measurement recorded',
      notes: payload.notes || '',
    };

    let targetNetwork;
    let comparison = null;

    if (existing) {
      const prevStats = computeNetworkStats(existing);
      existing.visits.push(newVisit);
      existing.visits.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      targetNetwork = existing;
      this.state.activeNetworkId = existing.id;

      const updatedStats = computeNetworkStats(existing);
      if (prevStats.latest && updatedStats.latest && updatedStats.changePct !== null) {
        comparison = updatedStats;
        const threshold = this.state.settings.speedDropThresholdPct;
        if (updatedStats.changePct <= -threshold) {
          this.pushNotification({
            type: 'danger',
            title: 'Wi-Fi speed dropped significantly',
            message: `${existing.ssid} at ${existing.location} dropped by ${Math.abs(updatedStats.changePct).toFixed(1)}% (${prevStats.latest.downloadMbps} Mbps to ${newVisit.downloadMbps} Mbps).`,
            targetRoute: 'wifi-memory',
            networkId: existing.id,
          });
        } else {
          this.pushNotification({
            type: 'info',
            title: 'Previously visited network detected in saved history',
            message: `Added new measurement for ${existing.ssid} at ${existing.location}.`,
            targetRoute: 'wifi-memory',
            networkId: existing.id,
          });
        }
      }
    } else {
      targetNetwork = {
        id: `net-${Date.now()}`,
        ssid: ssidClean,
        location: locClean,
        category: payload.category || 'Public',
        isOfficial: payload.isOfficial || 'Not sure',
        passwordProtected: payload.passwordProtected || 'Yes',
        portalPresent: payload.portalPresent || 'No',
        visits: [newVisit],
      };
      this.state.networks.unshift(targetNetwork);
      this.state.activeNetworkId = targetNetwork.id;
      this.pushNotification({
        type: 'info',
        title: 'New Wi-Fi location saved to memory',
        message: `${targetNetwork.ssid} at ${targetNetwork.location} recorded (${newVisit.downloadMbps} Mbps down).`,
        targetRoute: 'wifi-memory',
        networkId: targetNetwork.id,
      });
    }

    this.save();
    return { network: targetNetwork, visit: newVisit, comparison };
  },

  pushNotification({ type = 'info', title, message, targetRoute = 'dashboard', networkId = null }) {
    this.state.notifications.unshift({
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type,
      title,
      message,
      timestamp: 'Just now',
      read: false,
      targetRoute,
      networkId,
    });
    this.save();
    renderNotificationsPopover();
  },
};

/* ==========================================================================
   Shared Domain Computation & Formatting Helpers
   ========================================================================== */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function formatDateTime(isoStr) {
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return String(isoStr);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(isoStr) {
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return String(isoStr);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export function computeNetworkStats(network) {
  const visits = [...(network.visits || [])].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
  );
  const latest = visits[visits.length - 1] || null;
  const previous = visits.length >= 2 ? visits[visits.length - 2] : null;
  const first = visits[0] || null;

  let changePct = null;
  let uploadChangePct = null;
  let pingDelta = null;
  let status = 'Baseline';
  let statusTone = 'info';
  let alertExplanation =
    'Single measurement recorded. Log a second visit at this location to enable historical speed drop detection.';

  if (latest && previous) {
    const prevDown = previous.downloadMbps || 0.1;
    changePct = ((latest.downloadMbps - prevDown) / prevDown) * 100;
    const prevUp = previous.uploadMbps || 0.1;
    uploadChangePct = ((latest.uploadMbps - prevUp) / prevUp) * 100;
    pingDelta = latest.pingMs - previous.pingMs;

    const dropThreshold = Store.state.settings.speedDropThresholdPct;

    if (changePct <= -50 || (changePct <= -dropThreshold && latest.pingMs >= Store.state.settings.highPingThresholdMs)) {
      status = 'Critical Speed Drop';
      statusTone = 'danger';
      alertExplanation = `${network.ssid} at ${network.location} dropped by ${Math.abs(changePct).toFixed(1)}% (from ${previous.downloadMbps} Mbps to ${latest.downloadMbps} Mbps) while ping rose to ${latest.pingMs} ms. This pattern indicates heavy AP congestion, ISP throttling, or possible rogue repeater interference. Avoid sensitive logins until verified.`;
    } else if (changePct <= -dropThreshold) {
      status = 'Performance Degraded';
      statusTone = 'warn';
      alertExplanation = `Download speed decreased by ${Math.abs(changePct).toFixed(1)}% compared to your previous visit (${previous.downloadMbps} Mbps to ${latest.downloadMbps} Mbps). Peak-hour user load or weak router signal at ${network.location} is likely.`;
    } else if (latest.safetyLevel === 'High Risk') {
      status = 'Security Risk';
      statusTone = 'danger';
      alertExplanation = `Throughput is stable, but this network lacks encryption or failed safety verification. Avoid banking or credential entry.`;
    } else {
      status = 'Stable';
      statusTone = 'safe';
      alertExplanation = `Speed remains within normal variance (${changePct >= 0 ? '+' : ''}${changePct.toFixed(1)}% vs previous visit) with acceptable latency (${latest.pingMs} ms).`;
    }
  } else if (latest && latest.safetyLevel === 'High Risk') {
    status = 'High Risk Network';
    statusTone = 'danger';
    alertExplanation = `This open network has only one visit logged and carries a High Risk assessment. Use cellular data for banking or authentication.`;
  }

  return {
    visits,
    latest,
    previous,
    first,
    changePct,
    uploadChangePct,
    pingDelta,
    status,
    statusTone,
    alertExplanation,
  };
}

export function getAlertCount() {
  let count = 0;
  for (const net of Store.state.networks) {
    const stats = computeNetworkStats(net);
    if (stats.statusTone === 'danger' || stats.statusTone === 'warn') {
      count += 1;
    }
  }
  return count;
}

export function renderStatusLabel(label, tone = 'info') {
  const iconSvg =
    tone === 'safe'
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 6 9 17l-5-5"/></svg>`
      : tone === 'warn'
        ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`
        : tone === 'danger'
          ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
          : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`;

  return `<span class="status-text status-${tone}">${iconSvg}<span>${escapeHtml(label)}</span></span>`;
}

export function safetyTone(level) {
  if (level === 'Low Risk') return 'safe';
  if (level === 'High Risk') return 'danger';
  return 'warn';
}

/* ==========================================================================
   Router, Sidebar, Search, Notifications, Modal, Toast & Settings
   ========================================================================== */

const ROUTES = {
  dashboard: { title: 'Dashboard', render: renderDashboard },
  'wifi-memory': { title: 'Wi-Fi Memory', render: renderWifiMemory },
  'speed-monitor': { title: 'Speed Monitor', render: renderSpeedMonitor },
  'safety-checker': { title: 'Safety Checker', render: renderSafetyChecker },
  assistant: { title: 'AI Assistant', render: renderAssistant },
  security: { title: 'Security Centre', render: renderSecurityCentre },
  settings: { title: 'Settings', render: renderSettings },
};

let currentRoute = 'dashboard';

export function navigateTo(route, options = {}) {
  if (!ROUTES[route]) route = 'dashboard';
  currentRoute = route;

  if (options.networkId) {
    Store.setActiveNetwork(options.networkId);
  }

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.route === route);
  });

  const titleEl = document.getElementById('page-title');
  if (titleEl) titleEl.textContent = ROUTES[route].title;

  // Close mobile sidebar drawer on navigation
  document.getElementById('app-shell')?.classList.remove('mobile-nav-open');
  document.getElementById('notifications-popover')?.classList.add('hidden');
  document.getElementById('global-search-dropdown')?.classList.add('hidden');

  const viewport = document.getElementById('main-viewport');
  if (viewport) {
    ROUTES[route].render(viewport, options);
    viewport.scrollTop = 0;
  }

  updateChromeCounters();
}

export function refreshCurrentView() {
  navigateTo(currentRoute);
}

function updateChromeCounters() {
  const memCount = document.getElementById('nav-memory-count');
  if (memCount) memCount.textContent = String(Store.state.networks.length);

  const unread = Store.state.notifications.filter((n) => !n.read).length;
  const badge = document.getElementById('notifications-badge');
  if (badge) {
    badge.textContent = String(unread);
    badge.classList.toggle('empty', unread === 0);
  }
}

export function openModal(title, htmlContent, onMount = null) {
  const root = document.getElementById('modal-root');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  if (!root || !titleEl || !bodyEl) return;

  titleEl.textContent = title;
  bodyEl.innerHTML = htmlContent;
  root.classList.remove('hidden');

  if (typeof onMount === 'function') {
    onMount(bodyEl);
  }
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.classList.add('hidden');
}

export function showToast(message) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
  region.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3600);
}

function renderNotificationsPopover() {
  const list = document.getElementById('notifications-list');
  if (!list) return;

  const items = Store.state.notifications;
  if (!items.length) {
    list.innerHTML = `<div class="empty-state"><p>No active notifications.</p></div>`;
    return;
  }

  list.innerHTML = items
    .map(
      (n) => `
      <div class="notification-item ${n.read ? '' : 'unread'}" data-notif-id="${escapeHtml(n.id)}" role="button" tabindex="0">
        <div class="notification-top">
          <span class="notification-title">${escapeHtml(n.title)}</span>
          <span class="notification-time">${escapeHtml(n.timestamp)}</span>
        </div>
        <div class="notification-body">${escapeHtml(n.message)}</div>
        <div class="notification-actions-row">
          ${renderStatusLabel(n.type === 'danger' ? 'Action Recommended' : n.type === 'warn' ? 'Verify' : 'History Match', n.type)}
          <span class="text-btn">Open view</span>
        </div>
      </div>
    `
    )
    .join('');

  list.querySelectorAll('.notification-item').forEach((el) => {
    const activate = () => {
      const id = el.dataset.notifId;
      const item = Store.state.notifications.find((n) => n.id === id);
      if (item) {
        item.read = true;
        Store.save();
        renderNotificationsPopover();
        navigateTo(item.targetRoute || 'dashboard', { networkId: item.networkId || undefined });
      }
    };
    el.addEventListener('click', activate);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate();
      }
    });
  });
}

function renderSettings(container) {
  const { user, settings } = Store.state;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-copy">
        <span class="page-kicker">Workspace Configuration · Demonstration Mode</span>
        <h1 class="page-title">Settings &amp; Backend Integration</h1>
        <p class="page-subtitle">Configure alert thresholds, commuter profile details, and inspect the FastAPI + MySQL + Gemini integration layout.</p>
      </div>
      <div class="page-actions">
        <button id="reset-demo-btn" type="button" class="btn btn-secondary">Reset Demo Data</button>
      </div>
    </div>

    <div class="grid-2">
      <section class="surface">
        <div class="surface-header">
          <h2 class="surface-title">Alert Thresholds &amp; Commuter Profile</h2>
          <span class="surface-meta">Saved locally in browser</span>
        </div>

        <form id="settings-form" class="form-grid">
          <div class="form-field full">
            <label class="form-label" for="set-name">Student / Commuter Name</label>
            <input id="set-name" class="form-input" type="text" value="${escapeHtml(user.name)}" required />
          </div>

          <div class="form-field full">
            <label class="form-label" for="set-role">Academic / Commuter Role</label>
            <input id="set-role" class="form-input" type="text" value="${escapeHtml(user.role)}" required />
          </div>

          <div class="form-field">
            <label class="form-label" for="set-drop">Speed Drop Alert Threshold (%)</label>
            <input id="set-drop" class="form-input tabular" type="number" min="10" max="85" value="${settings.speedDropThresholdPct}" required />
            <span class="form-hint">Triggers an alert when speed falls by this percentage vs. previous visit.</span>
          </div>

          <div class="form-field">
            <label class="form-label" for="set-ping">High Latency Threshold (ms)</label>
            <input id="set-ping" class="form-input tabular" type="number" min="40" max="500" value="${settings.highPingThresholdMs}" required />
            <span class="form-hint">Flags unstable ping spikes on saved public networks.</span>
          </div>

          <div class="form-field full" style="margin-top: 6px;">
            <button type="submit" class="btn btn-primary">Save Preferences</button>
          </div>
        </form>
      </section>

      <section class="surface">
        <div class="surface-header">
          <h2 class="surface-title">Planned Backend Architecture</h2>
          <span class="surface-meta">FastAPI · MySQL · Google Gemini</span>
        </div>

        <p style="font-size: 13.5px; color: var(--text-muted); margin-bottom: 16px;">
          This prototype uses clean service adapters in <span class="tabular">js/app.js</span> so the planned Python FastAPI backend and MySQL database can be connected without rewriting UI components. All AI keys remain strictly server-side.
        </p>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Module</th>
                <th>FastAPI Endpoint</th>
                <th>State</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Wi-Fi Memory</td>
                <td class="tabular">/api/v1/wifi-memory</td>
                <td>${renderStatusLabel('Demo Mode', 'info')}</td>
              </tr>
              <tr>
                <td>Speed Monitor</td>
                <td class="tabular">/api/v1/speed-monitor/run</td>
                <td>${renderStatusLabel('Demo Mode', 'info')}</td>
              </tr>
              <tr>
                <td>Safety Checker</td>
                <td class="tabular">/api/v1/safety-checker/assess</td>
                <td>${renderStatusLabel('Demo Mode', 'info')}</td>
              </tr>
              <tr>
                <td>Gemini Assistant</td>
                <td class="tabular">/api/v1/assistant/chat</td>
                <td>${renderStatusLabel('Server Proxy Ready', 'safe')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  container.querySelector('#settings-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = container.querySelector('#set-name').value.trim();
    const role = container.querySelector('#set-role').value.trim();
    const drop = Number(container.querySelector('#set-drop').value);
    const ping = Number(container.querySelector('#set-ping').value);

    if (!name || !role || drop < 10 || ping < 40) {
      showToast('Please enter valid threshold and profile values.');
      return;
    }

    Store.state.user.name = name;
    Store.state.user.role = role;
    Store.state.settings.speedDropThresholdPct = drop;
    Store.state.settings.highPingThresholdMs = ping;
    Store.save();

    const nameEl = document.querySelector('.profile-name');
    if (nameEl) nameEl.textContent = name;
    showToast('Preferences saved.');
  });

  container.querySelector('#reset-demo-btn').addEventListener('click', () => {
    Store.resetDemoData();
    renderNotificationsPopover();
    refreshCurrentView();
    showToast('Demonstration dataset restored (Sambhram College & Bengaluru records).');
  });
}

function initGlobalListeners() {
  // Sidebar routes
  document.querySelectorAll('.nav-item, [data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const route = el.dataset.route || el.dataset.nav;
      if (route) navigateTo(route);
    });
  });

  // Desktop sidebar collapse
  document.getElementById('sidebar-collapse-btn')?.addEventListener('click', () => {
    document.getElementById('app-shell')?.classList.toggle('sidebar-collapsed');
  });

  // Mobile sidebar drawer
  document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
    document.getElementById('app-shell')?.classList.toggle('mobile-nav-open');
  });

  document.getElementById('sidebar-backdrop')?.addEventListener('click', () => {
    document.getElementById('app-shell')?.classList.remove('mobile-nav-open');
  });

  // Notifications popover toggle
  const notifBtn = document.getElementById('notifications-btn');
  const notifPopover = document.getElementById('notifications-popover');
  notifBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = notifPopover?.classList.toggle('hidden');
    notifBtn.setAttribute('aria-expanded', String(!isHidden));
    renderNotificationsPopover();
  });

  document.getElementById('mark-all-read-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    Store.state.notifications.forEach((n) => {
      n.read = true;
    });
    Store.save();
    renderNotificationsPopover();
    showToast('All alerts marked as read.');
  });

  // Profile button opens Settings
  document.getElementById('profile-btn')?.addEventListener('click', () => {
    navigateTo('settings');
  });

  // Global search on saved Wi-Fi Memory records
  const searchInput = document.getElementById('global-search-input');
  const searchDropdown = document.getElementById('global-search-dropdown');

  searchInput?.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) {
      searchDropdown.classList.add('hidden');
      searchDropdown.innerHTML = '';
      return;
    }

    const matches = Store.state.networks.filter(
      (n) =>
        n.ssid.toLowerCase().includes(q) ||
        n.location.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q)
    );

    if (!matches.length) {
      searchDropdown.innerHTML = `
        <div style="padding: 14px; font-size: 13px; color: var(--text-muted);">
          No saved Wi-Fi records match "${escapeHtml(searchInput.value.trim())}".
        </div>
      `;
    } else {
      searchDropdown.innerHTML = matches
        .map((n) => {
          const stats = computeNetworkStats(n);
          const down = stats.latest ? `${stats.latest.downloadMbps} Mbps` : '—';
          return `
            <button type="button" class="search-result-item" data-net-id="${escapeHtml(n.id)}">
              <span class="search-result-main">
                <span class="search-result-ssid">${escapeHtml(n.ssid)}</span>
                <span class="search-result-loc">${escapeHtml(n.location)} · ${stats.visits.length} visit(s)</span>
              </span>
              <span class="search-result-speed">${escapeHtml(down)}</span>
            </button>
          `;
        })
        .join('');

      searchDropdown.querySelectorAll('.search-result-item').forEach((item) => {
        item.addEventListener('click', () => {
          const netId = item.dataset.netId;
          searchDropdown.classList.add('hidden');
          searchInput.value = '';
          navigateTo('wifi-memory', { networkId: netId });
        });
      });
    }

    searchDropdown.classList.remove('hidden');
  });

  // Modal close handlers
  document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
  document.getElementById('modal-root')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-root') closeModal();
  });

  // Global click-outside for popovers
  document.addEventListener('click', (e) => {
    if (notifPopover && !notifPopover.contains(e.target) && !notifBtn.contains(e.target)) {
      notifPopover.classList.add('hidden');
      notifBtn?.setAttribute('aria-expanded', 'false');
    }
    if (searchDropdown && !searchDropdown.contains(e.target) && e.target !== searchInput) {
      searchDropdown.classList.add('hidden');
    }
  });

  // Expose quick modal trigger for dashboard/memory
  window.addEventListener('wga:open-add-measurement', (e) => {
    openAddMeasurementModal(e.detail || {});
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initGlobalListeners();
  renderNotificationsPopover();
  updateChromeCounters();
  navigateTo('dashboard');
});
