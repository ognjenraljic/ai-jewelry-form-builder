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
