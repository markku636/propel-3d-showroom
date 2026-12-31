// node rider-src/helmets.mjs : makes game/helmets.json, the three helmets that are fetched only once somebody wears one. Needs the npm package meshoptimizer.
import fs from 'node:fs';import {caps} from './sculpt.mjs';import {pack} from './pack.mjs';
const out={hi:{cap:pack(caps('hi'))},lo:{cap:pack(caps('lo'))}},s=JSON.stringify(out);fs.writeFileSync(new URL('../game/helmets.json',import.meta.url),s);console.log(out.hi.cap.m/3,out.lo.cap.m/3,(s.length/1e3).toFixed(0)+' kB');
