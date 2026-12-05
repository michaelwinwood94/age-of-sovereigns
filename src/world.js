
const REALM_FACTIONS=["Free settlements","Northwatch","Iron Crown","Western League","Green March","Sable Duchy","Eastern Dominion","Your kingdom"];
function realmRandom(seed){let n=seed>>>0;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function newRealm(seed=72941,count=500){count=[100,250,500].includes(count)?count:500;
 const rand=realmRandom(seed),p=["Ash","Oak","Raven","Iron","Black","West","East","North","High","Stone","Elm","Green","White","Red","Fox","Wolf","Pine","Gold","Silver","Dun","Grey","Hawk","Kings","River","Thorn"],q=["ford","hold","wick","vale","watch","moor","field","stead","brook","bridge","crest","haven","gate","wood","dale","port","hill","bury","march","keep"];
 const cells=Array.from({length:625},(_,i)=>i).filter(i=>i!==312);for(let i=cells.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]]}
 const towns=[{id:0,name:"Ashford",x:12,y:12,owner:7,level:1,loyalty:100,wall:1,troops:0,r:[0,0,0,0,0],bonus:0}];
 for(let i=1;i<count;i++){let cell=cells[i-1],x=cell%25,y=Math.floor(cell/25),near=Math.hypot(x-12,y-12)<4,owner=near||rand()<.52?0:1+Math.floor(rand()*6),level=near?1:1+Math.floor(rand()*3);towns.push({id:i,name:p[(i-1)%25]+q[Math.floor((i-1)/25)],x,y,owner,level,loyalty:100,wall:owner?level:0,troops:near?2+Math.floor(rand()*4):5+Math.floor(rand()*level*5),r:[50,70,80,60,35].map(v=>v*level),bonus:Math.floor(rand()*5)})}
 const world={seed,towns,missions:[],reports:[],intel:{},next:1,round:0,nobles:0,wounded:{},diplomacy:{},nobleReady:0};layoutRealm(world,true);return world
}
function playerOwner(s){return 7+(s.slot||0)}
function homeId(s){return s.homeId||0}
function homeTown(s){return realmState(s).towns[homeId(s)]}
function factionName(s,id){return id===playerOwner(s)?"Your kingdom":id>=7?"Allied player "+(id-6):REALM_FACTIONS[id]}
function realmState(s){const w=s.world ||= newRealm();layoutRealm(w);return w}
function realmReport(s,t){let w=realmState(s);w.reports.unshift({at:Math.floor(s.time),text:t});w.reports=w.reports.slice(0,100);log(s,t)}
function realmDistance(a,b){return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)/10)}
function realmDefense(t,a){return typedDefence(enemyArmy(t),a)+Math.max(0,t.wall*12*(t.role==="fortress"?1.5:1)-siegePower(a))}
function realmArmy(s,pct){return presetArmy(s,pct)}
function realmAway(s){return realmState(s).missions.reduce((n,m)=>n+crew(m.army||{}),0)}
function realmWounded(s){return crew(realmState(s).wounded)}
function realmOrder(s,kind,id,pct=50){
 let w=realmState(s),t=w.towns[id],home=homeTown(s);if(!t||id===homeId(s))return "Select another settlement.";if(t.founding)return "Settlement is under construction.";
 if(!["scout","raid","conquer","support","transfer"].includes(kind))return "Unknown command.";
 if(w.missions.length>=3+(s.b.rally||0))return "March limit reached. Upgrade the Rally Point.";if(w.missions.some(m=>m.target===id&&m.kind===kind))return "An order is already active.";
 if(kind==="scout"){if(t.owner===playerOwner(s))return "You own this settlement.";if(!pay(s,[10,0,0,0,0]))return "Need 10 gold.";w.missions.push({id:w.next++,kind,target:id,left:Math.ceil(realmDistance(home,t)*12*terrainTravel(s,home,t).factor/(1+heroBonus(s,"scout"))),army:{}});return ""}
 if(kind==="transfer"){if(t.owner!==playerOwner(s))return "You do not own this settlement.";let take=t.r.map((v,i)=>Math.min(v,Math.max(0,storage(s)-s.r[i]),100));if(!take.some(Boolean))return "Nothing to collect.";take.forEach((v,i)=>{t.r[i]-=v;s.r[i]+=v});return ""}
 if(!Number.isInteger(pct)||pct<1||pct>100)return "Choose an army percentage from 1 to 100.";
 if(kind==="support"&&t.owner!==playerOwner(s))return "Only your holdings can receive support.";
 if(kind!=="support"&&t.owner>=7)return "You already own this settlement.";
 if(kind!=="support"&&peaceful(s,t.owner))return "A truce is active.";
 if(kind==="conquer"&&(s.b.academy<1||w.nobles<1))return "Train a noble at the Royal Academy first.";
 const army=realmArmy(s,pct);if(!crew(army))return "Not enough available troops.";
 if(kind==="conquer")w.nobles--;for(const k in army)s.u[k]-=army[k];
 let duration=marchTime(s,home,t,army);w.missions.push({id:w.next++,kind,target:id,left:duration,total:duration,army,noble:kind==="conquer",loot:[],siegeTarget:systems(s).siegeTarget||"wall",formation:systems(s).formation||"balanced"});return ""
}
function realmNoble(s){let w=realmState(s);if(s.b.academy<1)return "Build the Royal Academy.";if(w.nobleReady)return "A noble is already training.";if(!pay(s,[400,100,150,150,100]))return "Need 400 gold, 100 food, 150 timber, 150 stone and 100 iron.";w.nobleReady=s.time+120*pace(s).train;return ""}
function realmHeal(s){let w=realmState(s);if(!s.b.hospital)return "Build a hospital.";let healed=0;for(const u of UNITS){let n=Math.min(w.wounded[u[0]]||0,Math.floor(s.b.hospital*5/u[9]));if(n&&pay(s,[0,n*3,0,0,0])){w.wounded[u[0]]-=n;s.u[u[0]]+=n;healed+=n}}return healed?"":"No recoverable troops or insufficient food."}
function realmResolve(s,m){
 let w=realmState(s),t=w.towns[m.target];
 if(m.kind==="return"){for(const k in m.army)s.u[k]+=m.army[k];if(m.noble)w.nobles++;(m.loot||[]).forEach((v,i)=>s.r[i]=Math.min(storage(s),s.r[i]+v));return true}
 if(m.kind==="scout"){w.intel[t.id]={at:Math.floor(s.time),troops:t.troops,wall:t.wall,loyalty:t.loyalty};realmReport(s,"Scouts reported from "+t.name+".");return true}
 if(m.kind==="support"&&t.owner===playerOwner(s)){let p=province(s,t);for(let k in m.army)p.u[k]=(p.u[k]||0)+m.army[k];provinceSync(t);realmReport(s,"Reinforcements arrived at "+t.name+".");return true}
 let noble=m.noble,loot=[];
 if(t.owner<7&&!t.founding&&!peaceful(s,t.owner)&&m.kind!=="support"){
 let def=realmDefense(t,m.army),result=campaignBattle(s,m.army,t,m.formation||"balanced",def),power=result.power,win=result.win,ratio=def/Math.max(1,power+def),loss=result.loss;
 let dead=0,wounds=0;for(const u of UNITS){let n=m.army[u[0]]||0,k=Math.min(n,Math.round(n*loss));m.army[u[0]]=n-k;let h=s.b.hospital?Math.floor(k*Math.min(.8,.35+tech(s,"medicine")*.08)):0;w.wounded[u[0]]=(w.wounded[u[0]]||0)+h;dead+=k-h;wounds+=h}
 provincialDamage(t,win?.8:ratio*.3);t.wall=Math.max(0,t.wall-Math.floor(siegePower(m.army)/30));if(t.province)t.province.b.wall=t.wall;
 if(win){s.wins++;extras(s).hero.xp+=25;let damage=Math.floor(siegePower(m.army)/60);if(damage>0&&m.siegeTarget==="keep"&&t.level>1){t.level=Math.max(1,t.level-damage);t.wall=Math.min(t.wall,t.level);realmReport(s,"Siege damaged the keep at "+t.name+".")}if(damage>0&&m.siegeTarget==="supplies"){t.r=t.r.map(v=>Math.max(0,v-damage*20));realmReport(s,"Siege destroyed stockpiles at "+t.name+".") }loot=t.r.map(v=>Math.min(v,Math.floor(troopCarry(m.army)/5)));loot.forEach((v,i)=>t.r[i]-=v);
 if(noble){t.loyalty=Math.max(0,t.loyalty-30);if(t.loyalty===0){delete t.province;t.owner=playerOwner(s);t.loyalty=30;let n=Math.min(3,m.army.spear||0);m.army.spear-=n;t.troops=n;noble=false;realmReport(s,"Captured "+t.name+"! Collect its production in Realm.")}} 
 }else{s.losses++;noble=false}
 battleRecord(s,t,power,def,win,dead,wounds,loot,t.loyalty);realmReport(s,(win?"Victory at ":"Defeat at ")+t.name+" · "+dead+" lost, "+wounds+" wounded"+(m.noble&&win?" · loyalty "+t.loyalty+"%":"")+".");
 }
 m.kind="return";m.noble=noble;m.loot=loot;m.left=marchTime(s,homeTown(s),t,m.army);m.total=m.left;return false
}
function realmStep(s,dt){
 let w=realmState(s);rivalStep(s,w);foundingStep(s,w);if(w.nobleReady&&s.time>=w.nobleReady){w.nobles++;w.nobleReady=0;realmReport(s,"A noble is ready.")}
 for(const m of [...w.missions]){m.left=Math.max(0,m.left-dt);if(m.left<=0&&(!m.joint||m.kind!=="raid")&&realmResolve(s,m))w.missions.splice(w.missions.indexOf(m),1)}
 if(Math.floor(s.time/60)<=w.round)return;w.round=Math.floor(s.time/60);
 for(const t of w.towns){if(t.id===0||t.capital||t.founding)continue;if(s.sharedWorld&&(t.owner>=7?t.owner!==playerOwner(s):s.slot!==0))continue;
  let cap=provinceCap(t);if(t.owner!==playerOwner(s))t.r=t.r.map((v,i)=>Math.min(cap,v+pace(s).production*t.level*(i===t.bonus?9:3)*(t.owner===2?1.2:t.owner===3&&i===0?1.3:1)*(t.owner===playerOwner(s)?(1+tech(s,"governance")*.1+(t.role==="industry"&&i>=2||t.role==="farm"&&i===1||t.role==="trade"&&i===0?.5:0)):1)));
  if(w.round%5===0&&!w.missions.some(m=>m.target===t.id&&m.kind==="conquer"))t.loyalty=Math.min(100,t.loyalty+1+(t.owner===playerOwner(s)?Math.floor((s.b.cathedral||0)/3):0));
  if(t.owner>0&&t.owner<7&&w.round%Math.max(1,Math.round(pace(s).build/2))===0){if(t.troops<t.level*20&&t.r[0]>=16&&t.r[1]>=8&&t.r[2]>=4){t.r[0]-=16;t.r[1]-=8;t.r[2]-=4;t.troops+=t.owner===1&&t.troops+2<=t.level*20?2:1}
   else if(t.level<12&&t.r[0]>=80*t.level&&t.r[2]>=65*t.level&&t.r[3]>=60*t.level){t.r[0]-=80*t.level;t.r[2]-=65*t.level;t.r[3]-=60*t.level;t.level++;t.wall++}}
 }
 if(w.round%12===0&&(!s.sharedWorld||s.slot===0)){rivalDiplomacy(s,w);rivalLaunch(s,w)}
 let a=council(s);if(!s.activePlay&&a.heal&&s.b.hospital&&s.r[1]>a.reserve+s.b.hospital*5*3*UNITS.length)realmHeal(s);
 if(!s.activePlay&&a.raid&&w.missions.length===0){let army=realmArmy(s,50);if(crew(s.u)-crew(army)>=a.garrison){let t=w.towns.filter(t=>t.owner===0&&!t.founding&&w.intel[t.id]&&militaryAttack(s,army)>=Math.max(1,realmDefense(t,army)*2)).sort((x,y)=>realmDistance(homeTown(s),x)-realmDistance(homeTown(s),y))[0];if(t)realmOrder(s,"raid",t.id,50)}}
}

/* Sparse 125×125 realm. Existing saves retain all IDs, ownership and armies. */
function layoutRealm(w,newWorld=false){
 if(!w.towns?.length||w.towns[0].mapV===3)return w;
 const rng=realmRandom((w.seed||72941)+19847),points=[{x:125,y:125}],home=w.towns[0],near=w.towns.slice(1).sort((a,b)=>Math.hypot(a.x-home.x,a.y-home.y)-Math.hypot(b.x-home.x,b.y-home.y)).slice(0,12),nearIds=new Set(near.map(t=>t.id)),rest=w.towns.slice(1).filter(t=>!nearIds.has(t.id));
 const hubs=[[36,39],[200,43],[46,200],[202,199],[125,33],[125,221]];
 home.x=125;home.y=125;home.mapV=3;
 for(const t of [...near,...rest]){
  let point=null;for(let i=0;i<30000;i++){let x,y;if(nearIds.has(t.id)&&i<2000){let ang=rng()*Math.PI*2,rad=8+Math.sqrt(rng())*24;x=125+Math.cos(ang)*rad;y=125+Math.sin(ang)*rad}else{x=5+rng()*240;y=5+rng()*240;if(i<10000&&Math.hypot(x-125,y-125)<34)continue;let density=.62+.22*Math.sin(x/21)*Math.cos(y/28);if(i<10000&&rng()>density)continue}if(points.every(p=>Math.hypot(x-p.x,y-p.y)>=6.5)){point={x:+x.toFixed(3),y:+y.toFixed(3)};break}}
  if(!point)throw Error("World placement exhausted");points.push(point);Object.assign(t,point,{mapV:3});
  if(newWorld){if(nearIds.has(t.id)){t.owner=0;t.level=1;t.wall=0;t.troops=2+Math.floor(rng()*4)}else if(t.owner>0&&t.owner<7){let best=0,dist=Infinity;for(let i=0;i<hubs.length;i++){let d=Math.hypot(t.x-hubs[i][0],t.y-hubs[i][1]);if(d<dist){best=i;dist=d}}t.owner=best+1}}
 }
 return w
}
function provinceNumber(t){return Math.min(4,Math.floor(t.x/50))+5*Math.min(4,Math.floor(t.y/50))}
function battleMorale(s,t){let home=homeTown(s),local=realmState(s).towns.some(v=>v.owner===playerOwner(s)&&provinceNumber(v)===provinceNumber(t)),size=Math.max(1,s.b.keep/(t.level||1));return Math.max(.7,Math.min(1,1-(size>3?.06*(size-3):0)-(!local&&s.b.cathedral<1?.08:0)))}
function aiExpansion(s,w){
 let faction=1+Math.floor(w.round/12)%6,candidates=w.towns.filter(t=>t.owner===faction&&t.troops>=15);
 if(!candidates.length)return;
 let ai=candidates[Math.floor(w.round/12)%candidates.length],radius=faction===1?4:3;
 let targets=w.towns.filter(t=>!t.capital&&!t.founding&&t.owner<7&&t.owner!==faction&&realmDistance(ai,t)<radius&&(t.owner===0||rivalRelation(w,faction,t.owner)==="war")&&ai.troops>t.troops*2+t.wall*3).sort((a,b)=>(realmDistance(ai,a)+a.troops*.04+a.wall*.1)-(realmDistance(ai,b)+b.troops*.04+b.wall*.1));
 let t=targets[0];if(!t)return;
 let cost=Math.max(1,Math.ceil(t.troops/3+t.wall/2)),garrison=Math.max(1,Math.floor((ai.troops-cost)/4));if(ai.troops-cost-garrison<5||ai.r[0]<40||ai.r[1]<20)return;
 ai.r[0]-=40;ai.r[1]-=20;ai.troops-=cost+garrison;t.owner=faction;t.troops=garrison;t.loyalty=40;t.wall=Math.max(0,t.wall-1)
}
function campaignConfig(input={}){return {pace:Object.hasOwn(PACES,input.pace)?input.pace:"rapid",count:[100,250,500].includes(Number(input.count))?Number(input.count):500,speed:[1,5,10,25,50].includes(Number(input.speed))?Number(input.speed):50,difficulty:["easy","normal","hard"].includes(input.difficulty)?input.difficulty:"normal",victory:["conquest","economy","sandbox"].includes(input.victory)?input.victory:"conquest",seed:Number.isInteger(Number(input.seed))&&Number(input.seed)>0?Number(input.seed)>>>0:72941}}
function setupCampaign(s,config){let q=campaignConfig(config);s.world=newRealm(q.seed,q.count);s.speed=q.speed;s.pace=q.pace;ensureSystems(s);strategy(s).difficulty=q.difficulty;systems(s).victory=q.victory;return s}

/* Shared deterministic geography. Coordinates are world units, not screen pixels. */
const RIVER_LINES=[[[0,65],[35,61],[64,71],[95,85],[119,96],[144,130],[148,157],[183,190],[215,200],[249,213]],[[119,96],[145,80],[170,45],[193,19],[213,0]]];
const geographyCache=new Map();
function geography(seed){let key=seed>>>0;if(geographyCache.has(key))return geographyCache.get(key);let rng=realmRandom(key+991),woods=[],mountains=[];for(let i=0;i<100;i++){rng();rng();rng();rng()}for(let i=0;i<30;i++){let x=rng()*250,y=rng()*250;woods.push({x,y});for(let j=0;j<15;j++){rng();rng();rng();rng()}}for(let i=0;i<7;i++){let x=rng()*250,y=rng()*250;mountains.push({x:x+11,y:y+4});for(let j=0;j<5;j++){rng();rng();rng()}}let result={woods,mountains};if(geographyCache.size>=16)geographyCache.delete(geographyCache.keys().next().value);geographyCache.set(key,result);return result}
function riverDistance(x,y){let min=Infinity;for(let line of RIVER_LINES)for(let i=1;i<line.length;i++){let [ax,ay]=line[i-1],[bx,by]=line[i],dx=bx-ax,dy=by-ay,f=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));min=Math.min(min,Math.hypot(x-ax-f*dx,y-ay-f*dy))}return min}
function terrainAt(seed,x,y){let g=geography(seed);if(g.mountains.some(m=>Math.hypot((x-m.x)/1.5,y-m.y)<9))return "Highlands";if(riverDistance(x,y)<2.3)return "River valley";if(g.woods.some(m=>Math.hypot((x-m.x)/1.4,y-m.y)<9))return "Woodland";return "Open plains"}
function terrainTravel(s,from,to){let seed=realmState(s).seed,dist=realmDistance(from,to),sum=0;for(let i=0;i<=8;i++){let f=i/8,t=terrainAt(seed,from.x+(to.x-from.x)*f,from.y+(to.y-from.y)*f);sum+=t==="Highlands"?1.45:t==="Woodland"?1.18:t==="River valley"?1.35:1}let road=dist<=3&&realmRoads(realmState(s)).has([from.id,to.id].sort((a,b)=>a-b).join(":"));return {factor:Math.max(.8,sum/9*(road?.88:1)),road,terrain:terrainAt(seed,to.x,to.y)}}
function knownSettlement(s,t){if(t.owner===playerOwner(s)||realmState(s).intel[t.id])return true;let range=3+Math.min(4,(s.b.watch||0)*.4);return realmState(s).towns.some(v=>v.owner===playerOwner(s)&&realmDistance(v,t)<=range)}
function resourceSpecialty(t){return ["Gold trade","Fertile farmland","Timber reserves","Stone quarry","Iron deposits"][t.bonus||0]}
function aiWorld(w){let x=w.rivals||={marches:[],history:[],next:1,lastPlan:0};x.treaties??={};return x}
function rivalStep(s,w){if(s.sharedWorld&&s.slot!==0)return;let x=aiWorld(w);for(let m of [...x.marches]){if(s.time<m.at)continue;let from=w.towns[m.from],to=w.towns[m.to];if(from.owner===m.owner){if(to.founding||to.owner>=7||to.owner===m.owner||to.owner!==0&&rivalRelation(w,m.owner,to.owner)!=="war"){from.troops+=m.troops}else{let defence=to.troops+to.wall*3,win=m.troops>defence*1.2;if(win){let survivors=Math.max(1,m.troops-Math.ceil(defence*.45));to.owner=m.owner;to.troops=survivors;to.loyalty=40;to.wall=Math.max(0,to.wall-1);delete to.province}else{to.troops=Math.max(0,to.troops-Math.floor(m.troops*.2));from.troops+=Math.floor(m.troops*.25)}x.history.unshift({at:Math.floor(s.time),text:REALM_FACTIONS[m.owner]+(win?" captured ":" failed to capture ")+to.name});x.history=x.history.slice(0,25)}}x.marches.splice(x.marches.indexOf(m),1)}
}
function rivalLaunch(s,w){let x=aiWorld(w);if(x.marches.length>=12)return;let faction=1+Math.floor(w.round/12)%6;let candidates=w.towns.filter(t=>t.owner===faction&&t.troops>=15&&!x.marches.some(m=>m.from===t.id));if(!candidates.length)return;let from=candidates[Math.floor(w.round/12)%candidates.length],radius=faction===1?5:4;
let to=w.towns.filter(t=>!t.capital&&!t.founding&&t.owner<7&&t.owner!==faction&&realmDistance(from,t)<radius&&(t.owner===0||rivalRelation(w,faction,t.owner)==="war")&&from.troops*.65>(t.troops+t.wall*3)*1.2&&!x.marches.some(m=>m.to===t.id)).sort((a,b)=>(realmDistance(from,a)+a.troops*.04)-(realmDistance(from,b)+b.troops*.04))[0];if(!to||from.r[0]<40||from.r[1]<20)return;let troops=Math.floor(from.troops*.65);from.r[0]-=40;from.r[1]-=20;from.troops-=troops;let duration=Math.max(60,Math.ceil(realmDistance(from,to)*20*terrainTravel(s,from,to).factor));x.marches.push({id:x.next++,from:from.id,to:to.id,owner:faction,troops,at:s.time+duration,total:duration})}

const realmRoadCache=new Map();
function realmRoads(w){let key=w.seed+":"+w.towns.length+":"+w.towns.map(t=>t.x+","+t.y).join(";");if(realmRoadCache.has(key))return realmRoadCache.get(key);let roads=new Set();for(let t of w.towns){if(t.id%3!==0)continue;let nearest=null,d=Infinity;for(let v of w.towns){if(v.id===t.id)continue;let dist=realmDistance(t,v);if(dist<d){d=dist;nearest=v}}if(nearest&&d<=3)roads.add([t.id,nearest.id].sort((a,b)=>a-b).join(":"))}if(realmRoadCache.size>=16)realmRoadCache.delete(realmRoadCache.keys().next().value);realmRoadCache.set(key,roads);return roads}

function rivalPair(a,b){return [a,b].sort((x,y)=>x-y).join(":")}
function rivalRelation(w,a,b){if(a===b)return "allied";if(a===0||b===0)return "neutral";return aiWorld(w).treaties[rivalPair(a,b)]?.status||"neutral"}
function rivalDiplomacy(s,w){
 if(w.round%24!==0)return;
 let x=aiWorld(w),epoch=Math.floor(w.round/24);
 for(let [key,rel] of Object.entries(x.treaties))if(rel.until<=s.time){delete x.treaties[key];if(rel.status==="war"){let [a,b]=key.split(":").map(Number);x.treaties[key]={status:"truce",until:s.time+1800};x.history.unshift({at:s.time,text:REALM_FACTIONS[a]+" and "+REALM_FACTIONS[b]+" agreed to a truce."})}}
 let a=1+epoch%6,b=1+(epoch*5+Math.floor(epoch/6))%6;if(a===b)b=b%6+1;
 let key=rivalPair(a,b);if(x.treaties[key])return;
 let one=w.towns.filter(t=>t.owner===a),two=w.towns.filter(t=>t.owner===b);if(!one.length||!two.length)return;
 let near=one.some(t=>two.some(v=>realmDistance(t,v)<5));if(!near)return;
 let aggressive=[1,5].includes(a)||[1,5].includes(b),status=aggressive||epoch%3===0?"war":"truce";
 x.treaties[key]={status,until:s.time+(status==="war"?3600:2400)};x.history.unshift({at:s.time,text:REALM_FACTIONS[a]+(status==="war"?" declared war on ":" signed a truce with ")+REALM_FACTIONS[b]+"."});x.history=x.history.slice(0,25)
}

const FOUND_COST=[600,250,450,300,150];
function foundingSites(s){let w=realmState(s),home=homeTown(s),sites=[],rng=realmRandom((w.seed+home.id*191+w.towns.length*307)>>>0);
 for(let i=0;i<500&&sites.length<3;i++){let angle=rng()*Math.PI*2,dist=10+rng()*24,x=Math.round(home.x+Math.cos(angle)*dist),y=Math.round(home.y+Math.sin(angle)*dist);if(x<5||y<5||x>245||y>245||["Highlands","River valley"].includes(terrainAt(w.seed,x,y)))continue;if(w.towns.some(t=>Math.hypot(t.x-x,t.y-y)<7.5)||sites.some(t=>Math.hypot(t.x-x,t.y-y)<10))continue;sites.push({x,y,bonus:terrainAt(w.seed,x,y)==="Woodland"?2:(x+y)%5})}return sites}
function foundOrder(s,key){
 let w=realmState(s),site=foundingSites(s).find(v=>key===v.x+":"+v.y);
 if(w.towns.length>=600)return "World settlement limit reached.";
 if(s.b.keep<4||!s.b.academy||w.nobles<1)return "Requires Keep 4, Royal Academy and one noble.";
 if(w.towns.some(t=>t.founding?.owner===playerOwner(s)))return "A founding expedition is already underway.";
 if(!site)return "Site changed. Choose a new site.";
 if(s.u.spear<5)return "Requires five available spearmen.";
 if(!pay(s,FOUND_COST))return "Insufficient founding resources.";
 s.u.spear-=5;w.nobles--;
 let t={id:w.towns.length,name:"Newhold "+(w.towns.length+1),x:site.x,y:site.y,mapV:3,owner:0,level:1,loyalty:100,wall:0,troops:0,r:[0,0,0,0,0],bonus:site.bonus};
 let duration=120+marchTime(s,homeTown(s),t,{spear:5});t.founding={owner:playerOwner(s),at:s.time+duration,total:duration};w.towns.push(t);realmReport(s,"Founding expedition dispatched to "+t.name+".");return ""
}
function foundingStep(s,w){for(let t of w.towns){if(t.founding?.owner!==playerOwner(s)||t.founding.at>s.time)continue;t.owner=playerOwner(s);t.troops=5;t.wall=1;t.r=[100,100,100,100,50];delete t.founding;realmReport(s,"Founded "+t.name+". Develop it from the realm map.")}}
function formationProfile(s,army,stance=systems(s).formation||"balanced"){
 let total=0,infantry=0,ranged=0,cavalry=0,siege=0;for(let u of UNITS){let n=(army[u[0]]||0)*u[2];total+=n;if(u[6]==="siege")siege+=n;else if(u[6]==="stables")cavalry+=n;else if(["archer","crossbow"].includes(u[0]))ranged+=n;else infantry+=n}
 let d=Math.max(1,total);return stance==="assault"?{attack:1+.18*infantry/d+.08*siege/d,loss:1.18}:stance==="skirmish"?{attack:.93+.20*(ranged+cavalry)/d,loss:.80}:{attack:1,loss:1}
}
function campaignBattle(s,army,target,stance=systems(s).formation||"balanced",defence=realmDefense(target,army)){
 let f=formationProfile(s,army,stance),power=militaryAttack(s,army)*battleMorale(s,target)*f.attack,r=battleForecast(power,defence);return {...r,loss:Math.min(.98,r.loss*f.loss),stance}
}
