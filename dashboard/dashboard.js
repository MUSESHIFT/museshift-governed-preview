/* ─────────────────────────────────────────────────────────────
   FIELD member dashboard · governed register · dashboard.js
   preserves 100% of Vercel snapshot logic
   (signal / diagnostic / palace + 4-screen auth flow)
   plus: demo mode (?demo=1), /api/me fallback when n8n
   webhooks 404 or time out, CRT timestamp tick, sign-out.
   ─────────────────────────────────────────────────────────── */

// ── endpoints ──────────────────────────────────────────────
const WEBHOOK_BASE = 'https://n8n.museshift.com/webhook';
const ENDPOINTS = {
  signal:    `${WEBHOOK_BASE}/field-web`,
  dashboard: `${WEBHOOK_BASE}/field-dashboard`,
  palace:    `${WEBHOOK_BASE}/field-palace`,
};
// same-origin fallback (museshift-pulse on port 3858, via nginx)
const FALLBACK_API = '../../api';

// ── state ──────────────────────────────────────────────────
let userEmail = null;
let subscriberId = null;
let dashboardData = null;
let palaceLoaded = false;
let instrumentOffline = false;

const params = new URLSearchParams(location.search);
const DEMO = params.get('demo') === '1';

// ── state meta ─────────────────────────────────────────────
const STATE_META = {
  SLICKVEIL: { glyph: '◐', cls: 'slickveil', phase: 'dorsal vagal / freeze response' },
  LOWLINE:   { glyph: '◌', cls: 'lowline',   phase: 'low dorsal / deliberate quiet' },
  SLIPCORE:  { glyph: '◎', cls: 'slipcore',  phase: 'sympathetic activation / fight-flight' },
  FRAYMARK:  { glyph: '●', cls: 'fraymark',  phase: 'edge state / high arousal' },
  VOLTAGE:   { glyph: '◇', cls: 'voltage',   phase: 'ventral peak · creative overflow' },
  CLEARMARK: { glyph: '○', cls: 'clearmark', phase: 'ventral vagal · regulated presence' },
};

// ── DOM refs (filled in initDOMElements) ───────────────────
let screens = {};
let elements = {};

function initDOMElements() {
  screens = {
    loading:      document.getElementById('loading'),
    authRequired: document.getElementById('auth-required'),
    notSubscribed:document.getElementById('not-subscribed'),
    dashboard:    document.getElementById('dashboard'),
  };
  elements = {
    topnavUser:      document.getElementById('topnav-user'),
    topnavLive:      document.getElementById('topnav-live'),
    topnavTs:        document.getElementById('topnav-ts'),
    userName:        document.getElementById('user-name'),
    demoBanner:      document.getElementById('demo-banner'),
    offlineBanner:   document.getElementById('offline-banner'),
    welcomeFirstName:document.getElementById('welcome-first-name'),
    welcomeState:    document.getElementById('welcome-state'),
    currentGlyph:    document.getElementById('current-glyph'),
    currentState:    document.getElementById('current-state'),
    stateDescription:document.getElementById('state-description'),
    stateTs:         document.getElementById('state-ts'),

    // signal mode
    signalText:      document.getElementById('signal-text'),
    sendSignal:      document.getElementById('send-signal'),
    echoContainer:   document.getElementById('echo-container'),
    echoText:        document.getElementById('echo-text'),

    // diagnostic mode
    diagnosticText:  document.getElementById('diagnostic-text'),
    runDiagnostic:   document.getElementById('run-diagnostic'),
    diagnosticResult:document.getElementById('diagnostic-result'),
    diagGlyph:       document.getElementById('diag-glyph'),
    diagState:       document.getElementById('diag-state'),
    diagPhase:       document.getElementById('diag-phase'),
    diagBoxes:       document.getElementById('diag-boxes'),
    diagEcho:        document.getElementById('diag-echo'),

    // palace
    palaceLoading:      document.getElementById('palace-loading'),
    palaceOverview:     document.getElementById('palace-overview'),
    palaceFeed:         document.getElementById('palace-feed'),
    palaceRoom:         document.getElementById('palace-room'),
    palaceTotal:        document.getElementById('palace-total'),
    palacePeak:         document.getElementById('palace-peak'),
    palaceFeedTotal:    document.getElementById('palace-feed-total'),
    palaceDateFrom:     document.getElementById('palace-date-from'),
    palaceDateTo:       document.getElementById('palace-date-to'),
    palaceTimeline:     document.getElementById('palace-timeline'),
    palaceStateArc:     document.getElementById('palace-state-arc'),
    palaceStateArcBlock:document.getElementById('palace-state-arc-block'),
    palaceEntities:     document.getElementById('palace-entities'),
    palaceRooms:        document.getElementById('palace-rooms'),
    palaceFeedDrawers:  document.getElementById('palace-feed-drawers'),
    palaceRoomLabel:    document.getElementById('palace-room-label'),
    palaceRoomNarrative:document.getElementById('palace-room-narrative'),
    palaceRoomTimeline: document.getElementById('palace-room-timeline'),
    palaceRoomPhrases:  document.getElementById('palace-room-phrases'),
    palaceRoomPhrasesBlock: document.getElementById('palace-room-phrases-block'),
    palaceRoomEntities: document.getElementById('palace-room-entities'),
    palaceRoomEntitiesBlock:document.getElementById('palace-room-entities-block'),
    palaceRoomCount:    document.getElementById('palace-room-count'),
    palaceRoomDrawers:  document.getElementById('palace-room-drawers'),
    palaceBack:         document.getElementById('palace-back'),

    // stats + history
    statSignals:        document.getElementById('stat-signals'),
    statDays:           document.getElementById('stat-days'),
    statPatterns:       document.getElementById('stat-patterns'),
    historyList:        document.getElementById('history-list'),

    // footer + sign-out
    signOut:            document.getElementById('signOut'),
    genTs:              document.getElementById('gen-ts'),
  };
}

// ── util ───────────────────────────────────────────────────
function escapeHtml(t) {
  return String(t == null ? '' : t).replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function crtTime(d = new Date()) {
  // render like '14:23:07 UTC'
  try { return d.toISOString().slice(11, 19) + ' UTC'; } catch { return '—'; }
}
function formatTime(ts) {
  if (!ts) return '';
  const date = new Date(ts);
  const now = new Date();
  const diffMins  = Math.floor((now - date) / 60000);
  const diffHours = Math.floor((now - date) / 3600000);
  const diffDays  = Math.floor((now - date) / 86400000);
  if (diffMins  < 1)  return 'just now';
  if (diffMins  < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays  < 7)  return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
function markOffline() {
  if (instrumentOffline) return;
  instrumentOffline = true;
  if (elements.offlineBanner) elements.offlineBanner.classList.remove('hidden');
  if (elements.topnavLive) {
    elements.topnavLive.textContent = 'instrument offline · reconnecting';
    elements.topnavLive.classList.add('offline');
  }
}

// tick CRT clock in topnav
function startTsTick() {
  const tick = () => {
    if (elements.topnavTs) elements.topnavTs.textContent = crtTime();
  };
  tick();
  setInterval(tick, 1000);
}

// ── screen mgmt ────────────────────────────────────────────
function showScreen(id) {
  Object.values(screens).forEach(s => s && s.classList.remove('active'));
  if (screens[id]) screens[id].classList.add('active');
}

// ── fetch wrappers ─────────────────────────────────────────
async function postWebhook(url, payload, timeoutMs = 30000) {
  const ctl = new AbortController();
  const tid = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctl.signal,
    });
    clearTimeout(tid);
    if (!r.ok) {
      if (r.status === 404 || r.status >= 500) markOffline();
      const text = await r.text();
      throw new Error(`webhook ${url} → ${r.status}: ${text.slice(0, 120)}`);
    }
    const text = await r.text();
    try { return text ? JSON.parse(text) : {}; } catch { return {}; }
  } catch (e) {
    clearTimeout(tid);
    if (e.name === 'AbortError') markOffline();
    throw e;
  }
}

async function getFallback(path) {
  const url = `${FALLBACK_API}${path}${path.includes('?') ? (DEMO ? '&demo=1' : '') : (DEMO ? '?demo=1' : '')}`;
  try {
    const r = await fetch(url, { credentials: 'include' });
    if (!r.ok) return { status: r.status, body: null };
    const body = await r.json().catch(() => null);
    return { status: r.status, body };
  } catch {
    return { status: 0, body: null };
  }
}

// ── palace ─────────────────────────────────────────────────
async function palaceFetch(payload) {
  return postWebhook(ENDPOINTS.palace, { email: userEmail, subscriber_id: subscriberId, ...payload });
}

function palaceView(which) {
  ['palaceLoading','palaceOverview','palaceFeed','palaceRoom'].forEach(k => {
    if (elements[k]) elements[k].classList.add('hidden');
  });
  if (elements[which]) elements[which].classList.remove('hidden');
}

function renderDrawer(d) {
  const ts = (d.filed_at || '').slice(0, 16);
  return `<article class="palace-drawer" data-id="${d.id}">
    <time>${escapeHtml(ts)}</time>
    <pre>${escapeHtml(d.text || '')}</pre>
    <button class="palace-forget" data-id="${d.id}">forget</button>
  </article>`;
}

function renderTimeline(el, buckets) {
  if (!buckets || !buckets.length) { el.innerHTML = '<span class="palace-dim">no data yet</span>'; return; }
  const max = Math.max(...buckets.map(b => b.count));
  el.innerHTML = buckets.map(b => {
    const h = Math.max(8, Math.round(40 * (b.count / max)));
    const weekLabel = String(b.week || '').replace(/^\d{4}-/, '');
    return `<div class="palace-tl-bar" title="${escapeHtml(b.week)}: ${b.count}">
      <span class="palace-tl-fill" style="height:${h}px"></span>
      <span class="palace-tl-label">${escapeHtml(weekLabel)}</span>
    </div>`;
  }).join('');
}

function renderStateArc(el, arc) {
  if (!arc || !arc.length) {
    if (elements.palaceStateArcBlock) elements.palaceStateArcBlock.classList.add('hidden');
    return;
  }
  if (elements.palaceStateArcBlock) elements.palaceStateArcBlock.classList.remove('hidden');
  el.innerHTML = arc.map(a => {
    const week = String(a.week || '').replace(/^\d{4}-/, '');
    return `<div class="palace-arc-step" data-state="${escapeHtml(a.state)}">
      <span class="palace-arc-week">${escapeHtml(week)}</span>
      <span class="palace-arc-state">${escapeHtml(a.state)}</span>
    </div>`;
  }).join('<span class="palace-arc-sep">→</span>');
}

function renderEntities(el, ents) {
  if (!ents || !ents.length) { el.innerHTML = '<span class="palace-dim">no entities yet</span>'; return; }
  el.innerHTML = ents.map(e =>
    `<span class="palace-entity">
       <span class="palace-entity-name">${escapeHtml(e.name)}</span>
       <span class="palace-entity-count">${e.count}</span>
     </span>`
  ).join('');
}

function renderPhrases(el, phrases) {
  if (!phrases || !phrases.length) {
    if (elements.palaceRoomPhrasesBlock) elements.palaceRoomPhrasesBlock.classList.add('hidden');
    return;
  }
  if (elements.palaceRoomPhrasesBlock) elements.palaceRoomPhrasesBlock.classList.remove('hidden');
  el.innerHTML = phrases.map(p =>
    `<span class="palace-phrase">
       <span class="palace-phrase-text">"${escapeHtml(p.phrase)}"</span>
       <span class="palace-phrase-count">${p.count}×</span>
     </span>`
  ).join('');
}

async function loadPalaceLanding() {
  palaceView('palaceLoading');
  try {
    const r = await palaceFetch({ action: 'overview' });
    if (r.view === 'feed_only') {
      elements.palaceFeedTotal.textContent = r.total || 0;
      const rr = await palaceFetch({ action: 'get_room', room_id: -1 });
      elements.palaceFeedDrawers.innerHTML = (rr.drawers || []).map(renderDrawer).join('');
      palaceView('palaceFeed');
      return;
    }
    elements.palaceTotal.textContent    = r.total || 0;
    elements.palaceDateFrom.textContent = (r.date_span && r.date_span[0]) || '—';
    elements.palaceDateTo.textContent   = (r.date_span && r.date_span[1]) || '—';
    elements.palacePeak.textContent     = (r.peak_week || '—').replace(/^\d{4}-/, '');
    renderTimeline(elements.palaceTimeline,  r.timeline);
    renderStateArc(elements.palaceStateArc,  r.state_arc);
    renderEntities(elements.palaceEntities,  r.top_entities);
    elements.palaceRooms.innerHTML = (r.rooms || []).map(room => `
      <a class="palace-room-card" href="#room-${room.id}" data-room-id="${room.id}">
        <h4>${escapeHtml(room.label)}</h4>
        <p class="palace-room-subtitle">${escapeHtml(room.subtitle || '')}</p>
        <p class="palace-count">${room.count} drawer${room.count !== 1 ? 's' : ''}${room.peak_week ? ' · peak ' + String(room.peak_week).replace(/^\d{4}-/,'') : ''}</p>
      </a>
    `).join('');
    palaceView('palaceOverview');
  } catch (e) {
    // graceful fallback: show empty-palace feed-only state with offline note
    elements.palaceLoading.textContent = 'palace offline · reconnecting. once the instrument is back, your drawers will appear here.';
    markOffline();
  }
}

async function loadPalaceRoom(roomId) {
  palaceView('palaceLoading');
  try {
    const r = await palaceFetch({ action: 'room_analytics', room_id: roomId });
    elements.palaceRoomLabel.textContent = r.label || '—';
    elements.palaceRoomNarrative.textContent = r.narrative || '';
    renderTimeline(elements.palaceRoomTimeline, r.timeline);
    renderPhrases(elements.palaceRoomPhrases,   r.top_phrases);
    if (r.entities && r.entities.length) {
      elements.palaceRoomEntitiesBlock.classList.remove('hidden');
      renderEntities(elements.palaceRoomEntities, r.entities);
    } else {
      elements.palaceRoomEntitiesBlock.classList.add('hidden');
    }
    elements.palaceRoomCount.textContent = r.count || 0;
    elements.palaceRoomDrawers.innerHTML = (r.drawers || []).map(renderDrawer).join('');
    palaceView('palaceRoom');
  } catch (e) {
    elements.palaceLoading.textContent = 'could not open this room.';
    markOffline();
  }
}

function bindPalaceEvents() {
  document.getElementById('palace-mode').addEventListener('click', async (e) => {
    const card = e.target.closest('.palace-room-card');
    if (card) {
      e.preventDefault();
      const roomId = parseInt(card.dataset.roomId, 10);
      await loadPalaceRoom(roomId);
      return;
    }
    if (e.target.id === 'palace-back') {
      e.preventDefault();
      await loadPalaceLanding();
      return;
    }
    if (e.target.classList.contains('palace-forget')) {
      const drawerId = e.target.dataset.id;
      if (!confirm('forget this drawer? field will stop seeing it by tomorrow.')) return;
      try {
        await palaceFetch({ action: 'forget', drawer_id: drawerId });
        const art = e.target.closest('.palace-drawer');
        if (art) {
          art.style.opacity = '0.3';
          e.target.textContent = 'forgotten';
          e.target.disabled = true;
        }
      } catch {
        alert('forget failed · try again later');
      }
    }
  });
}

// ── mode tabs ──────────────────────────────────────────────
function setupModeTabs() {
  const tabs     = document.querySelectorAll('.mode-tab');
  const contents = document.querySelectorAll('.mode-content');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.mode;
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      contents.forEach(c => {
        c.classList.remove('active');
        if (c.id === `${mode}-mode`) c.classList.add('active');
      });
      if (mode === 'palace' && !palaceLoaded) {
        palaceLoaded = true;
        loadPalaceLanding();
      }
    });
  });
}

// ── init ───────────────────────────────────────────────────
async function init() {
  initDOMElements();
  setupEventListeners();
  setupModeTabs();
  startTsTick();

  // demo mode · skip Wix handshake, use fallback
  if (DEMO) {
    userEmail    = 'demo@museshift.com';
    subscriberId = 'demo-subscriber';
    if (elements.demoBanner) elements.demoBanner.classList.remove('hidden');
    await loadDashboard();
    return;
  }

  // headless auth check · /api/auth/me validates ms_session cookie.
  // if not authed (and not demo), send to /login/?next=dashboard immediately.
  try {
    const authRes = await fetch('/museshift-preview/api/auth/me', { credentials: 'include' });
    if (authRes.status === 401) {
      location.href = '/museshift-preview/governed/login/?next=dashboard';
      return;
    }
    if (authRes.ok) {
      const data = await authRes.json().catch(() => ({}));
      if (data && data.ok && data.member) {
        userEmail    = data.member.email || null;
        subscriberId = data.member.id || null;
        await loadDashboard(data.member);
        return;
      }
    }
    // any other status (503 etc) · fall through to legacy flow
  } catch (_) { /* network hiccup · fall through */ }

  // wait for postMessage from Wix parent
  window.addEventListener('message', handleWixMessage);
  if (window.parent !== window) {
    try { window.parent.postMessage({ type: 'field-ready' }, '*'); } catch {}
  }

  // 3s timeout · fall back to /api/me (msid cookie) before giving up
  setTimeout(async () => {
    if (userEmail || subscriberId) return;
    // no wix handshake → try msid cookie via /api/me
    const me = await getFallback('/me');
    if (me.status === 200 && me.body && me.body.ok && me.body.member) {
      userEmail    = me.body.member.email || null;
      subscriberId = me.body.member.subscriber_id || me.body.member.id || null;
      await loadDashboard(me.body.member);
    } else {
      showScreen('authRequired');
    }
  }, 3000);
}

function handleWixMessage(event) {
  const data = event.data;
  if (!data) return;
  if (data.email) {
    userEmail = String(data.email).toLowerCase().trim();
    loadDashboard();
  }
  if (data.subscriber_id) {
    subscriberId = data.subscriber_id;
    loadDashboard();
  }
}

// ── dashboard loader (primary · n8n, fallback · /api/me) ──
async function loadDashboard(memberFromFallback) {
  try {
    const payload = { action: 'get_dashboard' };
    if (userEmail)    payload.email = userEmail;
    if (subscriberId) payload.subscriber_id = subscriberId;

    let result;
    try {
      result = await postWebhook(ENDPOINTS.dashboard, payload, 15000);
    } catch (e) {
      console.warn('n8n dashboard webhook failed · falling back', e.message);
      result = { success: false, __fallback: true };
    }

    if (!result.success) {
      if (result.error === 'client_not_found' || result.error === 'not_subscribed') {
        showScreen('notSubscribed');
        return;
      }
      // fallback: build a mock result from /api/me/* (or from passed memberFromFallback)
      result = await buildFallbackDashboard(memberFromFallback);
      if (!result) { showScreen('authRequired'); return; }
    }

    dashboardData = result;
    renderDashboard();
    showScreen('dashboard');
  } catch (err) {
    console.error('loadDashboard failed', err);
    showScreen('authRequired');
  }
}

// build a dashboard payload from museshift-pulse /api/me/* when n8n is down
async function buildFallbackDashboard(memberHint) {
  const [me, state, pulse, checkins] = await Promise.all([
    memberHint ? Promise.resolve({ status: 200, body: { ok: true, member: memberHint } }) : getFallback('/me'),
    getFallback('/me/state'),
    getFallback('/me/pulse'),
    getFallback('/me/checkins?limit=5'),
  ]);
  if (!me.body || !me.body.ok) return null;
  markOffline();
  const member = me.body.member || {};
  const cur    = state.body && state.body.current;
  const recent = (checkins.body && checkins.body.checkins) || [];
  const stats  = (pulse.body && {
    total_signals:   (pulse.body.state_distribution_30d && Object.values(pulse.body.state_distribution_30d).reduce((a,c)=>a+c,0)) || 0,
    days_active:     pulse.body.days_active || 0,
    patterns_learned:pulse.body.patterns_learned || 0,
  }) || { total_signals: 0, days_active: 0, patterns_learned: 0 };
  return {
    success: true,
    __fallback: true,
    subscriber: { name: member.name || member.first_name || member.nickname || 'friend' },
    current_state: cur ? { state: cur.state, description: cur.definition || cur.polyvagal || '' } : null,
    stats,
    recent_signals: recent.map(r => ({
      signal:    r.inbound_preview  || '',
      echo:      r.outbound_preview || '',
      timestamp: r.timestamp,
    })),
  };
}

// ── render dashboard ───────────────────────────────────────
function renderDashboard() {
  if (!dashboardData) return;
  const { subscriber, current_state, stats, recent_signals } = dashboardData;
  const firstName = (subscriber && subscriber.name || 'there').split(' ')[0].toLowerCase();

  elements.userName.textContent         = firstName;
  elements.topnavUser.textContent       = firstName;
  elements.welcomeFirstName.textContent = firstName;

  if (current_state && current_state.state) {
    const meta = STATE_META[current_state.state] || { glyph: '◌', cls: '' };
    elements.currentState.textContent    = current_state.state.toLowerCase();
    elements.currentState.classList.add('active');
    elements.stateDescription.textContent= current_state.description || '';
    elements.welcomeState.textContent    = current_state.state.toLowerCase();
    elements.currentGlyph.textContent    = meta.glyph;
    elements.currentGlyph.className      = 'current-glyph ' + meta.cls;
  } else {
    elements.currentState.textContent     = '—';
    elements.stateDescription.textContent = 'no signals yet';
    elements.welcomeState.textContent     = 'unread';
    elements.currentGlyph.textContent     = '◌';
    elements.currentGlyph.className       = 'current-glyph';
  }
  elements.stateTs.textContent = crtTime();

  elements.statSignals.textContent  = (stats && stats.total_signals)    || 0;
  elements.statDays.textContent     = (stats && stats.days_active)      || 0;
  elements.statPatterns.textContent = (stats && stats.patterns_learned) || 0;

  renderHistory(recent_signals || []);
  if (elements.genTs) elements.genTs.textContent = 'generated ' + crtTime();
}

function renderHistory(signals) {
  if (!signals.length) {
    elements.historyList.innerHTML = '<div class="history-item"><div class="history-signal">no signals yet</div></div>';
    return;
  }
  elements.historyList.innerHTML = signals.map(s => `
    <div class="history-item">
      <div>
        <div class="history-signal">${escapeHtml(s.signal)}</div>
        <div class="history-echo">${escapeHtml(s.echo || '…')}</div>
      </div>
      <div class="history-time">${escapeHtml(formatTime(s.timestamp))}</div>
    </div>
  `).join('');
}

// ── signal mode ────────────────────────────────────────────
async function sendSignal() {
  const message = elements.signalText.value.trim();
  if (!message) return;
  elements.sendSignal.disabled = true;
  elements.sendSignal.textContent = 'sending…';
  try {
    const payload = { message };
    if (userEmail)    payload.email = userEmail;
    if (subscriberId) payload.subscriber_id = subscriberId;

    let result;
    try {
      result = await postWebhook(ENDPOINTS.signal, payload, 30000);
    } catch (e) {
      console.warn('signal webhook failed', e.message);
      result = { success: false, error: 'instrument offline · your message was not filed. reconnecting…' };
    }

    if (result.success && result.echo) {
      elements.echoText.textContent = result.echo;
      elements.echoContainer.classList.remove('hidden');

      if (result.detected_state) {
        const meta = STATE_META[result.detected_state] || { glyph: '◌', cls: '' };
        elements.currentState.textContent = result.detected_state.toLowerCase();
        elements.currentState.classList.add('active');
        elements.welcomeState.textContent = result.detected_state.toLowerCase();
        elements.currentGlyph.textContent = meta.glyph;
        elements.currentGlyph.className   = 'current-glyph ' + meta.cls;
        elements.stateTs.textContent      = crtTime();
      }

      elements.signalText.value = '';
      const cur = parseInt(elements.statSignals.textContent) || 0;
      elements.statSignals.textContent = cur + 1;

      // prepend to history
      const item = document.createElement('div');
      item.className = 'history-item';
      item.innerHTML = `
        <div>
          <div class="history-signal">${escapeHtml(message)}</div>
          <div class="history-echo">${escapeHtml(result.echo)}</div>
        </div>
        <div class="history-time">just now</div>`;
      const firstChild = elements.historyList.firstChild;
      if (firstChild && firstChild.textContent.includes('no signals yet')) {
        elements.historyList.innerHTML = '';
      }
      elements.historyList.insertBefore(item, elements.historyList.firstChild);
    } else {
      elements.echoText.textContent = result.error || 'signal received, processing…';
      elements.echoContainer.classList.remove('hidden');
    }
  } catch (error) {
    console.error('sendSignal error', error);
    elements.echoText.textContent = error.name === 'AbortError'
      ? 'request timed out · try again'
      : 'connection error · try again';
    elements.echoContainer.classList.remove('hidden');
  }
  elements.sendSignal.disabled = false;
  elements.sendSignal.textContent = 'send signal';
}

// ── diagnostic mode ────────────────────────────────────────
async function runDiagnostic() {
  const message = elements.diagnosticText.value.trim();
  if (!message) return;
  elements.runDiagnostic.disabled = true;
  elements.runDiagnostic.textContent = 'scanning…';
  try {
    const payload = { message };
    if (userEmail)    payload.email = userEmail;
    if (subscriberId) payload.subscriber_id = subscriberId;

    let result;
    try {
      result = await postWebhook(ENDPOINTS.signal, payload, 30000);
    } catch {
      result = { success: false, error: 'instrument offline · reconnecting. try again in a moment.' };
    }

    if (result.success) {
      renderDiagnostic(result, message);
      elements.diagnosticResult.classList.remove('hidden');
      elements.diagnosticText.value = '';
      if (result.detected_state) {
        const meta = STATE_META[result.detected_state] || { glyph: '◌', cls: '' };
        elements.currentState.textContent = result.detected_state.toLowerCase();
        elements.welcomeState.textContent = result.detected_state.toLowerCase();
        elements.currentGlyph.textContent = meta.glyph;
        elements.currentGlyph.className   = 'current-glyph ' + meta.cls;
        elements.stateTs.textContent      = crtTime();
      }
      const cur = parseInt(elements.statSignals.textContent) || 0;
      elements.statSignals.textContent = cur + 1;
    } else {
      elements.diagEcho.textContent = result.error || 'scan processing…';
      elements.diagnosticResult.classList.remove('hidden');
    }
  } catch (err) {
    console.error('diagnostic error', err);
    elements.diagEcho.textContent = err.name === 'AbortError'
      ? 'request timed out · try again'
      : 'connection error · try again';
    elements.diagnosticResult.classList.remove('hidden');
  }
  elements.runDiagnostic.disabled = false;
  elements.runDiagnostic.textContent = 'run diagnostic';
}

function renderDiagnostic(result, inputMessage) {
  const state = result.detected_state || '—';
  const meta  = STATE_META[state] || { glyph: '◎', phase: '' };
  elements.diagGlyph.textContent = meta.glyph;
  elements.diagState.textContent = state;
  elements.diagPhase.textContent = meta.phase;
  elements.diagBoxes.innerHTML = `
    <div class="data-box">
      <div class="data-head">// signal received</div>
      <div class="data-body">${escapeHtml(inputMessage)}</div>
    </div>
    <div class="data-box">
      <div class="data-head">// state analysis</div>
      <div class="data-body">
        <div class="proto-label">detected state</div>
        <div class="proto-val">${escapeHtml(state)}</div>
      </div>
    </div>`;
  elements.diagEcho.textContent = result.echo || '…';
}

// ── event wiring ───────────────────────────────────────────
function setupEventListeners() {
  elements.sendSignal.addEventListener('click', sendSignal);
  elements.runDiagnostic.addEventListener('click', runDiagnostic);
  elements.signalText.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendSignal(); }
  });
  elements.diagnosticText.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); runDiagnostic(); }
  });
  bindPalaceEvents();

  if (elements.signOut) {
    elements.signOut.addEventListener('click', async (e) => {
      e.preventDefault();
      try {
        await fetch('/museshift-preview/api/auth/logout', {
          method: 'POST', credentials: 'include',
        });
      } catch (_) {}
      document.cookie = 'msid=; Max-Age=0; Path=/; SameSite=Lax';
      location.href = '/museshift-preview/governed/login/';
    });
  }
}

// ── kickoff ────────────────────────────────────────────────
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
