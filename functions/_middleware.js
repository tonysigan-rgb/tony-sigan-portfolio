// Cloudflare Pages: return an actual 503 maintenance document before serving public HTML.
// Do not touch the personal portfolio on other hosts or static assets.
const STATUS="https://pluffy-studio.tonysigan.workers.dev/api/site-status";
export const isStreamingHost=hostname=>hostname==="pluffyminis.tonysiganlapok.com"||hostname==="pluffyminis.pages.dev"||hostname.endsWith(".pluffyminis.pages.dev");
const POLICY=/^\/(?:maintenance|privacy|terms)(?:\.html)?\/?$/;
const STATIC=/\.(?:js|css|png|jpe?g|webp|gif|ico|svg|woff2?|ttf|mp4|vtt|json|webmanifest|txt|xml|map|pdf)$/i;
export async function onRequest(context){
 const url=new URL(context.request.url);
 if(!isStreamingHost(url.hostname)||POLICY.test(url.pathname)||STATIC.test(url.pathname)||!["GET","HEAD"].includes(context.request.method))return context.next();
 let live=false;
 try{
  const r=await fetch(STATUS,{cache:"no-store",signal:AbortSignal.timeout(5000)});
  live=r.ok&&(await r.json()).live===true;
 }catch{}
 if(live){
  const original=await context.next(),headers=new Headers(original.headers);
  headers.set("Cache-Control","no-store");headers.set("X-Pluffy-Site-Gate","live");
  return new Response(original.body,{status:original.status,statusText:original.statusText,headers});
 }
 let body=null;
 if(context.request.method!=="HEAD"){
  try{
    for(const path of ["/maintenance","/maintenance.html"]){
      const response=await context.env.ASSETS.fetch(new Request(new URL(path,url.origin)));
      if(response.ok){body=response.body;break;}
    }
  }
  catch{}
  if(!body)body='<!doctype html><meta name="viewport" content="width=device-width"><title>Pluffyminis maintenance</title><h1>Temporarily offline</h1><p>Pluffyminis is undergoing maintenance. Please try again shortly.</p>';
 }
 return new Response(body,{status:503,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store, max-age=0","Retry-After":"30","X-Robots-Tag":"noindex","X-Pluffy-Site-Gate":"maintenance"}});
}
