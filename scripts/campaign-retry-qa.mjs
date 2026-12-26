// Requires Vite dev so this isolated browser can import the campaign fixtures.
import { chromium } from 'playwright';
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const folder='test-results/story-retry'; await mkdir(folder,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--enable-gpu','--use-angle=d3d11','--disable-frame-rate-limit','--disable-gpu-vsync']});
const page=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce'});
const base=process.env.ANTCARTS_URL ?? 'http://127.0.0.1:5174/';
const report={errors:[]};
page.on('pageerror',e=>report.errors.push(e.message));
page.on('console',m=>{if(['error','warning'].includes(m.type()))report.errors.push(m.text())});
const click=key=>page.locator('.frequency [data-do='+key+']').first().click();
const snap=key=>page.screenshot({path:folder+'/'+key+'.jpg',quality:92});
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("antcarts:story1")));
const wait=async (q)=>page.waitForSelector(q,{timeout:60000});
await page.addInitScript(()=>{
 const raf=requestAnimationFrame.bind(window);let t=-1,clock=0;
 window.requestAnimationFrame=f=>raf(now=>{if(t!==now){t=now;clock=(clock||now)+1000/12} f(clock)});
});
try {
 await page.goto(base);await wait('.story-entry');
 report.seed=await page.evaluate(async()=>{
  const { newStory,settleStory,startStoryRace,storyAction }=await import('/src/game/campaign/state.ts');
  let s=newStory({kart:2,driver:2},41);
  for(let i=0;i<6;i++){
   s=startStoryRace(s);
   s=settleStory(s,{id:s.active.id,time:151,mastery:true,line:i<3?'01234567':i<5?'12304567':'23014567'});
   if(i<5)s=storyAction(s,{type:'advance'},41);
  }
  s=storyAction(s,{type:'buy',id:'motor'});
  localStorage.setItem("antcarts:story1",JSON.stringify(s));
  return s;
 });
 await page.goto(base+'?story=deck');await wait('[data-do=rewind]');await snap('missed');
 await click('rewind');await wait('body[data-phase=race]');
 report.rewound=await saved();
 assert.deepEqual(report.rewound.run.finishes,report.seed.run.finishes.slice(0,2));
 assert.equal(report.rewound.active.loadout.motor,0);assert.equal(report.rewound.workshop.fitted.motor,1);
 await wait('.frequency .fm-hold:not(:empty)');await snap('timeout');
 report.dnf=await saved();
 assert.deepEqual(report.dnf,report.rewound);
 await click('race');await wait('body[data-phase=race]');
 await page.evaluate(()=>{
  const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k==="antcarts:story1"){Storage.prototype.setItem=set;throw new DOMException("Full","QuotaExceededError")}set.call(this,k,v)};
 });
 await page.keyboard.down("KeyW");await wait('.frequency .fm-hold:not(:empty)');await page.keyboard.up("KeyW");
 await snap('quota');assert.match(await page.locator('.fm-hold').innerText(),/Not saved/i);
 assert.deepEqual(await saved(),report.rewound);
 await click('race');await wait('.fm-place');await snap('recovered');
 report.recovered=await saved();
 assert.equal(report.recovered.workshop.parcels.length,6);
 assert.equal(report.recovered.last.earned,report.recovered.last.qualified?20:0);
 assert.equal(report.recovered.workshop.rivets,report.seed.workshop.rivets+report.recovered.last.earned);
 await page.reload();await wait('.fm-place');assert.deepEqual(await saved(),report.recovered);
 assert.deepEqual(report.errors,[]);
 console.log('OK',report.recovered.last.place,report.recovered.last.rank,report.recovered.last.earned);
}finally{
 await writeFile(folder+'/run.json',JSON.stringify(report,null,2));
 await browser.close();
}
