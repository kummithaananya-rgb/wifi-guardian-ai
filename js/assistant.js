/**
 * Wi-Fi Guardian AI — Conversational Assistant Module
 * Demonstration chat interface wired for future Python FastAPI -> Google Gemini API backend.
 * Zero API keys are stored in frontend code.
 */

import {
  Store,
  ApiClient,
  escapeHtml,
  computeNetworkStats,
  showToast,
} from './app.js';

const SUGGESTED_QUESTIONS = [
  'Is public Wi-Fi safe for banking?',
  'How can I identify fake Wi-Fi?',
  'Why is my Wi-Fi speed decreasing?',
  'What should I do if I connect to suspicious Wi-Fi?',
  'How can I protect my device?',
];

let isThinking = false;

export function renderAssistant(container, options = {}) {
  const messages = Store.state.chatMessages;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-copy">
        <span class="page-kicker">Demonstration Responses · Prepared for FastAPI + Google Gemini API</span>
        <h1 class="page-title">Wi-Fi Guardian AI Assistant</h1>
        <p class="page-subtitle">
          Ask plain-language questions about public hotspot risks, captive portals, or why your saved network speed dropped compared to previous visits.
        </p>
      </div>
      <div class="page-actions">
        <button id="ai-clear-btn" type="button" class="btn btn-secondary btn-sm">Clear Chat</button>
      </div>
    </div>

    <div class="chat-layout">
      <!-- Chat Surface -->
      <section class="surface chat-surface">
        <div class="chat-header">
          <div>
            <h2 class="surface-title">Wi-Fi Guardian AI</h2>
            <span class="surface-meta">Endpoint: <span class="tabular">${escapeHtml(ApiClient.endpoints.assistantChat)}</span> (Demo Mode)</span>
          </div>
          <span style="font-size: 12px; color: var(--accent-cyan);">Context-aware with Wi-Fi Memory</span>
        </div>

        <div id="ai-messages-host" class="chat-messages" aria-live="polite">
          ${messages.map((m) => renderChatBubble(m)).join('')}
          ${
            isThinking
              ? `<div class="chat-bubble ai">
                  <span style="color: var(--accent-cyan); font-size: 13px;">Analyzing your network context...</span>
                </div>`
              : ''
          }
        </div>

        <form id="ai-chat-form" class="chat-composer">
          <input
            id="ai-chat-input"
            type="text"
            class="form-input"
            placeholder="Ask a Wi-Fi safety or performance question..."
            autocomplete="off"
            required
          />
          <button type="submit" class="btn btn-primary" ${isThinking ? 'disabled' : ''}>Send</button>
        </form>
      </section>

      <!-- Suggested Questions Sidebar -->
      <aside class="surface">
        <div class="surface-header" style="margin-bottom: 12px;">
          <div>
            <h2 class="surface-title">Suggested Questions</h2>
            <span class="surface-meta">Click any prompt to ask</span>
          </div>
        </div>
        <div class="prompt-list">
          ${SUGGESTED_QUESTIONS.map(
            (q) => `
              <button type="button" class="prompt-btn" data-prompt="${escapeHtml(q)}">
                ${escapeHtml(q)}
              </button>
            `
          ).join('')}
        </div>

        <hr class="hairline-divider" />

        <div style="font-size: 12.5px; color: var(--text-muted); line-height: 1.55;">
          <strong style="color: var(--text-secondary); display: block; margin-bottom: 4px;">Architecture Note</strong>
          In production, prompts and sanitized Wi-Fi Memory summaries are posted to the FastAPI backend, which calls the Google Gemini API using server-side credentials.
        </div>
      </aside>
    </div>
  `;

  const host = container.querySelector('#ai-messages-host');
  if (host) host.scrollTop = host.scrollHeight;

  container.querySelectorAll('[data-prompt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      submitUserQuestion(container, btn.dataset.prompt);
    });
  });

  container.querySelector('#ai-chat-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = container.querySelector('#ai-chat-input');
    const text = input?.value.trim();
    if (!text) return;
    input.value = '';
    submitUserQuestion(container, text);
  });

  container.querySelector('#ai-clear-btn')?.addEventListener('click', () => {
    Store.state.chatMessages = [
      {
        id: `msg-${Date.now()}`,
        sender: 'ai',
        timestamp: formatNowTime(),
        text: 'Conversation cleared. Ask me about public Wi-Fi safety, captive portals, or speed drops recorded in your Wi-Fi Memory.',
      },
    ];
    Store.save();
    renderAssistant(container);
    showToast('Chat history cleared.');
  });

  if (options.prefillQuestion) {
    const prefill = options.prefillQuestion;
    options.prefillQuestion = null;
    submitUserQuestion(container, prefill);
  }
}

function renderChatBubble(msg) {
  const isUser = msg.sender === 'user';
  const bulletsHtml =
    msg.bullets && msg.bullets.length
      ? `<ul>${msg.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
      : '';

  return `
    <div class="chat-bubble ${isUser ? 'user' : 'ai'}">
      <div class="chat-bubble-meta">${isUser ? 'You' : 'Wi-Fi Guardian AI'} · ${escapeHtml(msg.timestamp)}</div>
      <div>${escapeHtml(msg.text)}</div>
      ${bulletsHtml}
    </div>
  `;
}

async function submitUserQuestion(container, text) {
  if (isThinking) return;

  Store.state.chatMessages.push({
    id: `msg-u-${Date.now()}`,
    sender: 'user',
    timestamp: formatNowTime(),
    text,
  });
  isThinking = true;
  Store.save();
  renderAssistant(container);

  // Prepared async boundary for future FastAPI -> Gemini backend call
  await ApiClient.request('/assistant/chat', {
    method: 'POST',
    body: JSON.stringify({ message: text }),
  });

  setTimeout(() => {
    const reply = generateDemoReply(text);
    Store.state.chatMessages.push({
      id: `msg-ai-${Date.now()}`,
      sender: 'ai',
      timestamp: formatNowTime(),
      text: reply.text,
      bullets: reply.bullets,
    });
    isThinking = false;
    Store.save();
    renderAssistant(container);
  }, 520);
}

function generateDemoReply(query) {
  const q = query.toLowerCase();

  if (q.includes('banking') || q.includes('upi') || q.includes('payment')) {
    return {
      text: 'No — public Wi-Fi is generally not recommended for mobile banking, UPI transfers, or net-banking logins, especially on unverified campus, cafe, or metro networks.',
      bullets: [
        'Switch briefly to 4G/5G cellular data before opening any banking or UPI app.',
        'If a captive portal asks for debit card, Aadhaar, or bank OTP details, disconnect immediately.',
        'Enable Multi-Factor Authentication (MFA) and transaction SMS/app alerts on all accounts.',
      ],
    };
  }

  if (q.includes('fake') || q.includes('evil twin') || q.includes('identify')) {
    return {
      text: 'Fake or "Evil Twin" Wi-Fi hotspots mimic legitimate Bengaluru campus or transit names to intercept traffic. Look for these warning signs before connecting:',
      bullets: [
        'Slightly altered SSID spelling (for example, "Sambhram_Free_5G" alongside "Sambhram_WiFi").',
        'An open network with no password that suddenly presents a login page asking for email passwords or personal details.',
        'Repeated disconnects followed by prompts to re-enter credentials or install a configuration profile.',
        'Sudden severe speed drops or high ping compared to your baseline recorded in Wi-Fi Memory.',
      ],
    };
  }

  if (q.includes('speed') || q.includes('slow') || q.includes('decreasing') || q.includes('drop') || q.includes('sambhram')) {
    const sambhram = Store.state.networks.find((n) => n.ssid.toLowerCase().includes('sambhram'));
    const stats = sambhram ? computeNetworkStats(sambhram) : null;
    const contextLine =
      stats && stats.previous && stats.latest
        ? `For example, in your Wi-Fi Memory, ${sambhram.ssid} at ${sambhram.location} dropped from ${stats.previous.downloadMbps} Mbps to ${stats.latest.downloadMbps} Mbps (${Math.abs(stats.changePct).toFixed(1)}% drop) with ping rising to ${stats.latest.pingMs} ms.`
        : 'Comparing current speeds against previous visits at the same location helps separate normal slowness from sudden anomalies.';

    return {
      text: `A sudden Wi-Fi speed drop at a familiar location usually points to one of four causes. ${contextLine}`,
      bullets: [
        'Peak-hour access point congestion (common in college blocks, libraries, and Majestic Metro during rush hours).',
        'Per-device bandwidth throttling enforced by the campus or venue router.',
        'Physical signal attenuation or connecting to a weaker 2.4 GHz repeater instead of 5 GHz.',
        'Traffic interception or rogue repeater interference — verify network identity if ping spikes above 100 ms.',
      ],
    };
  }

  if (q.includes('suspicious') || q.includes('compromised') || q.includes('connect to')) {
    return {
      text: 'If you suspect you connected to a suspicious or fake public Wi-Fi hotspot, take these steps right away:',
      bullets: [
        'Turn off Wi-Fi and click "Forget This Network" in your OS/phone settings so your device never auto-reconnects.',
        'Switch to mobile data and immediately change passwords for any accounts you logged into during that session.',
        'Close any unexpected captive portal tabs and never download certificates or APKs prompted by a login page.',
        'Review recent account sign-in activity and confirm MFA is active.',
      ],
    };
  }

  if (q.includes('protect') || q.includes('device') || q.includes('safe')) {
    return {
      text: 'Following a few consistent habits protects your laptop and phone on public networks across Bengaluru:',
      bullets: [
        'Disable "Auto-Join" for open and public Wi-Fi networks in device settings.',
        'Enable HTTPS-Only Mode in your browser so unencrypted HTTP pages trigger warnings.',
        'Keep file sharing, AirDrop/Nearby Share, and local network discovery turned off in public places.',
        'Use Wi-Fi Memory to track baseline performance and Safety Checker before sensitive sessions.',
      ],
    };
  }

  return {
    text: 'Based on Wi-Fi Guardian AI guidelines (Demo Mode): always confirm the official SSID with venue staff, prefer password-protected networks over open hotspots, and check your Wi-Fi Memory history for unusual speed drops or ping spikes before logging into important accounts.',
    bullets: [
      'Use Safety Checker to evaluate captive portals before submitting information.',
      'Use cellular data for UPI, banking, and password resets.',
    ],
  };
}

function formatNowTime() {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}
