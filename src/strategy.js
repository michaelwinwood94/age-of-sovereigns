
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
 if(a==="toggle"){if(!STRATEGY_AUTOS.some(x=>x[0]===k))return "Invalid standing order.";z.auto[k]=!z.auto[k];return ""}
 if(a==="target"||a==="buildtarget"){let v=Number(n);if(!Number.isInteger(v)||v<0||v>(a==="target"?1000:12))return "Invalid target.";if(a==="target"&&!unitDef(k)||a==="buildtarget"&&!DEFS.some(d=>d[0]===k))return "Unknown target."; (a==="target"?z.targets:z.buildTargets)[k]=v;return ""}
 if(a==="convoy"){let [id,dir,res]=String(k).split(":");return convoyOrder(s,Number(id),dir,Number(res),Number(n))}
 if(a==="diplomacy"){let [id,kind]=String(k).split(":");return diplomacyOrder(s,Number(id),kind)}
 if(a==="difficulty"){if(!["easy","normal","hard"].includes(k)||s.sharedWorld)return "Difficulty is available in local campaigns.";z.difficulty=k;return ""}
 return "Unknown strategy order."
}
function strategyStep(s){
 let z=strategyInit(s),w=realmState(s),x=extras(s),a=council(s),threat=x.incoming.length>0;
 for(const c of [...z.convoys])if(c.at<=s.time){let t=ownedHolding(s,c.target),dest=c.direction==="collect"?s.r:t?.r,limit=c.direction==="collect"?storage(s):t?provinceCap(t):0;if(!dest){dest=s.r;limit=storage(s)}let received=Math.min(c.amount,Math.max(0,limit-dest[c.resource]));dest[c.resource]+=received;let left=c.amount-received;if(left){c.amount=left;c.at=s.time+60;continue}z.convoys.splice(z.convoys.indexOf(c),1);realmReport(s,"Merchant convoy completed.")}
 function tryBuild(id){let d=DEFS.find(d=>d[0]===id);return d&&buildingReady(s,d)&&safeSpend(s,cost(d,s.b[id]))&&!order(s,"build",id)}
 if(!s.q.some(q=>q.type==="build")){
  if(z.auto.storage&&s.r.some(v=>v>storage(s)*.85))tryBuild("store");
  if(z.auto.housing&&usedCrew(s)>capacity(s)*.8)tryBuild("house");
  if(z.auto.balance){let id=["farm","wood","stone","iron","market"].sort((a,b)=>s.b[a]-s.b[b])[0];tryBuild(id)}
  if(z.auto.template){let id=Object.keys(z.buildTargets).find(k=>s.b[k]<z.buildTargets[k]&&tryBuild(k));}
 }
 if(z.auto.army){for(const u of UNITS){let n=Math.min(5,(z.targets[u[0]]||0)-s.u[u[0]]-s.q.filter(q=>q.id===u[0]&&q.type==="train").reduce((a,q)=>a+q.n,0));if(n>0&&!trainLock(s,u,n)&&safeSpend(s,u[4].map(v=>v*n)))order(s,"train",u[0],n)}}
 if(z.auto.spy&&systems(s).spies<2&&safeSpend(s,[120,25,0,0,15]))systemOrder(s,"trainspy");
 if(z.auto.noble&&w.nobles===0&&safeSpend(s,[400,100,150,150,100]))realmNoble(s);
 if(z.auto.repair)for(const t of w.towns)if(ownedHolding(s,t.id)&&t.wall<t.level&&t.r[3]>=50){if(t.province)provinceOrder(s,t.id,"build","wall");else{t.r[3]-=50;t.wall++}}
 if(z.auto.supply&&s.b.market&&z.convoys.length<s.b.market){let t=w.towns.find(t=>ownedHolding(s,t.id)&&t.r[1]<50);if(t&&s.r[1]>a.reserve+100)convoyOrder(s,t.id,"send",1,100)}
 if(z.auto.recall&&threat){let m=w.missions.find(m=>m.kind==="raid");if(m)systemOrder(s,"recall",m.id)}
 if(z.auto.expand&&!threat&&w.nobles>0&&w.missions.length===0){let army=realmArmy(s,50);if(crew(s.u)-crew(army)>=a.garrison){let target=w.towns.filter(t=>t.owner===0&&!t.founding&&w.intel[t.id]&&campaignBattle(s,army,t).power>=Math.max(1,realmDefense(t,army)*2)).sort((a,b)=>realmDistance(homeTown(s),a)-realmDistance(homeTown(s),b))[0];if(target)realmOrder(s,"conquer",target.id,50)}}
 if(z.auto.scout&&!threat&&s.r[0]>=a.reserve+10&&w.missions.length===0){let t=w.towns.filter(t=>t.owner===0&&!t.founding&&!w.intel[t.id]).sort((a,b)=>realmDistance(homeTown(s),a)-realmDistance(homeTown(s),b))[0];if(t)realmOrder(s,"scout",t.id)}
 let round=Math.floor(s.time/60);if(round>=z.lastEvent+120){z.lastEvent=round;let res=round%5;let amount=50+10*s.b.keep;s.r[res]=Math.min(storage(s),s.r[res]+amount);let text="A travelling merchant donated "+amount+" "+["gold","food","timber","stone","iron"][res]+".";z.events.unshift(text);z.events=z.events.slice(0,10);realmReport(s,text)}
}

function afkPreset(s,mode){if(!["balanced","defence","off"].includes(mode))return "Unknown preset.";let c=council(s),x=extras(s),z=strategyInit(s);for(let k of ["build","recruit","trade","raid","heal"])c[k]=false;for(let k of Object.keys(x.auto))x.auto[k]=false;for(let [k] of STRATEGY_AUTOS)z.auto[k]=false;if(mode==="off")return "";Object.assign(c,{build:true,recruit:true,trade:true,heal:true,garrison:mode==="defence"?Math.max(25,Math.floor(capacity(s)*.6)):Math.max(15,Math.floor(capacity(s)*.3))});Object.assign(x.auto,{research:true,collect:true,govern:true,quests:true,defend:true});Object.assign(z.auto,{balance:true,storage:true,housing:true,recall:true,suspend:true,supply:true,repair:true,scout:true});if(mode==="balanced"){c.raid=true;x.auto.expedition=true}return ""}
