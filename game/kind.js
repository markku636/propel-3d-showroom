// The two ways to ride alone: with keys, buttons or a pad, or on real watts. Rooms carry the same two words, so the words in links stay 'play' and 'watt'. No page here.
import {tr} from './i18n.js?v=01021437';
export const NAMES={play:tr('一般版'),watt:tr('訓練台版')};
// what was chosen last; somebody who used a trainer before there was a choice stays with it
export const begin=(kept,known={})=>kept==='play'||kept==='watt'?kept:known.trainer||known.power?'watt':'play';
// one line beside the switch, and what its button says. help: why this browser cannot reach a trainer ('' = it can)
export function line({help='',on=false,state='off',name='',figures='',known=''}){
 if(help)return{text:help,act:tr('看怎麼連'),ok:false};
 if(on)return{text:tr`${name||tr('訓練台')} 已連接${figures?tr`，${figures}`:''}`,act:tr('設定'),ok:true};
 if(state==='connecting')return{text:tr`正在連接 ${name}`.trim(),act:tr('看進度'),ok:false};
 if(state==='lost')return{text:tr`${name||tr('訓練台')} 斷線了，正在重新連接`,act:tr('看進度'),ok:false};
 if(state==='on')return{text:tr('還缺功率，要再連訓練台或功率計'),act:tr('連接'),ok:false};
 return known?{text:tr`上次用的是 ${known}，踩幾下叫醒它`,act:tr('重新連接'),ok:false}:{text:tr('還沒連接訓練台或功率計'),act:tr('連接'),ok:false}}
// the big button under the choices
export const go=({kind,on,plan,help})=>kind!=='watt'?tr('開始比賽'):on?plan?tr('開始訓練'):tr('開始比賽'):help?tr('看怎麼連訓練台'):tr('先連接訓練台');
