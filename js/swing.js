/* Footer mascot: BRANTSY's little lightning bolt, hanging on a power cable and swinging gently.
   Decoration only: hidden from screen readers, moves only while the footer is on screen, still for reduced motion. */
(() => {
  const ft = document.querySelector('footer');
  if (!ft || ft.querySelector('.bz')) return;
  const st = document.createElement('style');
  // A footer with no line on top gets a little more air above the cable
  const g = parseFloat(getComputedStyle(ft).borderTopWidth) ? 0 : 14;
  st.textContent = 'footer{position:relative;padding-top:' + (84 + g) + 'px!important}' +
    '.bz{position:absolute;inset:' + g + 'px 0 auto;height:80px;pointer-events:none}.bz svg{position:absolute;display:block;overflow:visible}' +
    '.bz .w{left:0;top:0;width:100%;height:18px}' +
    '.bz .c{left:50%;top:8px;width:54px;height:67px;margin-left:-27px;transform-origin:50% 9%;transform:rotate(3deg)}' +
    '.bz .l{transform-box:view-box;transform-origin:28px 48px}.bz .e{transform-box:view-box;transform-origin:32px 25px}' +
    '@media (prefers-reduced-motion:no-preference){' +
    '.bz .c{animation:bz-s 3.4s ease-in-out infinite alternate;will-change:transform}.bz .l{animation:bz-l 3.4s ease-in-out -.45s infinite alternate}.bz .e{animation:bz-e 5.2s linear infinite}' +
    '.bz:not(.on) *{animation-play-state:paused}}' +
    '@keyframes bz-s{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}' +
    '@keyframes bz-l{from{transform:rotate(9deg)}to{transform:rotate(-9deg)}}' +
    '@keyframes bz-e{0%,95%,100%{transform:scaleY(1)}97.5%{transform:scaleY(.1)}}';
  document.head.appendChild(st);
  const d = document.createElement('div');
  d.className = 'bz';
  d.setAttribute('aria-hidden', 'true');
  d.innerHTML = '<svg class="w" viewBox="0 0 100 18" preserveAspectRatio="none"><path d="M0 1Q50 27 100 1" fill="none" stroke="#111" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>' +
    '<svg class="c" viewBox="0 0 60 74"><g fill="none" stroke="#111" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">' +
    '<g class="l"><path d="M25 48 20 57 22 66M31 46 36 55 35 64"/><path d="M22 67h-6M35 65h6" stroke-width="6"/></g>' +
    '<path d="M24 21 15 14 18 6M42 19 48 13 43 6"/>' +
    '<path d="M24 13H45L39 30H48L23 58 28 40H14Z" fill="#f6ecd6" stroke-width="3"/>' +
    '<circle cx="18" cy="6" r="3.4" fill="#f6ecd6" stroke-width="2.4"/><circle cx="43" cy="6" r="3.4" fill="#f6ecd6" stroke-width="2.4"/>' +
    '<path d="M28 32q4 3.6 7-.4" stroke-width="2.2"/></g>' +
    '<g class="e" fill="#111"><circle cx="28.5" cy="25" r="2.1"/><circle cx="36" cy="25" r="2.1"/></g></svg>';
  ft.prepend(d);
  if ('IntersectionObserver' in window) new IntersectionObserver(e => d.classList.toggle('on', e[e.length - 1].isIntersecting)).observe(d);
  else d.classList.add('on');
})();
