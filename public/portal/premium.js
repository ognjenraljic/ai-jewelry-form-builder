// Premium pokret u portalu (1.12.2026): ulazak sadržaja pri promjeni taba i postepen ulazak kartica pri prvom učitavanju.
// portal.js crta cijeli #app iznova (render), pa se ovdje samo posmatra koji je tab aktivan: animacija ide kad se tab
// promijeni, a ne pri svakom crtanju (kucanje, filteri i osvježavanja ne smiju treptati).
(() => {
  const app = document.getElementById('app');
  if (!app || window.__jlPremium) return;
  window.__jlPremium = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let tab = null, listShown = false, enterT = 0;
  const settle = (el, cls) => {
    el.classList.add(cls);
    const done = () => el.classList.remove(cls);
    el.addEventListener('animationend', (e) => { if (e.target === el || e.target.parentElement === el) setTimeout(done, 700); }, { once: true });
    setTimeout(done, 1400);
  };
  new MutationObserver(() => {
    if (reduce.matches) return;
    const on = app.querySelector('.tab.on')?.dataset.tab || null;
    if (on && on !== tab) {
      const first = tab === null;
      tab = on;
      // Klasa na #app (ostaje kroz crtanja): tab često crta dvaput (odmah, pa kad stignu podaci), oba crtanja ulaze glatko.
      if (!first) { app.classList.add('jl-enter'); clearTimeout(enterT); enterT = setTimeout(() => app.classList.remove('jl-enter'), 900); }
    }
    // Prve kartice leadova ulaze jedna za drugom samo prvi put kad se lista pojavi.
    const box = app.querySelector('.lead-results');
    if (!listShown && box?.querySelector('article.lead')) { listShown = true; settle(box, 'jl-stagger'); }
  }).observe(app, { childList: true, subtree: true });
})();

// Teme portala (1.12.2026): sve tamne, staklo isto; izbor u zaglavlju, pamti se na ovom uređaju (localStorage jl_theme).
(() => {
  const THEMES = [
    ['', 'Rose Gold', 'Rose gold glow', ['#0b0909', '#3a2a28', '#7a5a52', '#d4a28f', '#f3e3dc']],
    ['platinum', 'Platinum Glow', 'Metallic white and grey, blue glow', ['#07090c', '#28303c', '#8e99a8', '#dfe5ec', '#4696ff']],
    ['teal', 'Teal Ocean', 'Deep modern ocean', ['#062c30', '#0b6b6e', '#0fa3a8', '#2ed4c7', '#d9faf6']],
    ['amethyst', 'Amethyst', 'Rich modern purple', ['#24103d', '#4b1e7a', '#7038a5', '#a56de2', '#f3e8ff']],
    ['copper', 'Burnt Copper', 'Rich modern earthy', ['#3b1f0e', '#6a2e14', '#a14e22', '#d2693c', '#fce9d8']],
    ['glacier', 'Glacier Blue', 'Fresh modern cool', ['#0a1f44', '#0d3e7c', '#1579e6', '#5baff9', '#eaf6ff']],
    ['smoke', 'Smoke', 'Graphite and soft lavender', ['#17151c', '#292531', '#45404f', '#aaa2b3', '#e2dde7']],
  ];
  const app = document.getElementById('app');
  if (!app) return;
  const cur = () => document.documentElement.dataset.theme || '';
  const set = (k) => {
    document.documentElement.classList.add('theme-swap');
    if (k) document.documentElement.dataset.theme = k; else delete document.documentElement.dataset.theme;
    try { localStorage.setItem('jl_theme', k); } catch {}
    setTimeout(() => document.documentElement.classList.remove('theme-swap'), 650);
    draw();
  };
  const sw = (c) => `<span class="sw" aria-hidden="true">${c.slice(1, 4).map((x) => `<i style="background:${x}"></i>`).join('')}</span>`;
  let open = false;
  function draw() {
    const host = app.querySelector('.head .wrap');
    if (!host) return;
    let box = host.querySelector('.theme-pick');
    if (!box) {
      box = document.createElement('div'); box.className = 'theme-pick';
      const signout = host.querySelector('[data-act="signout"]');
      host.insertBefore(box, signout || null);
    }
    const t = THEMES.find((x) => x[0] === cur()) || THEMES[0];
    box.innerHTML = `<button type="button" class="btn theme-btn" aria-haspopup="true" aria-expanded="${open}" data-theme-btn>${sw(t[3])}Theme</button>
      <div class="theme-menu" role="menu" ${open ? '' : 'hidden'}><h4>Portal theme</h4>${THEMES.map(([k, n, d, c]) => `<button type="button" role="menuitemradio" aria-checked="${k === cur()}" class="theme-opt ${k === cur() ? 'on' : ''}" data-theme-key="${k}"><span>${n}<small>${d}</small></span><span class="theme-strip">${c.map((x) => `<i style="background:${x}"></i>`).join('')}</span></button>`).join('')}</div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-theme-btn]');
    const o = e.target.closest?.('[data-theme-key]');
    if (o) { open = false; set(o.dataset.themeKey); return; }
    if (b) { open = !open; draw(); return; }
    if (open && !e.target.closest?.('.theme-menu')) { open = false; draw(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { open = false; draw(); } });
  // portal crta zaglavlje iznova pri svakom render-u: dugme se vraća ako nestane
  new MutationObserver(() => { const h = app.querySelector('.head .wrap'); if (h && !h.querySelector('.theme-pick')) draw(); }).observe(app, { childList: true, subtree: true });
  draw();
})();
