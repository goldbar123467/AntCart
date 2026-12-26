// Requires Vite dev so this isolated browser can import the campaign fixtures.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const out='test-results/story-abilities/';
const base=process.env.ANTCARTS_URL ?? 'http://127.0.0.1:5174/';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--enable-gpu','--use-angle=d3d11','--disable-frame-rate-limit','--disable-gpu-vsync']});
const p=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce',hasTouch:true,isMobile:true});
const report={errors:[],cases:[]};
p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(["error","warning"].includes(m.type()))report.errors.push(m.text())});
await p.addInitScript(()=>{
  const raf=requestAnimationFrame.bind(window);
  let last=-1,clock=0;
  window.stopAt=-17;
  window.requestAnimationFrame=f=>raf(now=>{
    if(last!==now){
      last=now;
      const s=window.antcartsDebug?.();
      if(s?.phase==="race"&&s.countdown<1.5&&s.distance>=window.stopAt)window.frozen=true;
      if(!window.frozen)clock=(clock||now)+1000/(s?.distance>=window.stopAt-8?60:12);
    }
    f(clock);
  });
});
const go=async x=>{
  await p.evaluate(d=>{window.stopAt=d;window.frozen=false},x);
  await p.waitForFunction(()=>window.frozen,null,{timeout:50000});
  return p.evaluate(()=>window.antcartsDebug());
};
try{
 await p.goto(base);await p.waitForSelector('.story-entry');
 for(const ability of ["stock","catchlight","bellows"]){
  const link=await p.evaluate(async name=>{
   const {newStory,settleStory,startStoryRace,storyAction,storyURL}=await import('/src/game/campaign/state.ts');
   let s=newStory({driver:2,kart:2},31);
   for(let i=0;i<3;i++){
    s=startStoryRace(s);
    s=settleStory(s,{id:s.active.id,line:"01234567",time:130,mastery:false});
    s=storyAction(s,{type:'advance'},31);
   }
   if(name!=="stock") for(const id of ["spring","spring",name,name])s=storyAction(s,{type:"buy",id});
   s=startStoryRace(s);
   localStorage.setItem('antcarts:story1',JSON.stringify(s));
   return storyURL(location.href,s).href;
  },ability);
  await p.goto(link);await p.waitForFunction(()=>window.frozen);
  const start=await go(444);
  assert.equal(start.surface,"air");
  await p.keyboard.press("e");
  const land=await go(start.surfaces.flight.end);
  const snap=name=>p.screenshot({path:out+ability+'-'+name+'.jpg',quality:92});
  await snap("landing");
  const water=await go(start.surfaces.water.exitRamp);
  await snap("surface");
  const data={ability,equipped:land.story.kit,landing:land.lastLanding,tricks:land.pad.tricks,
     land:land.boostTimer,exit:water.boostTimer,lane:land.lateral,upper:land.onHighLine,route:water.routeMeters};
  report.cases.push(data);console.log(data);
 }
 const [plain,trick,wet]=report.cases;
 assert.ok(report.cases.every(s=>s.tricks===1&&s.landing==="clean"));
 assert.ok(Math.abs(trick.land-plain.land-.20)<.025);
 assert.ok(Math.abs(wet.land-plain.land-.10)<.025);
 assert.ok(Math.abs(wet.exit-plain.exit-.16)<.025);
 assert.deepEqual(report.errors,[]);
}finally{
 await writeFile(out+"results.json",JSON.stringify(report,null,2));
 await browser.close();
}
