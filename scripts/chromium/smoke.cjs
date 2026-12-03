'use strict';
// Verify browser, SwiftShader WebGL2, actual Three.js drawing, and localhost CDP.
const { chromium } = require('playwright');
const binary = require('@sparticuz/chromium').default;
const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const os = require('node:os'); const path = require('node:path');
const flags = ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
(async () => {
 const exe = await binary.executablePath();
 const browser = await chromium.launch({executablePath:exe,headless:true,args:flags});
 try {
  const page = await browser.newPage({viewport:{width:256,height:256}});
  await page.addScriptTag({path:require.resolve('three').replace(/three\.cjs$/, 'three.min.js')});
  const data = await page.evaluate(() => {
   const scene=new THREE.Scene(); scene.background=new THREE.Color(0x18304a);
   const cam=new THREE.PerspectiveCamera(45,1,.1,100);cam.position.set(0,0,4);
   const renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true});renderer.setSize(256,256);
   document.body.appendChild(renderer.domElement);
   const cube=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,1.6),new THREE.MeshNormalMaterial());
   cube.rotation.set(.4,.65,.2);scene.add(cube);renderer.render(scene,cam);
   const gl=renderer.getContext(),extension=gl.getExtension('WEBGL_debug_renderer_info');
   const a=new Uint8Array(4),b=new Uint8Array(4);
   gl.readPixels(128,128,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);
   return {three:THREE.REVISION,webgl:gl.getParameter(gl.VERSION),renderer:extension?gl.getParameter(extension.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),center:[...a],background:[...b]};
  });
  if(data.three!=='160'||!data.webgl.startsWith('WebGL 2')||data.center.slice(0,3).join()===data.background.slice(0,3).join()) throw new Error('WebGL/Three.js draw failed');
  console.log('Playwright launch and Three.js draw:',JSON.stringify({browser:browser.version(),...data}));
 } finally {await browser.close()}
 // An ephemeral, isolated profile, bound to loopback only: never expose CDP publicly.
 const profile=mkdtempSync(path.join(os.tmpdir(),'riwaq-cdp-'));
 const port=9222;
 const child=spawn(exe,['--headless','--no-sandbox','--disable-dev-shm-usage',`--remote-debugging-address=127.0.0.1`,`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,...flags,'about:blank'],{stdio:['ignore','ignore','pipe']});
 try {
  await new Promise((resolve,reject)=>{let text='';const timer=setTimeout(()=>reject(new Error('CDP server startup timed out')),10000);child.once('error',e=>{clearTimeout(timer);reject(e)});child.once('exit',code=>{clearTimeout(timer);reject(new Error('CDP browser exited '+code))});child.stderr.on('data',buf=>{text+=buf;if(text.includes('DevTools listening')){clearTimeout(timer);resolve()}})});
  const connected=await chromium.connectOverCDP('http://localhost:9222',{timeout:5000});
  try { const context=connected.contexts()[0], page=context?.pages()[0];if(!page)throw new Error('No page in default CDP context');await page.setContent('<h1>CDP OK</h1>');if(await page.locator('h1').textContent()!=='CDP OK')throw new Error('CDP page test failed');console.log('CDP connection:',JSON.stringify({version:connected.version(),contexts:connected.contexts().length,page:true})); }
  finally {await connected.close()}
 } finally {child.kill('SIGTERM'); await new Promise(resolve=>{if(child.exitCode!==null)return resolve();child.once('exit',resolve);setTimeout(()=>{child.kill('SIGKILL');resolve()},3000)});rmSync(profile,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
