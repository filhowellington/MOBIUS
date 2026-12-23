
import {mascot} from './mascot.js';
// The bend is drawn by interpolating a family of cubic curves.
const stage=document.querySelector('.portraitStage');

const paths=Array.from({length:54},(_,i)=>{
  const t=i/53;
  return `<path d="M-80 ${335+t*130} C235 ${-140+t*570} 430 ${170+t*420} 805 ${390+t*90} S1440 ${560-t*780} 1700 ${160+t*280}"/>`;
}).join('');
stage.innerHTML=`<svg viewBox="0 0 1600 560" preserveAspectRatio="none" fill="none" stroke="url(#thread)" stroke-width="1.65">
  <defs><linearGradient id="thread" x1="0" y1="1" x2="1" y2="0">
    <stop stop-color="#3046d1"/><stop offset=".26" stop-color="#97ceff"/><stop offset=".56" stop-color="#213ad7"/><stop offset=".81" stop-color="#99acf9"/><stop offset="1" stop-color="#4660ff"/>
  </linearGradient></defs>${paths}</svg>
  <div class="figure">${mascot(0)}</div>`;
const pal=stage.querySelector('mobi-pal');
const secret=document.querySelector('#password');
function privacy(){
  pal.toggleAttribute('privacy',document.activeElement===secret || secret.type==='text');
}
secret.addEventListener('focus',privacy);
secret.addEventListener('blur',privacy);
new MutationObserver(privacy).observe(secret,{attributes:true,attributeFilter:['type']});
document.querySelector('.accessModes').addEventListener('click',()=>pal.react());
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const cover=stage.parentElement;
cover.addEventListener('pointermove',e=>{
  if(reduced.matches || e.pointerType!=='mouse')return;
  const rect=cover.getBoundingClientRect();
  stage.style.setProperty('--offset', ((e.clientX-rect.left)/rect.width-.5)*22+'px');
});
cover.addEventListener('pointerleave',()=>stage.style.removeProperty('--offset'));
