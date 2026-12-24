const button = document.querySelector('.menu-btn');
const menu = document.querySelector('#menu');
function showMenu(show) {
  button.setAttribute('aria-expanded', String(show));
  button.setAttribute('aria-label', show ? 'Tutup menu' : 'Buka menu');
  menu.classList.toggle('open',show);
}
button.addEventListener('click', () => showMenu(!menu.classList.contains('open')));
document.addEventListener('click', e => { if(!button.contains(e.target)) showMenu(false) });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { showMenu(false);button.focus() }
});
document.addEventListener('focusin', e => {
  if (!menu.contains(e.target) && !button.contains(e.target)) showMenu(false);
});

// CSS normally starts on first paint. Restore the core motion if a browser
// suppresses CSS animations. All copies of the strip must move in sync.
function ensureAutoplay() {
  if (!Element.prototype.animate || !Element.prototype.getAnimations) return;
  function running(el, name) {
    return el.getAnimations().some(a => {
      if (a.animationName !== name && a.id !== 'auto-' + name) return false;
      const timing = a.effect.getTiming();
      return a.playState === 'running' && a.playbackRate !== 0 &&
        timing.iterations === Infinity && timing.duration > 10;
    });
  }
  function loop(el, name, transforms, duration, easing) {
    const frames = transforms.map(transform => ({transform, easing}));
    el.animate(frames, {id:'auto-' + name, duration, iterations:Infinity});
  }
  document.querySelectorAll('.order-link .face').forEach(face => {
    const name = getComputedStyle(face).getPropertyValue('--pulse').trim();
    if (running(face, name)) return;
    const header = !!face.closest('header');
    const small = header ? 'scale(.93) rotate(4deg)' : 'scale(.94) rotate(2deg)';
    const large = header ? 'scale(1.14) rotate(-4deg)' : 'scale(1.075) rotate(-2deg)';
    loop(face,name,[small,large,small],700,'ease-in-out');
  });
  const runs = document.querySelectorAll('.strip .highlights');
  if (runs.length && !running(runs[0],'strip-left')) {
    runs.forEach(run => loop(run,'strip-left',['translateX(0%)','translateX(-100%)'],4000,'linear'));
  }
}
requestAnimationFrame(ensureAutoplay);
window.addEventListener('pageshow', ensureAutoplay);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) ensureAutoplay();
});

// CSS runs autoplay independently. Only keyboard navigation changes the layout.
document.querySelectorAll('.shelf').forEach(shelf=>{
  let startX, previousX, startY;
  function resume(){
    if(!shelf.classList.contains('reading')) return;
    shelf.scrollLeft=0;
    shelf.classList.remove('reading');
  }
  shelf.addEventListener('focusin',event=>{
    if(!event.target.closest('.doc') || !CSS.supports('selector(:focus-visible)') ||
      !event.target.matches(':focus-visible')) return;
    shelf.classList.add('reading');
    event.target.scrollIntoView({inline:'nearest',block:'nearest',behavior:'instant'});
  });
  shelf.addEventListener('focusout',()=>requestAnimationFrame(()=>{
    if(!shelf.contains(document.activeElement)) resume();
  }));
  shelf.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    const card=event.target.closest('.doc');
    if(!card) return;
    event.preventDefault();
    const next=event.key==='ArrowRight' ? card.nextElementSibling || shelf.firstElementChild :
      card.previousElementSibling || shelf.lastElementChild;
    next.focus({preventScroll:true});
  });
  // A horizontal swipe shifts the running animation without cancelling autoplay.
  shelf.addEventListener('touchstart',event=>{
    startX=previousX=event.touches[0].clientX;
    startY=event.touches[0].clientY;
  },{passive:true});
  shelf.addEventListener('touchmove',event=>{
    if(event.touches.length!==1 || !shelf.getAnimations || shelf.classList.contains('reading')) return;
    const {clientX:x,clientY:y}=event.touches[0];
    if(Math.abs(x-startX)<Math.max(7,Math.abs(y-startY))) return;
    const width=shelf.firstElementChild.offsetWidth+parseFloat(getComputedStyle(shelf).columnGap);
    const direction=shelf.parentElement.dataset.motion==='left'?-1:1;
    const delta=direction*(x-previousX)/width;
    previousX=x;
    for(const anim of shelf.getAnimations({subtree:true})){
      if(anim.animationName!=='ebook-loop' || anim.currentTime===null) continue;
      const cycle=anim.effect.getTiming().duration;
      const time=anim.currentTime+delta*cycle/shelf.childElementCount;
      anim.currentTime=((time%cycle)+cycle)%cycle;
    }
  },{passive:true});
});
