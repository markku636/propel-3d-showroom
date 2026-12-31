// The picture of a result: what it says and what it leaves out, and that a file is handed over the way phones want it. Run with node --test tests/*.test.mjs
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {lines,fileName,fit,draw,SIZES} from '../game/card.js';
const ride={title:'第 2 名，共 6 人',where:'海邊，2 圈，2.9 公里',time:'3:12.40',best:'1:35.10',speed:'52.1',watts:231,pulse:148,kg:70,bike:'Propel Advanced SL，白晝流星',date:new Date(2026,0,5),map:[[0,0],[10,0],[10,6]]};
const paper=()=>{const said=[],g={addColorStop(){}},x=new Proxy({said},{get:(o,k)=>k==='measureText'?t=>({width:t.length*20}):k==='createLinearGradient'?()=>g:k==='fillText'?t=>said.push(t):k==='said'?said:()=>{},set:()=>true});return{x,getContext:()=>x}};
test('watts and heart rate only when asked for, body weight never',()=>{assert.deepEqual(lines(ride).map(l=>l[0]),['最快單圈','平均時速']);assert.deepEqual(lines(ride,{watts:true,pulse:true}).map(l=>l[1]),['1:35.10','52.1 km/h','231 W','148 bpm']);assert.deepEqual(lines({...ride,watts:0},{watts:true}).length,2);
 for(const show of[{},{watts:true,pulse:true}]){const c=paper();draw(c,{width:10,height:10},ride,show,SIZES.post);const all=c.x.said.join(' ');assert.doesNotMatch(all,/70|kg/);assert.equal(/148/.test(all),!!show.pulse);assert.match(all,/非官方產品/);assert.match(all,/2026\.01\.05/)}});
test('no name unless there is one; long texts are cut',()=>{const c=paper();draw(c,{width:10,height:10},{...ride,name:'阿凱'},{},SIZES.story);assert.ok(c.x.said.includes('阿凱'));const d=paper();draw(d,{width:10,height:10},ride,{},SIZES.post);assert.equal(d.x.said.length+1,c.x.said.length);assert.equal(fit({measureText:t=>({width:t.length*10})},'一二三四五六',40),'一二三…')});
test('the file is a picture with the day as its name',()=>{assert.equal(fileName(new Date(2026,0,5)),'ride-20260105.jpg');
 // phones only let a page share while the press is fresh: nothing may be waited for between the press and the call
 const src=readFileSync(new URL('../game/card.js',import.meta.url),'utf8'),send=src.slice(src.indexOf('async send(){'),src.indexOf('navigator.share({files'));assert.doesNotMatch(send,/await(?! *$)/)});
