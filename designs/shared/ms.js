// Scenes after the free MotionSites templates. Nothing here sends or stores anything.
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const press=(a,i)=>a.forEach((x,j)=>x.setAttribute('aria-pressed',j===i));
const swipe=(el,f)=>{let x=null,y=0;el.addEventListener('pointerdown',e=>{x=e.clientX;y=e.clientY});const u=e=>{if(x==null)return;const d=e.clientX-x,h=e.clientY-y;x=null;if(Math.abs(d)>40&&Math.abs(d)>Math.abs(h))f(d<0?1:-1)};el.addEventListener('pointerup',u);el.addEventListener('pointercancel',()=>x=null);};
// Seoul: the scroll picks the dish, a dish builds itself once
const se=$('.seoul');if(se){const D=$$('.dish',se),B=$$('.tabs button',se),ln=$('.line',se),n=D.length;let cur=-1;
 const go=i=>{if(i===cur)return;cur=i;D.forEach((d,j)=>{d.classList.toggle('on',j===i);d.classList.toggle('past',j<i)});press(B,i);const b=B[i];ln.style.width=b.offsetWidth+'px';ln.style.transform=`translateX(${b.offsetLeft}px)`;const d=D[i];if(!d.dataset.b&&!RM){d.dataset.b=1;const k=$$('.art svg>*',d).filter(x=>!/Gradient|defs/.test(x.tagName));k.forEach((x,j)=>x.style.setProperty('--i',(j/k.length*.95).toFixed(3)));d.classList.add('build');setTimeout(()=>d.classList.remove('build'),2600)}};
 const rd=()=>{const r=se.getBoundingClientRect(),l=r.height-innerHeight;go(Math.max(0,Math.min(n-1,Math.round(-r.top/(l/(n-1))||0))))};
 const to=i=>{const r=se.getBoundingClientRect(),l=r.height-innerHeight;scrollTo({top:scrollY+r.top+l*i/(n-1),behavior:RM?'auto':'smooth'})};
 addEventListener('scroll',rd,{passive:true});addEventListener('resize',()=>{cur=-1;rd()});rd();document.fonts&&document.fonts.ready.then(()=>{cur=-1;rd()});
 B.forEach((b,i)=>b.onclick=()=>to(i));$('.chev',se).onclick=()=>cur<n-1?to(cur+1):scrollTo({top:scrollY+se.getBoundingClientRect().bottom,behavior:RM?'auto':'smooth'});
 $$('.step',se).forEach(s=>$$('button',s).forEach(b=>b.onclick=()=>{const q=$('b',s);q.textContent=Math.max(1,Math.min(9,+q.textContent+ +b.dataset.s))}));}
// Reshoot: panels tip back while the next one slides over them
const fo=$$('.fold');if(fo.length&&!RM){const f=()=>fo.forEach((x,i)=>{const nx=fo[i+1];if(!nx)return;x.style.setProperty('--q',Math.max(0,Math.min(1,1-nx.getBoundingClientRect().top/innerHeight)).toFixed(3))});addEventListener('scroll',f,{passive:true});f()}
// Jack: the figure leans to the pointer, rows slide with the scroll
const mg=$('.mag');if(mg&&!RM)addEventListener('pointermove',e=>{const r=mg.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,k=Math.abs(x)<r.width/2+150&&Math.abs(y)<r.height/2+150;mg.style.setProperty('--mx',k?x/5:0);mg.style.setProperty('--my',k?Math.max(0,y/5):0)},{passive:true});
const mq=$('.mqs');if(mq){const f=()=>mq.style.setProperty('--mq',((innerHeight-mq.getBoundingClientRect().top)*.3).toFixed(1));addEventListener('scroll',f,{passive:true});f()}
// Autoforge: steps, options, price, summary
const fg=$('.forge .st0');if(fg){const tb=$$('.tb button',fg),os=$$('.os',fg),ly=$$('.ly',fg),N=os.length;let z=0;
 const sum=()=>{let t=0;os.forEach((o,i)=>{const b=$('[aria-pressed=true]',o);t+=+b.dataset.p;$$('.spec>div:not(.tot) b',fg)[i].innerHTML=$('b',b).innerHTML});$$('.pv',fg).forEach(x=>x.textContent='≈ '+t+' ₾')};
 const st=i=>{z=i;fg.dataset.step=i===N?3:i;press(tb,i);os.forEach((o,j)=>o.classList.toggle('on',j===i));$('.nx',fg).style.visibility=i===N?'hidden':''};
 tb.forEach((b,i)=>b.onclick=()=>st(i));$('.nx',fg).onclick=()=>st(Math.min(N,z+1));
 os.forEach((o,i)=>{const b=$$('button',o);b.forEach((x,j)=>x.onclick=()=>{press(b,j);if(!i){ly.forEach((l,q)=>{l.classList.toggle('was',l.classList.contains('on')&&q!==j);l.classList.toggle('on',q===j)});$('.ltop',fg).innerHTML=$('.ob',ly[j]).innerHTML}sum();$('.ok',fg).hidden=true})});
 $('.go',fg).onclick=()=>{$('.ok',fg).hidden=false};sum();}
// Hina: the rail
const hi=$('.hina');if(hi){const g=$$('.gm',hi),I=$$('.ip',hi),n=g.length,pos=g.map(x=>[x.style.left,x.style.top,x.style.getPropertyValue('--s'),x.style.zIndex]);let c=0;
 const go=i=>{c=(i+n)%n;g.forEach((x,j)=>{const s=(j-c+n)%n;[x.style.left,x.style.top]=pos[s];x.style.setProperty('--s',pos[s][2]);x.style.zIndex=pos[s][3]});I.forEach((x,j)=>x.hidden=j!==c)};
 $$('[data-d]',hi).forEach(b=>b.onclick=()=>go(c+ +b.dataset.d));g.forEach((x,j)=>x.onclick=()=>go(j));swipe($('.fr0',hi),d=>go(c+d));}
// Puffle: move into a niche
const pu=$('.puffle');if(pu){const cam=$('.cam',pu),nc=$$('.nc',pu),pi=$$('.pi',pu),n=nc.length;let c=-1;
 const go=i=>{c=i;pu.classList.toggle('zoom',i>=0);nc.forEach((x,j)=>x.classList.toggle('sel',j===i));pi.forEach((x,j)=>x.hidden=j!==i);if(i<0){cam.style.transform='';return}
  const m=innerWidth<=820,b=nc[i],W=$('.st0',pu).clientWidth,H=$('.st0',pu).clientHeight,s=m?H*.36/b.offsetHeight:H*.74/b.offsetHeight,x=(m?W*.5:W*.69)-cam.offsetLeft-(b.offsetLeft+b.offsetWidth/2)*s,y=(m?84:H*.12)-cam.offsetTop-b.offsetTop*s;cam.style.transform=`translate(${x}px,${y}px) scale(${s})`};
 nc.forEach((x,i)=>x.onclick=()=>go(i));$('.bk0',pu).onclick=()=>go(-1);$('.pv0',pu).onclick=()=>go((c-1+n)%n);$('.nx0',pu).onclick=()=>go((c+1)%n);addEventListener('resize',()=>go(c));addEventListener('keydown',e=>{if(c>=0&&e.key==='Escape')go(-1)});}
}
