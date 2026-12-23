// The display field is sampled in world space. Panning reveals neighboring cells indefinitely.
export function neuralField(canvas, camera) {
  const ctx=canvas.getContext('2d');
  // Keep the dense field intact between camera changes. Only the small pulses move.
  const overlay=document.createElement('canvas');
  overlay.className='neuralField';
  overlay.setAttribute('aria-hidden','true');
  canvas.after(overlay);
  const lights=overlay.getContext('2d'),links=[];
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let width=1,height=1,dpr=1,shown=false,frame=0,timer=0,dirty=true;
  const step=118;
  function noise(x,y,k){
    let n=Math.imul(x+1457,374761393)^Math.imul(y-981,668265263)^Math.imul(k,1274126177);
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  function paint(){
    links.length=0;
    const {x,y,scale}=camera();
    if(!scale)return;
    const left=x-width/(2*scale),top=y-height/(2*scale);
    // Keep background detail comfortable at every zoom level.
    const lod=2**Math.floor(Math.log2(1/scale)+.4),cell=step*lod;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    function point(i,j){
      return {x:((i+.15+.7*noise(i,j,1))*cell-left)*scale,y:((j+.15+.7*noise(i,j,2))*cell-top)*scale};
    }
    const paths=[new Path2D(),new Path2D()],small=new Path2D(),hubs=new Path2D();
    function pointOn(path,x,y,r){path.moveTo(x+r,y);path.arc(x,y,r,0,Math.PI*2);}
    for(let i=Math.floor(left/cell)-1;i<=Math.ceil((left+width/scale)/cell);i++){
      for(let j=Math.floor(top/cell)-1;j<=Math.ceil((top+height/scale)/cell);j++){
        const a=point(i,j),strength=noise(i,j,3);
        pointOn(hubs,a.x,a.y,1.7+strength*1.6);
        const fan=4+Math.floor(strength*10);
        for(let k=0;k<fan;k++){
          const angle=noise(i,j,k+9)*Math.PI*2,r=(.07+.35*noise(i,j,k+37))*cell*scale;
          const bx=a.x+Math.cos(angle)*r,by=a.y+Math.sin(angle)*r;
          const bend=(noise(i,j,k+55)-.5)*r*.28;
          const mx=(a.x+bx)*.5-Math.sin(angle)*bend,my=(a.y+by)*.5+Math.cos(angle)*bend;
          paths[0].moveTo(a.x,a.y);paths[0].quadraticCurveTo(mx,my,bx,by);pointOn(small,bx,by,.8+.7*noise(i,j,k+73));
          if(strength>.5 && k%3===0){
            const tx=bx+Math.cos(angle+.8)*r*.42,ty=by+Math.sin(angle+.8)*r*.42;
            paths[0].moveTo(bx,by);paths[0].lineTo(tx,ty);pointOn(small,tx,ty,.8);
          }
        }
        for(const [dx,dy] of [[1,0],[0,1],[1,1]]){
          if(dx===dy && strength<.73)continue;
          const b=point(i+dx,j+dy),p=paths[strength>.54?1:0];p.moveTo(a.x,a.y);p.lineTo(b.x,b.y);
          if(!reduced.matches && dx && !dy && strength>.64){
            links.push({a,b,strength});
          }
        }
      }
    }
    ctx.lineWidth=.7;ctx.strokeStyle='#95acf340';ctx.stroke(paths[0]);ctx.strokeStyle='#bed1ff64';ctx.stroke(paths[1]);
    ctx.fillStyle='#b0c5ff8c';ctx.fill(small);ctx.fillStyle='#d2daffac';ctx.fill(hubs);
  }
  function tick(time){
    frame=0;
    if(!shown||document.hidden)return;
    if(dirty){paint();dirty=false;}
    lights.clearRect(0,0,width,height);
    if(reduced.matches||!links.length)return;
    lights.beginPath();
    for(const {a,b,strength} of links){
      const t=(time*.00011+strength)%1,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
      lights.moveTo(x+1.6,y);lights.arc(x,y,1.6,0,Math.PI*2);
    }
    lights.fillStyle='#fff6e4c4';lights.fill();
    timer=setTimeout(schedule,48);
  }
  function schedule(){
    if(shown&&!document.hidden&&!frame)frame=requestAnimationFrame(tick);
  }
  function refresh(){clearTimeout(timer);dirty=true;schedule();}
  new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;height=entry.contentRect.height;dpr=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
    overlay.width=canvas.width;overlay.height=canvas.height;
    lights.setTransform(dpr,0,0,dpr,0,0);refresh();
  }).observe(canvas);
  document.addEventListener('visibilitychange',refresh);reduced.addEventListener('change',refresh);
  return {refresh,show(value){shown=value;if(!value){clearTimeout(timer);cancelAnimationFrame(frame);frame=0;}else refresh();}};
}

