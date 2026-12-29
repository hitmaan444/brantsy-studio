// BRANTSY Studio demos: scroll scenes, product ring, pickers. Nothing here sends or stores anything.
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,H=document.documentElement;
// language
$$('.lang button').forEach(b=>b.onclick=()=>{H.dataset.lang=H.lang=b.dataset.l;$$('.lang button').forEach(x=>x.setAttribute('aria-pressed',x===b));sumAll();});
// links inside the page
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const t=a.hash.length>1&&document.getElementById(a.hash.slice(1));e.preventDefault();if(t)t.scrollIntoView({behavior:RM?'auto':'smooth'});}));
// scroll scene: --p runs 0..1 while the stage is pinned
const film=$('.film'),st=film&&$('.st',film);let p=0,to=0,draw=null,last=-1;var raf=0;
// draws only when something changed, then rests
function kick(){if(film&&!raf)raf=requestAnimationFrame(frame);}
const read=()=>{if(film){const r=film.getBoundingClientRect(),l=r.height-innerHeight;to=l>0?Math.min(1,Math.max(0,-r.top/l)):0;if(to!==p)kick();}};
addEventListener('scroll',read,{passive:true});addEventListener('resize',()=>{read();last=-1;kick();});read();p=to;
// barber walk-in film
const cv=$('canvas[data-walk]');
if(cv){const N=25,im=[],c=cv.getContext('2d'),flip=cv.dataset.walk==='flip';
 const fit=()=>{const d=Math.min(1.5,devicePixelRatio||1);cv.width=innerWidth*d;cv.height=(st.clientHeight||innerHeight)*d;last=-1;kick();};fit();addEventListener('resize',fit);
 const load=i=>{if(i>=N)return;const m=new Image();m.onload=()=>{im[i]=m;last=-1;kick();load(i+1)};m.onerror=()=>load(i+1);m.src='../shared/img/walk/'+String(i).padStart(2,'0')+'.webp';};load(0);
 draw=q=>{const f=Math.min(1,q/.8)*(N-1);let k=Math.round(f);while(k>0&&!im[k])k--;const m=im[k];if(!m)return;const s=Math.max(cv.width/m.width,cv.height/m.height),w=m.width*s,h=m.height*s;c.save();if(flip){c.translate(cv.width,0);c.scale(-1,1)}c.drawImage(m,(cv.width-w)*.47,(cv.height-h)*.5,w,h);c.restore();};}
// drawn corridor (car wash, garage, dance hall, party hall, pool)
const co=$('canvas[data-hall]');
if(co){const o=JSON.parse(co.dataset.hall),c=co.getContext('2d');let W,Hh;const fit=()=>{const d=Math.min(1.5,devicePixelRatio||1);W=co.width=innerWidth*d;Hh=co.height=(st.clientHeight||innerHeight)*d;last=-1;kick();};fit();addEventListener('resize',fit);draw=q=>hall(c,W,Hh,q,o);}
function hall(c,W,Hh,q,o){
 const cx=W/2,cy=Hh*.46,hw=1.5,hh=1,f=Math.max(W*.42,Hh*.62),cam=q*9,Z=(z)=>f/(z+.55),pt=(x,y,z)=>[cx+x*Z(z),cy+y*Z(z)];
 const quad=(a,b,d,e,col,al=1)=>{c.globalAlpha=al;c.fillStyle=col;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(...d);c.lineTo(...e);c.fill();c.globalAlpha=1;};
 c.fillStyle=o.far;c.fillRect(0,0,W,Hh);const D=22;
 quad(pt(-hw,hh,0),pt(hw,hh,0),pt(hw,hh,D),pt(-hw,hh,D),o.floor);quad(pt(-hw,-hh,0),pt(hw,-hh,0),pt(hw,-hh,D),pt(-hw,-hh,D),o.roof);
 quad(pt(-hw,-hh,0),pt(-hw,hh,0),pt(-hw,hh,D),pt(-hw,-hh,D),o.wall);quad(pt(hw,-hh,0),pt(hw,hh,0),pt(hw,hh,D),pt(hw,-hh,D),o.wall);
 const step=1.1,off=cam%step,base=Math.floor(cam/step);
 for(let i=20;i>=0;i--){const z=i*step-off;if(z<-.3)continue;const k=i+base,a=Math.min(1,Math.max(0,1.15-z/19)),z2=z+.5;
  // wall panels
  [-1,1].forEach(s=>{quad(pt(s*hw,-hh*.8,z),pt(s*hw,hh*.8,z),pt(s*hw,hh*.8,z2),pt(s*hw,-hh*.8,z2),o.pan[(k+(s>0?1:0))%o.pan.length],a*.9);});
  if(o.kind==='wash'){c.globalAlpha=a;c.strokeStyle=o.light;c.lineWidth=Z(z)*.035;c.beginPath();const[A,B]=pt(-hw*.92,hh,z),[C,G]=pt(hw*.92,-hh*.86,z);c.moveTo(A,B);c.lineTo(A,G);c.lineTo(C,G);c.lineTo(C,B);c.stroke();
   if(k%2){[-1,1].forEach(s=>{const[x,y]=pt(s*1.05,0,z),r=Z(z)*.24;for(let j=0;j<9;j++){c.fillStyle=o.brush[j%o.brush.length];c.fillRect(x-r+(j%2)*r*.12,y-Z(z)*.75+j*Z(z)*.19,r*2-(j%2)*r*.24,Z(z)*.19)}})}c.globalAlpha=1;}
  else if(o.kind==='garage'){c.globalAlpha=a;const[A,G]=pt(-.8,-hh*.96,z),[C]=pt(.8,0,z);c.fillStyle=o.light;c.fillRect(A,G,C-A,Z(z)*.05);if(k%3===0){[-1,1].forEach(s=>{const[x,y]=pt(s*1.05,hh,z),w=Z(z)*.09;c.fillStyle=o.acc;c.fillRect(x-w,y-Z(z)*1.25,w*2,Z(z)*1.25);c.fillRect(x-(s>0?w*5:0),y-Z(z)*.62,w*5,w);})}c.globalAlpha=1;}
  else if(o.kind==='dance'){c.globalAlpha=a*.9;c.strokeStyle=o.light;c.lineWidth=Z(z)*.04;c.beginPath();const[x,y]=pt(0,-.1,z);c.arc(x,y,Z(z)*1.25,Math.PI*1.02,Math.PI*1.98);c.stroke();c.fillStyle=o.light;for(let j=0;j<9;j++){const t=Math.PI*(1.04+j*.115);c.beginPath();c.arc(x+Math.cos(t)*Z(z)*1.25,y+Math.sin(t)*Z(z)*1.25,Z(z)*.045,0,7);c.fill()}c.globalAlpha=1;}
  else if(o.kind==='party'){for(let j=0;j<4;j++){const s=j%2?1:-1,x=s*(.55+((k*37+j*53)%60)/80),y=-.75+((k*29+j*41)%70)/90,[X,Y]=pt(x,y,z),r=Z(z)*.13;c.globalAlpha=a;c.fillStyle=o.brush[(k+j)%o.brush.length];c.beginPath();c.ellipse(X,Y,r,r*1.2,0,0,7);c.fill();c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.ellipse(X-r*.35,Y-r*.45,r*.18,r*.3,.4,0,7);c.fill();c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=Math.max(1,r*.05);c.beginPath();c.moveTo(X,Y+r*1.2);c.quadraticCurveTo(X+r*.3,Y+r*2,X,Y+r*3);c.stroke();}c.globalAlpha=1;}
  // floor marks
  quad(pt(-.05,hh,z),pt(.05,hh,z),pt(.05,hh,z2),pt(-.05,hh,z2),o.mark,a*.8);
 }
 const g=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(W,Hh)*.22);g.addColorStop(0,o.glow);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,Hh);
}
function frame(){raf=0;p+=(to-p)*(RM?1:.18);if(Math.abs(to-p)<.0006)p=to;if(p!==last){last=p;st.style.setProperty('--p',p.toFixed(4));draw&&draw(p);
 const y=$('.pay');if(y)y.style.pointerEvents=p>.8?'auto':'none';}if(p!==to)kick();}
kick();
// product ring
$$('.ring').forEach(R=>{const it=$$('.it',R),n=it.length,pg=R.nextElementSibling;let a=0,x0=null;
 pg.innerHTML=it.map((_,i)=>`<button aria-label="${i+1}"><i></i></button>`).join('');const go=()=>{it.forEach((b,i)=>{let d=((i-a)%n+n)%n;if(d>n/2)d-=n;const s=innerWidth<820?64:23,v=Math.abs(d);b.style.setProperty('--x',d*s);b.style.setProperty('--z',-v*130);b.style.setProperty('--ry',-d*13);b.style.setProperty('--o',v>2?0:1);b.style.zIndex=20-v;b.style.pointerEvents=v>2?'none':'auto';});$$('button',pg).forEach((b,i)=>b.classList.toggle('on',i===a));};
 it.forEach((b,i)=>b.addEventListener('click',()=>{a=i;go()}));$$('button',pg).forEach((b,i)=>b.onclick=()=>{a=i;go()});
 R.addEventListener('pointerdown',e=>x0=e.clientX);const up=e=>{if(x0==null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>36){a=(a+(d<0?1:n-1))%n;go();}};R.addEventListener('pointerup',up);R.addEventListener('pointercancel',up);addEventListener('resize',go);go();});
// tabs with panes
$$('.pk').forEach(k=>{const b=$$('.tabs button',k),q=$$('.pane',k);b.forEach((x,i)=>x.onclick=()=>{b.forEach((y,j)=>y.setAttribute('aria-pressed',j===i));q.forEach((y,j)=>y.hidden=j!==i);});});
// booking and price finder
const on=f=>$('[aria-pressed=true]',f);
function sum(b){$$('fieldset',b).forEach((f,i)=>{const d=$$('dd',b)[i];if(d)d.innerHTML=on(f).innerHTML;});const v=b.dataset.v&&JSON.parse(b.dataset.v);if(v){const[x,y]=$$('fieldset',b).map(f=>$$('button',f).indexOf(on(f)));$('.big',b).textContent='≈ '+Math.round((v.a[x]*v.b[y])/5)*5+' ₾';const t=$('.tm',b);if(t)t.innerHTML=v.t[y];}}
function sumAll(){$$('.bk').forEach(sum);}
$$('.bk').forEach(b=>{$$('fieldset',b).forEach(f=>$$('button',f).forEach(x=>x.onclick=()=>{$$('button',f).forEach(y=>y.setAttribute('aria-pressed',y===x));sum(b);const k=$('.ok',b);if(k)k.hidden=true;}));const c=$('.go',b);if(c)c.onclick=()=>{$('.ok',b).hidden=false;};sum(b);});
}
