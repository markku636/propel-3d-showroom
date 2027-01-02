// Turning the phone in the middle of a ride. Alone, everything stands still until the picture has settled and 3, 2, 1 has run; with others the race goes on, so the bike keeps to the road by itself for a moment.
export const WAIT=.7,FREE=1.2;   // seconds: for the picture to settle, and for the bike to look after itself
export class Turn{
 // at: how the phone is held, any word that changes when it is turned
 constructor(at=''){this.at=at;this.drop()}
 drop(){this.t=null;this.free=0}
 get held(){return this.t!==null}
 hold(){this.t=-WAIT;this.n=4;return'hold'}
 to(at,{riding=false,together=false}={}){if(at===this.at)return'';this.at=at;if(!riding)return'';if(!together)return this.hold();this.free=FREE;return'straight'}
 // time that has passed: gives 3, 2, 1 as each is due, 0 when the ride goes on, and otherwise null
 step(dt){this.free=Math.max(0,this.free-dt);if(!this.held)return null;this.t+=dt;if(this.t>=3){this.t=null;return 0}const n=3-Math.floor(Math.max(0,this.t));if(this.t<0||n>=this.n)return null;return this.n=n}}
