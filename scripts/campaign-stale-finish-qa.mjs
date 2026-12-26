// Requires Vite dev so this isolated browser can import the campaign fixtures.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const root="http://127.0.0.1:5190/";
const out='test-results/story-latest/';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--enable-gpu','--use-angle=d3d11','--disable-frame-rate-limit','--disable-gpu-vsync']});
const context=await browser.newContext({viewport:{width:568,height:320},reducedMotion:'reduce'});
const report={errors:[]};
const b=await context.newPage();
const a=await context.newPage();
for(const p of [a,b]){
  p.on('pageerror',err=>report.errors.push(err.message));
  p.on('console',m=>{if(m.type()==="error"||m.type()==="warning")report.errors.push(m.text())});
}
await a.addInitScript(()=>{
 const raf=requestAnimationFrame.bind(window);let t=-1,clock=0;
 window.requestAnimationFrame=f=>raf(now=>{if(t!==now){t=now;if(!(window.antcartsDebug?.().countdown<1.45 && !window.go))clock=(clock||now)+1000/12}f(clock)});
});
const snap=name=>a.screenshot({path:out+name+'.jpg',quality:96});
try{
 await b.goto(root);await b.waitForSelector('.story-entry');
 await a.goto(root);await a.waitForSelector('.story-entry');await a.click('.story-entry');
 await a.waitForSelector('.fm-preview canvas');await a.click('[data-do=race]');
 await a.waitForSelector('body[data-phase=race]');await a.keyboard.down("KeyW");
 await a.waitForSelector('.cup-slate:not([hidden])');await snap("grid");await a.evaluate(()=>{window.go=true});
 await a.waitForFunction(()=>window.antcartsDebug().distance>70);await snap("pack");
 report.newer=await b.evaluate(async()=>{
   const {settleStory}=await import('/src/game/campaign/state.ts');
   const {commitStory,readStory}=await import('/src/game/campaign/save.ts');
   await commitStory(readStory(),s=>settleStory(s,{id:s.active.id,line:"01234567",time:146.99,mastery:true}));return readStory();
 });
 await a.waitForSelector('.fm-hold',{timeout:65000});await a.keyboard.up("KeyW");await snap("changed");
 assert.equal(await a.locator(".frequency [data-do=race]").textContent(),"Load latest");
 await a.click(".frequency [data-do=race]");await a.waitForSelector(".frequency .fm-place");
 await snap("latest");
 report.visible=await a.evaluate(()=>JSON.parse(localStorage.getItem("antcarts:story1")));
 assert.deepEqual(report.newer,report.visible);assert.deepEqual(report.errors,[]);
 console.log("OK, visible rival marker, stale race blocked, loaded newer tab result");
}finally{
 await writeFile(out+'report.json',JSON.stringify(report,null,2));
 await browser.close();
}
