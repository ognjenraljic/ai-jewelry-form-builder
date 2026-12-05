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
    ['', 'Rose Gold', 'Rose gold glow', '#d4a28f', 'rgba(212,162,143,.8)'],
    ['platinum', 'Platinum Glow', 'Metallic silver, blue glow', '#dfe5ec', 'rgba(70,150,255,.9)'],
    ['teal', 'Teal Ocean', 'Deep ocean teal', '#2ed4c7', 'rgba(46,212,199,.85)'],
    ['amethyst', 'Amethyst', 'Rich purple', '#a56de2', 'rgba(165,109,226,.85)'],
    ['copper', 'Burnt Copper', 'Warm copper', '#e07a48', 'rgba(210,105,60,.85)'],
    ['glacier', 'Glacier Blue', 'Cool blue', '#5baff9', 'rgba(21,121,230,.9)'],
    ['smoke', 'Smoke', 'Soft lavender grey', '#c3bbcc', 'rgba(170,162,179,.8)'],
    // 11 novih (5.12.2026, Ognjen: "dodaj još 10 paleta", pa još jednu da obje kolone menija imaju isto, 18 ukupno)
    ['gold', '24K Gold', 'Rich yellow gold', '#f2b632', 'rgba(242,170,40,.85)'],
    ['champagne', 'Champagne', 'Soft pale gold', '#e6cb94', 'rgba(222,190,128,.8)'],
    ['emerald', 'Emerald', 'Deep green', '#35c486', 'rgba(34,180,112,.85)'],
    ['sapphire', 'Sapphire', 'Royal blue', '#5b7cfa', 'rgba(64,98,245,.9)'],
    ['ruby', 'Ruby', 'Deep red', '#e5485f', 'rgba(220,50,80,.85)'],
    ['rosequartz', 'Rose Quartz', 'Soft pink', '#f294bf', 'rgba(240,130,180,.85)'],
    ['onyx', 'Onyx', 'Pure black and white', '#f4f4f4', 'rgba(255,255,255,.55)'],
    ['pearl', 'Pearl', 'Warm ivory', '#eee3d1', 'rgba(236,220,196,.7)'],
    ['ice', 'Iced Out', 'Diamond ice blue', '#9fe8ff', 'rgba(120,220,255,.9)'],
    ['tanzanite', 'Tanzanite', 'Blue violet', '#8a7cf4', 'rgba(112,92,240,.88)'],
    ['midnight', 'Midnight Navy', 'Navy base, periwinkle glow', '#8aa8ff', 'rgba(90,120,255,.9)'],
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
  const BRUSH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4.5l5 5-8.2 8.2a2 2 0 0 1-1.1.6l-3 .6.6-3a2 2 0 0 1 .6-1.1z"/><path d="M12.5 6.5l5 5"/><path d="M6.8 17.2c-1.6.2-2.6 1.3-2.6 3 1.7 0 2.9-.9 3.1-2.5"/></svg>';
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
    box.innerHTML = `<button type="button" class="btn theme-btn" aria-label="Portal theme" aria-haspopup="true" aria-expanded="${open}" data-theme-btn>${BRUSH}</button>
      <div class="theme-menu" role="menu" ${open ? '' : 'hidden'}><h4>Portal theme</h4><div class="theme-list">${THEMES.map(([k, n, d, acc, glow]) => `<button type="button" role="menuitemradio" aria-checked="${k === cur()}" class="theme-opt ${k === cur() ? 'on' : ''}" data-theme-key="${k}"><span class="theme-dot" style="--d:${acc};--g:${glow}" aria-hidden="true"></span><span>${n}<small>${d}</small></span></button>`).join('')}</div></div>`;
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
