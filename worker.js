import studio from './studio.mjs'
const origin='https://cropcheck.site',app_id='7719173718471082002'
const enc=new TextEncoder(), stateName='__Host-tvg-state',sessionName='__Host-tvg-session'
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex','Content-Type':'text/html;charset=UTF-8','Content-Security-Policy':"default-src 'none';style-src 'unsafe-inline';script-src 'unsafe-inline';img-src blob:;media-src blob:;base-uri 'none';frame-ancestors 'none';form-action 'self' https://business-api.tiktok.com"}
function cookie(name,value,seconds){
 return name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+seconds
}
function read(req,name){
 return (req.headers.get('Cookie')||'').split(/; */).find(x=>x.startsWith(name+'='))?.slice(name.length+1)
}
function redirect(to,...cookies){
 const h=new Headers(headers)
 h.set('Referrer-Policy','no-referrer')
 h.set('Location',to)
 for(const c of cookies)h.append('Set-Cookie',c)
 return new Response(null,{status:303,headers:h})
}
async function key(secret){
 return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode('tvg-session-v1:'+secret)),'AES-GCM',false,['encrypt','decrypt'])
}
async function seal(secret,data){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(secret),enc.encode(JSON.stringify(data)))
 return btoa(String.fromCharCode(...iv,...new Uint8Array(bytes)))
}
async function open(secret,value){
 try{
  if(!value)return
  const raw=Uint8Array.from(atob(value),c=>c.charCodeAt(0))
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},await key(secret),raw.slice(12))
  const data=JSON.parse(new TextDecoder().decode(bytes))
  if(data.until>Date.now())return data
 }catch{}
}
const messages={state:'Ссылка устарела. Начни заново в том же браузере.',cancel:'TikTok не выдал код. Проверь согласие на доступ.',api:'Предыдущая попытка не удалась. Подключись заново.',redirect:'TikTok вернул перенаправление. Запрос остановлен.',body:'Не удалось прочитать ответ TikTok.',network:'Сбой запроса Worker к TikTok.',timeout:'TikTok не ответил за 12 секунд.',session:'Не удалось зашифровать сеанс.',empty:'TikTok не вернул доступных кабинетов.',size:'Слишком много кабинетов для сеанса. Выбери меньше.',out:'Сеанс завершён на этом устройстве.'}
function login(secret,status){
 const detail=/^api-([1-5]\d\d)-(\d{1,10}|format|token)$/.exec(status)
 const msg=detail?`Обмен кода на токен не удался. HTTP ${detail[1]}, TikTok ${detail[2]}.`:Object.hasOwn(messages,status)?messages[status]:''
 return new Response(`<!doctype html><html lang="ru"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>TVG Studio · Вход</title>
 <style>body{background:#101012;color:white;font:16px/1.55 system-ui;margin:0;display:grid;min-height:100vh;place-items:center}main{width:min(84vw,420px);padding:30px 0}b{color:#c4ff63}h1{font-size:38px;letter-spacing:-2px;line-height:1.1}p,small{color:#bfc0cb}button{width:100%;background:#c4ff63;color:#17191a;border:0;padding:16px;font:bold 16px system-ui;border-radius:12px;cursor:pointer}a{color:white}div{color:#ffd595}</style>
 <main><b>◢　TVG Studio　 /　0.4.2</b><h1>Рекламные кабинеты</h1><p>Войти через TikTok и выбрать кабинет для черновика. Подключай только те кабинеты, которыми вправе управлять.</p><div>${msg}</div>
 ${secret?'<form method="post" action="/oauth/start"><button>Подключить TikTok Ads →</button></form>':'<p>Секрет приложения не настроен в Cloudflare.</p>'}
 <p>Проверь разрешения на экране TikTok. Эта версия получает список ID и не публикует рекламу.</p><small>Сеанс длится час. Токен и ID хранятся в зашифрованном cookie. Выход удаляет cookie, но не отзывает разрешение в TikTok. Настройки черновика сохраняются в браузере. <a href="/#privacy">Privacy</a></small></main></html>`,{headers})
}
export default {
 async fetch(req,env){
  const u=new URL(req.url),p=u.pathname,secret=env.TIKTOK_APP_SECRET?.trim()
  if(u.hostname!=='cropcheck.site')return env.ASSETS.fetch(req)
  if(p==='/'&&['GET','HEAD'].includes(req.method)){
   u.pathname='/company'
   return env.ASSETS.fetch(new Request(u,req))
  }
  if(!['/studio','/oauth/start','/oauth/callback','/oauth/logout'].includes(p))return env.ASSETS.fetch(req)
  if(p==='/studio'&&u.protocol==='http:'&&req.method==='GET')return redirect(origin+'/studio')
  if((p==='/oauth/start'||p==='/oauth/logout')&&req.method==='GET')return redirect(origin+'/studio')
  if(u.origin!==origin)return new Response(null,{status:403,headers})
  if(p==='/oauth/start'||p==='/oauth/logout'){
   if(req.method!=='POST'||req.headers.get('Origin')!==origin)return new Response('<meta charset=utf-8><p>Браузер не подтвердил источник формы. <a href="/studio">Вернуться в TVG Studio</a></p>',{status:403,headers})
   if(p==='/oauth/logout')return redirect('/studio?status=out',cookie(stateName,'',0),cookie(sessionName,'',0))
   if(!secret)return login(false)
   const state=crypto.randomUUID().replaceAll('-','')
   const params=new URLSearchParams({app_id,state,redirect_uri:origin+'/oauth/callback'})
   return redirect('https://business-api.tiktok.com/portal/auth?'+params,cookie(stateName,state,600))
  }
  if(req.method!=='GET')return new Response(null,{status:405,headers})
  if(p==='/studio'){
   const session=secret&&await open(secret,read(req,sessionName))
   return session?new Response(studio.replace('/*TVG_IDS*/[]',JSON.stringify(session.ids)),{headers}):login(secret,u.searchParams.get('status'))
  }
  const state=read(req,stateName),auth_code=u.searchParams.get('auth_code')||u.searchParams.get('code')
  const clear=cookie(stateName,'',0)
  const fail=k=>redirect('/studio?status='+k,clear,cookie(sessionName,'',0))
  if(!secret||!state||state!==u.searchParams.get('state'))return redirect('/studio?status=state')
  if(!auth_code||u.searchParams.has('error'))return fail('cancel')
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),12000)
  let stage='network'
  try{
   const r=await fetch('https://business-api.tiktok.com/open_api/v1.3/oauth2/access_token/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({app_id,secret,auth_code}),redirect:'manual',signal:controller.signal})
   if(r.status>=300&&r.status<400)return fail('redirect')
   stage='body'
   const raw=await r.text()
   const prefix='api-'+r.status+'-'
   stage=prefix+'format'
   const result=JSON.parse(raw.replace(/"advertiser_ids"\s*:\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g, a=>a.replace(/\d+/g,'"$&"')))
   const code=String(result.code)
   if(!r.ok||code!=='0')return fail(prefix+(/^\d{1,10}$/.test(code)?code:'format'))
   const token=result.data?.access_token
   if(typeof token!=='string'||!token)return fail(prefix+'token')
   const ids=[...new Set((result.data.advertiser_ids||[]).filter(x=>typeof x==='string'||Number.isSafeInteger(x)).map(String).filter(x=>/^\d{1,24}$/.test(x)))]
   if(!ids.length)return fail('empty')
   stage='session'
   const session=await seal(secret,{token,ids,until:Date.now()+3600000})
   if(session.length>3700)return fail('size')
   return redirect('/studio',clear,cookie(sessionName,session,3600))
  }catch{return fail(controller.signal.aborted?'timeout':stage)}finally{clearTimeout(timer)}
 }
}

