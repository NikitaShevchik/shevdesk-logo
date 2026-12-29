(function(){
var O='https://nikitashevchik.github.io',U=O+'/shevdesk-logo/?embed=1',sec=document.getElementById('konstruktor');
if(!sec||sec.dataset.on)return;sec.dataset.on=1;
var done={};
function hit(k,n){n=n||0;if(!/^[a-z_]{2,20}$/.test(k)||(!n&&done[k]))return;done[k]=1;if((!window.tildastat||!window.ym)&&n<20){setTimeout(function(){hit(k,n+1)},500);return}
try{window.tildastat&&tildastat('pageview',{page:'/tilda/konstruktor/'+k+'/'})}catch(e){}try{window.ym&&ym(window.mainMetrikaId||97950965,'reachGoal','konstruktor_'+k)}catch(e){}}
function frame(){var f=document.createElement('iframe');f.src=U;f.title='Конструктор: коврик и коробка с логотипом';f.allow='clipboard-write; web-share';return f}
var box=sec.querySelector('.kf'),wide=matchMedia('(min-width:861px)'),modal,near=false,over='';
function fill(){if(near&&wide.matches&&!box.firstChild)box.appendChild(frame())}
if('IntersectionObserver' in window){new IntersectionObserver(function(e){if(e[0].isIntersecting){near=true;fill()}},{rootMargin:'500px'}).observe(sec);new IntersectionObserver(function(e){if(e[0].isIntersecting&&wide.matches)hit('open')},{threshold:.5}).observe(box)}else{near=true;fill()}
wide.addEventListener&&wide.addEventListener('change',fill);
function close(){if(!modal)return;modal.remove();modal=null;document.documentElement.style.overflow=over;removeEventListener('keydown',esc)}
function esc(e){if(e.key==='Escape')close()}
sec.querySelector('.kb').onclick=function(){if(modal)return;hit('open');modal=document.createElement('div');modal.className='kom';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Конструктор');modal.innerHTML='<div><span>Коврик и коробка</span><button type="button" aria-label="Закрыть">×</button></div>';modal.querySelector('button').onclick=close;modal.appendChild(frame());document.body.appendChild(modal);over=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';addEventListener('keydown',esc);modal.querySelector('button').focus()};
addEventListener('message',function(e){if(e.origin!==O||!e.data||typeof e.data.shevdeskLogo!=='string')return;var k=e.data.shevdeskLogo;hit(k);if(k!=='order')return;close();
var c=document.getElementById('vb-b2q-comment'),r=document.querySelector('input[name="Формат сотрудничества"][value="Коврики с логотипом"]'),t='Из конструктора. '+String(e.data.text||'').slice(0,1500);
if(c){c.value=c.value.replace(/\n*Из конструктора\.[\s\S]*$/,'');c.value+=(c.value?'\n\n':'')+t;c.style.height='auto';c.style.height=Math.max(120,c.scrollHeight+4)+'px';c.dispatchEvent(new Event('input',{bubbles:true}))}
if(r){r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))}
var f=document.getElementById('vb-b2q-request');if(f){var y=f.getBoundingClientRect().top+scrollY-90;scrollTo({top:y,behavior:'smooth'})}});
if(location.hash==='#konstruktor'){var go=function(){sec.scrollIntoView()};go();addEventListener('load',function(){setTimeout(go,150)})}
})();
