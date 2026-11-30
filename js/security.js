/**
 * Wi-Fi Guardian AI — Security Centre Module
 * Interactive device safety checklist with progress tracking, Bengaluru public Wi-Fi
 * threat awareness guides, active alerts, and emergency response protocol.
 */

import {
  Store,
  escapeHtml,
  renderStatusLabel,
  showToast,
  navigateTo,
} from './app.js';

const CHECKLIST_ITEMS = [
  {
    id: 'chk-https',
    title: 'Enable HTTPS-Only Mode in browser',
    desc: 'Forces encrypted TLS connections and blocks silent downgrade attacks on public routers.',
  },
  {
    id: 'chk-autoconnect',
    title: 'Turn off Auto-Connect to public Wi-Fi',
    desc: 'Prevents your phone or laptop from automatically joining lookalike SSIDs while commuting.',
  },
  {
    id: 'chk-mfa',
    title: 'Enable Multi-Factor Authentication (MFA)',
    desc: 'Protects student email, GitHub, and banking accounts even if a session credential is exposed.',
  },
  {
    id: 'chk-updates',
    title: 'Verify OS & browser security patches are current',
    desc: 'Patches known Wi-Fi stack and TLS vulnerabilities before using shared networks.',
  },
  {
    id: 'chk-sharing',
    title: 'Disable File Sharing & Nearby Discovery',
    desc: 'Set Wi-Fi profile to Public Network and turn off SMB/AirDrop discovery in cafes or campuses.',
  },
  {
    id: 'chk-verify-ssid',
    title: 'Confirm exact SSID spelling with campus or cafe staff',
    desc: 'Guards against Evil Twin hotspots using names like "Free_WiFi_5G".',
  },
  {
    id: 'chk-banking-cellular',
    title: 'Use 4G/5G mobile data for UPI & NetBanking',
    desc: 'Never authorize financial payments over unverified campus, bus stand, or metro Wi-Fi.',
  },
  {
    id: 'chk-forget-net',
    title: 'Forget temporary hotspots after leaving',
    desc: 'Removes saved SSID probes so attackers cannot spoof that network name later.',
  },
];

let activeGuideTab = 'banking';

const GUIDE_SECTIONS = {
  banking: {
    title: 'Banking & UPI Safety on Public Wi-Fi',
    points: [
      'Always switch from public Wi-Fi to your SIM 4G/5G connection before opening UPI, NetBanking, or college fee portals.',
      'Never enter debit/credit card numbers, CVV, or bank OTPs into a Wi-Fi captive login portal.',
      'Check for the padlock icon and exact bank domain spelling before logging in.',
      'Enable instant SMS/email alerts for every transaction so unauthorized activity is spotted immediately.',
    ],
  },
  portals: {
    title: 'Fake Login Portal (Captive Portal) Awareness',
    points: [
      'Authentic campus or metro captive portals only ask for a student ID, OTP, or voucher code—never your personal Google password or bank details.',
      'Be wary of portals that prompt you to download a "Wi-Fi Security Update", `.apk`, or configuration profile.',
      'If a portal redirects to an insecure `http://` address asking for social media credentials, close the tab and disconnect.',
    ],
  },
  suspicious: {
    title: 'Spotting Suspicious Networks',
    points: [
      'Watch out for duplicate SSIDs at the same venue (e.g., `Sambhram_WiFi` alongside `Sambhram_Free_Fast`).',
      'Sudden speed drops (such as 45 Mbps falling to 5 Mbps) paired with ping spikes above 100 ms can signal congested or proxied repeaters.',
      'Open networks with zero password protection in crowded Bengaluru transit hubs carry High Risk.',
    ],
  },
  https: {
    title: 'HTTPS & Multi-Factor Authentication (MFA)',
    points: [
      'Enable "Always use secure connections" (HTTPS-Only) in Chrome, Edge, Firefox, or Safari settings.',
      'Prefer authenticator-app MFA or passkeys over SMS OTPs when authenticating on unfamiliar networks.',
      'Log out of sensitive dashboards when finished rather than leaving sessions open on shared hotspots.',
    ],
  },
};

export function renderSecurityCentre(container) {
  const checklistState = Store.state.checklist || {};
  const completedCount = CHECKLIST_ITEMS.filter((item) => Boolean(checklistState[item.id])).length;
  const pct = Math.round((completedCount / CHECKLIST_ITEMS.length) * 100);
  const currentGuide = GUIDE_SECTIONS[activeGuideTab] || GUIDE_SECTIONS.banking;

  const activeAlerts = Store.state.notifications.filter((n) => n.type === 'danger' || n.type === 'warn');

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-copy">
        <span class="page-kicker">Preventive Hygiene · Commuter &amp; Campus Protection</span>
        <h1 class="page-title">Security Centre</h1>
        <p class="page-subtitle">
          Complete your device hardening checklist, review Bengaluru public Wi-Fi threat guides, and follow emergency steps if you connected to an untrusted hotspot.
        </p>
      </div>
      <div class="page-actions">
        <button id="sec-open-checker" type="button" class="btn btn-primary">Open Safety Checker</button>
      </div>
    </div>

    <div class="grid-2" style="align-items: start;">
      <!-- Interactive Device Safety Checklist -->
      <section class="surface">
        <div class="surface-header" style="margin-bottom: 12px;">
          <div>
            <h2 class="surface-title">Device Safety Checklist</h2>
            <span class="surface-meta">Interactive progress saved automatically</span>
          </div>
          <span class="tabular" style="font-size: 14px; font-weight: 600; color: ${pct === 100 ? 'var(--status-safe)' : 'var(--accent-cyan)'};">
            ${completedCount} / ${CHECKLIST_ITEMS.length} (${pct}%)
          </span>
        </div>

        <div class="progress-track" style="margin-bottom: 14px;" aria-label="Checklist completion progress">
          <div class="progress-fill" style="width: ${pct}%;"></div>
        </div>

        <div class="checklist-items">
          ${CHECKLIST_ITEMS.map((item) => {
            const checked = Boolean(checklistState[item.id]);
            return `
              <label class="checklist-row ${checked ? 'checked' : ''}">
                <input type="checkbox" class="checklist-checkbox" data-chk-id="${escapeHtml(item.id)}" ${checked ? 'checked' : ''} />
                <span class="checklist-text">
                  <span class="checklist-title">${escapeHtml(item.title)}</span>
                  <span class="checklist-desc">${escapeHtml(item.desc)}</span>
                </span>
              </label>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Threat Guides + Active Alerts + Emergency Guidance -->
      <div style="display: flex; flex-direction: column; gap: 20px;">
        <section class="surface">
          <div class="surface-header" style="margin-bottom: 14px;">
            <h2 class="surface-title">Security Awareness Guides</h2>
          </div>

          <div class="segmented-control" role="tablist" aria-label="Security guide topics" style="margin-bottom: 16px;">
            <button type="button" class="segment-btn ${activeGuideTab === 'banking' ? 'active' : ''}" data-guide-tab="banking">Banking</button>
            <button type="button" class="segment-btn ${activeGuideTab === 'portals' ? 'active' : ''}" data-guide-tab="portals">Fake Portals</button>
            <button type="button" class="segment-btn ${activeGuideTab === 'suspicious' ? 'active' : ''}" data-guide-tab="suspicious">Suspicious Wi-Fi</button>
            <button type="button" class="segment-btn ${activeGuideTab === 'https' ? 'active' : ''}" data-guide-tab="https">HTTPS &amp; MFA</button>
          </div>

          <h3 style="font-size: 15.5px; font-weight: 600; margin-bottom: 10px;">${escapeHtml(currentGuide.title)}</h3>
          <ul style="margin: 0 0 0 18px; color: var(--text-secondary); font-size: 13.5px; display: flex; flex-direction: column; gap: 8px; line-height: 1.55;">
            ${currentGuide.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}
          </ul>
        </section>

        <!-- Active Security Alerts -->
        <section class="surface">
          <div class="surface-header" style="margin-bottom: 12px;">
            <h2 class="surface-title">Active Security Alerts</h2>
            <span class="surface-meta tabular">${activeAlerts.length} active</span>
          </div>
          <div style="display: flex; flex-direction: column; gap: 10px;">
            ${
              activeAlerts.length
                ? activeAlerts
                    .slice(0, 3)
                    .map(
                      (al) => `
                    <div class="alert-callout ${al.type}">
                      <div class="alert-callout-content">
                        <div class="alert-callout-title">${escapeHtml(al.title)}</div>
                        <div class="alert-callout-desc">${escapeHtml(al.message)}</div>
                      </div>
                    </div>
                  `
                    )
                    .join('')
                : `<p style="font-size: 13.5px; color: var(--text-muted);">No critical security alerts at this time.</p>`
            }
          </div>
        </section>

        <!-- Emergency Guidance -->
        <section class="surface">
          <div class="surface-header" style="margin-bottom: 10px;">
            <div>
              <h2 class="surface-title">Emergency Guidance</h2>
              <span class="surface-meta">If you suspect credential exposure on public Wi-Fi</span>
            </div>
            ${renderStatusLabel('Immediate Steps', 'danger')}
          </div>
          <ol style="margin: 0 0 0 18px; color: var(--text-secondary); font-size: 13.5px; display: flex; flex-direction: column; gap: 6px; line-height: 1.5;">
            <li>Disconnect from the Wi-Fi network immediately and select <strong>Forget Network</strong>.</li>
            <li>Switch to mobile 4G/5G data and change passwords for any accounts accessed during the session.</li>
            <li>Sign out of all active browser sessions and verify recent login activity.</li>
            <li>Contact your bank immediately if any financial details were entered on an unverified portal.</li>
          </ol>
        </section>
      </div>
    </div>
  `;

  container.querySelector('#sec-open-checker')?.addEventListener('click', () => {
    navigateTo('safety-checker');
  });

  container.querySelectorAll('.checklist-checkbox').forEach((chk) => {
    chk.addEventListener('change', () => {
      const id = chk.dataset.chkId;
      Store.state.checklist[id] = chk.checked;
      Store.save();
      renderSecurityCentre(container);
      if (chk.checked) {
        showToast('Checklist item completed.');
      }
    });
  });

  container.querySelectorAll('[data-guide-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeGuideTab = btn.dataset.guideTab;
      renderSecurityCentre(container);
    });
  });
}
