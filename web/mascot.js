import {draw} from './mascot-art.js';
import {colors,defaults,poses,normalize,validMascot} from './mascot-options.js';

const motion=matchMedia('(prefers-reduced-motion: reduce)');
const style=new CSSStyleSheet();
style.replaceSync(`
  :host{display:block;position:relative;aspect-ratio:1;flex:none;user-select:none}
  svg{display:block;width:100%;height:100%;pointer-events:none;overflow:visible}
  .head{transform-origin:120px 145px;animation:nod 5s ease-in-out infinite}
  .breath{transform-origin:120px 222px;animation:breathe 3.6s ease-in-out infinite}
  .eye{animation:blink 4.7s ease-in-out infinite}
  .pupil{translate:var(--look-x,0px) var(--look-y,0px);transition:translate .16s ease-out}
  .arm{transform-origin:58px 147px}
  .wave{transform-origin:32px 132px;animation:wave 3.4s ease-in-out infinite}
  .foot{transform-origin:100px 197px}
  .point{transform-origin:84px 154px;animation:point 1.8s ease-in-out infinite}
  .book{transform-origin:120px 177px;animation:read 3s ease-in-out infinite}
  .thinking circle{animation:dots 1.2s ease-in-out infinite}
  .thinking circle:nth-child(2){animation-delay:.16s}
  .thinking circle:last-child{animation-delay:.32s}
  .listen{animation:pulse 1.4s ease-out infinite}
  .leaf{transform-origin:120px 44px;animation:tail 2s ease-in-out infinite}
  .smileEyes,.heartEyes,.quiet,.burst,.hideEyes{display:none}
  :host([pose="2"]) .mouth,:host([pose="3"]) .mouth,:host([pose="4"]) .mouth{display:none}
  :host([pose="2"]) .quiet,:host([pose="3"]) .quiet,:host([pose="4"]) .quiet{display:block}
  :host([pose="2"]) .pupil{translate:var(--look-x,0px) 5px}
  :host([pose="2"]) .head{animation:study 4s ease-in-out infinite}
  :host([pose="3"]) .head,:host([pose="4"]) .head{rotate:-7deg}
  :host([pose="3"]) .pupil{translate:4px -5px}
  :host([pose="5"]) .burst,:host([react]) .burst{display:block;transform-origin:120px 140px;animation:pop .8s ease-out both}
  :host([pose="5"]) .jump,:host([react]) .jump{animation:hop .76s cubic-bezier(.32,0,.2,1) both;transform-origin:120px 222px}
  :host([pose="5"]) .eye,:host([react]) .eye,:host([react]) .quiet{display:none}
  :host([pose="5"]) .smileEyes,:host([react]) .smileEyes,:host([react]) .mouth{display:block}
  :host([react]) .wave{animation:wave .75s ease both}
  :host([react]) .foot{rotate:11deg}
  :host([react="heart"]) .smileEyes{display:none}
  :host([react="heart"]) .heartEyes{display:block;animation:beat .42s ease-in-out 2}
  :host([react="dance"]) .jump{animation:dance .86s ease-in-out both}
  :host([react="dance"]) .head{animation:dance .76s ease-in-out both}
  :host([react="dance"]) .arm{animation:swing .43s ease-in-out 2}
  :host([privacy]) .hideEyes{display:block;animation:cover .23s ease-out both}
  :host([privacy]) .arm{display:none}
  :host([privacy]) .head{rotate:0deg;animation:none}
  .music,.jet,.starEyes,.confetti,.flying,.hug{display:none}
  :host([react=stars]) .smileEyes,:host([react=heart]) .gesture,:host([react=fly]) .gesture,
  :host([react=party]) .gesture,:host([privacy]) :is(.gesture,.flying,.hug){display:none!important}
  :host([react=stars]) .starEyes{display:block;animation:beat .5s ease-in-out 2}
  :host([react=heart]) .hug,:host([react=party]) .confetti,:host([react=fly]) .flying,:host([react=party]) .flying{display:block}
  :host([react=fly]) .jump{animation:fly 1.2s ease-in-out both}
  .flap{transform-origin:84px 154px;animation:flap .35s ease-in-out 3}
  :host([react=dance]) .music{display:block;animation:dots .43s ease-in-out 3}
  :host([react=dance]) .smileEyes{display:none}
  :host([react=dance]) .eye{display:block}
  :host([react=dance]) .burst{display:none}
  :host([react=fly]) .jet{display:block;transform-origin:120px 228px;animation:thrust 160ms ease-in-out 7}
  .antenna{transform-origin:120px 40px;animation:tail 2.8s ease-in-out infinite}
  @keyframes thrust{50%{scale:1 .4}}
  .flake{animation:rain .96s ease-out both}
  .heartEyes,.starEyes{transform-origin:120px 96px}
  :host([still][react=dance]) .jump{transform-origin:120px 200px;transform:rotate(-11deg)}
  :host([still]) *{animation:none!important;transition:none!important}
  @keyframes flap{50%{rotate:-18deg}}
  @keyframes fly{30%,70%{translate:0 -20px;rotate:9deg}50%{translate:0 -13px;rotate:-8deg}}
  @keyframes rain{0%{translate:0 -30px;opacity:0}20%,72%{opacity:1}100%{translate:0 44px;rotate:240deg;opacity:0}}
  :host(:not([awake])) *{animation-play-state:paused!important}
  @keyframes cover{from{translate:0 46px;opacity:0}}
  @keyframes beat{50%{transform:scale(1.23)}}
  @keyframes dance{24%,76%{transform:rotate(-8deg)}50%{transform:rotate(8deg) translateY(-7px)}}
  @keyframes swing{50%{rotate:12deg}}
  @keyframes tail{50%{transform:rotate(12deg)}}
  @keyframes breathe{50%{transform:scale(1.01,.982)}}
  @keyframes blink{0%,47%,51%,85%,89%,100%{scale:1 1}49%,87%{scale:1 .06}}
  @keyframes nod{0%,65%,100%{transform:rotate(0)}25%,42%{transform:rotate(4deg)}}
  @keyframes study{50%{transform:translateY(6px) rotate(-3deg)}}
  @keyframes wave{0%,40%,100%{rotate:0deg}10%,30%{rotate:15deg}20%{rotate:-10deg}}
  @keyframes point{50%{translate:6px 0;rotate:6deg}}
  @keyframes read{50%{translate:0 -4px;rotate:3deg}}
  @keyframes dots{0%,100%{opacity:.32}50%{opacity:1;translate:0 -6px}}
  @keyframes pulse{0%{opacity:0}40%{opacity:1}100%{translate:7px 0;opacity:0}}
  @keyframes hop{0%,100%{transform:none}18%{transform:scale(1.08,.87)}46%{transform:translateY(-21px) rotate(-7deg)}75%{transform:scale(1.04,.94)}}
  @keyframes pop{0%,12%{transform:scale(.62);opacity:0}55%{opacity:1;transform:scale(1.05)}100%{opacity:1;transform:scale(1)}}
  @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`);

let profile=defaults;
export function setMascot(value){
  const next=normalize(value);
  if(Object.keys(defaults).every(k=>next[k]===profile[k]))return;
  profile=next;
  for(const m of document.querySelectorAll('mobi-pal:not([preview])'))m.paint();
}

const watching=new Set();
const visible=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    const on=isIntersecting&&target.isConnected;
    target.toggleAttribute('awake',on);
    if(on&&!target.closest('.poseChoices,.pal-animal'))watching.add(target);
    else watching.delete(target);
  }
});
let frame=0;
document.addEventListener('pointermove',e=>{
  if(frame||!watching.size||motion.matches||e.pointerType!=='mouse')return;
  frame=requestAnimationFrame(()=>{
    frame=0;
    const dialog=document.querySelector('dialog[open]');
    for(const m of watching){
      if(dialog&&!dialog.contains(m))continue;
      const r=m.getBoundingClientRect();
      const dx=e.clientX-r.left-r.width*.5,dy=e.clientY-r.top-r.height*.43;
      const distance=Math.max(64,Math.hypot(dx,dy));
      m.style.setProperty('--look-x',(5*dx/distance).toFixed(1)+'px');
      m.style.setProperty('--look-y',(4*dy/distance).toFixed(1)+'px');
    }
  });
},{passive:true});

class MobiPal extends HTMLElement {
  constructor(){
    super();
    this.attachShadow({mode:'open'}).adoptedStyleSheets=[style];
  }
  connectedCallback(){
    this.paint();
    if(this.hasAttribute('still'))return;
    visible.observe(this);
    if(!this.closest('label,button,a,[aria-hidden=true]')){
      this.setAttribute('role','button');
      this.tabIndex=0;
      this.onkeydown=e=>{
        if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();this.click();}
      };
    }
    this.onclick=()=>this.react();
    if(this.getAttribute('pose')==='5'&&this.emote!=='joy'&&!this.closest('label'))this.react();
  }
  disconnectedCallback(){
    watching.delete(this);
    visible.unobserve(this);
    clearTimeout(this.timer);
  }
  paint(config=profile,pose=Number(this.getAttribute('pose'))||0){
    if(!validMascot(config)||!Number.isInteger(pose)||!poses[pose])return;
    const [,coat,hem,trim]=colors[config.hood];
    this.emote=config.emote;
    this.setAttribute('pose',pose);
    this.setAttribute('aria-label',`Mobi · Robô · ${poses[pose]}`);
    this.shadowRoot.innerHTML=draw(config,pose);
    for(const [k,v] of Object.entries({coat,hem,trim}))this.style.setProperty('--'+k,v);
  }
  react(){
    if(this.hasAttribute('privacy'))return;
    clearTimeout(this.timer);
    this.setAttribute('react',this.emote);
    for(const el of this.shadowRoot.querySelectorAll('.jump,.burst,.flake,.flap,.heartEyes,.starEyes')){
      for(const a of el.getAnimations())a.currentTime=0;
    }
    this.timer=setTimeout(()=>this.removeAttribute('react'),1300);
  }
}
customElements.define('mobi-pal',MobiPal);

export function mascot(pose=0){
  return `<mobi-pal class="guideRobot" pose="${poses[pose]?pose:0}"></mobi-pal>`;
}

