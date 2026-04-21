/* muse_shift · governed · site-wide nav injector
   injected as <script src="/museshift-preview/governed/nav.js" defer></script>
   renders a full-width sticky nav on every page. auto-highlights current path. */
(function () {
  'use strict';

  const BASE = '/museshift-preview/governed';

  // --- auth-aware: check for ms_session cookie to swap login ↔ dashboard ---
  function hasSession() {
    return document.cookie.split(';').some(c => c.trim().startsWith('ms_session='));
  }
  const LOGGED_IN = hasSession();

  // nav structure · each entry is [label, href, (optional) flag]
  const NAV = [
    ['home',         `${BASE}/`],
    ['FIELD',        `${BASE}/what-is-field/`],
    ['states',       `${BASE}/states/`],
    ['services',     `${BASE}/services/`],
    ['cases',        `${BASE}/cases/`],
    ['doctrine',     `${BASE}/doctrine/`],
    ['open source',  `${BASE}/open-source/`, 'butter'],
    ['tour',         `${BASE}/sitemap/`],
    LOGGED_IN
      ? ['dashboard',  `${BASE}/dashboard/`]
      : ['log in',     `${BASE}/login/`],
    LOGGED_IN
      ? ['sign out',   '#', 'signout']
      : null,
    ['signal ↗',     `${BASE}/send-a-signal/`, 'cta'],
  ].filter(Boolean);

  const CSS = `
  :root { --nav-h: 62px; }
  body { padding-top: var(--nav-h); }
  .ms-nav {
    position: fixed; top: 0; left: 0; right: 0; z-index: 900;
    height: var(--nav-h);
    background: rgba(10, 9, 8, 0.88);
    backdrop-filter: blur(14px) saturate(180%);
    -webkit-backdrop-filter: blur(14px) saturate(180%);
    border-bottom: 1px solid rgba(243, 236, 221, 0.14);
    display: flex; align-items: stretch;
    font-family: var(--mono), "Space Mono", monospace;
    font-size: 12px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .ms-nav::before {
    content: ''; position: absolute; inset: 0 0 auto 0; height: 2px;
    background: linear-gradient(90deg,
      var(--thermal-hot, #ff5a0a) 0 20%,
      var(--pink, #ff1e7a) 20% 40%,
      var(--highlighter, #f8ff37) 40% 60%,
      var(--thermal-cool, #0086ff) 60% 80%,
      var(--slime, #1fc27f) 80% 100%);
    pointer-events: none;
  }
  .ms-nav__inner {
    width: 100%; display: flex; align-items: stretch;
    padding: 0 24px; gap: 4px;
  }
  .ms-nav__brand {
    display: flex; align-items: center; gap: 10px;
    color: var(--ink, #f3ecdd); text-decoration: none;
    font-family: "Archivo Black", ui-sans-serif;
    font-size: 14px; letter-spacing: 0.02em;
    padding-right: 20px; margin-right: 14px;
    border-right: 1px solid rgba(243, 236, 221, 0.12);
  }
  .ms-nav__brand:hover { color: var(--thermal-hot, #ff5a0a); }
  .ms-nav__brand .dot {
    width: 8px; height: 8px; border-radius: 50%;
    background: var(--thermal-hot, #ff5a0a);
    box-shadow: 0 0 10px var(--thermal-hot, #ff5a0a);
    animation: ms-pulse 2s ease-in-out infinite;
  }
  @keyframes ms-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }

  .ms-nav__links { display: flex; align-items: stretch; gap: 2px; flex: 1; }
  .ms-nav__link {
    display: flex; align-items: center; padding: 0 14px;
    color: var(--ink-soft, #d4cabf); text-decoration: none;
    border-bottom: 2px solid transparent; margin-bottom: -1px;
    transition: color 0.12s, border-color 0.12s, background 0.12s;
  }
  .ms-nav__link:hover {
    color: var(--ink, #f3ecdd);
    background: rgba(255, 90, 10, 0.06);
    border-bottom-color: var(--thermal-hot, #ff5a0a);
  }
  .ms-nav__link.is-current {
    color: var(--highlighter, #f8ff37);
    border-bottom-color: var(--highlighter, #f8ff37);
  }
  .ms-nav__link.butter {
    color: #f5c87c;
  }
  .ms-nav__link.butter:hover { border-bottom-color: #f5c87c; background: rgba(245, 200, 124, 0.06); }
  .ms-nav__link.cta {
    background: var(--thermal-hot, #ff5a0a); color: #0a0908;
    padding: 0 18px; margin-left: 8px; align-self: center; height: 38px;
    border-radius: 0; border-bottom: none;
    box-shadow: 3px 3px 0 var(--ink, #f3ecdd);
    transition: transform 0.12s, box-shadow 0.12s;
  }
  .ms-nav__link.cta:hover {
    transform: translate(-2px, -2px);
    box-shadow: 5px 5px 0 var(--ink, #f3ecdd);
    background: var(--thermal-hot, #ff5a0a);
    color: #0a0908;
    border-bottom: none;
  }

  .ms-nav__toggle {
    display: none; background: transparent; border: 1px solid var(--ink-dim, #706558);
    color: var(--ink, #f3ecdd); padding: 0 14px; font-family: inherit; font-size: 12px;
    letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer;
    align-self: center; height: 38px;
  }

  @media (max-width: 980px) {
    .ms-nav__links { display: none; position: fixed; left: 0; right: 0; top: var(--nav-h);
      flex-direction: column; background: rgba(10, 9, 8, 0.98);
      padding: 14px 18px 24px; gap: 0; border-bottom: 1px solid rgba(243, 236, 221, 0.14);
      max-height: calc(100vh - var(--nav-h)); overflow-y: auto;
    }
    .ms-nav__links.is-open { display: flex; }
    .ms-nav__link { height: 44px; padding: 0 12px; }
    .ms-nav__link.cta { margin-left: 0; margin-top: 8px; align-self: stretch; justify-content: center; }
    .ms-nav__toggle { display: block; margin-left: auto; }
  }

  /* thin positioned-strip below nav · replaces old position-bar on pages */
  .ms-strip {
    display: flex; align-items: center; gap: 20px; flex-wrap: wrap;
    padding: 8px 24px; background: rgba(10, 9, 8, 0.6);
    border-bottom: 1px solid rgba(243, 236, 221, 0.08);
    font-family: var(--mono), "Space Mono", monospace;
    font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase;
    color: var(--ink-dim, #706558);
  }
  .ms-strip .live { color: var(--thermal-hot, #ff5a0a); }
  .ms-strip .live::before { content: '●'; margin-right: 6px; animation: ms-pulse 1.6s steps(1) infinite; }
  .ms-strip .spacer { flex: 1; }
  .ms-strip a { color: inherit; text-decoration: none; }
  .ms-strip a:hover { color: var(--thermal-hot, #ff5a0a); }

  /* hide legacy position-bar now that nav covers its job */
  .position-bar { display: none !important; }
  `;

  function currentPath() {
    const p = window.location.pathname.replace(/\/+$/, '/');
    return p || '/';
  }
  function isCurrent(href) {
    const here = currentPath();
    const there = href.replace(/\/+$/, '/');
    if (there === `${BASE}/`) return here === `${BASE}/` || here === `${BASE}`;
    return here.startsWith(there);
  }

  const nav = document.createElement('nav');
  nav.className = 'ms-nav';
  nav.setAttribute('aria-label', 'primary');

  const inner = document.createElement('div');
  inner.className = 'ms-nav__inner';

  const brand = document.createElement('a');
  brand.className = 'ms-nav__brand';
  brand.href = `${BASE}/`;
  brand.innerHTML = `<span class="dot" aria-hidden="true"></span>MUSE_SHIFT`;

  const links = document.createElement('div');
  links.className = 'ms-nav__links';
  for (const [label, href, flag] of NAV) {
    const a = document.createElement('a');
    a.className = 'ms-nav__link' + (flag ? ` ${flag}` : '');
    if (flag !== 'cta' && flag !== 'signout' && isCurrent(href)) a.classList.add('is-current');
    a.href = href;
    a.textContent = label;
    if (flag === 'signout') {
      a.addEventListener('click', async (e) => {
        e.preventDefault();
        try {
          await fetch('/museshift-preview/api/auth/logout', {
            method: 'POST', credentials: 'include',
          });
        } catch (_) {}
        // also clear any legacy cookie
        document.cookie = 'msid=; Max-Age=0; Path=/; SameSite=Lax';
        location.href = `${BASE}/`;
      });
    }
    links.appendChild(a);
  }

  const toggle = document.createElement('button');
  toggle.className = 'ms-nav__toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'toggle menu');
  toggle.textContent = 'menu';
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.textContent = open ? 'close' : 'menu';
  });

  inner.appendChild(brand);
  inner.appendChild(links);
  inner.appendChild(toggle);
  nav.appendChild(inner);

  // style
  const style = document.createElement('style');
  style.setAttribute('data-ms-nav', '');
  style.textContent = CSS;

  function inject() {
    document.head.appendChild(style);
    document.body.insertBefore(nav, document.body.firstChild);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();
