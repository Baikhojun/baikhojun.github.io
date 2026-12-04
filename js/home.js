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

  // ── 잠긴 보관실 ──
  // vault.bin = "HV1" + 반복 횟수(uint32 BE) + salt(16) + iv(12) + AES-256-GCM 암호문(태그 포함).
  // 열쇠 = PBKDF2-SHA256(암호, salt, 반복 횟수). 목록은 암호문에만 있고, 풀린 내용은 이 기기 화면에만 그린다.
  const vForm = document.getElementById('vault-form');
  if (vForm) {
    const vPw = document.getElementById('vault-pw');
    const vGo = document.getElementById('vault-go');
    const vMsg = document.getElementById('vault-msg');
    const vList = document.getElementById('vault-list');
    const say = (t) => { vMsg.textContent = t; };
    if (!(window.crypto && crypto.subtle)) { say('이 브라우저에서는 열 수 없습니다. 최신 Chrome, Safari, Edge를 사용해 주세요.'); vGo.disabled = true; }
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const safeHref = (u) => (/^(https:\/\/unfade\.is-a\.dev\/|\/|[a-z0-9-]+\/)/i.test(u) ? u : '#');
    const render = (data) => {
      vList.textContent = '';
      (data.items || []).forEach((it, i) => {
        const li = el('li', 'card card--private');
        const a = el('a'); a.href = safeHref(String(it.href || '#'));
        a.append(el('span', 'card__no', 'P' + String(i + 1).padStart(2, '0')), el('span', 'card__cat', it.cat || '개인 공간'),
          el('h3', null, it.title || ''), el('p', null, it.desc || ''));
        const foot = el('span', 'card__foot'); foot.append(el('em', null, it.note || ''), el('span', 'card__go', '들어가기 →'));
        a.append(foot); li.append(a); vList.append(li);
      });
      vList.hidden = false;
      vForm.hidden = true;
      document.querySelector('.vault__lead').textContent = '보관실이 열렸습니다. 이 화면을 닫거나 새로 고치면 다시 잠깁니다.';
    };
    vForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      vGo.disabled = true; say('여는 중입니다…');
      try {
        const r = await fetch('vault.bin', { cache: 'no-store' });
        if (!r.ok) throw new Error('load');
        const buf = await r.arrayBuffer(); const b = new Uint8Array(buf);
        if (b.length < 52 || b[0] !== 72 || b[1] !== 86 || b[2] !== 49) throw new Error('format');
        const iter = new DataView(buf).getUint32(3);
        const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(vPw.value), 'PBKDF2', false, ['deriveKey']);
        const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b.slice(7, 23), iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(23, 35) }, key, b.slice(35));
        vPw.value = '';
        render(JSON.parse(new TextDecoder().decode(plain)));
        say('');
      } catch (err) {
        vGo.disabled = false;
        if (err && err.message === 'load') say('보관실이 아직 준비되지 않았거나 불러오지 못했습니다.');
        else { say('암호가 맞지 않습니다.'); vPw.select(); }
      }
    });
  }

  // ── 나타나기 ──
  const targets = document.querySelectorAll('.figures, .section-head, .card, .tl li, .closing');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach((t) => { t.classList.add('reveal'); io.observe(t); });
  }
})();
