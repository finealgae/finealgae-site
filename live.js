/* Headlines and cards that come alive as they appear. The words themselves are never changed. */
(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
  /* wrap each word of a headline in a span, keeping any markup inside it */
  function split(h){let i=0;(function walk(n){[...n.childNodes].forEach(c=>{
      if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;if(/^\s+$/.test(t)){f.append(t);return;}const s=document.createElement('span');s.className='w';s.style.setProperty('--i',i++);s.textContent=t;f.append(s);});c.replaceWith(f);}
      else if(c.nodeType===1&&!c.classList.contains('w'))walk(c);});})(h);}
  function play(h){h.classList.remove('in');void h.offsetWidth;h.classList.add('in');}
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);setTimeout(()=>e.target.classList.add('done'),1400);}}),{threshold:.15});
  function headline(h){if(h.__r)return;h.__r=1;h.classList.add('rise');split(h);
    /* the step cards swap their headline text: animate the new one too */
    new MutationObserver(()=>{if([...h.childNodes].some(c=>c.nodeType===3&&c.textContent.trim())){split(h);play(h);}}).observe(h,{childList:true});
    const slot=h.closest('.slot');if(slot){let on=false;const chk=()=>{const v=+slot.style.opacity>.25;if(v!==on){on=v;h.classList.toggle('in',v);}};new MutationObserver(chk).observe(slot,{attributes:true,attributeFilter:['style']});chk();}
    else io.observe(h);}
  function card(c,k){if(c.__l)return;c.__l=1;c.classList.add('live');c.style.setProperty('--d',(k%4)*90+'ms');io.observe(c);
    if(!matchMedia('(hover:hover)').matches)return;
    c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.style.setProperty('--mx',x*100+'%');c.style.setProperty('--my',y*100+'%');c.style.setProperty('--ry',(x-.5)*7+'deg');c.style.setProperty('--rx',(.5-y)*6+'deg');});
    c.addEventListener('pointerleave',()=>{c.style.setProperty('--ry','0deg');c.style.setProperty('--rx','0deg');});}
  function scan(){document.querySelectorAll('.heroBox h1,.card h2,.solid h2').forEach(headline);
    document.querySelectorAll('.scen,.grid3,.stats,.pains,.aminos,.two').forEach(g=>[...g.children].forEach(card));}
  scan();
  /* the stories page builds its cards while you read */
  let q=0;new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;scan();});}).observe(document.body,{childList:true,subtree:true});
})();
