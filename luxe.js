(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = document.querySelector('.scroll-track');
  const frames = (window.SCROLL_FRAMES || []).length;

  // Timeline + active navigation
  const bar = document.createElement('div');
  bar.className = 'timeline';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<i></i><output></output>';
  document.body.append(bar);
  const out = bar.querySelector('output');
  const links = [...document.querySelectorAll('.premium-links a')];
  const sections = ['about', 'skills', 'works', 'contact'].map(id => document.getElementById(id));
  const two = n => String(n).padStart(2, '0');
  const update = () => {
    const max = track.offsetHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    const f = Math.round(p * Math.max(0, frames - 1));
    bar.style.setProperty('--p', p);
    out.textContent = `00:00:${two(Math.floor(f / 25))}:${two(f % 25)}`;
    let id = 'home';
    sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) id = s.id; });
    if (p > .995) id = 'contact';
    links.forEach(a => {
      const on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-active', on);
      on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current');
    });
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update, { passive: true });
  update();

  if (still) return;

  // Opening sequence
  document.querySelectorAll('.hero-kicker, .hero-copy h1, .hero-bottomline').forEach((el, i) => {
    el.style.setProperty('--d', `${.15 + i * .16}s`);
    el.classList.add('enter');
  });

  // Section headings wipe in once. The parent is observed because a fully clipped element never intersects.
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.querySelector('h2').classList.add('in');
      io.unobserve(e.target);
    }), { threshold: .2 });
    document.querySelectorAll('.about-layout, .skills-heading, .works-heading, .contact-main').forEach(box => {
      const h = box.querySelector('h2');
      if (h) { h.classList.add('reveal'); io.observe(box); }
    });
  }

  // Magnetic buttons, mouse only
  if (matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.button-light, .button-quiet, .telegram-button').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx', `${(e.clientX - r.left - r.width / 2) * .09}px`);
        b.style.setProperty('--my', `${(e.clientY - r.top - r.height / 2) * .18}px`);
      });
      b.addEventListener('pointerleave', () => { b.style.removeProperty('--mx'); b.style.removeProperty('--my'); });
    });
  }
})();

// Only one video plays at a time
document.addEventListener('play', e => document.querySelectorAll('video').forEach(v => { if (v !== e.target) v.pause(); }), true);

// Press a video: full screen. Scroll away or leave full screen: it stops.
(() => {
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  const videos = [...document.querySelectorAll('.project-video')];
  videos.forEach(video => {
    video.controls = false; // controls appear once opened
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'play-cover';
    btn.setAttribute('aria-label', `Play full screen: ${video.getAttribute('aria-label')}`);
    btn.innerHTML = '<span aria-hidden="true"></span>';
    video.after(btn);
    btn.addEventListener('click', () => {
      btn.hidden = true;
      video.controls = true;
      video.play().catch(() => {});
      const open = video.requestFullscreen || video.webkitRequestFullscreen || video.webkitEnterFullscreen; // last one: iPhone
      if (open) Promise.resolve(open.call(video)).catch(() => {});
    });
    const close = () => { video.pause(); video.controls = false; btn.hidden = false; };
    video.addEventListener('webkitendfullscreen', close);
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(type => {
      let wasOpen = false;
      document.addEventListener(type, () => {
        if (fsElement() === video) wasOpen = true;
        else if (wasOpen) { wasOpen = false; close(); }
      });
    });
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.intersectionRatio < .5 && !fsElement() && !e.target.webkitDisplayingFullscreen) e.target.pause();
    }), { threshold: [0, .5] });
    videos.forEach(v => io.observe(v));
  }
})();

// Back to top
(() => {
  const top = document.createElement('a');
  top.href = '#home';
  top.className = 'to-top';
  top.textContent = '↑';
  top.setAttribute('aria-label', 'Back to top');
  document.body.append(top);
  const show = () => top.classList.toggle('show', scrollY > innerHeight);
  addEventListener('scroll', show, { passive: true });
  show();
})();
