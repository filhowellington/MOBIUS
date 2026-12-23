// Preserve bookmarks created before each section had its own page.
function followLegacyLink() {
  if (!document.body.classList.contains('welcomePage')) return;
  const routes = {'#explorar':'/explorar', '#perguntas':'/perguntas'};
  const route = routes[location.hash];
  if (route) location.replace(route);
  else if (location.pathname === '/' && location.hash && !document.getElementById(location.hash.slice(1)))
    location.replace('/index.html' + location.hash);
}
followLegacyLink();
window.addEventListener('hashchange', followLegacyLink);

const film=document.querySelector('#brandFilm');
if(film){
  const player=film.querySelector('video');
  const stage=film.querySelector('.filmStage');
  const close=film.querySelector('.filmClose');
  const play=film.querySelector('.filmPlay');
  const sound=film.querySelector('.filmSound');
  const seek=film.querySelector('.filmSeek');
  const volume=film.querySelector('.filmVolume');
  const expand=film.querySelector('.filmExpand');
  const elapsed=film.querySelector('.filmElapsed');
  const duration=film.querySelector('.filmDuration');
  const error=film.querySelector('.filmError');
  const portrait=matchMedia('(orientation: portrait) and (max-width: 1024px)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let hideTimer,dragging=false,keyboard=false,buffering=false,touched=false;
  player.controls=false;

  function reveal(){
    clearTimeout(hideTimer);
    stage.classList.remove('idle');
    if(film.open && !player.paused && !buffering && !dragging && !keyboard){
      hideTimer=setTimeout(()=>stage.classList.add('idle'),2400);
    }
  }
  function label(button,text,shortcut){
    button.setAttribute('aria-label',text);
    button.title=text+' ('+shortcut+')';
  }
  function updatePlay(){
    const ended=player.ended;
    play.dataset.state=ended?'replay':player.paused?'play':'pause';
    label(play,ended?'Repetir vídeo':player.paused?'Reproduzir':'Pausar','Espaço');
    reveal();
  }
  function updateSound(){
    const muted=player.muted||player.volume===0;
    sound.classList.toggle('muted',muted);
    label(sound,muted?'Ativar som':'Silenciar','M');
    volume.value=muted?0:player.volume;
    const percent=Math.round(volume.value*100)+'%';
    volume.style.setProperty('--position',percent);
    volume.setAttribute('aria-valuetext',percent);
  }
  function clock(seconds){
    return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
  }
  function updateTime(){
    if(!Number.isFinite(player.duration)||!player.duration)return;
    seek.max=player.duration;
    if(!dragging)seek.value=player.currentTime;
    const now=Number(seek.value);
    const total=clock(Math.round(player.duration));
    elapsed.textContent=now>=player.duration?total:clock(now);
    duration.textContent=total;
    seek.style.setProperty('--position',100*now/player.duration+'%');
    seek.setAttribute('aria-valuetext',elapsed.textContent+' de '+total);
  }
  function resume(){
    if(player.error)player.load();
    player.play().catch(()=>{if(film.open)updatePlay()});
  }
  function togglePlay(){
    if(player.paused||player.ended)resume();
    else player.pause();
  }
  function toggleSound(){
    if(!player.volume){player.volume=1;player.muted=false}
    else player.muted=!player.muted;
  }
  function updateFullscreen(){
    const full=document.fullscreenElement===stage;
    expand.classList.toggle('full',full);
    label(expand,full?'Sair da tela cheia':'Tela cheia','F');
    reveal();
  }
  async function toggleFullscreen(){
    try{
      if(document.fullscreenElement===stage)await document.exitFullscreen();
      else if(document.fullscreenEnabled && stage.requestFullscreen)await stage.requestFullscreen();
      else player.webkitEnterFullscreen?.();
    }catch{reveal()}
  }
  document.addEventListener('fullscreenchange',updateFullscreen);
  expand.hidden=!(document.fullscreenEnabled && stage.requestFullscreen || player.webkitEnterFullscreen);
  expand.addEventListener('click',toggleFullscreen);
  sound.addEventListener('click',toggleSound);
  play.addEventListener('click',togglePlay);
  volume.addEventListener('input',()=>{
    player.volume=Number(volume.value);
    player.muted=player.volume===0;
  });
  seek.addEventListener('input',()=>{
    if(Number.isFinite(player.duration))player.currentTime=Number(seek.value);
    updateTime();
  });
  player.addEventListener('timeupdate',updateTime);
  player.addEventListener('loadedmetadata',updateTime);
  player.addEventListener('volumechange',updateSound);
  player.addEventListener('waiting',()=>{buffering=true;reveal()});
  player.addEventListener('playing',()=>{buffering=false;reveal()});
  player.addEventListener('loadstart',()=>{error.hidden=true});
  player.addEventListener('error',()=>{error.hidden=false;buffering=true;updatePlay()});
  for(const event of ['play','pause','ended'])player.addEventListener(event,updatePlay);

  stage.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch')return;
    keyboard=false;
    reveal();
  });
  stage.addEventListener('pointerdown',event=>{
    keyboard=false;
    touched=event.pointerType==='touch';
    dragging=event.target.matches('input[type=range]');
    if(dragging)event.target.setPointerCapture(event.pointerId);
    reveal();
  });
  stage.addEventListener('lostpointercapture',()=>{
    dragging=false;
    updateTime();
    reveal();
  });
  player.addEventListener('click',()=>{
    if(!touched||player.paused)togglePlay();
    else reveal();
  });
  film.addEventListener('keydown',event=>{
    if(event.altKey||event.metaKey||event.ctrlKey)return;
    keyboard=event.key==='Tab'||keyboard;
    reveal();
    const key=event.key.toLowerCase();
    if(key===' ' && event.target.closest('button'))return;
    if(key===' '||key==='k')togglePlay();
    else if(key==='m')toggleSound();
    else if(key==='f'&&!expand.hidden)toggleFullscreen();
    else if((key==='arrowleft'||key==='arrowright')&&event.target!==volume){
      if(Number.isFinite(player.duration))player.currentTime=Math.max(0,Math.min(player.duration,player.currentTime+(key==='arrowleft'?-5:5)));
    }else return;
    event.preventDefault();
  });
  stage.addEventListener('focusin',reveal);

  function selectFilm(play){
    const vertical=portrait.matches;
    const src=vertical?'/media/mobius-vertical.mp4':'/media/mobius.mp4';
    film.classList.toggle('vertical',vertical);
    if(player.getAttribute('src')!==src){
      // Both edits share a timeline. Keep the playhead on orientation changes.
      const position=player.currentTime;
      player.preload='auto';
      player.src=src;
      player.load();
      if(position>0)player.currentTime=position;
    }
    if(play)resume();
  }
  portrait.addEventListener('change',()=>{
    if(film.open&&!film.classList.contains('closing'))selectFilm(!player.paused);
  });
  document.querySelector('.watchFilm').addEventListener('click',()=>{
    keyboard=dragging=buffering=false;
    film.showModal();
    updatePlay();
    updateSound();
    updateFullscreen();
    selectFilm(true);
  });
  async function dismiss(){
    if(!film.open||film.classList.contains('closing'))return;
    film.classList.add('closing');
    player.pause();
    clearTimeout(hideTimer);
    if(document.fullscreenElement===stage)await document.exitFullscreen().catch(()=>{});
    if(!reduced.matches){
      await Promise.allSettled(film.getAnimations().map(animation=>animation.finished));
    }
    film.close();
    film.classList.remove('closing');
    player.currentTime=0;
    updateTime();
  }
  close.addEventListener('click',dismiss);
  film.addEventListener('cancel',event=>{event.preventDefault();dismiss()});
  film.addEventListener('click',event=>{if(event.target===film)dismiss()});
}
