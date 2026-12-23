// The cover uses the supplied prints. The about page draws its own glyphs.

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const palette = [[5,26,142], [61,87,195], [143,161,240], [211,221,255], [255,247,225]];
function ink(t) {
  const n = Math.max(0, Math.min(.9999, t)) * 4, i = Math.floor(n);
  return 'rgb(' + palette[i].map((a,k) => Math.round(a + (palette[i+1][k]-a)*(n-i))).join(',') + ')';
}
const tones = Array.from({length:128}, (_,i) => ink(i/127));
function swatch(t) { return tones[Math.max(0,Math.min(127,Math.round(t*127)))]; }

// One articulated hand is traced in world coordinates. Mirroring it creates the facing hand.
const hand = new Path2D('M-28 72 C24 78 62 69 106 78 C132 83 154 98 180 101 L244 107 C263 109 276 113 285 119 Q293 126 280 129 Q270 131 244 125 L203 124 C213 132 221 148 215 160 L203 179 Q195 188 188 181 Q184 177 190 161 L192 149 L168 139 Q177 154 169 170 L157 188 Q148 197 141 189 Q139 185 144 172 L150 156 L131 147 Q135 157 128 174 L116 188 Q108 194 103 187 Q99 182 105 170 L108 154 L85 146 Q58 143 38 135 Q12 130 -28 139 Z');
const creases = new Path2D('M-2 84 Q39 94 79 86 M0 126 Q33 113 61 118 M62 89 Q87 87 108 99 M92 133 Q119 137 131 147 M119 124 Q147 131 168 139 M152 116 Q178 115 203 124 M229 113 Q235 118 233 123 M259 116 Q267 113 277 120 M146 174 L155 180 M191 163 L202 170 M104 170 L114 177');
async function glyphPainter(canvas,refresh) {
  const ctx=canvas.getContext('2d'), mask=document.createElement('canvas');
  mask.width=800; mask.height=240;
  const m=mask.getContext('2d',{willReadFrequently:true});
  function trace(right) {
    m.save(); if(right){m.translate(818,6);m.scale(-1.20,1.08);m.rotate(.015);}else{m.translate(-21,-35);m.scale(1.23,1.16);m.rotate(.022);}
    const gradient=m.createLinearGradient(0,75,25,190);
    gradient.addColorStop(0,'#aaa');gradient.addColorStop(.25,'#fff');gradient.addColorStop(.58,'#bbb');gradient.addColorStop(1,'#777');
    m.fillStyle=gradient;m.fill(hand);m.strokeStyle='#444';m.lineWidth=2.6;m.stroke(creases);m.restore();
  }
  trace(false);trace(true);
  const layer=m.getImageData(0,0,800,240).data;
  // Sample the supplied vector itself, including its original proportions and transparent border.
  const logo=new Image();logo.src='/brand/mobius-simbolo.svg';await logo.decode();
  m.clearRect(0,0,800,240);m.drawImage(logo,326,52,148,148);
  const logoMask=m.getImageData(0,0,800,240).data;
  const points=[];
  for(let y=1;y<240;y+=4.7)for(let x=1;x<800;x+=3.85){
    const k=(Math.floor(y)*800+Math.floor(x))*4,isLogo=logoMask[k+3]>100;
    if(isLogo || layer[k+3]>100)points.push({x,y,isLogo,light:isLogo?.86:layer[k]/255,seed:Math.sin(x*19.1+y*12.7)*.5+.5});
  }
  const button=canvas.parentElement.querySelector('button');
  let paused=motion.matches, elapsed=0, previous=0, px=400,py=120,lastTouch=-10000;
  function sync(){button.setAttribute('aria-pressed',String(paused));button.setAttribute('aria-label',paused?'Animar composição':'Pausar animação');button.firstElementChild.textContent=paused?'▷':'Ⅱ';}
  sync();button.onclick=()=>{paused=!paused;previous=0;sync();refresh();};
  motion.addEventListener('change',()=>{paused=motion.matches;previous=0;sync();refresh();});
  canvas.addEventListener('pointermove',e=>{
    if(paused || motion.matches)return;
    const rect=canvas.getBoundingClientRect(),s=Math.max(rect.width/800,rect.height/240);
    px=(e.clientX-rect.left-rect.width/2)/s+400;py=(e.clientY-rect.top-rect.height/2)/s+120;
    lastTouch=performance.now();refresh();
  },{passive:true});
  const signs='·:+xonm#@';
  return (w,h)=>{
    const now=performance.now();
    if(!paused && previous)elapsed+=Math.min(now-previous,65);
    previous=now;
    const scale=Math.max(w/800,h/240), phase=elapsed*.0011;
    ctx.save();ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-400,-120);
    ctx.font='bold 4.6px Consolas, monospace';ctx.textBaseline='middle';ctx.textAlign='center';
    const strength=paused?0:Math.max(0,1-(now-lastTouch)/900);
    for(const {x,y,isLogo,light,seed} of points){
      const band=.5+.5*Math.cos(x*.025+y*.015-phase);
      const ripple=strength && Math.abs(x-px)<72 && Math.abs(y-py)<72
        ? Math.max(0,1-Math.hypot(x-px,y-py)/72)*strength : 0;
      const intensity=isLogo?.78+.21*band:(x>400?.33:.19)+light*.39+seed*.09+.20*band+ripple*.16;
      ctx.fillStyle=swatch(intensity);
      const index=Math.min(signs.length-1,Math.floor((.5*light+.24*band+.24*seed)*signs.length));
      ctx.fillText(signs[index],x,y+Math.sin(x*.034+phase)*(isLogo?.35:1.25)+ripple*2);
    }
    ctx.restore();return !paused;
  };
}

async function mount(canvas, factory, interval) {
  let painter, frame=0, timer=0, visible=false, start=performance.now();
  let width=0,height=0,ratio=1;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  function draw(now){
    frame=0;if(!painter || !visible || document.hidden)return;
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
    if(painter(width,height,now-start))timer=setTimeout(refresh,Math.max(0,interval-8-(performance.now()-now)));
    if(!canvas.dataset.ready)canvas.dataset.ready='true';
  }
  function refresh(){
    clearTimeout(timer);
    if(!frame && visible && !document.hidden && painter)frame=requestAnimationFrame(draw);
  }
  new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;height=entry.contentRect.height;ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));refresh();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();}).observe(canvas);
  document.addEventListener('visibilitychange',refresh);
  motion.addEventListener('change',refresh);
  painter=await factory(canvas,refresh);refresh();
}
const glyph=document.querySelector('.glyphCanvas');
if(glyph)mount(glyph,glyphPainter,1000/18);
