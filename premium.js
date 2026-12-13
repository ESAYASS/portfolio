(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const links = [...document.querySelectorAll('.premium-links a[href^="#"]')];
  links.forEach(link => link.addEventListener('click', () => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) target.scrollIntoView({behavior: reduceMotion ? 'auto' : 'smooth', block: 'start'});
  }));
  document.querySelectorAll('.video-shell').forEach(shell => {
    const video = shell.querySelector('video'); if (!video) return;
    video.addEventListener('loadedmetadata', () => shell.classList.add('has-video'), {once:true});
    (video.querySelector('source') || video).addEventListener('error', () => shell.classList.remove('has-video'));
    video.load();
  });
  // Active navigation state is handled in luxe.js
  const orb=document.querySelector('.hero-glass-orb');
  if(orb&&!reduceMotion&&window.matchMedia('(pointer:fine)').matches){let frame=0;window.addEventListener('pointermove',event=>{if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const x=(event.clientX/innerWidth-.5)*10;const y=(event.clientY/innerHeight-.5)*10;orb.style.transform=`translate3d(${x}px,${y}px,0) rotate(${x*.15}deg)`;});},{passive:true});}
})();
