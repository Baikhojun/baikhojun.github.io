// unfade 첫 화면: 테마 전환, 분류 거르기, 아치 그림, 나타나기 효과.
(() => {
  const root = document.documentElement;
  const KEY = 'unfade-home-theme';
  const THEMES = ['classic', 'mist', 'arch'];

  // ── 테마 ──
  const themeButtons = [...document.querySelectorAll('[data-theme-choice]')];
  const applyTheme = (name, save) => {
    if (!THEMES.includes(name)) name = 'classic';
    root.dataset.theme = name;
    themeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeChoice === name)));
    if (save) { try { localStorage.setItem(KEY, name); } catch (e) { /* 저장이 막힌 브라우저는 이번 방문만 적용 */ } }
  };
  themeButtons.forEach((b) => b.addEventListener('click', () => applyTheme(b.dataset.themeChoice, true)));
  applyTheme(root.dataset.theme, false);

  // ── 분류 ──
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('.card')];
  filterButtons.forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.filter;
    filterButtons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    cards.forEach((c) => { c.hidden = !(f === 'all' || c.dataset.cat === f); });
  }));

  // ── 아치 그림: 같은 중심을 가진 줄무늬 아치 ──
  const NS = 'http://www.w3.org/2000/svg';
  const drawArches = (svg, { cx, base, r0, gap, count, top }) => {
    for (let i = 0; i < count; i += 1) {
      const r = r0 + i * gap;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M ${cx - r} ${base} V ${top} A ${r} ${r} 0 0 1 ${cx + r} ${top} V ${base}`);
      const len = Math.round(2 * (base - top) + Math.PI * r) + 2;
      p.style.setProperty('--len', len);
      p.style.setProperty('--i', i);
      svg.appendChild(p);
    }
  };
  const heroArch = document.querySelector('.arch-svg');
  if (heroArch) drawArches(heroArch, { cx: 200, base: 420, r0: 40, gap: 16, count: 9, top: 230 });
  const closingArch = document.querySelector('.closing__arch');
  if (closingArch) drawArches(closingArch, { cx: 200, base: 200, r0: 70, gap: 14, count: 7, top: 175 });

  // ── 나타나기 ──
  const targets = document.querySelectorAll('.figures, .section-head, .card, .tl li, .closing');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach((t) => { t.classList.add('reveal'); io.observe(t); });
  }
})();
