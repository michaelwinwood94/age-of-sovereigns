
/* Realm logistics, configurable governors, faction diplomacy and battle records. */
const PERSONALITIES=["Independent","Conqueror","Industrialist","Merchant","Guardian","Opportunist","Diplomat"];
const STRATEGY_AUTOS=[["balance","Balance resource production"],["storage","Upgrade storage before full"],["housing","Expand housing before full"],["spy","Train intelligence agents"],["noble","Train nobles for expansion"],["repair","Fortify owned holdings"],["template","Apply capital development template"],["army","Maintain selected troop targets"],["recall","Recall vulnerable raids when threatened"],["suspend","Suspend expeditions during threats"],["supply","Send supplies to needy holdings"],["scout","Scout nearby free settlements"],["expand","Conquer scouted free villages"]];
function strategy(s){let z=systems(s);return z.strategy||={auto:{},targets:{},buildTargets:{},convoys:[],battles:[],reputation:{},offers:{},difficulty:"normal",events:[],lastEvent:0}}
function strategyInit(s){let z=strategy(s);for(const [k] of STRATEGY_AUTOS)z.auto[k]??=(k==="suspend");return z}
function ownedHolding(s,id){let t=realmState(s).towns[id];return t&&t.id!==homeId(s)&&t.owner===playerOwner(s)?t:null}
function convoyCapacity(s){return 100*Math.max(1,s.b.market)}
function convoyOrder(s,id,direction,resource,amount){
 let z=strategy(s),t=ownedHolding(s,id);if(!t)return "Choose an owned holding.";if(!["send","collect"].includes(direction)||!Number.isInteger(resource)||resource<0||resource>4||!Number.isInteger(amount)||amount<1||amount>convoyCapacity(s))return "Invalid convoy quantity or resource.";
 if(z.convoys.length>=Math.max(1,s.b.market))return "All merchant carts are in use.";
 let source=direction==="send"?s.r:t.r;if(source[resource]<amount)return "Insufficient stock.";
 let duration=Math.ceil(realmDistance(homeTown(s),t)*20*terrainTravel(s,homeTown(s),t).factor/(1+tech(s,"logistics")*.1));source[resource]-=amount;z.convoys.push({id,target:id,direction,resource,amount,at:s.time+duration,total:duration});return ""
}
function battleForecast(power,def){let ratio=def/Math.max(1,power+def),win=power>=def&&power>0;return {win,power:Math.round(power),defence:Math.round(def),loss:win?ratio*.35:.55+ratio*.35}}
function battleRecord(s,t,power,def,win,dead,wounded,loot,loyalty){let z=strategy(s);z.battles.unshift({at:Math.floor(s.time),target:t.name,power:Math.round(power),defence:Math.round(def),win,dead,wounded,loot,loyalty});z.battles=z.battles.slice(0,50);if(t.owner>0&&t.owner<7)z.reputation[t.owner]=Math.max(-100,(z.reputation[t.owner]||0)-15)}
function factionRelations(s,id){return strategy(s).reputation[id]||0}
function diplomacyOrder(s,id,kind){let z=strategy(s),w=realmState(s);if(!s.b.embassy||!Number.isInteger(id)||id<1||id>6)return "Requires an Embassy and rival faction.";
 if(kind==="gift"){if(!pay(s,[100,0,0,0,0]))return "Need 100 gold.";z.reputation[id]=Math.min(100,factionRelations(s,id)+15);let t=w.towns.find(t=>t.owner===id);if(t)t.r[0]=Math.min(500+t.level*250,t.r[0]+100);return ""}
 if(kind==="war"){w.diplomacy[id]="war";z.reputation[id]=Math.max(-100,factionRelations(s,id)-20);return ""}
 if(kind==="truce"){if(factionRelations(s,id)<(id===1?20:-10))return "Faction refuses a truce; improve relations first.";w.diplomacy[id]="truce";return ""}
 if(kind==="alliance"){if(s.b.embassy<3||factionRelations(s,id)<60)return "Requires Embassy 3 and 60 relations.";w.diplomacy[id]="alliance";return ""}
 return "Unknown diplomatic action."
}
function peaceful(s,id){return ["truce","alliance"].includes(realmState(s).diplomacy[id])}
function strategyOrder(s,a,k,n){
 let z=strategyInit(s);
 if(a==="profile")return governorProfile(s,k);if(a==="toggle"){if(!STRATEGY_AUTOS.some(x=>x[0]===k))return "Invalid standing order.";z.auto[k]=!z.auto[k];return ""}
 if(a==="target"||a==="buildtarget"){let v=Number(n);if(!Number.isInteger(v)||v<0||v>(a==="target"?1000:12))return "Invalid target.";if(a==="target"&&!unitDef(k)||a==="buildtarget"&&!DEFS.some(d=>d[0]===k))return "Unknown target."; (a==="target"?z.targets:z.buildTargets)[k]=v;return ""}
 if(a==="convoy"){let [id,dir,res]=String(k).split(":");return convoyOrder(s,Number(id),dir,Number(res),Number(n))}
 if(a==="diplomacy"){let [id,kind]=String(k).split(":");return diplomacyOrder(s,Number(id),kind)}
 if(a==="difficulty"){if(!["easy","normal","hard"].includes(k)||s.sharedWorld)return "Difficulty is available in local campaigns.";z.difficulty=k;return ""}
 return "Unknown strategy order."
}
function strategyStep(s){
 let z=strategyInit(s),w=realmState(s),x=extras(s),a=council(s),threat=x.incoming.length>0;
 for(const c of [...z.convoys])if(c.at<=s.time){let t=ownedHolding(s,c.target),dest=c.direction==="collect"?s.r:t?.r,limit=c.direction==="collect"?storage(s):t?provinceCap(t):0;if(!dest){dest=s.r;limit=storage(s)}let received=Math.min(c.amount,Math.max(0,limit-dest[c.resource]));dest[c.resource]+=received;let left=c.amount-received;if(left){c.amount=left;c.at=s.time+60;continue}z.convoys.splice(z.convoys.indexOf(c),1);realmReport(s,"Merchant convoy completed.")}
 if(s.activePlay)return;
 function tryBuild(id){let d=DEFS.find(d=>d[0]===id);return d&&buildingReady(s,d)&&safeSpend(s,cost(d,s.b[id]))&&!order(s,"build",id)}
 if(governor(s).profile==="manual"&&!s.q.some(q=>q.type==="build")){
  if(z.auto.storage&&s.r.some(v=>v>storage(s)*.85))tryBuild("store");
  if(z.auto.housing&&usedCrew(s)>capacity(s)*.8)tryBuild("house");
  if(z.auto.balance){let id=["farm","wood","stone","iron","market"].sort((a,b)=>s.b[a]-s.b[b])[0];tryBuild(id)}
  if(z.auto.template){let id=Object.keys(z.buildTargets).find(k=>s.b[k]<z.buildTargets[k]&&tryBuild(k));}
 }
 if(governor(s).profile==="manual"&&z.auto.army){for(const u of UNITS){let n=Math.min(5,(z.targets[u[0]]||0)-s.u[u[0]]-s.q.filter(q=>q.id===u[0]&&q.type==="train").reduce((a,q)=>a+q.n,0));if(n>0&&!trainLock(s,u,n)&&safeSpend(s,u[4].map(v=>v*n)))order(s,"train",u[0],n)}}
 if(z.auto.spy&&systems(s).spies<2&&safeSpend(s,[120,25,0,0,15]))systemOrder(s,"trainspy");
 if(z.auto.noble&&w.nobles===0&&safeSpend(s,[400,100,150,150,100]))realmNoble(s);
 if(z.auto.repair)for(const t of w.towns)if(ownedHolding(s,t.id)&&t.wall<t.level&&t.r[3]>=50){if(t.province)provinceOrder(s,t.id,"build","wall");else{t.r[3]-=50;t.wall++}}
 if(z.auto.supply&&s.b.market&&z.convoys.length<s.b.market){let t=w.towns.find(t=>ownedHolding(s,t.id)&&t.r[1]<50);if(t&&s.r[1]>a.reserve+100)convoyOrder(s,t.id,"send",1,100)}
 if(z.auto.recall&&threat){let m=w.missions.find(m=>m.kind==="raid");if(m)systemOrder(s,"recall",m.id)}
 if(z.auto.expand&&!threat&&w.nobles>0&&w.missions.length===0){let army=realmArmy(s,50);if(crew(s.u)-crew(army)>=a.garrison){let target=w.towns.filter(t=>t.owner===0&&!t.founding&&w.intel[t.id]&&campaignBattle(s,army,t).power>=Math.max(1,realmDefense(t,army)*2)).sort((a,b)=>realmDistance(homeTown(s),a)-realmDistance(homeTown(s),b))[0];if(target)realmOrder(s,"conquer",target.id,50)}}
 if(z.auto.scout&&!threat&&s.r[0]>=a.reserve+10&&w.missions.length===0){let t=w.towns.filter(t=>t.owner===0&&!t.founding&&!w.intel[t.id]).sort((a,b)=>realmDistance(homeTown(s),a)-realmDistance(homeTown(s),b))[0];if(t)realmOrder(s,"scout",t.id)}
 let round=Math.floor(s.time/60);if(round>=z.lastEvent+120){z.lastEvent=round;let res=round%5;let amount=50+10*s.b.keep;s.r[res]=Math.min(storage(s),s.r[res]+amount);let text="A travelling merchant donated "+amount+" "+["gold","food","timber","stone","iron"][res]+".";z.events.unshift(text);z.events=z.events.slice(0,10);realmReport(s,text)}
}

function afkPreset(s,mode){if(!["balanced","defence","off"].includes(mode))return "Unknown preset.";let c=council(s),x=extras(s),z=strategyInit(s);for(let k of ["build","recruit","trade","raid","heal"])c[k]=false;for(let k of Object.keys(x.auto))x.auto[k]=false;for(let [k] of STRATEGY_AUTOS)z.auto[k]=false;governor(s).profile="manual";if(mode==="off")return "";Object.assign(c,{build:true,recruit:true,trade:true,heal:true,garrison:mode==="defence"?Math.max(25,Math.floor(capacity(s)*.6)):Math.max(15,Math.floor(capacity(s)*.3))});Object.assign(x.auto,{research:true,collect:true,govern:true,quests:true,defend:true});Object.assign(z.auto,{balance:true,storage:true,housing:true,recall:true,suspend:true,supply:true,repair:true,scout:true});if(mode==="balanced"){c.raid=true;x.auto.expedition=true}return ""}

/* Profile-based governance. Existing manual toggles and resource reserves remain authoritative. */
function governor(s){let z=strategy(s);return z.governor||={profile:"manual",actions:[],target:"",reason:"Manual standing orders",stats:{build:0,train:0,collect:0,trade:0,found:0}}}
function govLog(s,type,msg){let g=governor(s);g.stats[type]=(g.stats[type]||0)+1;g.actions.unshift({at:Math.floor(s.time),text:msg});g.actions=g.actions.slice(0,20)}
function governorProfile(s,mode){if(!["manual","economy","defence","expansion"].includes(mode))return "Unknown governor profile.";let g=governor(s);if(mode==="manual"){afkPreset(s,"off");g.profile=mode;g.reason="Automated orders disabled";return ""}afkPreset(s,mode==="defence"?"defence":"balanced");g.profile=mode;let z=strategyInit(s),a=council(s),x=extras(s);a.raid=false;x.auto.expedition=false;z.auto.scout=mode==="expansion";z.auto.noble=mode==="expansion";z.auto.expand=mode==="expansion";z.auto.army=false;z.auto.template=false;g.reason="Planning next development";return ""}
function governorNeed(s,id,seen=new Set()){if(seen.has(id)||s.b[id]>=12)return null;seen.add(id);let missing=buildReq(s,id).find(([k,l])=>s.b[k]<l);return missing?governorNeed(s,missing[0],seen):id}
function governorBuildChoice(s){let g=governor(s),x=extras(s),cap=storage(s),a=council(s),target=Math.min(12,s.b.keep+1),ids=[];
 if(x.incoming.length)ids.push("wall","guard","hospital");if(rates(s)[1]<8||s.r[1]<a.reserve+50)ids.push("farm");if(usedCrew(s)>capacity(s)*.8)ids.push("house");if(s.r.some(v=>v>cap*.85))ids.push("store");
 if(g.profile==="defence"){if(s.b.wall<s.b.keep)ids.push("wall");if(s.b.barracks<Math.min(8,s.b.keep))ids.push("barracks");if(s.b.hospital<1&&s.b.keep>=2)ids.push("hospital")}
 if(g.profile==="expansion"&&s.b.keep>=4&&!s.b.academy)ids.push("academy");
 const desired=[["farm",target],["wood",target],["stone",target],["iron",Math.max(2,target-1)],["market",target],["house",Math.max(2,target-1)],["store",Math.max(2,target-1)],["wall",Math.max(2,target-1)],["keep",target],["barracks",Math.max(2,target-1)],["smith",Math.max(2,target-2)]];
 for(let [k,l] of desired)if(s.b[k]<l)ids.push(k);
 for(let id of [...new Set(ids)]){let k=governorNeed(s,id);if(!k||buildLock(s,k))continue;let d=DEFS.find(d=>d[0]===k),costs=cost(d,s.b[k]);if(costs.some((v,i)=>v>0&&v+a.reserve>cap)){if(k!=="store"&&s.b.store<12){let store=governorNeed(s,"store");if(store&&!buildLock(s,store))return store}continue}return k}return null
}
function governorTick(s){let g=governor(s),a=council(s),z=strategy(s),x=extras(s);
 if(a.build&&!s.q.some(q=>q.type==="build")){let id=governorBuildChoice(s);g.target=id||"";if(id){let d=DEFS.find(d=>d[0]===id),c=cost(d,s.b[id]);if(safeSpend(s,c)&&!order(s,"build",id)){g.reason="Building "+d[1];govLog(s,"build",d[1]+" → "+(s.b[id]+1))}else g.reason="Saving resources for "+d[1]}else g.reason="Development targets reached or blocked"}
 let desired=Math.max(a.garrison,Math.floor(capacity(s)*(g.profile==="defence"?.55:g.profile==="expansion"?.4:.3)));
 if(a.recruit){let pending=queuedCrew(s),need=Math.min(5,desired-pop(s)-pending,capacity(s)-usedCrew(s));if(extras(s).settings.food)need=Math.max(0,Math.min(need,Math.floor((rates(s)[1]-8)/.12)-pending));
 if(need>0){let id=g.profile==="expansion"&&s.b.barracks>=4&&s.b.smith>=2&&s.u.spear>=a.garrison?"archer":"spear",u=unitDef(id);if(!trainLock(s,u,need)&&safeSpend(s,u[4].map(v=>v*need))&&!order(s,"train",id,need))govLog(s,"train","Recruited "+need+" "+u[1])}}
 if(a.trade&&s.b.market){let cap=storage(s);for(let i=1;i<5;i++)if(s.r[i]>cap*.9&&s.r[i]-25>=Math.max(a.reserve,cap*.75)&&s.r[0]+Math.floor([0,3,4,5,8][i]/2)*25<=cap){if(!order(s,"sell",i))govLog(s,"trade","Sold surplus "+["gold","food","timber","stone","iron"][i]);break}}
}
function governorCollect(s){let a=council(s),z=strategy(s),w=realmState(s);if(z.convoys.length>=Math.max(1,s.b.market))return;let candidates=[];for(let t of w.towns){if(!ownedHolding(s,t.id))continue;let p=province(s,t),reserve=Math.max(100,Math.floor(provinceCap(t)*.35));for(let i=0;i<5;i++){let amount=Math.floor(Math.min(convoyCapacity(s),t.r[i]-reserve,storage(s)-s.r[i]));if(amount>=50&&!z.convoys.some(c=>c.target===t.id&&c.resource===i&&c.direction==="collect"))candidates.push({id:t.id,i,amount,score:amount*(1-s.r[i]/storage(s))})}}candidates.sort((a,b)=>b.score-a.score);let c=candidates[0];if(c&&!convoyOrder(s,c.id,"collect",c.i,c.amount))govLog(s,"collect","Collected "+c.amount+" "+["gold","food","timber","stone","iron"][c.i]+" from "+w.towns[c.id].name)}
