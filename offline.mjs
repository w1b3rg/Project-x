import fs from "node:fs";
const assets = fs
  .readdirSync("dist", { recursive: true })
  .filter((x) => fs.statSync("dist/" + x).isFile() && x !== "sw.js");
fs.writeFileSync(
  "dist/sw.js",
  `
const prefix='PX:'+self.registration.scope,key=prefix+'${Date.now()}',files=${JSON.stringify(["./", ...assets])}.map(x=>new URL(x,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim())))
// A cached 200 response cannot directly satisfy Safari's partial video requests.
async function serve(request) {
 const cache=await caches.open(key)
 const response=await cache.match(request,{ignoreVary:true})
 if (!response) return fetch(request)
 const range=request.headers.get('range')
 if (!range || !request.url.endsWith('.mp4')) return response
 const bytes=/^bytes=([0-9]*)-([0-9]*)$/.exec(range)
 if (!bytes || !(bytes[1]||bytes[2])) return response
 const body=await response.blob()
 const size=body.size
 const start=bytes[1]?Number(bytes[1]):Math.max(0,size-Number(bytes[2]))
 const end=bytes[1]&&bytes[2]?Math.min(size-1,Number(bytes[2])):size-1
 if (start>end) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 return new Response(body.slice(start,end+1),{status:206,headers:{
 'Content-Range':'bytes '+start+'-'+end+'/'+size,
 'Content-Length':String(end-start+1),'Content-Type':'video/mp4','Accept-Ranges':'bytes'}})
}
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET' && files.includes(e.request.url))e.respondWith(serve(e.request))
})
`,
);
