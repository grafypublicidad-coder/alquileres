// Saca cuadros sueltos en una lámina. Antes: npx remotion bundle src/index.ts --out-dir=/tmp/paquete
// Uso: node herramientas/cuadros.mjs Algodon salida.jpg 0.3 30 180 900
import {createRequire} from 'module';import fs from 'fs';import {execFileSync} from 'child_process';
const req=createRequire(import.meta.url);
const {selectComposition,renderStill,openBrowser}=req('@remotion/renderer');
const [comp,sal,esc,...fr]=process.argv.slice(2);
const exe=fs.readdirSync('/opt/pw-browsers').filter(d=>d.startsWith('chromium_headless_shell-')).map(d=>`/opt/pw-browsers/${d}/chrome-headless-shell-linux64/chrome-headless-shell`)[0];
const o={serveUrl:'/tmp/paquete',browserExecutable:exe,chromiumOptions:{gl:'swangle'},timeoutInMilliseconds:170000};
const composition=await selectComposition({...o,id:comp});
const cola=fr.map(Number);const dir=fs.mkdtempSync('/tmp/cuadros-');const t0=Date.now();
await Promise.all([0,1,2,3].map(async()=>{const b=await openBrowser('chrome',{browserExecutable:exe,chromiumOptions:{gl:'swangle'}});
 while(cola.length){const f=cola.shift();try{await renderStill({...o,composition,puppeteerInstance:b,frame:f,scale:+esc,imageFormat:'jpeg',jpegQuality:90,output:`${dir}/${String(f).padStart(5,'0')}.jpg`});}catch(e){console.log(f,String(e).slice(0,600))}}
 await b.close({silent:true});}));
const n=fs.readdirSync(dir).length;const c=Math.min(7,n);
execFileSync('ffmpeg',['-v','error','-y','-pattern_type','glob','-i',dir+'/*.jpg','-vf',`tile=${c}x${Math.ceil(n/c)}:padding=6`,'-frames:v','1',sal]);
console.log(n,'cuadros',(Date.now()-t0)/1000,'s');
