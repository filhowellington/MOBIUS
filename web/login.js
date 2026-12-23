const $=id=>document.getElementById(id);
const form=$('accessForm'), submit=$('submit');
let mode;
function goBack(){
  if(location.pathname==='/login.html')location.replace('/');
  else location.reload();
}
function setMode(next){
  if(mode && mode!==next && !matchMedia('(prefers-reduced-motion:reduce)').matches){
    for(const item of [$('title'),$('intro'),$('hint')])
      item.animate([{opacity:.2,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:230,easing:'ease-out'});
  }
  mode=next;
  const create=mode==='setup';
  $('loginMode').setAttribute('aria-pressed',String(!create));
  $('setupMode').setAttribute('aria-pressed',String(create));
  const end=document.createElement('em');
  end.textContent=create?'conta':'espaço';
  $('title').replaceChildren(create?'Crie sua ':'Entre no seu ',end);
  $('intro').textContent=create?'Seu espaço de estudos fica salvo neste computador.':'Use sua conta deste computador.';
  $('error').textContent='';
  $('hint').textContent=create?'Use uma senha de pelo menos 10 caracteres.':'';
  $('password').value='';
  $('password').minLength=create?10:1;
  $('password').autocomplete=create?'new-password':'current-password';
  $('password').type='password';
  $('reveal').setAttribute('aria-pressed','false');
  $('reveal').setAttribute('aria-label','Mostrar senha');
  submit.firstElementChild.textContent=create?'Criar minha conta':'Entrar';
}
function busy(value){submit.disabled=value;$('loginMode').disabled=value;$('setupMode').disabled=value;}
$('loginMode').onclick=()=>{if(mode!=='login')setMode('login');};
$('setupMode').onclick=()=>{if(mode!=='setup')setMode('setup');};
async function configure(){
  const response=await fetch('/api/auth/status');
  if(!response.ok)throw Error('Não foi possível consultar o acesso local.');
  const data=await response.json();
  if(data.signedIn){goBack();return;}
  setMode(new URLSearchParams(location.search).get('modo')==='cadastro'||!data.configured?'setup':'login');
  busy(false);
}
$('reveal').onclick=()=>{
  const show=$('password').type==='password';
  $('password').type=show?'text':'password';
  $('reveal').setAttribute('aria-pressed',String(show));
  $('reveal').setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha');
};
form.onsubmit=async e=>{
  e.preventDefault();if(submit.disabled)return;
  busy(true);$('error').textContent='';
  try{
    const result=await fetch('/api/auth/'+mode,{method:'POST',headers:{'Content-Type':'application/json','X-Mobius':'local'},body:JSON.stringify({email:$('email').value,password:$('password').value})});
    if(!result.ok){throw Error((await result.json()).error);}
    goBack();
  }catch(err){$('error').textContent=err.message;busy(false);}
};
configure().catch(err=>{$('error').textContent=err.message;});
