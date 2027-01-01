// Riding behind somebody: faster, less effort, and no running into the wheel in front
import test from 'node:test';import assert from 'node:assert/strict';
import {Race,robot,shelter} from '../game/physics.js';
const DT=1/60,steer=r=>({...robot(r),gas:1,brake:0,sprint:0,lane:0,auto:1,left:0,right:0});
// the other rider stays `gap` metres ahead, or rides at a speed of their own
function pair({gap=5,side=0,v=0,o={}}={}){const r=new Race('coast',{laps:9,rivals:1,seed:5,...o}),q=r.riders.find(x=>!x.player),p=r.me;r.drinks=[];r.start();r.phase='race';p.prog=p.s=30;p.d=0;p.v=12;r.place(p);q.prog=q.s=30+gap;
 const move=(x,dt)=>{x.v=v||p.v;x.prog=v?x.prog+v*dt:p.prog+gap;x.s=x.prog%r.track.L;x.d=p.d+side;if(v)x.d=side;r.place(x)};r.rival=r.company=r.remote=move;return{r,p,q,run(t,f=steer){const ev=[];for(let i=0;i<t/DT;i++){r.step(DT,f(r));ev.push(...r.events.splice(0))}return ev}}}

test('shelter is best close and straight behind, and ends beside, in front and far back',()=>{assert.equal(shelter(4,0),1);assert.equal(shelter(5.9,.6),1);assert.ok(shelter(9,0)>.4&&shelter(9,0)<.8);assert.equal(shelter(13,0),0);assert.equal(shelter(-4,0),0);assert.equal(shelter(.5,1.1),0);assert.equal(shelter(5,1.5),0);assert.ok(shelter(5,1.1)>0&&shelter(5,1.1)<shelter(5,.9))});

test('behind another rider the same legs are clearly faster, and the stamina comes back sooner',()=>{const a=pair({gap:-40}),b=pair({gap:5});for(const q of[a,b]){q.p.power=.2;q.run(4)}assert.equal(a.p.draft,0);assert.ok(b.p.draft>.95);for(const q of[a,b]){q.p.power=.2;q.run(4)}const more=(b.p.v-a.p.v)*3.6;assert.ok(more>4.5&&more<12,`${more}`);assert.ok(b.p.power-.2>(a.p.power-.2)*1.8,`${b.p.power} ${a.p.power}`)});

test('beside or far behind there is nothing to gain',()=>{for(const o of[{gap:5,side:1.6},{gap:16},{gap:0,side:1.2}]){const q=pair(o);q.run(4);assert.equal(q.p.draft,0,JSON.stringify(o))}});

test('holding the key behind a slower rider does not run into the wheel',()=>{const q=pair({gap:12,v:11}),ev=q.run(15),gap=q.q.prog-q.p.prog;assert.equal(ev.filter(e=>e.type==='bump').length,0);assert.ok(gap>1.8&&gap<4,`${gap}`);assert.ok(q.p.draft>.9);assert.ok(Math.abs(q.p.v-11)<.4)});

test('a sprint still goes into it, and the shelter lasts long enough to go past',()=>{const q=pair({gap:6,v:11});const ev=q.run(4,r=>({...steer(r),sprint:1}));assert.ok(ev.some(e=>e.type==='bump'));const s=pair({gap:4,v:12});s.run(4);assert.ok(s.p.draft>.9);s.q.out=true;s.run(.5);assert.ok(s.p.draft>.4);s.run(1);assert.equal(s.p.draft,0)});

test('on a trainer the same watts go further behind somebody',()=>{const human={kg:70,ftp:220},go=gap=>{const q=pair({gap,o:{human}});q.run(40,r=>({watts:200,cadence:90}));return q.p.v*3.6};const a=go(-40),b=go(5);assert.ok(b-a>2&&b-a<6,`${a} ${b}`)});

test('a trainer rider sits in behind somebody of the same speed, and goes round a slow one',()=>{const human={kg:70,ftp:220},q=pair({gap:9,side:1.1,v:9.3,o:{human}});q.p.v=9.3;q.run(12,()=>({watts:170,cadence:90}));assert.ok(q.p.draft>.5,`${q.p.draft}`);const s=pair({gap:20,v:5,o:{human}});s.run(20,()=>({watts:230,cadence:90}));assert.ok(s.p.prog>s.q.prog+5)});

test('the companion keeps a line in front, so that one can ride behind them',()=>{const r=new Race('coast',{laps:9,pal:11,rivals:1,seed:5}),p=r.me,q=r.riders.find(x=>!x.player);r.start();r.phase='race';p.prog=p.s=30;q.prog=q.s=36;p.d=q.d=1.2;p.v=q.v=11;r.place(p);r.place(q);let on=0;for(let i=0;i<20/DT;i++){const e=q.d-p.d,o=r.track.at(p.s,0);r.step(DT,{gas:1,left:0,right:0,auto:1,lane:q.d,brake:0,sprint:0});if(p.draft>.5)on+=DT}assert.ok(on>12,`${on}`)});
