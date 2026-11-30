/**
 * Wi-Fi Guardian AI — Safety Checker Module
 * Evaluates user-reported Wi-Fi network traits transparently without claiming live packet scanning.
 * Never requests or stores Wi-Fi passwords.
 */

import {
  Store,
  escapeHtml,
  renderStatusLabel,
  safetyTone,
  showToast,
  navigateTo,
} from './app.js';

let lastAssessment = null;

export function renderSafetyChecker(container, options = {}) {
  const activeNet = Store.getActiveNetwork();
  const initialSsid = options.prefillSsid ?? activeNet?.ssid ?? '';
  const initialLoc = options.prefillLocation ?? activeNet?.location ?? '';

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-copy">
        <span class="page-kicker">Transparent Risk Assessment · Rule &amp; AI Guidance Prototype</span>
        <h1 class="page-title">Wi-Fi Safety Checker</h1>
        <p class="page-subtitle">
          Evaluate network security characteristics before signing in or transacting. This tool analyzes your reported observations and does not scan live wireless hardware or ask for your Wi-Fi password.
        </p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary btn-sm" data-preset="sambhram">Preset: Sambhram Portal</button>
        <button type="button" class="btn btn-secondary btn-sm" data-preset="banking-risk">Preset: Open Hotspot + Banking</button>
        <button type="button" class="btn btn-secondary btn-sm" data-preset="trusted-cafe">Preset: Verified Cafe</button>
      </div>
    </div>

    <div class="grid-2" style="align-items: start;">
      <!-- Assessment Input Form -->
      <section class="surface">
        <div class="surface-header">
          <div>
            <h2 class="surface-title">Network Details</h2>
            <span class="surface-meta">Never enter your actual Wi-Fi password</span>
          </div>
        </div>

        <form id="safety-form" class="form-grid" novalidate>
          <div class="form-field full">
            <label class="form-label" for="sc-ssid">Wi-Fi Network Name (SSID)</label>
            <input id="sc-ssid" class="form-input" type="text" placeholder="e.g. Sambhram_WiFi" value="${escapeHtml(initialSsid)}" required />
          </div>

          <div class="form-field full">
            <label class="form-label" for="sc-location">Location</label>
            <input id="sc-location" class="form-input" type="text" placeholder="e.g. Sambhram College, Bengaluru" value="${escapeHtml(initialLoc)}" required />
          </div>

          <div class="form-field">
            <span class="form-label">Password protected?</span>
            <div class="radio-group">
              <label class="radio-option"><input type="radio" name="protected" value="Yes" checked /><span>Yes</span></label>
              <label class="radio-option"><input type="radio" name="protected" value="No" /><span>No</span></label>
            </div>
          </div>

          <div class="form-field">
            <span class="form-label">Login portal present?</span>
            <div class="radio-group">
              <label class="radio-option"><input type="radio" name="portal" value="Yes" checked /><span>Yes</span></label>
              <label class="radio-option"><input type="radio" name="portal" value="No" /><span>No</span></label>
            </div>
          </div>

          <div class="form-field full">
            <span class="form-label">Is this an official venue network?</span>
            <div class="radio-group">
              <label class="radio-option"><input type="radio" name="official" value="Yes" /><span>Yes</span></label>
              <label class="radio-option"><input type="radio" name="official" value="No" /><span>No</span></label>
              <label class="radio-option"><input type="radio" name="official" value="Not sure" checked /><span>Not sure</span></label>
            </div>
          </div>

          <div class="form-field full">
            <span class="form-label">Does the portal request personal or financial info?</span>
            <div class="radio-group">
              <label class="radio-option"><input type="radio" name="sensitivePortal" value="Yes" /><span>Yes</span></label>
              <label class="radio-option"><input type="radio" name="sensitivePortal" value="No" checked /><span>No</span></label>
              <label class="radio-option"><input type="radio" name="sensitivePortal" value="Not sure" /><span>Not sure</span></label>
            </div>
          </div>

          <div class="form-field full">
            <label class="form-label" for="sc-activity">Intended Activity</label>
            <select id="sc-activity" class="form-select">
              <option value="Browsing">General Web Browsing</option>
              <option value="Social Media">Social Media</option>
              <option value="Banking">Banking / UPI / Financial Payment</option>
              <option value="Work">College Portal / Work / Git</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div id="sc-error" class="form-error full hidden"></div>

          <div class="form-field full" style="display: flex; flex-direction: row; justify-content: space-between; align-items: center; gap: 12px; margin-top: 4px;">
            <span style="font-size: 12px; color: var(--text-dim);">Prototype rule-based assessment</span>
            <button type="submit" class="btn btn-primary">Assess Network Risk</button>
          </div>
        </form>
      </section>

      <!-- Assessment Output Screen -->
      <section class="surface" id="sc-result-panel">
        ${lastAssessment ? renderAssessmentResult(lastAssessment) : renderInitialSafetyPlaceholder()}
      </section>
    </div>
  `;

  // Presets
  container.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => applyPreset(container, btn.dataset.preset));
  });

  // Form submit
  container.querySelector('#safety-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const ssid = container.querySelector('#sc-ssid').value.trim();
    const location = container.querySelector('#sc-location').value.trim();
    const passwordProtected = container.querySelector('input[name="protected"]:checked')?.value || 'Yes';
    const portalPresent = container.querySelector('input[name="portal"]:checked')?.value || 'No';
    const official = container.querySelector('input[name="official"]:checked')?.value || 'Not sure';
    const sensitivePortal = container.querySelector('input[name="sensitivePortal"]:checked')?.value || 'No';
    const activity = container.querySelector('#sc-activity').value;
    const errEl = container.querySelector('#sc-error');

    if (!ssid || !location) {
      errEl.textContent = 'Please provide both the Wi-Fi network name and your current location.';
      errEl.classList.remove('hidden');
      return;
    }

    errEl.classList.add('hidden');
    lastAssessment = evaluateRisk({
      ssid,
      location,
      passwordProtected,
      portalPresent,
      official,
      sensitivePortal,
      activity,
    });

    const resultHost = container.querySelector('#sc-result-panel');
    resultHost.innerHTML = renderAssessmentResult(lastAssessment);
    wireResultButtons(resultHost);

    if (lastAssessment.level === 'High Risk') {
      Store.pushNotification({
        type: 'danger',
        title: `High risk detected for ${ssid}`,
        message: `${activity} is not recommended on ${ssid} at ${location}. Switch to mobile data.`,
        targetRoute: 'safety-checker',
      });
    }
    showToast(`Safety assessment complete: ${lastAssessment.level}.`);
  });

  if (lastAssessment) {
    wireResultButtons(container.querySelector('#sc-result-panel'));
  }
}

function applyPreset(container, preset) {
  const ssid = container.querySelector('#sc-ssid');
  const loc = container.querySelector('#sc-location');
  const act = container.querySelector('#sc-activity');

  const setRadio = (name, val) => {
    const el = container.querySelector(`input[name="${name}"][value="${val}"]`);
    if (el) el.checked = true;
  };

  if (preset === 'sambhram') {
    ssid.value = 'Sambhram_WiFi';
    loc.value = 'Sambhram College, Jalahalli East';
    setRadio('protected', 'Yes');
    setRadio('portal', 'Yes');
    setRadio('official', 'Not sure');
    setRadio('sensitivePortal', 'No');
    act.value = 'Work';
  } else if (preset === 'banking-risk') {
    ssid.value = 'Free_Metro_Fast_5G';
    loc.value = 'Majestic Bus Stand, Bengaluru';
    setRadio('protected', 'No');
    setRadio('portal', 'Yes');
    setRadio('official', 'No');
    setRadio('sensitivePortal', 'Yes');
    act.value = 'Banking';
  } else if (preset === 'trusted-cafe') {
    ssid.value = 'ThirdWave_Guest';
    loc.value = 'Indiranagar 100ft Road, Bengaluru';
    setRadio('protected', 'Yes');
    setRadio('portal', 'No');
    setRadio('official', 'Yes');
    setRadio('sensitivePortal', 'No');
    act.value = 'Browsing';
  }
  showToast('Preset values loaded. Click Assess Network Risk.');
}

function evaluateRisk(input) {
  let score = 0;
  const observations = [];
  const reasons = [];
  const precautions = [];
  const unverified = [
    'Router hardware MAC / BSSID authenticity (cannot verify against evil-twin access points in browser)',
    'Wireless encryption protocol strength (WPA3 vs. legacy WPA2/WEP cipher inspection)',
    'Presence of local ARP spoofing or active Man-in-the-Middle traffic interception',
    'DNS integrity and SSL certificate pinning at the gateway router',
  ];

  if (input.passwordProtected === 'No') {
    score += 35;
    observations.push('Network has no Wi-Fi password protection (open broadcast).');
    reasons.push('Unencrypted open Wi-Fi allows nearby attackers on the same channel to observe unencrypted traffic or spoof gateway responses.');
    precautions.push('Avoid entering any credentials; enable HTTPS-Only mode or switch to cellular data.');
  } else {
    observations.push('Network requires a Wi-Fi passphrase before joining.');
  }

  if (input.official === 'No') {
    score += 35;
    observations.push('Network is reported as unofficial or unconfirmed by the venue.');
    reasons.push('Unofficial hotspots in busy public spaces can be rogue or evil-twin access points mimicking nearby venues.');
    precautions.push('Disconnect immediately and verify the exact official SSID with venue or campus IT staff.');
  } else if (input.official === 'Not sure') {
    score += 18;
    observations.push('Network ownership has not been verified with venue staff.');
    reasons.push('Lookalike SSID names (e.g., adding "Free" or "_5G") are commonly used to lure commuters onto unverified routers.');
    precautions.push('Confirm the official Wi-Fi name on signage or with campus/cafe staff.');
  } else {
    observations.push('Network reported as official for this venue.');
  }

  if (input.portalPresent === 'Yes') {
    score += 10;
    observations.push('Captive login portal is present before internet access.');
    if (input.sensitivePortal === 'Yes') {
      score += 40;
      observations.push('Portal requests personal or financial details.');
      reasons.push('Legitimate campus or transit Wi-Fi portals rarely require card details, bank PINs, or sensitive identity numbers.');
      precautions.push('Do not submit financial or personal identity data on the captive portal; close the page and disconnect.');
    } else if (input.sensitivePortal === 'Not sure') {
      score += 15;
      observations.push('Portal data collection scope is uncertain.');
      precautions.push('Inspect the portal URL bar for valid HTTPS and avoid reusing passwords.');
    }
  }

  if (input.activity === 'Banking') {
    score += 30;
    observations.push('Intended activity involves Banking, UPI, or financial payments.');
    reasons.push('Financial transactions require high-trust transport integrity; public routers carry elevated session hijacking risk.');
    precautions.push('Switch to mobile 4G/5G cellular data before opening banking apps or UPI.');
  } else if (input.activity === 'Work') {
    score += 10;
    observations.push('Intended activity involves college/work credentials or source code.');
    precautions.push('Ensure Multi-Factor Authentication (MFA) and SSH/HTTPS verification are active.');
  }

  // Check if saved in Wi-Fi memory with known alert
  const memoryMatch = Store.state.networks.find(
    (n) => n.ssid.toLowerCase() === input.ssid.toLowerCase()
  );
  if (memoryMatch) {
    observations.push(`Found "${memoryMatch.ssid}" in your Wi-Fi Memory (${memoryMatch.visits.length} historical visit(s)).`);
  }

  let level = 'Low Risk';
  if (score >= 55) {
    level = 'High Risk';
  } else if (score >= 25) {
    level = 'Medium Risk';
  }

  if (!reasons.length) {
    reasons.push('Network is password-protected, confirmed as official, and used for low-sensitivity browsing.');
  }

  if (!precautions.length) {
    precautions.push('Keep OS firewall active, verify HTTPS lock icons, and forget the network after leaving.');
  }

  return {
    ...input,
    level,
    score,
    observations,
    reasons,
    precautions,
    unverified,
    evaluatedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  };
}

function renderInitialSafetyPlaceholder() {
  return `
    <div class="empty-state" style="padding: 46px 20px;">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" stroke-width="1.8">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
      <h3 style="font-size: 16px;">Ready to Assess Network Risk</h3>
      <p style="max-width: 42ch;">
        Fill out the form or choose a preset on the top right to generate risk reasoning, security observations, and verification boundaries.
      </p>
    </div>
  `;
}

function renderAssessmentResult(res) {
  const tone = safetyTone(res.level);
  return `
    <div class="surface-header" style="margin-bottom: 14px;">
      <div>
        <span class="surface-meta">Assessment Result · ${escapeHtml(res.evaluatedAt)}</span>
        <h2 class="surface-title" style="margin-top: 2px;">${escapeHtml(res.ssid)} at ${escapeHtml(res.location)}</h2>
      </div>
      ${renderStatusLabel(res.level, tone)}
    </div>

    <div class="alert-callout ${tone}" style="margin-bottom: 18px;">
      <div class="alert-callout-content">
        <div class="alert-callout-title">${escapeHtml(res.level)} · Intended Activity: ${escapeHtml(res.activity)}</div>
        <div class="alert-callout-desc">${escapeHtml(res.reasons[0])}</div>
      </div>
    </div>

    <div style="display: flex; flex-direction: column; gap: 16px; font-size: 13.5px;">
      <div>
        <h3 style="font-size: 14px; font-weight: 600; margin-bottom: 6px;">Security Observations</h3>
        <ul style="margin: 0 0 0 18px; color: var(--text-secondary); display: flex; flex-direction: column; gap: 4px;">
          ${res.observations.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}
        </ul>
      </div>

      <div>
        <h3 style="font-size: 14px; font-weight: 600; margin-bottom: 6px;">Reasons for This Assessment</h3>
        <ul style="margin: 0 0 0 18px; color: var(--text-secondary); display: flex; flex-direction: column; gap: 4px;">
          ${res.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
        </ul>
      </div>

      <div>
        <h3 style="font-size: 14px; font-weight: 600; margin-bottom: 6px;">Recommended Precautions</h3>
        <ul style="margin: 0 0 0 18px; color: var(--accent-cyan); display: flex; flex-direction: column; gap: 4px;">
          ${res.precautions.map((p) => `<li><span style="color: var(--text-secondary);">${escapeHtml(p)}</span></li>`).join('')}
        </ul>
      </div>

      <div style="border-top: 1px solid var(--border-hairline); padding-top: 14px;">
        <h3 style="font-size: 14px; font-weight: 600; color: var(--text-muted); margin-bottom: 6px;">Information That Could Not Be Verified</h3>
        <ul style="margin: 0 0 0 18px; color: var(--text-dim); font-size: 12.5px; display: flex; flex-direction: column; gap: 4px;">
          ${res.unverified.map((u) => `<li>${escapeHtml(u)}</li>`).join('')}
        </ul>
      </div>

      <div style="display: flex; gap: 10px; flex-wrap: wrap; padding-top: 6px;">
        <button id="sc-save-to-memory-btn" type="button" class="btn btn-secondary btn-sm">Log Network to Wi-Fi Memory</button>
        <button id="sc-ask-ai-btn" type="button" class="btn btn-ghost btn-sm">Ask AI Assistant</button>
      </div>
    </div>
  `;
}

function wireResultButtons(host) {
  host.querySelector('#sc-save-to-memory-btn')?.addEventListener('click', () => {
    if (!lastAssessment) return;
    window.dispatchEvent(
      new CustomEvent('wga:open-add-measurement', {
        detail: {
          ssid: lastAssessment.ssid,
          location: lastAssessment.location,
        },
      })
    );
  });

  host.querySelector('#sc-ask-ai-btn')?.addEventListener('click', () => {
    if (!lastAssessment) return;
    navigateTo('assistant', {
      prefillQuestion: `I assessed ${lastAssessment.ssid} at ${lastAssessment.location} as ${lastAssessment.level} for ${lastAssessment.activity}. What precautions should I follow?`,
    });
  });
}
