/* Content comes from the CMS, through the JSON block in the page. */
const SITE=JSON.parse(document.getElementById('site-data').textContent);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const $=s=>document.querySelector(s), wa=t=>'https://wa.me/'+SITE.phone+'?text='+encodeURIComponent(t);
document.querySelectorAll('[data-wa]').forEach(a=>{a.href=wa(a.dataset.wa);a.target='_blank';a.rel='noopener'});

/* numbers count up each time they scroll into view */
const fmt=(v,d)=>v.toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d});
let calm=false;try{calm=localStorage.getItem('lohitha-motion')==='off'}catch(e){}
document.documentElement.classList.toggle('calm',calm);
(b=>{b.textContent=calm?'Turn animations on':'Turn animations off';b.onclick=()=>{try{localStorage.setItem('lohitha-motion',calm?'on':'off')}catch(e){}location.reload()}})($('#mo'));
document.querySelectorAll('.num[data-n]').forEach(el=>{
 const n=+el.dataset.n,d=+el.dataset.d||0,suf=el.dataset.s?`<small>${el.dataset.s}</small>`:'';let id=0;
 el.innerHTML=`<span class="vh1">${fmt(n,d)} ${el.dataset.s==='★'?'stars':el.dataset.s||''}</span><span aria-hidden="true"><span class="v">${fmt(n,d)}</span>${suf}</span>`;
 const v=el.querySelector('.v');if(calm||!('IntersectionObserver'in window))return;
 v.textContent=fmt(0,d);
 new IntersectionObserver(([e])=>{cancelAnimationFrame(id);
  if(!e.isIntersecting){v.textContent=fmt(0,d);return}
  const t0=performance.now(),run=t=>{const p=Math.min(Math.max((t-t0)/2400,0),1),q=1-Math.pow(1-p,2.200);v.textContent=fmt(p===1?n:d?Math.floor(n*q*10)/10:Math.floor(n*q),d);if(p<1)id=requestAnimationFrame(run)};
  id=requestAnimationFrame(run)},{threshold:.4}).observe(el)});

/* live Google map; the drawn map stays if the live one is blocked or offline */
(()=>{const f=document.createElement('iframe');let bad=!navigator.onLine;
 document.addEventListener('securitypolicyviolation',e=>{if(/google/.test(e.blockedURI)){bad=true;f.remove()}});
 if(bad)return;f.title='Google map of Lohitha Boutique, Medipally';f.referrerPolicy='no-referrer-when-downgrade';f.allowFullscreen=true;
 f.onload=()=>setTimeout(()=>{if(!bad)f.classList.add('on')},300);
 f.src='https://maps.google.com/maps?q='+encodeURIComponent(SITE.map)+'&z=16&hl=en&output=embed';
 $('#map').append(f)})();

/* gallery */
const G=SITE.gallery.map(g=>[g.image,g.title,g.caption,g.category,0,0,g.description]);
const wall=$('.wall');
G.forEach((g,i)=>{const li=document.createElement('li');li.dataset.t=g[3];
 li.innerHTML=`<button><span class="ph" data-sew="hover"><img src="${esc(g[0])}" alt="${esc(g[6])}" loading="lazy"></span><strong>${esc(g[1])}</strong><em>${esc(g[2])}</em></button>`;
 li.firstChild.onclick=()=>{$('#di').src=g[0];$('#di').alt=g[6];$('#dt').textContent=g[1];$('#dd').textContent=g[6];$('#da').href=wa(`Hi ${SITE.name}, I saw the "${g[1]}" blouse (${g[2]}) on your website and would like to know more.`);$('#dlg').showModal()};
 wall.append(li)});
$('.x').onclick=()=>$('#dlg').close();
$('#dlg').onclick=e=>{if(e.target.id==='dlg')e.target.close()};
[['all','All'],['bridal','Bridal'],['maggam','Maggam'],['computer','Embroidery']].forEach(([k,n],i)=>{const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-pressed',!i);
 b.onclick=()=>{document.querySelectorAll('.chips button').forEach(x=>x.setAttribute('aria-pressed',x===b));wall.querySelectorAll('li').forEach(l=>l.hidden=k!=='all'&&l.dataset.t!==k)};$('.chips').append(b)});

/* blouse designer */
const boat='M146 36L146 49Q200 80 254 49L254 36Z';
const N={
 'Pot':['M153 36L153 48C152 82 122 104 144 142C160 172 240 172 256 142C278 104 248 82 247 48L247 36Z',165],
 'Boat':['M136 36L136 53Q200 98 264 53L264 36Z',76],
 'Diamond window':[boat+'M200 92L250 144L200 206L150 144Z',206],
 'Arched window':[boat+'M154 200V150C148 138 156 127 167 126C169 112 188 108 200 92C212 108 231 112 233 126C244 127 252 138 246 150V200Z',200]};
const C={'Royal blue':'#1F3FAE','Sunflower':'#F2B31C','Ivory':'#FBF7E8','Rani pink':'#C5136F','Bottle green':'#0F5A41','Maroon':'#6E1226'};
const W=['Necklace border','Scattered buttas','Kolam motif','All-over vine'];
const S={n:'Diamond window',c:'Royal blue',w:'Necklace border'};
const body='M118 58L150 47L250 47L282 58C291 100 285 130 292 160L285 286Q200 304 115 286L108 160C115 130 109 100 118 58Z';
const slv='M118 58C88 66 66 104 48 158L98 182C102 172 106 166 108 160C115 130 109 100 118 58Z';
const flower=(x,y,r,c)=>`<g transform="translate(${x} ${y})" fill="${c}">${[0,72,144,216,288].map(a=>`<ellipse rx="${r*.42}" ry="${r*.62}" cy="${-r*.72}" transform="rotate(${a})"/>`).join('')}<circle r="${r*.32}" fill="#fff"/></g>`;
const butta=(x,y,c)=>`<g transform="translate(${x} ${y})" fill="${c}"><ellipse rx="2" ry="4.500" cy="-5"/><ellipse rx="1.800" ry="4" cy="-4" transform="rotate(-50)"/><ellipse rx="1.800" ry="4" cy="-4" transform="rotate(50)"/><circle r="1.700" cy="3" fill="#fff"/></g>`;
function draw(){
 const [neck,py]=N[S.n],col=C[S.c],light=S.c==='Ivory'||S.c==='Sunflower',z=S.c==='Sunflower'?'#17348F':light?'#C48A00':'#F8BE1B',bead=light?'#17348F':'#fff';
 let work='';
 if(S.w==='Scattered buttas'){for(let r=0;r<8;r++)for(let k=0;k<6;k++)work+=butta(112+k*36+(r%2?18:0),76+r*28,z)}
 if(S.w==='All-over vine'){for(let r=0;r<6;r++){const y=66+r*42;work+=`<path d="M96 ${y}${'q12 -20 24 0t24 0'.repeat(5)}" fill="none" stroke="${z}" stroke-width="1.800"/>`;for(let k=0;k<10;k++)work+=k%2?flower(108+k*24,y+13,6.500,z):`<path d="M${108+k*24} ${y-9}q7 -13 0 -19q-7 6 0 19Z" fill="${z}"/>`}}
 if(S.w==='Kolam motif'){const y=Math.min(py+44,246),s=S.n==='Boat'?2.200:S.n==='Pot'?1.250:.95;let k='';for(const [a,b] of [[-10,-10],[10,-10],[-10,10],[10,10],[0,0]])k+=`<rect x="${a-9}" y="${b-9}" width="18" height="18" rx="7" transform="rotate(45 ${a} ${b})"/>`;
  work+=`<g transform="translate(200 ${S.n==='Boat'?180:y}) scale(${s})" fill="none" stroke="${light?z:'#fff'}" stroke-width="1.700">${k}<g fill="${z}" stroke="none">${[[-10,-10],[10,-10],[-10,10],[10,10],[0,0],[0,-20],[0,20],[-20,0],[20,0]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="1.900"/>`).join('')}</g></g>`}
 const rich=S.w==='Necklace border';
 const edge=rich?`<path d="${neck}" fill="none" stroke="${z}" stroke-width="17"/><path d="${neck}" fill="none" stroke="${col}" stroke-width="12"/><path d="${neck}" fill="none" stroke="${z}" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 11"/><path d="${neck}" fill="none" stroke="${bead}" stroke-width="3.500" stroke-linecap="round" stroke-dasharray="0 11"/>`:`<path d="${neck}" fill="none" stroke="${z}" stroke-width="7"/><path d="${neck}" fill="none" stroke="${bead}" stroke-width="2.200" stroke-linecap="round" stroke-dasharray="0 6"/>`;
 const pend=rich?`<g transform="translate(200 ${py+9})"><path d="M0 0L13 14L0 32L-13 14Z" fill="${z}"/>${flower(0,14,8,col)}<circle cy="37" r="3" fill="${z}"/></g>`:'';
 const sleeve=`<path d="${slv}" fill="${col}"/><g clip-path="url(#sc)">${S.w==='All-over vine'||S.w==='Scattered buttas'?[[92,88],[74,122],[96,118],[84,142],[104,146]].map(p=>S.w[0]==='A'?flower(...p,6.500,z):butta(...p,z)).join(''):''}<path d="M42 156L104 185" stroke="${z}" stroke-width="22"/><path d="M47 142L110 171" stroke="${z}" stroke-width="2"/><path d="M42 158L104 187" stroke="${col}" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 11"/></g><path d="${slv}" fill="none" stroke="#0C1C57" stroke-opacity=".35"/>`;
 $('#bl').innerHTML=`<defs><mask id="cut" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="340"><rect width="400" height="340" fill="#fff"/><path d="${neck}" fill="#000"/></mask><clipPath id="bc"><path d="${body}"/></clipPath><clipPath id="sc"><path d="${slv}"/></clipPath></defs>
 ${sleeve}<g transform="translate(400) scale(-1 1)">${sleeve}</g>
 <g mask="url(#cut)"><path d="${body}" fill="${col}"/><g clip-path="url(#bc)">${work}<path d="M108 278Q200 296 292 278" fill="none" stroke="${z}" stroke-width="14"/><path d="M108 268Q200 286 292 268" fill="none" stroke="${z}" stroke-width="1.800"/>${edge}${pend}<path d="M146 214L142 290M254 214L258 290" stroke="#0C1C57" stroke-opacity=".28"/></g></g>
 <path d="${body}" fill="none" stroke="#0C1C57" stroke-opacity=".35" mask="url(#cut)"/>`;
 $('#sum').textContent=`${S.c} silk, ${S.n.toLowerCase()} back, ${S.w.toLowerCase()}.`;
 const a=$('#send');a.href=wa(`Hi ${SITE.name}, I designed a blouse on your website: ${S.c} silk, ${S.n.toLowerCase()} back neck, ${S.w.toLowerCase()}. Can you make something like this?`);a.target='_blank';a.rel='noopener';
}
function opts(id,key,list,sw){list.forEach(n=>{const b=document.createElement('button');b.type='button';if(sw){b.className='sw';b.style.setProperty('--c',C[n]);b.setAttribute('aria-label',n);b.title=n}else b.textContent=n;b.setAttribute('aria-pressed',S[key]===n);
 b.onclick=()=>{S[key]=n;[...$(id).children].forEach(x=>x.setAttribute('aria-pressed',x===b));draw()};$(id).append(b)})}
opts('#oN','n',Object.keys(N));opts('#oC','c',Object.keys(C),1);opts('#oW','w',W);draw();

/* ---- stitching ---- */
const NS='http://www.w3.org/2000/svg',AR={"big": {"d": "M-4.60 127.00L-4.60 58.23L-4.74 56.17L-4.74 54.65L-4.58 52.43L-4.23 50.29L-3.66 48.24L-3.18 46.94L-2.27 45.07L-1.56 43.91L-0.77 42.80L0.11 41.77L1.06 40.81L2.62 39.52L4.33 38.42L5.58 37.76L5.95 35.45L6.38 33.73L6.93 32.08L7.60 30.51L8.38 29.02L9.27 27.62L10.27 26.32L11.37 25.12L12.56 24.03L13.83 23.05L15.18 22.19L16.59 21.44L18.06 20.81L19.58 20.30L21.14 19.90L22.80 19.61L23.57 18.19L24.61 16.62L25.74 15.17L27.59 13.20L28.89 11.99L30.91 10.30L38.59 4.51L40.65 2.86L42.00 1.69L43.96 -0.17L45.22 -1.50L50.00 -7.15L54.78 -1.50L56.04 -0.17L58.00 1.69L59.35 2.86L61.41 4.51L69.09 10.30L71.11 11.99L72.41 13.20L74.26 15.17L75.39 16.62L76.43 18.19L77.20 19.61L78.86 19.90L80.42 20.30L81.94 20.81L82.68 21.11L84.12 21.80L85.50 22.61L86.17 23.05L87.44 24.03L88.63 25.12L89.73 26.32L90.73 27.62L91.62 29.02L92.40 30.51L92.75 31.28L93.36 32.89L93.85 34.58L94.22 36.33L94.42 37.76L95.67 38.42L96.82 39.13L98.43 40.36L99.42 41.28L100.34 42.28L101.18 43.35L101.93 44.48L102.90 46.30L103.43 47.58L103.87 48.91L104.23 50.29L104.49 51.70L104.66 53.16L104.74 54.65L104.74 56.17L104.60 58.23L104.60 127.00", "sw": 1.15, "n": 63, "H": 124}, "small": {"d": "M-7.40 129.50L-7.40 58.36L-7.54 56.25L-7.54 54.57L-7.37 52.10L-6.96 49.69L-6.32 47.36L-5.76 45.86L-5.09 44.41L-4.72 43.71L-3.90 42.36L-2.97 41.08L-1.95 39.87L-0.84 38.76L0.35 37.74L1.61 36.81L3.01 35.95L3.21 34.87L3.69 32.94L4.31 31.09L5.07 29.31L5.96 27.61L6.98 26.01L8.13 24.52L9.39 23.14L10.06 22.50L11.48 21.31L12.99 20.25L14.57 19.32L16.22 18.54L17.92 17.89L19.66 17.37L20.98 17.08L21.74 15.85L22.33 14.98L23.60 13.36L24.94 11.88L26.33 10.53L27.74 9.28L29.88 7.54L37.54 1.78L39.50 0.16L41.37 -1.54L42.56 -2.75L43.71 -4.02L50.00 -11.51L56.29 -4.02L57.44 -2.75L58.63 -1.54L60.50 0.16L62.46 1.78L70.12 7.54L72.26 9.28L73.67 10.53L75.06 11.88L76.40 13.36L77.67 14.98L78.26 15.85L79.02 17.08L81.21 17.61L82.94 18.20L84.62 18.91L86.23 19.77L87.78 20.76L89.24 21.89L90.61 23.14L91.87 24.52L93.02 26.01L93.55 26.80L94.50 28.45L95.33 30.19L95.69 31.09L96.31 32.94L96.79 34.87L96.99 35.95L98.39 36.81L99.65 37.74L100.84 38.76L101.95 39.87L102.97 41.08L103.90 42.36L104.72 43.71L105.44 45.13L106.05 46.60L106.56 48.12L106.96 49.69L107.26 51.29L107.45 52.91L107.54 54.57L107.54 56.25L107.40 58.36L107.40 129.50", "sw": 1.85, "n": 41, "H": 124}, "full": {"d": "M-4.80 194.80L-4.80 58.23L-4.91 56.95L-4.95 55.40L-4.91 53.89L-4.78 52.40L-4.56 50.96L-4.25 49.55L-3.62 47.51L-2.78 45.59L-1.73 43.80L-0.93 42.68L0.44 41.14L1.96 39.78L3.64 38.60L5.40 37.63L5.59 36.30L5.96 34.53L6.45 32.83L7.07 31.20L7.80 29.66L8.64 28.20L9.60 26.84L10.66 25.57L11.82 24.42L13.07 23.37L14.39 22.44L15.78 21.62L17.24 20.93L18.75 20.35L20.30 19.89L22.67 19.43L23.40 18.09L24.44 16.50L25.59 15.04L27.45 13.05L28.76 11.84L30.79 10.14L38.47 4.36L40.52 2.70L41.86 1.54L43.81 -0.31L45.07 -1.63L50.00 -7.46L54.93 -1.63L56.19 -0.31L58.14 1.54L59.48 2.70L61.53 4.36L69.21 10.14L71.24 11.84L72.55 13.05L74.41 15.04L75.56 16.50L76.60 18.09L77.33 19.43L79.70 19.89L81.25 20.35L82.76 20.93L84.22 21.62L85.61 22.44L86.93 23.37L88.18 24.42L89.34 25.57L90.40 26.84L91.36 28.20L92.20 29.66L92.93 31.20L93.55 32.83L94.04 34.53L94.41 36.30L94.60 37.63L96.36 38.60L98.04 39.78L99.56 41.14L100.93 42.68L101.73 43.80L102.78 45.59L103.62 47.51L104.25 49.55L104.56 50.96L104.78 52.40L104.91 53.89L104.95 55.40L104.91 56.95L104.80 58.23L104.80 194.80Z", "sw": 1.1, "n": 116, "H": 190}, "step": {"d": "M-5.20 129.20L-5.20 58.25L-5.34 56.18L-5.34 54.63L-5.18 52.36L-4.81 50.16L-4.23 48.05L-3.73 46.71L-2.80 44.78L-2.06 43.57L-1.24 42.43L-0.33 41.36L0.65 40.37L2.27 39.04L3.43 38.26L5.03 37.37L5.37 35.32L5.81 33.56L6.37 31.86L7.06 30.25L7.86 28.72L8.78 27.28L9.81 25.93L10.95 24.70L12.18 23.57L13.49 22.56L14.88 21.67L16.33 20.90L17.85 20.25L19.41 19.72L21.01 19.32L22.41 19.07L23.06 17.89L23.57 17.06L24.69 15.51L25.90 14.08L27.17 12.77L28.49 11.54L30.54 9.83L38.22 4.04L40.27 2.40L42.25 0.65L43.53 -0.59L44.77 -1.90L50.00 -8.09L55.23 -1.90L56.47 -0.59L57.75 0.65L59.73 2.40L61.78 4.04L69.46 9.83L71.51 11.54L72.83 12.77L74.10 14.08L75.31 15.51L76.43 17.06L76.94 17.89L77.59 19.07L78.99 19.32L80.59 19.72L82.15 20.25L83.67 20.90L85.12 21.67L86.51 22.56L87.82 23.57L89.05 24.70L90.19 25.93L91.22 27.28L92.14 28.72L92.94 30.25L93.63 31.86L94.19 33.56L94.63 35.32L94.97 37.37L96.57 38.26L97.73 39.04L99.35 40.37L100.33 41.36L101.24 42.43L102.06 43.57L102.80 44.78L103.73 46.71L104.23 48.05L104.81 50.16L105.18 52.36L105.34 54.63L105.34 56.18L105.20 58.25L105.20 129.20Z", "sw": 1.5, "n": 66, "H": 124}};let uid=0;
const seen=(el,fn,th=.35)=>'IntersectionObserver'in window?new IntersectionObserver(([e])=>fn(e.isIntersecting),{threshold:th}).observe(el):fn(true);
const touch=matchMedia('(hover:none)').matches;
/* thread for a needle: a loop from the last stitch up through the eye, and a loose end that swings behind */
const thread=nd=>{const p=document.createElementNS(NS,'path');p.setAttribute('class','tl');let a=null,b,c,home,last=0;
 const near=(m,q,max)=>{const x=m.x-q.x,y=m.y-q.y,d=Math.hypot(x,y);if(d>max){m.x=q.x+x/d*max;m.y=q.y+y/d*max}};
 return{p,hide(){p.setAttribute('opacity',0);a=null},move(x,y,ang,k){
  if(p.parentNode!==nd.parentNode||p.nextSibling!==nd)nd.parentNode.insertBefore(p,nd);
  const C=Math.cos(ang),S=Math.sin(ang),E={x:x-10.300*k*C,y:y-10.300*k*S},now=performance.now(),dt=Math.min((now-last)/16.700,3);last=now;
  if(!a||home!==nd.parentNode||Math.hypot(a.x-E.x,a.y-E.y)>40*k){home=nd.parentNode;a={x:E.x-4*k*C,y:E.y-4*k*S+2*k};b={x:E.x-8*k*C,y:E.y-8*k*S+5*k};c={x:E.x-11*k*C,y:E.y-11*k*S+9*k}}
  const g=.13*k*dt,f=1-Math.pow(.80,dt),pull=(m,q)=>{m.x+=(q.x-m.x)*f*.45;m.y+=(q.y-m.y)*f*.45+g};
  pull(a,E);pull(b,a);pull(c,b);near(a,E,5.500*k);near(b,a,5.500*k);near(c,b,5.500*k);
  const side=S>.2?-1:1,mx=(x+E.x)/2-S*5.500*k*side,my=(y+E.y)/2+C*5.500*k*side;
  p.setAttribute('d',`M${x.toFixed(1)} ${y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${E.x.toFixed(1)} ${E.y.toFixed(1)}C${a.x.toFixed(1)} ${a.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)}}};

/* arches: a needle sews the outline each time the arch comes into view, or on hover */
document.querySelectorAll('[data-arch]').forEach((el,i)=>{
 const k=el.dataset.arch,a=AR[k],full=a.d.endsWith('Z'),id='am'+uid++,len=a.n*10-(full?0:5.400),w=a.sw;
 el.insertAdjacentHTML('beforeend',`<svg viewBox="0 0 100 ${a.H}" aria-hidden="true" fill="none"><mask id="${id}" maskUnits="userSpaceOnUse" x="-20" y="-25" width="140" height="240"><path class="m" d="${a.d}" pathLength="1" stroke="#fff" stroke-width="${w*4}" stroke-dasharray="1 1.1" stroke-dashoffset="${calm?0:1}"/></mask><path d="${a.d}" mask="url(#${id})" pathLength="${len}" stroke="#F8BE1B" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="4.600 5.400"/><g class="nd" opacity="0"><path transform="scale(${w})" d="M8 0L-9 1.250Q-11.500 1.250-11.500 0T-9-1.250ZM-9.800-.35h2.600v.7h-2.600Z" fill="#17348F" fill-rule="evenodd"/></g></svg>`);
 if(calm)return;
 const m=el.querySelector('.m'),nd=el.querySelector('.nd'),th=thread(nd),L=m.getTotalLength(),D=k==='full'?5200:k==='step'?2300:3000;let raf=0,busy=false,drawn=false;th.p.style.cssText=`stroke:#F8BE1B;stroke-width:${w*.8}`;
 const sew=delay=>{if(busy)return;busy=true;const t0=performance.now()+(delay||0);
  const f=t=>{const p=Math.min(Math.max((t-t0)/D,0),1),q=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;m.setAttribute('stroke-dashoffset',1-q);
   const A=m.getPointAtLength(L*q),B=m.getPointAtLength(Math.min(L*q+.8,L)),C=m.getPointAtLength(Math.max(L*q-.8,0));
   const an=Math.atan2(B.y-C.y,B.x-C.x),v=p<=0?0:p>.96?(1-p)*25:1;nd.setAttribute('transform',`translate(${A.x} ${A.y}) rotate(${an*57.2958})`);nd.setAttribute('opacity',v);if(v>0){th.move(A.x,A.y,an,w);th.p.setAttribute('opacity',v)}else th.hide();
   if(p<1)raf=requestAnimationFrame(f);else{busy=false;drawn=true}};raf=requestAnimationFrame(f)};
 const col=k==='step'?(i%4)*260:0;
 seen(el,on=>{if(on){if(!drawn)sew(col)}else{cancelAnimationFrame(raf);busy=drawn=false;m.setAttribute('stroke-dashoffset',1);nd.setAttribute('opacity',0);th.hide()}},.3);
 if(!touch)el.addEventListener('pointerenter',()=>drawn&&sew())});

/* rectangular stitched frames */
document.querySelectorAll('[data-sew]').forEach(el=>{
 const id='bm'+uid++,sv=document.createElementNS(NS,'svg');sv.setAttribute('class','sb');sv.setAttribute('aria-hidden','true');sv.setAttribute('fill','none');
 const size=()=>{const W=el.clientWidth,H=el.clientHeight,g=11,w=W-2*g,h=H-2*g;if(w<20)return;const d=`M${g} ${g}h${w}v${h}h${-w}Z`,n=Math.round(2*(w+h)/15);
  sv.setAttribute('viewBox',`0 0 ${W} ${H}`);sv.innerHTML=`<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><path class="rv" d="${d}" pathLength="1" stroke="#fff" stroke-width="9"/></mask><path mask="url(#${id})" d="${d}" pathLength="${n*10}" stroke="#F8BE1B" stroke-width="3" stroke-linecap="round" stroke-dasharray="4.600 5.400" stroke-dashoffset="2.300"/>`};
 el.append(sv);size();window.ResizeObserver&&new ResizeObserver(size).observe(el);
 if(el.dataset.sew==='view'||touch)seen(el,on=>el.classList.toggle('sew-on',on),.45)});

/* headings: two needles sew the founder's name; every other heading gets one needle per three letters */

document.querySelectorAll('.st').forEach(h=>{
 const px=parseFloat(getComputedStyle(h).fontSize),unit=Math.max(74,5400/px),big=h.classList.contains('name');h.style.setProperty('--sw',Math.max(19,1350/px));
 const L=[];[...h.querySelectorAll('path')].forEach(p=>{const sv=p.ownerSVGElement,parts=p.getAttribute('d').match(/M[^M]*/g);
  p.classList.add('fill');const inn=p.cloneNode();inn.setAttribute('class','in');sv.append(inn);L.push({p,c:parts.map(d=>{const t=document.createElementNS(NS,'path');t.setAttribute('d',d);t.setAttribute('class','th');sv.append(t);const len=t.getTotalLength(),n=Math.max(4,Math.round(len/unit));return{t,len,u:len/n,n}}).sort((a,b)=>b.len-a.len)})});
 const lt=L.map(l=>({c:l.c,tot:l.c.reduce((a,b)=>a+b.len,0)})),first=h.querySelector('svg').querySelectorAll('.fill').length,parts=[];
 if(big)parts.push(lt.slice(0,first),lt.slice(first));
 else{const k=Math.max(3,Math.round(lt.length/3));for(let q=0;q<k;q++)parts.push(lt.slice(Math.round(q*lt.length/k),Math.round((q+1)*lt.length/k)))}
 const T=parts.filter(a=>a.length).map(a=>{const nd=document.createElementNS(NS,'g');nd.setAttribute('class','nd');nd.setAttribute('opacity',0);const k=big?Math.max(30,1500/px):Math.max(23,1150/px);
  nd.innerHTML=`<path transform="scale(${k})" d="M8 0L-9 1.250Q-11.500 1.250-11.500 0T-9-1.250ZM-9.800-.35h2.600v.7h-2.600Z" fill-rule="evenodd"/>`;return{c:a.flatMap(w=>w.c),nd,k,th:thread(nd),tot:a.reduce((q,w)=>q+w.tot,0)}});
 const dash=(c,s)=>{let a=[],x=0;const on=c.u*.5;while(x<s-1){const d=Math.min(on,s-x);a.push(d,c.u-on);x+=c.u}
  c.t.style.strokeOpacity=a.length?1:0;c.t.style.strokeDasharray=a.length?a.slice(0,-1).join(' ')+' 99999':'0 99999'};
 const D=big?6500:1900;let raf=0;
 let tm=0,sh=0;
 /* finish: dashes close into a gold edge, satin fills in, then light passes over the word */
 const S=[...h.querySelectorAll('svg')].map((sv,i)=>{const W=+sv.getAttribute('viewBox').split(' ')[2],id='sh'+uid+++'_'+i,q=document.createElementNS(NS,'g');
  q.innerHTML=`<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="340" y2="90"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="${big?'#FFD9C7':'#CFDCFF'}" stop-opacity=".85"/><stop offset=".55" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path class="shine" style="fill:url(#${id})" d="${[...sv.querySelectorAll('.fill')].map(p=>p.getAttribute('d')).join('')}"/>`;
  sv.append(q);return{g:q.querySelector('linearGradient'),W}});
 const off=()=>S.forEach(o=>o.g.setAttribute('gradientTransform','translate(-3000 0)'));
 const shine=()=>{cancelAnimationFrame(sh);const t0=performance.now(),all=S.reduce((a,o)=>a+o.W+230,0)+700;
  const f=t=>{const p=Math.min((t-t0)/1900,1),X=-450+all*(p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2);let b=0;S.forEach(o=>{o.g.setAttribute('gradientTransform',`translate(${X-b} 0)`);b+=o.W+230});if(p<1)sh=requestAnimationFrame(f);else off()};sh=requestAnimationFrame(f)};
 const lux=()=>{h.classList.add('lux');L.forEach(l=>l.c.forEach(c=>{c.t.style.strokeOpacity=1;c.t.style.strokeDasharray='none'}));if(calm)return;
  const again=()=>{shine();if(big)tm=setTimeout(again,6500)};tm=setTimeout(again,big?1500:900)};
 off();h.addEventListener('pointerenter',()=>h.classList.contains('lux')&&!calm&&shine());
 const clear=()=>{cancelAnimationFrame(raf);cancelAnimationFrame(sh);clearTimeout(tm);off();h.classList.remove('lux');L.forEach(l=>{l.c.forEach(c=>dash(c,0))});T.forEach(w=>{w.nd.setAttribute('opacity',0);w.th.hide()})};
 const run=()=>{clear();T.forEach(w=>{w.i=0;w.b=0;w.c[0].t.ownerSVGElement.append(w.nd)});const t0=performance.now()+(big?300:120);
  const f=t=>{const p=Math.min(Math.max((t-t0)/D,0),1);
   T.forEach(w=>{const pos=w.tot*p;while(w.i<w.c.length){const c=w.c[w.i],q=pos-w.b;if(p>0&&q>=c.len){dash(c,c.len);w.b+=c.len;w.i++;continue}
     dash(c,Math.max(q,0));const o=c.t.ownerSVGElement;if(w.nd.parentNode!==o)o.append(w.nd);const A=c.t.getPointAtLength(Math.max(q,0)),B=c.t.getPointAtLength(Math.min(q+9,c.len));
     const an=Math.atan2(B.y-A.y,B.x-A.x);w.nd.setAttribute('transform',`translate(${A.x} ${A.y}) rotate(${an*57.2958})`);w.th.move(A.x,A.y,an,w.k);break}
    const v=p>0&&p<1?1:0;w.nd.setAttribute('opacity',v);v?w.th.p.setAttribute('opacity',1):w.th.hide()});
   if(p<1)raf=requestAnimationFrame(f);else{T.forEach(w=>w.c.forEach(c=>dash(c,c.len)));tm=setTimeout(lux,big?450:180)}};raf=requestAnimationFrame(f)};
 if(calm){lux();return}
 clear();seen(h,on=>on?run():clear(),.6)});
document.querySelectorAll('.serv li').forEach(l=>seen(l,on=>l.classList.toggle('on',on),.9));

/* temple border: a needle crosses the page and sews each point; points lift under the cursor */
if(!calm)document.querySelectorAll('.temple').forEach(el=>{
 const c=document.createElement('canvas'),x=c.getContext('2d');el.append(c);el.classList.add('live');
 const T=24,HT=96,B=HT-13,GOLD='#F8BE1B',DEEP='#DE9C00';let W=0,n=0,o=0,h=[],v=[],px=-999,near=0,on=false,raf=0,t0=0,p=0;
 const size=()=>{W=el.clientWidth;const r=Math.min(devicePixelRatio||1,2);c.width=W*r;c.height=HT*r;x.setTransform(r,0,0,r,0,0);n=Math.ceil(W/T)+1;o=(W-n*T)/2;h=Array(n).fill(p>=1?1:0);v=Array(n).fill(0);paint(0)};
 const needleX=()=>-60+(W+140)*p, tipY=X=>B-34-Math.sin(X/T*Math.PI*.5)*7;
 const paint=t=>{x.clearRect(0,0,W,HT);const N=p>=1?W+99:needleX()-34;
  /* running stitch and solid edge */
  x.lineCap='round';x.strokeStyle=GOLD;x.lineWidth=2.500;x.setLineDash([9,7]);x.beginPath();x.moveTo(4,HT-8);x.lineTo(Math.max(4,Math.min(W,N)),HT-8);if(N>4)x.stroke();x.setLineDash([]);
  x.lineWidth=2;if(N>0){x.beginPath();x.moveTo(0,HT-1.500);x.lineTo(Math.min(W,N),HT-1.500);x.stroke()}
  /* satin-stitch points */
  for(let i=0;i<n;i++){const a=h[i];if(a<.02)continue;const X=o+i*T,m=X+T/2,H=20*a;
   x.fillStyle=GOLD;x.beginPath();x.moveTo(X+1,B);x.lineTo(m,B-H);x.lineTo(X+T-1,B);x.fill();
   x.strokeStyle=DEEP;x.lineWidth=.9;x.beginPath();for(let k=3;k<T/2;k+=3){const y=H*(k/(T/2));x.moveTo(X+k,B-.5);x.lineTo(X+k,B-y+1.500);x.moveTo(X+T-k,B-.5);x.lineTo(X+T-k,B-y+1.500)}x.stroke();
   if(a>1.15){x.fillStyle='#17348F';x.beginPath();x.arc(m,B-H-6,2.600*Math.min(1,(a-1.15)*2.500),0,7);x.fill()}}
  /* needle and trailing thread */
  if(p>0&&p<1){const X=needleX(),Y=tipY(X),A=Math.atan2(tipY(X+4)-tipY(X-4),8)*.8+.1,ex=X-44*Math.cos(A),ey=Y-44*Math.sin(A);
   x.strokeStyle=GOLD;x.lineWidth=2.200;x.beginPath();const lx=Math.max(-20,X-92);x.moveTo(lx,B-19);x.bezierCurveTo(lx+16,B-54,ex-26,ey+22,ex,ey);x.stroke();
   x.save();x.translate(X,Y);x.rotate(A);x.fillStyle='#17348F';x.beginPath();x.moveTo(6,0);x.lineTo(-42,-3);x.quadraticCurveTo(-50,-3,-50,0);x.quadraticCurveTo(-50,3,-42,3);x.closePath();x.fill();x.fillStyle='#fff';x.beginPath();x.ellipse(-43.500,0,4,1.200,0,0,7);x.fill();x.restore()}};
 const tick=t=>{let live=false;if(p<1){if(!t0)t0=t;const k=Math.min((t-t0)/4200,1);p=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;if(k>=1)p=1;live=true}
  for(let i=0;i<n;i++){const m=o+i*T+T/2,base=p>=1||m<needleX()-46?1:0,g=base+near*1.100*Math.exp(-Math.pow((m-px)/62,2));v[i]+=(g-h[i])*.09;v[i]*=.76;h[i]+=v[i];if(Math.abs(g-h[i])>.004||Math.abs(v[i])>.004)live=true}
  paint(t);raf=live&&on?requestAnimationFrame(tick):0};
 const go=()=>{if(on&&!raf)raf=requestAnimationFrame(tick)};
 addEventListener('pointermove',e=>{if(!on||p<1)return;const b=el.getBoundingClientRect(),dy=Math.abs(e.clientY-(b.top+10));near=Math.max(0,1-dy/130);px=e.clientX-b.left;go()},{passive:true});
 seen(el,q=>{on=q;if(q){p=0;t0=0;h.fill(0);v.fill(0);near=0;go()}else{cancelAnimationFrame(raf);raf=0}},.9);
 size();addEventListener('resize',size)});
