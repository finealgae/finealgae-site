/* How the site reads.
   Down: every scroll stop is one section with its own headline, so the story works by scrolling alone.
   Sideways: the headline stays put and the slides underneath go deeper into that same section. */
window.Reading=(function(){
  const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
  function slides(card){
    const items=[...card.children].filter(e=>e.matches('p:not([hidden]),.fact'));if(items.length<2)return null;
    const h2=card.querySelector('h2'),tag=card.querySelector('.tag'),first=items[0];
    if(first.dataset.h&&h2.textContent!==first.dataset.h)h2.textContent=first.dataset.h;
    if(first.dataset.sum&&tag)tag.textContent=first.dataset.no+' · '+first.dataset.t;
    const track=mk('div','slides');first.before(track);let last=h2.textContent;
    items.forEach((e,j)=>{const s=mk('div','slide');
      if(j){if(e.dataset.t&&e.dataset.t!==first.dataset.t)s.append(mk('span','more','The detail · '+e.dataset.t));if(e.dataset.h&&e.dataset.h!==last){s.append(mk('h3','sub',e.dataset.h));last=e.dataset.h;}}
      s.append(e);track.append(s);});
    const chips=card.querySelector(':scope>.chips');if(chips)track.lastElementChild.append(chips);
    const nav=mk('div','stepnav'),dots=mk('div','dots'),back=mk('button','','Back'),next=mk('button','next','More detail');back.type=next.type='button';
    const api={n:items.length,i:()=>Math.round(track.scrollLeft/Math.max(1,track.clientWidth)),to:(j,now)=>track.scrollTo({left:j*track.clientWidth,behavior:now?'instant':'smooth'})};
    items.forEach((_,j)=>{const d=mk('button');d.type='button';d.setAttribute('aria-label','Part '+(j+1)+' of '+items.length);d.onclick=()=>api.to(j);dots.append(d);});
    back.onclick=()=>{if(api.i()>0)api.to(api.i()-1);};next.onclick=()=>{if(api.i()<api.n-1)api.to(api.i()+1);};
    nav.append(dots,back,next);card.append(nav);
    api.mark=()=>{const i=api.i();[...dots.children].forEach((d,j)=>d.classList.toggle('on',j===i));card.classList.toggle('deep',i>0);next.classList.toggle('first',i===0);next.textContent=i?'Next':'More detail';
      back.style.visibility=i?'visible':'hidden';next.style.visibility=i<api.n-1?'visible':'hidden';const c=track.children[i];if(c&&c.offsetHeight)track.style.height=c.offsetHeight+'px';};
    track.addEventListener('scroll',api.mark,{passive:true});addEventListener('resize',api.mark);setTimeout(api.mark,300);setTimeout(api.mark,1500);api.mark();card.__sl=api;return api;
  }
  /* up and down buttons, and a gentle finish for a swipe that stops between two sections */
  function dock(o){
    const box=mk('div','updown'),mkb=(l,c)=>{const b=mk('button',c);b.type='button';b.setAttribute('aria-label',l);box.append(b);return b;},up=mkb('Previous section','up'),down=mkb('Next section','down');document.body.append(box);
    const max=()=>document.documentElement.scrollHeight-innerHeight;
    const stops=()=>{const y=[],add=(v,dive)=>{v=Math.max(0,Math.min(max(),v));if(!y.length||v>y[y.length-1].y+60)y.push({y:v,dive});};
      document.querySelectorAll('.scene').forEach((s,i)=>{const r=s.getBoundingClientRect();add(i?r.top+scrollY+r.height*o.at-innerHeight/2:0,true);});
      document.querySelectorAll('.solid>section,.solid>.wrap,footer').forEach(s=>{const r=s.getBoundingClientRect();if(r.height>40)add(r.top+scrollY-56,false);});return y;};
    let aim=null,aimT=0;const move=d=>{const s=stops(),y=aim!=null&&performance.now()<aimT?aim:scrollY,t=d>0?s.find(q=>q.y>y+40):s.filter(q=>q.y<y-40).pop();if(!t)return;const ms=t.dive?1700:900;aim=t.y;aimT=performance.now()+ms;o.to(t.y,ms);};
    up.onclick=()=>move(-1);down.onclick=()=>move(1);
    let ly=scrollY,dir=1,touch=false,timer=0;const idle=()=>{
      document.querySelectorAll('.slot').forEach(s=>{const c=s.querySelector('.card');if(c&&c.__sl&&+s.style.opacity<.02&&c.__sl.i()>0)c.__sl.to(0,true);});
      up.disabled=scrollY<30;down.disabled=scrollY>max()-30;
      if(touch||performance.now()<aimT)return;const sc=[...document.querySelectorAll('.scene')];if(!sc.length)return;
      const y0=scrollY,end=sc[sc.length-1].getBoundingClientRect();if(y0<30||end.bottom<innerHeight*.75)return;
      if([...document.querySelectorAll('.slot')].some(s=>+s.style.opacity>.85))return;
      const s=stops().filter(q=>q.dive),t=dir>0?s.find(q=>q.y>y0):s.filter(q=>q.y<y0).pop();if(t){aim=t.y;aimT=performance.now()+1200;o.to(t.y,1200);}};
    const later=()=>{clearTimeout(timer);timer=setTimeout(idle,150);};
    addEventListener('scroll',()=>{if(Math.abs(scrollY-ly)>1)dir=scrollY>ly?1:-1;ly=scrollY;later();},{passive:true});
    addEventListener('touchstart',()=>{touch=true;aimT=0;},{passive:true});['touchend','touchcancel'].forEach(e=>addEventListener(e,ev=>{if(!ev.touches.length){touch=false;later();}},{passive:true}));addEventListener('wheel',()=>{aimT=0;},{passive:true});
    later();
  }
  return{slides,dock};
})();
