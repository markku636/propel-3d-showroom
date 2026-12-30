// The road ahead, the record of a ride, what it adds up to, and the file for other sites
import test from 'node:test';import assert from 'node:assert/strict';
import {Track} from '../game/track.js';import {climb,climbText,hilly,Recorder,sums,bestOver,tcx,keep,rides,forget} from '../game/ride.js';
const room=new Map();globalThis.localStorage={max:1e9,getItem:k=>room.get(k)??null,setItem(k,v){if(v.length>this.max)throw new Error('full');room.set(k,v)},removeItem:k=>room.delete(k)};
const ride=(secs,f=()=>({}),done=true,step=1/60,t0=Date.UTC(2026,11,30))=>{const r=new Recorder();r.begin({name:'山路 3 圈'},t0);let t=0;while(t<secs-1e-9){t+=step;r.add(step,{dist:t*8,y:10+t/10,v:8,watts:200,rpm:90,bpm:150,...f(t)},t0+t*1000)}return r.end(done)};

test('the climb ahead is counted down to its top, and there is none on a flat road',()=>{const T=new Track('mountain'),a=climb(T,0),b=climb(T,a.start+20);assert.ok(hilly(T));assert.ok(a.start>50&&a.left>300&&a.avg>3);assert.equal(b.start,0);assert.ok(Math.abs(b.left-(a.left-20))<=10);assert.match(climbText(a),/公尺後上坡，\d/);assert.match(climbText(b),/^上坡還有/);const C=new Track('city');assert.equal(hilly(C),false);assert.equal(climb(C,0),null);assert.equal(climbText(null),'');
 // the last metres before the line belong to the next lap's road
 assert.doesNotThrow(()=>climb(T,T.L-1))});

test('one row a second, whatever the speed of the pictures',()=>{for(const step of[1/60,.1,.37,2]){const r=ride(120,()=>({}),true,step);assert.ok(Math.abs(r.rows.length-120)<=2,`${step}: ${r.rows.length}`);assert.equal(r.sum.w,200);assert.equal(r.sum.rpm,90);assert.equal(r.sum.bpm,150);assert.ok(r.rows.every((a,i)=>!i||a[0]>=r.rows[i-1][0]&&a[1]>=r.rows[i-1][1]));assert.ok(Math.abs(r.sum.dist-960)<20)}});

test('a sensor that says nothing for a while does not pull the average down',()=>{const r=ride(100,t=>t>50?{bpm:0,rpm:0}:{});assert.equal(r.sum.bpm,150);assert.equal(r.sum.rpm,90);assert.equal(r.rows.at(-1)[6],0)});

test('too short, or never pedalled: not kept',()=>{assert.equal(ride(40),null);assert.equal(ride(90,()=>({watts:0})),null);const r=new Recorder();assert.equal(r.end(),null)});

test('best stretches, work and normalized power',()=>{assert.equal(bestOver([100,300,300,100],2),300);assert.equal(bestOver([1],5),0);const rows=Array.from({length:1300},(_,i)=>[i,i*8,0,8,i%60<30?300:100,90,0]),q=sums(rows);assert.equal(q.w,Math.round(rows.reduce((s,r)=>s+r[4],0)/1300));assert.equal(q.best[5],300);assert.equal(q.best[60],200);assert.ok(q.best[1200]);assert.equal(q.kj,Math.round(rows.reduce((s,r)=>s+r[4],0)/1000));assert.ok(q.np>q.w);assert.equal(q.bpm,0);assert.equal(sums(rows.slice(0,100)).np,0)});

test('the file: every second with its time, and no heart rate where there was none',()=>{const x=tcx(ride(70,t=>t>30?{bpm:0}:{}));assert.equal((x.match(/<Trackpoint>/g)||[]).length,70);assert.equal((x.match(/<x:Watts>200</g)||[]).length,70);assert.match(x,/<Id>2026-12-30T00:00:00\.000Z<\/Id>/);const n=(x.match(/<HeartRateBpm><Value>150</g)||[]).length;assert.ok(n>=29&&n<=31);assert.doesNotMatch(x,/NaN|undefined|Infinity/)});

test('earlier rides: newest first, thirty at most, and the oldest make room',()=>{for(let i=0;i<33;i++)keep(ride(61,()=>({}),true,.5,i*1e6));assert.equal(rides().length,30);assert.equal(rides()[0].at,32e6);forget(32e6);assert.equal(rides()[0].at,31e6);localStorage.max=room.get('ride-rides').length/2;assert.equal(keep(ride(61,()=>({}),true,.5,99e6)),true);assert.equal(rides()[0].at,99e6);assert.ok(rides().length<16);localStorage.max=10;assert.equal(keep(ride(61)),false);room.set('ride-rides','nonsense');assert.deepEqual(rides(),[])});
