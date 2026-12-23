export const types={cat:'Gato',bear:'Urso',bunny:'Coelho'};
export const extras={plain:'Sem acessório',specs:'Óculos',phones:'Fones',leaf:'Broto',cap:'Boina'};
export const colors={
  blue:['Azul','#478eff','#2554cc','#99caff'],
  coral:['Coral','#ff795f','#d43f42','#ffb396'],
  grape:['Violeta','#a47aff','#703dd1','#d5bcff'],
  mint:['Menta','#35d5af','#128a89','#92f6da'],
  honey:['Mel','#ffbd32','#ec7d1d','#ffe286'],
  rose:['Rosa','#ff82ba','#cc4589','#ffbfe8']
};
export const defaults={animal:'cat',fur:'blue',hood:'honey',extra:'plain'};
export const options={animal:types,fur:colors,hood:colors,extra:extras};
export function validMascot(value){
  return !!value && typeof value==='object' && !Array.isArray(value) &&
    Object.keys(value).length===4 && Object.entries(options).every(([k,items])=>
      typeof value[k]==='string' && Object.hasOwn(items,value[k]));
}
export const poses=['Acenar','Apontar','Ler','Pensar','Escutar','Comemorar'];
