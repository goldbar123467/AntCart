import {describe,it,expect} from "vitest";
import {Drift,fullBoost,miniBoost,unwrap,place,stepShot,type Shot} from "../src/game/simulation/grandPrix";

describe("race rules",()=>{
  it("charges a drift in bends and barely on a straight",()=>{
    const held=(bend:number,seconds:number)=>{
      const d=new Drift;
      for(let t=0;t<seconds;t+=1/60)d.tick(1/60,true,.8,25,bend);
      return d;
    };
    expect(held(1,.6).charge).toBeGreaterThan(.46);
    expect(held(1,1.2).charge).toBe(1);
    // A quick weave down a straight earns nothing at all.
    expect(held(0,1.2).charge).toBeLessThan(.46);
    expect(held(0,1.2).tick(1/60,false,.8,25,0)).toBe(0);
    // Two early releases must not pay better than one full charge.
    expect(fullBoost).toBeGreaterThan(2*miniBoost);
    const full=held(1,1.2);
    expect(full.tick(1/60,false,.8,25,1)).toBe(fullBoost);
  });
  it("preserves the lap and reverse direction around the stripe",()=>{
    expect(unwrap(897,.002,900)).toBeCloseTo(901.8);
    expect(unwrap(1,.998,900)).toBeCloseTo(-1.8);
    expect(unwrap(1799,.001,900)).toBeCloseTo(1800.9);
  });
  it("ranks by total distance then actual finish time",()=>{
    const player={distance:2700,finish:101};
    expect(place(player,[{...player,finish:100},{...player,finish:103},{distance:2699,finish:null}])).toBe(2);
    expect(place({distance:932,finish:null},[{distance:893,finish:null},{distance:974,finish:null}])).toBe(2);
  });
  it("charges only in a moving turn and discharges exactly once",()=>{
    const d=new Drift();
    d.tick(1,true,0,26);
    expect(d.charge).toBe(0);
    d.tick(.6,true,.7,22);
    d.tick(.12,true,0,22);
    expect(d.tick(.01,false,0,22)).toBeGreaterThan(.4);
    expect(d.tick(.01,false,0,22)).toBe(0);
    d.tick(1.2,true,-1,21);
    expect(d.tick(.01,false,-1,21)).toBeGreaterThan(1);
  });
  it("checks lane and handles lapped targets for traps",()=>{
    const shot:Shot={kind:"mine",lane:-2,distance:900,life:9};
    expect(stepShot(shot,.016,900,[{finish:null,distance:901,laneOffset:2},{finish:null,distance:1,laneOffset:-2}])).toBe(1);
  });
});
