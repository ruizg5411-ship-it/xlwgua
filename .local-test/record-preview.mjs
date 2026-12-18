import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from '/home/hatch/workspace/n8n/node_modules/playwright/index.mjs';
const root='/home/hatch/workspace/q11-github-pages';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.webm':'video/webm','.woff2':'font/woff2','.mjs':'text/javascript; charset=utf-8','.txt':'text/plain; charset=utf-8'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://127.0.0.1');let file=path.join(root,decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!file.startsWith(root)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(file).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r)); const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({executablePath:'/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
const page=await context.newPage();
await page.addInitScript(()=>{try{localStorage.setItem('suan-gua.h5.cast-tour.6.3.15-20261212','yes')}catch{}});
await page.route('**/*',async route=>{const url=new URL(route.request().url()); if(url.hostname!=='xlwgua.com') return route.abort(); const resp=await fetch(base+url.pathname+url.search); const body=Buffer.from(await resp.arrayBuffer()); await route.fulfill({status:resp.status,headers:{'content-type':resp.headers.get('content-type')||'application/octet-stream'},body});});
await page.goto('https://xlwgua.com/?test=1',{waitUntil:'networkidle'}); await page.waitForTimeout(700);
await page.click('[data-open-fate="ziwei"]'); await page.waitForTimeout(1400);
await page.click('#fate-example'); await page.waitForTimeout(1800); for(let i=0;i<36;i++){await page.screenshot({path:`/home/hatch/workspace/your_files/q11-fate-preview/video/frame-${String(i).padStart(3,'0')}.png`}); await page.waitForTimeout(90);}
await page.mouse.wheel(0,520); await page.waitForTimeout(1600);
await page.click('[data-fate-tab="bazi"]'); await page.waitForTimeout(900); for(let i=36;i<72;i++){await page.screenshot({path:`/home/hatch/workspace/your_files/q11-fate-preview/video/frame-${String(i).padStart(3,'0')}.png`}); await page.waitForTimeout(90);}
await page.mouse.wheel(0,520); await page.waitForTimeout(1600);
await context.close(); await browser.close(); server.close();
console.log('recorded');
