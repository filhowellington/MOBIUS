// All articulated parts use the same 240-unit coordinate system.
const mirror=svg=>`<g transform="translate(240 0) scale(-1 1)">${svg}</g>`;
const pair=svg=>svg+mirror(svg);
const ears={
  cat:`<path fill="var(--fur)" d="M44 96Q38 21 56 21Q66 18 104 54Z"/>
    <path fill="var(--light)" d="M44 75Q41 23 55 21Q63 19 77 32Q54 22 51 42Z"/>
    <path fill="#ff9d99" d="M55 70Q51 28 62 36L86 55Z"/>`,
  bear:`<circle cx="62" cy="61" r="31" fill="var(--fur)"/>
    <circle cx="62" cy="61" r="19" fill="var(--shade)"/><circle cx="63" cy="65" r="15" fill="#ffa69c"/>`,
  bunny:`<path fill="var(--fur)" d="M77 66C29 48 29 -1 57 4Q78 5 99 56Z"/>
    <path fill="#ffb0af" d="M78 60C51 43 42 12 57 15Q68 15 87 54Z"/>`
};
function tail(type){
  const art=type==='cat'?`<path d="M147 191Q196 215 209 174Q214 149 197 150" stroke="var(--shade)" stroke-width="23" fill="none" stroke-linecap="round"/>
    <path d="M208 159Q205 149 197 150" stroke="#fff5de" stroke-linecap="round" stroke-width="22"/>`:
    `<circle cx="166" cy="184" r="17" fill="${type==='bear'?'var(--shade)':'#fff5de'}"/>`;
  return `<g class="tail">${art}</g>`;
}
const star=`<path d="M0 -12 Q2 -3 11 0Q2 2 0 12Q-2 2 -11 0Q-2 -3 0 -12" fill="#ffcf39"/>`;
const extras={
  plain:'',
  specs:`<g fill="none" stroke="#251d45" stroke-width="5">
    ${pair('<rect x="55" y="75" width="58" height="54" rx="22"/><path d="M40 91L56 89"/>')}
    <path d="M112 98Q120 93 128 98"/></g>`,
  phones:`<path d="M37 100C26 3 214 3 203 100" stroke="#1a274c" stroke-width="12" fill="none"/>
    ${pair('<g transform="rotate(-5 40 101)"><rect x="24" y="77" width="27" height="52" rx="12" fill="#22243e"/><rect x="22" y="80" width="20" height="45" rx="10" fill="var(--coat)"/><rect x="25" y="86" width="6" height="23" rx="3" fill="var(--trim)"/></g>')}`,
  leaf:`<g class="leaf"><path d="M119 51Q120 31 132 20" fill="none" stroke="#157b5d" stroke-width="7"/>
    <path d="M122 36Q120 6 159 11Q155 42 122 36" fill="#4dcc67"/><path d="M121 36Q95 41 88 15Q121 12 121 36" fill="#9ae642"/></g>`,
  cap:`<g transform="rotate(-11 119 45)"><rect x="113" y="7" width="12" height="22" rx="5" fill="var(--hem)"/>
    <path d="M61 56Q63 13 129 15C190 16 195 49 165 53Z" fill="var(--coat)"/>
    <path d="M74 49Q84 20 142 19Q107 19 95 46Z" fill="var(--trim)"/>
    <path d="M70 52Q112 37 168 48L165 60Q120 50 71 64Z" fill="var(--hem)"/></g>`
};
function eye(x){
  return `<g transform="translate(${x} 101)"><g class="eye">
    <ellipse rx="23" ry="26" fill="white"/>
    <g class="pupil">
      <ellipse rx="15.5" ry="20" fill="#171936"/>
      <path d="M-12 10Q0 17 12 10Q0 27 -12 10" fill="#514ca7"/>
      <circle cx="5" cy="-8" r="6" fill="#fff"/><circle cx="-6" cy="2" r="2.7" fill="#fff"/>
    </g>
  </g><path class="heartEyes" d="M0 16C-36 -5 -12 -27 0 -11C12 -27 36 -5 0 16" fill="#fa406e"/>
  <path class="smileEyes" d="M-13 4Q0 -14 13 4" fill="none" stroke="#171936" stroke-width="7" stroke-linecap="round"/></g>`;
}
const mitten=`<circle r="16" fill="var(--fur)"/><ellipse cx="-3" cy="-4" rx="10" ry="9" fill="var(--light)"/>`;
function head({animal,extra}){
  const ear=`<g class="ear">${ears[animal]}</g>`;
  return `<g class="head">
    ${pair(ear)}
    <path fill="var(--shade)" d="M40 103C40 58 70 39 120 39S200 58 200 103Q204 163 120 162Q36 163 40 103"/>
    <path fill="var(--fur)" d="M40 101C40 53 76 39 120 39S200 53 200 101C200 143 165 156 120 156S40 143 40 101"/>
    ${animal==='cat'?pair('<path fill="var(--fur)" d="M47 93L30 107L44 110L33 121L56 130ZM72 57Q96 34 121 41L98 49Z"/><path d="M41 98L54 102L41 106ZM42 112L56 115L46 120Z" fill="var(--shade)"/>'):''}
    <path d="M92 53Q103 32 127 28L122 39Q135 32 151 39L139 51Z" fill="var(--fur)"/>
    <path d="M92 63Q100 53 107 62M134 62Q142 53 150 63" fill="none" stroke="var(--light)" stroke-width="7" stroke-linecap="round"/>
    <path d="M55 111C55 74 81 60 104 74Q120 84 136 74C159 60 185 74 185 111C185 139 153 155 120 155C87 155 55 139 55 111" fill="#fff2d9"/>
    ${pair('<ellipse cx="68" cy="122" rx="12" ry="6.8" fill="#ff9894"/><path d="M62 121l3 -3m3 5 4 -4" stroke="#ffcfbc" stroke-linecap="round" stroke-width="2"/>')}
    ${eye(85)}${eye(155)}
    <path d="M110 115Q109 110 120 110T130 115Q130 120 120 124Q110 120 110 115" fill="#261f3b"/>
    <g class="mouth"><path d="M105 126Q120 132 135 126C134 150 106 150 105 126" fill="#502041"/>
    <path d="M110 140Q119 130 130 140Q120 149 110 140" fill="#ff747d"/></g>
    <path class="quiet" d="M107 130Q113 136 120 129Q127 136 133 130" fill="none" stroke="#502041" stroke-width="3.5" stroke-linecap="round"/>
    ${extras[extra]}
    <g class="hideEyes">${pair(`<path d="M84 164Q50 155 77 116" stroke="var(--hem)" stroke-width="25" stroke-linecap="round" fill="none"/>
      <path d="M83 160Q55 151 77 116" stroke="var(--coat)" stroke-width="22" stroke-linecap="round" fill="none"/>
      <g transform="translate(84 101) rotate(12)"><ellipse rx="26" ry="29" fill="var(--fur)"/><path d="M-13 -12v12m11 -16v12m11 -11v12" stroke="var(--light)" stroke-width="5" stroke-linecap="round"/></g>`)}</g>
  </g>`;
}
const hand=`<g transform="translate(38 123)">
 <path d="M-13 16C-37 1 -14 -27 -8 -13Q-4 -29 4 -16Q17 -25 16 -4Q29 -13 24 1Q10 26 -13 16" fill="var(--fur)"/>
 <ellipse cy="4" rx="9" ry="7" fill="#ffb1a3"/>
 <circle cx="-12" cy="-4" r="3" fill="#ffb1a3"/><circle cx="-3" cy="-9" r="3.4" fill="#ffb1a3"/><circle cx="7" cy="-7" r="3.3" fill="#ffb1a3"/></g>`;
function arm(raised){
  return raised?`<g class="arm wave"><path d="M86 165Q56 173 40 132" fill="none" stroke="var(--coat)" stroke-linecap="round" stroke-width="24"/>${hand}</g>`:
    `<g class="arm"><path d="M87 164Q61 171 65 187" fill="none" stroke="var(--hem)" stroke-width="24" stroke-linecap="round"/><g transform="translate(67 186)">${mitten}</g></g>`;
}
const book=`<g class="book">
  <path d="M70 162Q92 154 120 166Q146 154 170 162L162 199H79Z" fill="#fff"/>
  <path d="M65 164Q91 161 120 172Q149 161 175 164L170 204Q144 201 120 211Q97 201 70 204Z" fill="#155691"/>
  <path d="M65 164Q91 161 120 172L120 211Q97 201 70 204Z" fill="#239ec2"/>
  <path d="M144 164v20l7 -6 6 4v-19" fill="#ff785f"/>
  ${pair(`<g transform="translate(71 188)">${mitten}</g>`)}</g>`;
function props(pose){
  if(pose===2)return book;
  if(pose===3)return `<g class="pencil" transform="rotate(-26 103 158)">
   <path d="M95 127H110V189H95Z" fill="#ff6f56"/><path d="M95 128L102 111L110 128Z" fill="#ffce74"/>
   <path d="M99 119L102 111L106 119Z" fill="#282546"/><g transform="translate(97 172)">${mitten}</g></g>
   <g class="thinking" fill="var(--light)"><circle cx="174" cy="36" r="4"/><circle cx="190" cy="28" r="6"/><circle cx="210" cy="18" r="8"/></g>`;
  if(pose===4)return `<path class="listen" d="M208 72q12 12 0 24m11 -33q20 21 0 42" fill="none" stroke="var(--coat)" stroke-width="6" stroke-linecap="round"/>`;
  if(pose===1)return `<g class="point"><path d="M156 164L189 153" stroke="var(--coat)" stroke-width="24" stroke-linecap="round"/>
    <path d="M181 149Q178 127 191 142L214 132Q229 127 222 142L205 151Q213 172 188 170Q176 168 181 149" fill="var(--fur)"/></g>`;
  return '';
}
export function draw(config,pose){
  const shoes=pair(`<g class="foot"><rect x="86" y="185" width="25" height="36" rx="12" fill="var(--shade)"/><path d="M110 210Q86 201 75 214Q66 230 108 224Q115 221 110 210" fill="#fff4df"/><path d="M75 222H108" stroke="var(--trim)" stroke-width="5" stroke-linecap="round"/></g>`);
  return `<svg viewBox="0 0 240 240" aria-hidden="true">
    <ellipse class="shadow" cx="120" cy="223" rx="66" ry="9" fill="#121339" opacity=".22"/>
    <g class="jump"><g class="breath">
      ${tail(config.animal)}${shoes}
      <path d="M64 145Q120 117 176 145Q170 165 161 195Q160 210 120 210Q80 210 79 195Q70 165 64 145" fill="var(--hem)"/>
      <path d="M83 152Q120 169 157 152L163 191Q159 204 120 204T77 191Z" fill="var(--coat)"/>
      <path d="M93 157L91 173M147 157L149 173" stroke="#fff5de" stroke-width="5" stroke-linecap="round"/>
      <image href="/brand/mobius-simbolo.svg" x="105" y="167" width="30" height="30" opacity=".8"/>
      ${head(config)}
      ${pose===3?'':arm(pose===0||pose===5)}
      ${pose===1?'':mirror(arm(pose===4||pose===5))}
      ${props(pose)}
    </g></g>
    <g class="burst"><g transform="translate(24 54)">${star}</g><g transform="translate(216 49) scale(.8)">${star}</g>
    <g transform="translate(205 192) scale(.64)">${star}</g><path d="M116 30C87 14 112 -1 116 13C125 -3 143 15 116 30" fill="#ff628f"/></g>
  </svg>`;
}
