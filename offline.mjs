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
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&files.includes(e.request.url))e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreVary:true}).then(r=>r||fetch(e.request))))})
`,
);
