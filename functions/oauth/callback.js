// Cloudflare Pages Function. No OAuth exchange until the server integration is ready.
export function onRequest({request}) {
  const headers = {
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    'Content-Type': 'text/html; charset=utf-8'
  };
  if (!['GET','HEAD'].includes(request.method)) {
    return new Response(null,{status:405,headers:{...headers,Allow:'GET, HEAD'}});
  }
  // Discard all query parameters. Never reflect or persist authorization data.
  if (new URL(request.url).search) {
    return new Response(null,{status:303,headers:{...headers,Location:'/oauth/callback'}});
  }
  const page = '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TVG Ads · CropCheck</title><main><h1>TVG Ads</h1><p>Подключение TikTok Ads пока недоступно. Рекламный кабинет не подключён.</p><p>Эту вкладку можно закрыть.</p></main></html>';
  return new Response(request.method==='HEAD'?null:page,{headers});
}
