// All articulated parts use the same 240-unit coordinate system.
const mirror=svg=>`<g transform="translate(240 0) scale(-1 1)">${svg}</g>`;
const pair=svg=>svg+mirror(svg);
const path=(fill,d)=>`<path fill="${fill}" d="${d}"/>`;
const oval=(fill,cx,cy,rx,ry=rx)=>`<ellipse fill="${fill}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
const line=(stroke,w,d)=>`<path fill="none" stroke="${stroke}" stroke-width="${w}" d="${d}"/>`;
const star=(x,y,s,c='#ffcb19')=>`<g transform="translate(${x} ${y}) scale(${s})">${path(c,'M-3-12Q0-18 3-12L6-6 13-5Q19-4 14 1L9 6 10 13Q11 18 6 15L0 12 -7 15Q-12 17-10 11L-9 5-14 0Q-18-5-12-5L-6-6Z')}</g>`;

const ink='#13274c',blue='#266bff',white='#fff',aqua='#73f4ff';
const shell='url(#ceramic)',metal='url(#alloy)',visor='url(#screen)';
function materials(gold){
  const colors=gold?['#fff798','#ffca21','#e68804']:['#fff','#edf7ff','#adc2e8'];
  return `<defs>
    <linearGradient id="ceramic" x2=".22" y2="1">
      <stop stop-color="${colors[0]}"/><stop offset=".66" stop-color="${colors[1]}"/><stop offset="1" stop-color="${colors[2]}"/>
    </linearGradient>
    <linearGradient id="alloy" x2="0" y2="1"><stop stop-color="#7096db"/><stop offset="1" stop-color="#243c72"/></linearGradient>
    <linearGradient id="screen" x2=".3" y2="1"><stop stop-color="#284b88"/><stop offset=".4" stop-color="#101f43"/><stop offset="1" stop-color="#07142d"/></linearGradient>
    <linearGradient id="led" x2="0" y2="1"><stop stop-color="#e3feff"/><stop offset=".6" stop-color="#60efff"/><stop offset="1" stop-color="#1aa7ff"/></linearGradient>
  </defs>`;
}
const iris=`<g class="eye" style="transform-origin:92px 92px">
  <g class="pupil">
   ${oval('#024696',92,92,15,20)+oval('url(#led)',92,91,13,18)}
   ${oval('#0f2860',93,91,8,12)+oval(white,89,84,5)+oval(white,98,96,2.5)}
  </g></g>`;
const face=`
  ${pair(oval(ink,50,90,13,22)+oval(blue,48,88,11,20)+line('#7fdfff',4,'M43 83v9'))}
  ${path(metal,'M52 69Q54 41 93 40H147Q186 41 188 69L190 100Q188 134 145 138H95Q52 134 50 100Z')}
  ${path(shell,'M50 78Q50 38 95 38H145Q190 38 190 78V96Q190 132 148 133H92Q50 132 50 96Z')}
  ${path('#88a9dd','M59 89Q59 56 92 56H148Q181 56 181 89Q181 123 145 123H95Q59 123 59 89')}
  ${path(visor,'M60 91Q60 59 92 59H148Q180 59 180 91Q180 122 145 122H95Q60 122 60 91')}
  ${path('#ffffff15','M65 86Q68 63 95 63H141L121 77Q84 74 65 86')}
  ${iris}<g transform="translate(56 0)">${iris}</g>${pair(line('#ff89b5',3,'M75 103l-2 4M81 105l-2 4'))}
  <g class="smileEyes">${pair(line(aqua,7,'M81 93Q92 74 103 93'))}</g>
  <g class="music" fill="#62efff"><path d="M199 61V34L222 28V54H217V35L204 39V61Z"/><ellipse cx="196" cy="61" rx="8" ry="6"/><ellipse cx="214" cy="54" rx="8" ry="6"/></g>
  <g class="heartEyes">${pair(path('#ff4a80','M92 104C57 81 85 70 92 83C101 69 124 82 92 104'))}</g>
  <g class="starEyes">${pair(star(92,91,1))}</g>
  <g class="mouth">${path(aqua,'M109 101Q120 104 131 101C128 118 112 118 109 101')}</g>
  <g class="quiet">${line(aqua,3,'M113 105Q120 110 127 105')}</g>
  ${line('#7ab1fa',3,'M114 49H126')+line(white,3,'M83 46Q88 44 96 44')}
`;
const antenna=`<g class="antenna">${line(blue,5,'M120 41V24')+line(blue,6,'M120 21C98-7 90 48 120 21S148 49 120 21')+line(aqua,2,'M121 20Q131 10 136 15')}</g>`;
const accessories={
  plain:antenna,
  specs:antenna+pair(`<circle cx="92" cy="91" r="23" fill="#b3efff16" stroke="#ffbd29" stroke-width="4"/>`+line('#ffbd29',4,'M69 90H53'))+line('#ffbd29',4,'M115 89h10'),
  phones:line('#393954',11,'M38 110V92C38 3 202 3 202 92V110')+pair(oval('#37365c',41,110,16,27)+oval('#a580ff',38,110,11,24)+line('#d4c4ff',4,'M35 102v12')),
  chef:path('#b6dbf2','M67 52C16 48 37-8 79 12Q113-12 145 11C195-5 224 53 175 52L174 66Q120 53 67 66Z')+path('#ebfaff','M68 47C24 40 43-2 81 16Q114-9 144 17C193-3 216 50 171 46L174 59Q120 46 68 59Z')+line('#badcf5',5,'M86 34l5 14M152 35l-6 13'),
  leaf:`<g class="leaf">${line('#249835',6,'M121 59Q121 28 111 21')+path('#2fc862','M119 39Q75 41 77 9Q120 6 119 39')+path('#90ef52','M120 42Q120 11 158 15Q152 45 120 42')}</g>`,
  cap:path('#c43256','M60 65C17 37 91 12 123 19Q170 19 180 41Q133 43 60 65')+line('#8c2145',10,'M63 64Q104 43 174 41M102 23l-5-10'),
  crown:path('#ffac00','M73 58L61 13 96 33 120 4 144 33 179 13 167 58Q120 48 73 58')+line('#ffdc41',6,'M76 51Q120 42 164 51')+path('#f64261','M120 19l10 12-10 11-10-11Z')+pair(oval('#ffcf2a',63,14,7)),
  grad:path('#2c315e','M66 32H174V56Q119 44 66 56Z')+path('#464a83','M28 27 120 3 212 27 120 48Z')+line('#ffca13',5,'M120 25L194 39V72')+oval('#ffad00',194,72,6,10),
  hat:`<g transform="rotate(-11 120 50)">${oval('#272738',119,51,87,16)+path('#454453','M63 51Q64 4 87 10Q120 21 148 10Q172 4 176 51Z')+line('#9899af',10,'M68 44Q120 55 171 44')}</g>`
};
const boots=pair(`<g class="foot">
  ${line(ink,16,'M99 185V213')+line('#5075b1',18,'M99 198v4')}
  ${path(ink,'M75 219Q75 201 108 208Q116 213 113 225Q112 230 83 229Q74 229 75 219')}
  ${path(shell,'M75 219Q75 202 103 204Q115 204 113 219Q110 224 82 223Q74 223 75 219')}
  ${line(blue,4,'M83 216h9')}
</g>`);
const emblem=`<image href="/brand/mobius-simbolo.svg" x="107" y="151" width="26" height="26"/>`;
function dress(id){
  const breast='M80 160Q80 139 102 137H138Q160 139 160 160L154 184Q151 196 135 196H105Q89 196 86 184Z';
  const hood=id==='hoodie',hero=id==='hero',team=id==='team';
  const fabric=hood?'var(--coat)':hero?'#287dff':shell;
  return `${boots}
    <rect fill="#2577fa" x="102" y="121" width="36" height="28" rx="6"/>
    ${path(metal,'M80 161H160L155 188Q152 200 135 200H105Q88 200 85 188Z')}
    ${path(fabric,breast)}
    ${team?pair(line('#46bcff',11,'M99 145V188'))+line(ink,4,'M108 160l5-3v14M123 158q9-4 8 8t-10-2q0-5 2-6'):hero?star(120,165,1.2):emblem}
    ${hood?line('var(--hem)',12,'M85 146Q120 159 155 146')+line('var(--trim)',4,'M99 151v13M141 151v13M103 189Q120 180 137 189'):line(ink,6,'M110 185H130')+line('#14cffa',3,'M111 185H124')}
    ${hero?line('#ff455c',10,'M82 143Q120 153 158 143'):''}
    ${id==='scarf'?path('#cc254d','M88 142L68 188 90 194 107 144')+line('#ffdc55',6,'M77 176l15 6')+line('#ff4962',14,'M84 141Q120 152 156 141'):''}
  `;
}
const joint=(x,y)=>oval(ink,x,y,11)+oval(blue,x,y,8)+oval('#84ceff',x,y,4);
function limb(x,y,h,k){
  const upper='M86 153L'+x+' '+y;
  const lower='M'+x+' '+y+'L'+h+' '+k;
  return line(ink,17,upper)+line(metal,12,upper)+line(ink,14,lower)+line(shell,13,lower)+joint(x,y)+joint(84,154);
}
const glove=oval(ink,0,1,15)+oval(shell,0,-1,14)+oval(blue,0,-1,7)+oval(aqua,0,-1,4);
const hand=(x,y,angle=0,open=false)=>`<g transform="translate(${x} ${y}) rotate(${angle})">
  ${open?line(ink,10,'M-8-7l-4-11M0-9V-22M8-7l5-12M9 0l10-4')+line(shell,8,'M-8-7l-4-11M0-9V-22M8-7l5-12M9 0l10-4'):''}
  ${glove}</g>`;
const waving=limb(49,168,32,135)+`<g class="wave">${hand(32,132,-14,true)}</g>`;
const down=limb(64,168,69,188)+hand(69,188);
const rest=`<g class="arm">${down}</g>`;
const high=limb(47,151,26,110)+hand(26,108,-5,true);
const cover=limb(59,140,92,94)+hand(92,94,22,true);
function gesture(pose){
  switch(pose){
    case 1:return rest+mirror(`<g class="point">${limb(53,165,31,143)+line(white,9,'M28 142L9 128')+hand(31,143)}</g>`);
    case 2:return `${pair(limb(64,174,73,188))}<g class="book">${pair(path('#7538c7','M120 162Q94 147 63 151V191Q84 190 120 205Z')+path('#ac72ff','M118 167Q88 154 63 157V191Q84 190 118 205Z')+line(white,5,'M68 151Q91 150 118 160')+hand(66,181))}</g>`;
    case 3:return `${mirror(rest)}${limb(65,181,109,134)+hand(109,134)}<g class="thinking">${[0,1,2].map(i=>`<circle cx="${188+i*16}" cy="${37-i*9}" r="${5+i}" fill="#39adff"/>`).join('')}</g>`;
    case 4:return `${rest+mirror(limb(67,164,39,107)+hand(39,106,19))}<g class="listen">${line('#2dc1ff',6,'M212 88q12 14 0 29M222 75q23 25 0 52')}</g>`;
    case 5:return pair(`<g class="arm">${high}</g>`);
    default:return `<g class="arm">${waving}</g>${mirror(rest)}`;
  }
}
export function draw(config,pose){
  const hat=pose===4&&config.extra==='plain'?accessories.phones:accessories[config.extra];
  return `<svg viewBox="0 0 240 240" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
   ${materials(config.outfit==='gold')}
   <g class="jump"><g class="breath">
    ${config.outfit==='hero'?path('#ee3053','M80 143H160L196 211Q120 194 44 211Z'):''}
    <g class="jet">${pair(path(aqua,'M82 228Q92 251 104 228Z'))}</g>
    ${dress(config.outfit)}
    <g class="head">${face}${hat}</g>
    <g class="gesture">${gesture(pose)}</g>
    <g class="flying">${pair(`<g class="flap">${high}</g>`)}</g>
    <g class="hug">${pair(limb(61,165,76,124)+hand(76,124))}</g>
    <g class="hideEyes">${pair(cover)}</g>
   </g></g>
   <g class="burst">${star(23,53,.8)+star(211,36,1)+star(217,175,.6)}</g>
   <g class="confetti">${Array.from({length:16},(_,i)=>`<g transform="translate(${i%2?200+i*2:40-i*2} ${26+(i*31)%170})"><g class="flake" style="animation-delay:${i*.025}s">${path(['#fc4f7d','#20bbff','#ffcc00','#b873ff'][i%4],'M-4-6h8v12h-8Z')}</g></g>`).join('')}</g>
  </svg>`;
}