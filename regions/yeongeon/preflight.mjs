// Imported by the Gwanak departure controller only after explicit consent.
// Preflight is read-only: no storage, location, timers, world or network subscriptions.
export const ASSETS=["index.html","preview.mjs","layout.mjs","../../three.min.js"];
export async function preflight({base,signal,onProgress=()=>{},fetcher=fetch}={}){
  if(!base)throw new Error("Missing region base");
  const root=new URL(base);
  if(!root.pathname.endsWith("/")||!/^https?:$/.test(root.protocol))throw new Error("Invalid region base");
  let done=0;
  for(const path of ASSETS){
    if(signal?.aborted)throw new DOMException("Cancelled","AbortError");
    const url=new URL(path,root);
    const response=await fetcher(url,{signal,credentials:"same-origin",cache:"default"});
    if(!response.ok||response.redirected)throw new Error("Region resource unavailable: "+path);
    // Service worker may respond with the Gwanak HTML shell on a failed navigation.
    const type=(response.headers.get("content-type")||"").toLowerCase();
    const body=await response.text();
    if(signal?.aborted)throw new DOMException("Cancelled","AbortError");
    if(path==="index.html"){
      if(!type.includes("text/html")||!body.includes('id="disclaimer"')||!body.includes("./preview.mjs"))throw new Error("Wrong region page");
    }else if(!/(javascript|ecmascript)/.test(type)||!body.trim()||/^\s*</.test(body))throw new Error("Wrong script response: "+path);
    onProgress(++done,ASSETS.length);
  }
  if(signal?.aborted)throw new DOMException("Cancelled","AbortError");
  return new URL("index.html",root).href;
}
