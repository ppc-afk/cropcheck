import worker from '../worker.js'
import assert from 'node:assert/strict'
const origin='https://cropcheck.site', env={TIKTOK_APP_SECRET:'demo',ASSETS:{fetch:r=>r.url}}
const get=(p,cookie='',method='GET',o=origin)=>worker.fetch(new Request(origin+p,{method,headers:{cookie,origin:o}}),env)
assert.equal(await get('/'),origin+'/company')
assert.equal((await get('/oauth/start','','POST','https://fault.cropcheck.site')).status,403)
let start=await get('/oauth/start','','POST')
let url=new URL(start.headers.get('Location'))
let c=start.headers.get('set-cookie').split(';')[0]
assert.equal(url.searchParams.get('redirect_uri'),origin+'/oauth/callback')
let cb='/oauth/callback?auth_code=demo&state='+url.searchParams.get('state')
assert.match((await get(cb)).headers.get('location'),/state/)
globalThis.fetch=async()=>Response.json({code:0,data:{access_token:'sensitiveSecret',advertiser_ids:['1234567890123456789','<script>']}})
let ok=await get(cb,c)
assert.equal(ok.headers.get('location'),'/studio')
let cookie=ok.headers.getSetCookie()[1].split(';')[0]
let html=await (await get('/studio',cookie)).text()
assert(html.includes('data.acc=["1234567890123456789"]'))
assert(!html.includes('sensitiveSecret'))
assert((await (await get('/studio',cookie+'X')).text()).includes('Подключить TikTok Ads'))
assert((await get('/oauth/logout',cookie,'POST')).headers.get('set-cookie').includes('Max-Age=0'))
globalThis.fetch=async()=>Response.json({code:40001})
assert.match((await get(cb,c)).headers.get('location'),/status=api/)
console.log('OK')
