/* Contact button for the concept demos: opens an Instagram chat with @brantsy.studio.
   Shows after the opening film, so it never covers the hero buttons. */
(()=>{
const at=parseFloat(document.currentScript.dataset.at||.4);
const pad=document.currentScript.dataset.pad;
const a=document.createElement('a');
a.href='https://ig.me/m/brantsy.studio';a.target='_blank';a.rel='noopener';
a.setAttribute('aria-label','Message BRANTSY Studio on Instagram about a site like this');
a.innerHTML='<b lang="ka">მინდა ასეთი საიტი</b><span>I want a site like this</span>';
const s=document.createElement('style');
s.textContent='.bz-cta{position:fixed;z-index:60;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translate(-50%,140%);opacity:0;visibility:hidden;display:flex;flex-direction:column;align-items:center;gap:2px;padding:11px 26px;border-radius:14px;background:#d42a1c;color:#fff;text-decoration:none;text-align:center;white-space:nowrap;font-family:system-ui,-apple-system,"Noto Sans Georgian",sans-serif;box-shadow:0 0 0 2px #fff,0 8px 24px rgba(0,0,0,.35);transition:transform .35s,opacity .35s,visibility .35s}.bz-cta b{font-size:16px;line-height:1.25;font-weight:700}.bz-cta span{font-size:12.5px;line-height:1.25}.bz-cta.on{transform:translate(-50%,0);opacity:1;visibility:visible}.bz-cta:focus-visible{outline:3px solid #111;outline-offset:3px}@media (prefers-reduced-motion:reduce){.bz-cta{transition:none}}';
a.className='bz-cta';document.head.append(s);document.body.append(a);
if(pad)(document.querySelector('footer,.foot')||document.body).style.paddingBottom=pad+'px'; // keeps the concept label readable above the button
const upd=()=>{const max=document.documentElement.scrollHeight-innerHeight;
 a.classList.toggle('on',max<200||scrollY>max*at);
 if(getComputedStyle(document.body).overflow==='hidden')a.classList.remove('on');};
addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);addEventListener('click',()=>setTimeout(upd,60));upd();
})();
