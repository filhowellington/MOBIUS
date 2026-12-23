const channel=new BroadcastChannel('mobius-access');
let workspace;
export function notifyLogout(){channel.postMessage('logout');}
channel.onmessage=e=>{if(e.data==='logout')location.reload();};
export async function workspaceFetch(url,options={}){
  const headers=new Headers(options.headers);
  if(workspace)headers.set('X-Mobius-Workspace',workspace);
  const response=await fetch(url,{...options,headers});
  const id=response.headers.get('X-Mobius-Workspace');
  if(response.ok && id){
    if(workspace && workspace!==id){location.reload();throw Error('A conta ativa mudou.');}
    workspace=id;
    const chapter=response.headers.get('X-Mobius-Practice');
    const tasks=Number(response.headers.get('X-Mobius-Tasks'));
    if(tasks)window.dispatchEvent(new CustomEvent('mobius-tasks',{detail:{tasks,chapter}}));
    if(chapter)window.dispatchEvent(new CustomEvent('mobius-practice',{detail:{
      chapter,earned:response.headers.get('X-Mobius-XP')==='1'
    }}));
  }
  return response;
}
window.addEventListener('pageshow',async event=>{
  if(!event.persisted)return;
  const res=await workspaceFetch('/api/auth/status');
  if(!res.ok || !(await res.json()).signedIn)location.reload();
});
