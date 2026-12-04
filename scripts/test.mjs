import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const code=['engine','world','advanced','systems','strategy','holdings','pvp','room'].map(n=>readFileSync(resolve(root,'src',n+'.js'),'utf8')).join('\n');
const results=Function(code+`
let count=0;const check=(v,m)=>{if(!v)throw Error(m);count++};let s=fresh();ensureSystems(s);
check(DEFS.length===28,"building count");check(UNITS.length===18,"unit count");check(realmState(s).towns.length===500,"realm size");
check(new Set(realmState(s).towns.map(t=>t.x+","+t.y)).size===500,"unique coordinates");
check(!!canTrain(s,"archer"),"archer progression");check(storage({b:{store:12}})===18600,"storage progression");
check(!afkPreset(s,"balanced"),"preset");advance(s,3600);check(s.r.every(Number.isFinite)&&s.time===3600,"AFK simulation");check(!afkPreset(s,"off")&&!council(s).build,"disable automation");
let t=realmState(s).towns[1];t.owner=7;t.r=[1000,1000,1000,1000,1000];let p=province(s,t);check(Object.keys(p.b).length===28,"provincial buildings");check(!provinceOrder(s,1,"build","farm"),"provincial construction");let l=p.b.farm;advance(s,200);check(p.b.farm===l+1,"provincial upgrade");p.b.house=12;t.r=[1000,1000,1000,1000,1000];check(!provinceOrder(s,1,"train","spear",5),"provincial recruitment");let n=p.u.spear;advance(s,100);check(p.u.spear===n+5,"recruits ready");s.b.house=12;let g=s.u.spear;check(!provinceOrder(s,1,"move","spear",3),"troop transfer");advance(s,800);check(s.u.spear===g+3,"transfer arrival");
check(typedDefence({spear:10},{light:10})>typedDefence({spear:10},{sword:10}),"unit counters");check(marchTime(s,homeTown(s),t,{light:3})<marchTime(s,homeTown(s),t,{spear:3}),"cavalry speed");
let now=Date.now(),r=makeRoom(now,"host");check(!joinRoom(r,"guest"),"join");check(!joinRoom(r,"third"),"third player");check(!!joinRoom(r,"fourth"),"capacity");attachRoom(r);check(new Set(r.members.map(m=>m.state.homeId)).size===3,"distinct capitals");check(!!roomCommand(r,0,{a:"pvp",k:1,n:50}),"cooperative protection");check(!roomCommand(r,0,{a:"chat",k:"Test"}),"chat");check(roomView(r,1).alliance.chat[0].text==="Test","shared chat");advanceRoom(r,now+1000);check(r.members.every(m=>m.state.time===50),"shared time");
let cr=makeRoom(now,"host","competitive");joinRoom(cr,"guest");attachRoom(cr);check(!!roomCommand(cr,0,{a:"pvp",k:1,n:50}),"beginner protection");for(let m of cr.members){m.state.time=7200;m.state.b.keep=3;m.state.u.spear=50;m.seen=now;m.state.joinTime=0}cr.members[1].state.u.spear=1;check(!roomCommand(cr,0,{a:"pvp",k:1,n:50}),"competitive raid");cr.members[0].state.time=8000;cr.members[1].state.time=8000;pvpStep(cr,now);check(pvpOrders(cr).score[0]===1,"raid result");cr.members[0].state.time=9000;pvpStep(cr,now);check(cr.members[0].state.pvpAway===0,"returning army");
return count;`)();
console.log(results+' regression checks passed.');
