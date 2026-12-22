// Desktop preflight of the exact staged native resources. A mock document
// service verifies bytes and UI owners; it is NOT a native WKWebView test.
import fs from 'node:fs/promises';
import http from 'node:http';import path from 'node:path';
import {chromium} from 'playwright';import assert from 'node:assert/strict';
const base=path.resolve(new URL('.',import.meta.url).pathname),root=path.join(base,'GeneratedWeb');
const out=process.argv[2]||'/tmp/boxlab-native-package-proof';
await fs.mkdir(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.wasm':'application/wasm'};
const csp="default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self' blob:; img-src 'self' blob: data:; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'none'";
const server=http.createServer(async(req,res)=>{
 try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file===root)file=path.join(root,'index.html');if(!file.startsWith(root+path.sep))throw Error('path');
 const bytes=await fs.readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Security-Policy':csp,'Cache-Control':'no-store'});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
 const external=[], errors=[];
 await page.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();external.push(r.request().url());return r.abort();});
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(!r.ok())console.log('HTTP',r.status(),r.url());});
 page.on('console',m=>{if(m.type()==='error')console.log('browser:',m.text());});
 page.on('dialog',d=>d.accept());
 await page.addInitScript(()=>{
  let transfer;
  const files={};globalThis.__mockFiles=files;
  globalThis.webkit={messageHandlers:{boxlabDocument:{postMessage:async v=>{
   if(v.action==='begin'){if(transfer)throw Error('busy');transfer={...v,parts:[]};return 'ready';}
   if(v.action==='chunk'){transfer.parts.push(Uint8Array.from(atob(v.data),c=>c.charCodeAt(0)));return 'ok';}
   if(v.action==='abort'){transfer=null;return 'ok';}
   if(v.action==='finish'){const bytes=new Uint8Array(transfer.size);let offset=0;for(const p of transfer.parts){bytes.set(p,offset);offset+=p.length;}if(offset!==transfer.size)throw Error('Incomplete');
    let raw='';for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));files[transfer.name]=btoa(raw);const result=transfer.mode==='save'?'saved':'shared';transfer=null;return result;}
   if(v.action==='smokeReadProject')return files[Object.keys(files).find(k=>k.endsWith('.boxlab'))];
   throw Error('unknown');
  }}}};
 });
 await page.goto(origin);
 await page.evaluate(await fs.readFile(path.join(base,'smoke.js'),'utf8'));
 await page.waitForFunction(()=>globalThis.__boxlabSmokeResult,{},{timeout:120000});
 console.log('version',await page.locator('#appVersion').textContent(),'note',await page.locator('#exportDestinationNote').textContent(),'status',await page.locator('#selectionStatus').textContent(),'files',await page.evaluate(()=>Object.keys(__mockFiles)));const result=await page.evaluate(()=>__boxlabSmokeResult);console.log(result);
 assert(result.startsWith('SMOKE PASS'),result);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 for(const [name,data] of Object.entries(await page.evaluate(()=>__mockFiles)))await fs.writeFile(path.join(out,name),Buffer.from(data,'base64'));
 console.log('No remote assets requested; desktop mock bridge payloads saved for independent checks');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
