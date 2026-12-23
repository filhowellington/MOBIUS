import {colors,types,extras,poses,defaults} from './mascot-options.js';

function choices(name,title,items,current){
  return `<fieldset class="pal-${name}"><legend>${title}</legend><div>${Object.entries(items).map(([key,label])=>{
    const color=Array.isArray(label);
    const text=color?label[0]:label;
    return `<label title="${text}"><input type="radio" name="${name}" value="${key}" aria-label="${text}" ${key===String(current)?'checked':''}>
      <span ${color?'style="--swatch:'+label[1]+'"':''}>${name==='animal'?'<mobi-pal preview aria-hidden="true"></mobi-pal>':''}${color?'':text}</span></label>`;
  }).join('')}</div></fieldset>`;
}

export function editorMarkup(selection=defaults,pose=0){
  return `<div class="palEditor">
    <div class="palPreview">
      <mobi-pal preview></mobi-pal>
      <small>Toque no Mobi para brincar</small>
    </div>
    <div class="palOptions">
    ${choices('animal','Personagem',types,selection.animal)}
    ${choices('fur','Pelagem',colors,selection.fur)}
    ${choices('hood','Moletom',colors,selection.hood)}
    ${choices('extra','Acessório',extras,selection.extra)}
    ${choices('pose','Pose favorita',poses,pose)}
    </div></div>`;
}
export function bindEditor(form){
  const preview=form.querySelector('.palPreview mobi-pal');
  function update(){
    const {animal,fur,hood,extra,pose}=Object.fromEntries(new FormData(form));
    preview.paint({animal,fur,hood,extra},Number(pose));
    for(const pet of form.querySelectorAll('.pal-animal mobi-pal')){
      pet.paint({animal:pet.closest('label').querySelector('input').value,fur,hood,extra:'plain'},0);
    }
  }
  form.addEventListener('change',update);
  update();
}
