export const colors={
  blue:['Azul','#478eff','#2554cc','#99caff'],
  coral:['Coral','#ff795f','#d43f42','#ffb396'],
  grape:['Violeta','#a47aff','#703dd1','#d5bcff'],
  mint:['Menta','#35d5af','#128a89','#92f6da'],
  honey:['Mel','#ffbd32','#ec7d1d','#ffe286'],
  rose:['Rosa','#ff82ba','#cc4589','#ffbfe8']
};
export const defaults={animal:'robot',hood:'blue',extra:'plain',outfit:'classic',emote:'joy'};
export const categories={extra:'Acessórios',outfit:'Roupas',emote:'Animações'};
export const catalog=Object.entries({
  extra:[
    ['plain','Natural'],['specs','Óculos'],['phones','Fones'],
    ['chef','Chef',5,1],['crown','Coroa',30,3],['grad','Formatura',80,6],
    ['leaf','Broto'],['cap','Boina'],['hat','Detetive',50,4]
  ],
  outfit:[
    ['classic','Cerâmica'],['hoodie','Moletom'],['scarf','Cachecol',10,1],
    ['team','Camisa 10',25,2],['hero','Super-Mobi',45,4],['gold','Dourado',100,8]
  ],
  emote:[
    ['joy','Pulo'],['heart','Carinho'],['dance','Dança'],
    ['stars','Brilho',15,2],['fly','Voo',35,3],['party','Festa',65,5]
  ]
}).flatMap(([slot,rows])=>rows.map(([id,name,xp=0,price=0])=>({slot,id,name,xp,price})));
export const xpPerTask=5;
export const xpPerGem=5;
export function validMascot(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||!Object.hasOwn(colors,value.hood)||typeof value.hood!=='string')return false;
  if(value.animal==='robot')return Object.keys(value).length===5 && Object.keys(categories).every(slot=>
    catalog.some(item=>item.slot===slot && item.id===value[slot]));
  return Object.keys(value).length===4 && ['bear','cat','bunny'].includes(value.animal) &&
    typeof value.fur==='string' && Object.hasOwn(colors,value.fur) &&
    catalog.some(item=>item.slot==='extra' && !item.price && item.id===value.extra);
}
export function normalize(value){
  if(!validMascot(value))return {...defaults};
  return value.animal==='robot'?{...value}:{...defaults,hood:value.hood,outfit:'hoodie',extra:value.extra};
}
export const poses=['Acenar','Apontar','Ler','Pensar','Escutar','Comemorar'];
