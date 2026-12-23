import { requireValid } from './storage.mjs';

import { providers } from '../web/providers.js';

export function createProvider(request = fetch) {
  let connection, generation = 0;
  function status() {
    return {ready:Boolean(connection), provider:connection?.provider, model:connection?.model,
      label:connection ? connection.provider+' · '+connection.model : 'IA desconectada'};
  }
  async function configure(input) {
    const attempt = ++generation;
    if (input.disconnect === true) connection=undefined;
    else {
      const {provider, model, key}=input;
      requireValid(Object.hasOwn(providers,provider), 'Escolha um provedor disponível.');
      requireValid(typeof model==='string' && /^[a-zA-Z0-9_./:-]{1,160}$/.test(model.trim()), 'Informe o identificador do modelo.');
      requireValid(typeof key==='string' && /^[!-~]{8,4096}$/.test(key.trim()), 'Confira a chave de API.');
      let base = providers[provider][0];
      if (provider === 'Personalizado') {
        let url;
        try { url = new URL(input.base); } catch {}
        requireValid(url?.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash, 'Informe a URL base HTTPS do provedor.');
        base = url.href.replace(/\/+$/, '');
      }
      const candidate = {provider,model:model.trim(),key:key.trim(),base};
      await send(candidate,[{role:'user',content:'Responda apenas OK.'}]);
      requireValid(attempt === generation,'A conexão mudou durante a verificação.');
      connection = candidate;
    }
    return status();
  }
  async function complete(messages) {
    requireValid(connection, 'Conecte seu provedor de IA.');
    return send(connection,messages);
  }
  async function send({provider,model,key,base},messages) {
    const native = provider === 'Anthropic';
    const headers = native ? {'x-api-key':key,'anthropic-version':'2023-06-01'} : {Authorization:'Bearer '+key};
    const body = native ? {model,max_tokens:1536,system:messages.filter(m=>m.role==='system').map(m=>m.content).join('\n'),messages:messages.filter(m=>m.role!=='system')} : {model,messages,stream:false};
    let response;
    try {
      response=await request(base+(native?'/messages':'/chat/completions'), {method:'POST',redirect:'error',signal:AbortSignal.timeout(60000),
        headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
      requireValid(response.ok, response.status===401 || response.status===403 ? 'O provedor recusou a chave ou o acesso ao modelo.' :
        response.status===429 ? 'O provedor atingiu o limite de uso. Tente novamente mais tarde.' : 'Confira o modelo, o saldo e a disponibilidade do provedor.');
      const json=await response.json(), output=native ? json.content?.filter(c=>c.type==='text').map(c=>c.text).join('\n') : json.choices?.[0]?.message?.content;
      requireValid(typeof output==='string' && output.trim(), 'O provedor retornou uma resposta vazia.');
      return output.trim();
    } catch(err) {
      if(err.status)throw err;
      requireValid(false,'Falha na conexão com o provedor. Tente novamente.');
    }
  }
  async function structured(system,data,schema) {
    const content=await complete([{role:'system',content:system+' Responda somente em JSON conforme este esquema: '+JSON.stringify(schema)},
      {role:'user',content:JSON.stringify(data)}]);
    return JSON.parse(content.replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi,''));
  }
  return {status, configure, complete, structured};
}
