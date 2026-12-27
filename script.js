(() => {
  const intro = document.getElementById('intro');
  const header = document.getElementById('header');
  const toggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  const hero = document.getElementById('heroPhoto');
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  if (intro && matchMedia('(prefers-reduced-motion: reduce)').matches) intro.remove();

  const updateHeader = () => header?.classList.toggle('scrolled', scrollY > 35);
  updateHeader();
  addEventListener('scroll', updateHeader, { passive: true });

  const closeMenu = () => {
    if (!toggle || !mobileNav) return;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', '메뉴 열기');
    mobileNav.classList.remove('open');
    mobileNav.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('menu-open');
  };
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    mobileNav?.classList.toggle('open', open);
    mobileNav?.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);
  });
  mobileNav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); obs.unobserve(entry.target); }
    }), { threshold: .12, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach(item => observer.observe(item));
  } else revealItems.forEach(item => item.classList.add('visible'));

  if (hero && matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    addEventListener('mousemove', e => {
      const x = (e.clientX / innerWidth - .5) * 7;
      const y = (e.clientY / innerHeight - .5) * 5;
      hero.style.transform = 'scale(1.035) translate(' + x + 'px,' + y + 'px)';
    }, { passive: true });
    addEventListener('mouseleave', () => { hero.style.transform = 'scale(1.035)'; });
  }

  const materials = {
    leather: { label:'01 — LEATHER', visual:'LEATHER', text:'부드러운 촉감과 정교한 스티칭. 오래 머물수록 깊어지는 편안함을 완성합니다.', image:'https://images.pexels.com/photos/14914172/pexels-photo-14914172.jpeg?auto=compress&cs=tinysrgb&w=1500', alt:'크림색 가죽 시트와 프리미엄 객실 마감' },
    wood: { label:'02 — WOOD', visual:'WOOD', text:'자연스러운 나뭇결과 깊이 있는 색감. 객실에 온기와 차분한 리듬을 더합니다.', image:'https://images.pexels.com/photos/20562279/pexels-photo-20562279.jpeg?auto=compress&cs=tinysrgb&w=1500', alt:'고급스러운 우드 베니어가 적용된 전용기 객실' },
    metal: { label:'03 — METAL', visual:'METAL', text:'절제된 광택과 정밀한 마감. 눈에 띄기보다 공간 전체의 완성도를 높이는 디테일입니다.', image:'https://images.pexels.com/photos/20562278/pexels-photo-20562278.jpeg?auto=compress&cs=tinysrgb&w=1500', alt:'전용기 객실의 금속 디테일과 정교한 마감' }
  };
  const buttons = document.querySelectorAll('.material-tab');
  const image = document.getElementById('materialImage');
  const label = document.getElementById('materialLabel');
  const text = document.getElementById('materialText');
  const visual = document.getElementById('materialVisual');
  const frame = document.getElementById('craftImage');
  buttons.forEach(button => button.addEventListener('click', () => {
    const data = materials[button.dataset.material];
    if (!data || !image) return;
    buttons.forEach(item => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    frame?.classList.add('changing');
    setTimeout(() => {
      image.src = data.image;
      image.alt = data.alt;
      if (label) label.textContent = data.label;
      if (text) text.textContent = data.text;
      if (visual) visual.textContent = data.visual;
      frame?.classList.remove('changing');
    }, 180);
  }));
})();