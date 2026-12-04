
const REALM_FACTIONS=["Free settlements","Northwatch","Iron Crown","Western League","Green March","Sable Duchy","Eastern Dominion","Your kingdom"];
function realmRandom(seed){let n=seed>>>0;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function newRealm(seed=72941){
 const rand=realmRandom(seed),p=["Ash","Oak","Raven","Iron","Black","West","East","North","High","Stone","Elm","Green","White","Red","Fox","Wolf","Pine","Gold","Silver","Dun","Grey","Hawk","Kings","River","Thorn"],q=["ford","hold","wick","vale","watch","moor","field","stead","brook","bridge","crest","haven","gate","wood","dale","port","hill","bury","march","keep"];
 const cells=Array.from({length:625},(_,i)=>i).filter(i=>i!==312);for(let i=cells.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]]}
 const towns=[{id:0,name:"Ashford",x:12,y:12,owner:7,level:1,loyalty:100,wall:1,troops:0,r:[0,0,0,0,0],bonus:0}];
 for(let i=1;i<500;i++){let cell=cells[i-1],x=cell%25,y=Math.floor(cell/25),near=Math.hypot(x-12,y-12)<4,owner=near||rand()<.52?0:1+Math.floor(rand()*6),level=near?1:1+Math.floor(rand()*3);towns.push({id:i,name:p[(i-1)%25]+q[Math.floor((i-1)/25)],x,y,owner,level,loyalty:100,wall:owner?level:0,troops:near?2+Math.floor(rand()*4):5+Math.floor(rand()*level*5),r:[50,70,80,60,35].map(v=>v*level),bonus:Math.floor(rand()*5)})}
 const world={seed,towns,missions:[],reports:[],intel:{},next:1,round:0,nobles:0,wounded:{},diplomacy:{},nobleReady:0};layoutRealm(world,true);return world
}
function playerOwner(s){return 7+(s.slot||0)}
function homeId(s){return s.homeId||0}
function homeTown(s){return realmState(s).towns[homeId(s)]}
function factionName(s,id){return id===playerOwner(s)?"Your kingdom":id>=7?"Allied player "+(id-6):REALM_FACTIONS[id]}
function realmState(s){const w=s.world ||= newRealm();layoutRealm(w);return w}
function realmReport(s,t){let w=realmState(s);w.reports.unshift({at:Math.floor(s.time),text:t});w.reports=w.reports.slice(0,100);log(s,t)}
function realmDistance(a,b){return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)/5)}
function realmDefense(t,a){return typedDefence(enemyArmy(t),a)+Math.max(0,t.wall*12*(t.role==="fortress"?1.5:1)-siegePower(a))}
function realmArmy(s,pct){return presetArmy(s,pct)}
function realmAway(s){return realmState(s).missions.reduce((n,m)=>n+crew(m.army||{}),0)}
function realmWounded(s){return crew(realmState(s).wounded)}
function realmOrder(s,kind,id,pct=50){
 let w=realmState(s),t=w.towns[id],home=homeTown(s);if(!t||id===homeId(s))return "Select another settlement.";
 if(!["scout","raid","conquer","support","transfer"].includes(kind))return "Unknown command.";
 if(w.missions.length>=3+(s.b.rally||0))return "March limit reached. Upgrade the Rally Point.";if(w.missions.some(m=>m.target===id&&m.kind===kind))return "An order is already active.";
 if(kind==="scout"){if(t.owner===playerOwner(s))return "You own this settlement.";if(!pay(s,[10,0,0,0,0]))return "Need 10 gold.";w.missions.push({id:w.next++,kind,target:id,left:Math.ceil(realmDistance(home,t)*12/(1+heroBonus(s,"scout"))),army:{}});return ""}
 if(kind==="transfer"){if(t.owner!==playerOwner(s))return "You do not own this settlement.";let take=t.r.map((v,i)=>Math.min(v,Math.max(0,storage(s)-s.r[i]),100));if(!take.some(Boolean))return "Nothing to collect.";take.forEach((v,i)=>{t.r[i]-=v;s.r[i]+=v});return ""}
 if(!Number.isInteger(pct)||pct<1||pct>100)return "Choose an army percentage from 1 to 100.";
 if(kind==="support"&&t.owner!==playerOwner(s))return "Only your holdings can receive support.";
 if(kind!=="support"&&t.owner>=7)return "You already own this settlement.";
 if(kind!=="support"&&peaceful(s,t.owner))return "A truce is active.";
 if(kind==="conquer"&&(s.b.academy<1||w.nobles<1))return "Train a noble at the Royal Academy first.";
 const army=realmArmy(s,pct);if(!crew(army))return "Not enough available troops.";
 if(kind==="conquer")w.nobles--;for(const k in army)s.u[k]-=army[k];
 w.missions.push({id:w.next++,kind,target:id,left:marchTime(s,home,t,army),army,noble:kind==="conquer",loot:[]});return ""
}
function realmNoble(s){let w=realmState(s);if(s.b.academy<1)return "Build the Royal Academy.";if(w.nobleReady)return "A noble is already training.";if(!pay(s,[400,100,150,150,100]))return "Need 400 gold, 100 food, 150 timber, 150 stone and 100 iron.";w.nobleReady=s.time+120;return ""}
function realmHeal(s){let w=realmState(s);if(!s.b.hospital)return "Build a hospital.";let healed=0;for(const u of UNITS){let n=Math.min(w.wounded[u[0]]||0,Math.floor(s.b.hospital*5/u[9]));if(n&&pay(s,[0,n*3,0,0,0])){w.wounded[u[0]]-=n;s.u[u[0]]+=n;healed+=n}}return healed?"":"No recoverable troops or insufficient food."}
function realmResolve(s,m){
 let w=realmState(s),t=w.towns[m.target];
 if(m.kind==="return"){for(const k in m.army)s.u[k]+=m.army[k];if(m.noble)w.nobles++;(m.loot||[]).forEach((v,i)=>s.r[i]=Math.min(storage(s),s.r[i]+v));return true}
 if(m.kind==="scout"){w.intel[t.id]={at:Math.floor(s.time),troops:t.troops,wall:t.wall,loyalty:t.loyalty};realmReport(s,"Scouts reported from "+t.name+".");return true}
 if(m.kind==="support"&&t.owner===playerOwner(s)){let p=province(s,t);for(let k in m.army)p.u[k]=(p.u[k]||0)+m.army[k];provinceSync(t);realmReport(s,"Reinforcements arrived at "+t.name+".");return true}
 let noble=m.noble,loot=[];
 if(t.owner<7&&!peaceful(s,t.owner)&&m.kind!=="support"){
 let power=militaryAttack(s,m.army),def=realmDefense(t,m.army),result=battleForecast(power,def),win=result.win,ratio=def/Math.max(1,power+def),loss=result.loss;
 let dead=0,wounds=0;for(const u of UNITS){let n=m.army[u[0]]||0,k=Math.min(n,Math.round(n*loss));m.army[u[0]]=n-k;let h=s.b.hospital?Math.floor(k*Math.min(.8,.35+tech(s,"medicine")*.08)):0;w.wounded[u[0]]=(w.wounded[u[0]]||0)+h;dead+=k-h;wounds+=h}
 provincialDamage(t,win?.8:ratio*.3);t.wall=Math.max(0,t.wall-Math.floor(siegePower(m.army)/30));if(t.province)t.province.b.wall=t.wall;
 if(win){s.wins++;extras(s).hero.xp+=25;loot=t.r.map(v=>Math.min(v,Math.floor(troopCarry(m.army)/5)));loot.forEach((v,i)=>t.r[i]-=v);
 if(noble){t.loyalty=Math.max(0,t.loyalty-30);if(t.loyalty===0){delete t.province;t.owner=playerOwner(s);t.loyalty=30;let n=Math.min(3,m.army.spear||0);m.army.spear-=n;t.troops=n;noble=false;realmReport(s,"Captured "+t.name+"! Collect its production in Realm.")}} 
 }else{s.losses++;noble=false}
 battleRecord(s,t,power,def,win,dead,wounds,loot,t.loyalty);realmReport(s,(win?"Victory at ":"Defeat at ")+t.name+" · "+dead+" lost, "+wounds+" wounded"+(m.noble&&win?" · loyalty "+t.loyalty+"%":"")+".");
 }
 m.kind="return";m.noble=noble;m.loot=loot;m.left=marchTime(s,homeTown(s),t,m.army);return false
}
function realmStep(s,dt){
 let w=realmState(s);if(w.nobleReady&&s.time>=w.nobleReady){w.nobles++;w.nobleReady=0;realmReport(s,"A noble is ready.")}
 for(const m of [...w.missions]){m.left-=dt;if(m.left<=0&&realmResolve(s,m))w.missions.splice(w.missions.indexOf(m),1)}
 if(Math.floor(s.time/60)<=w.round)return;w.round=Math.floor(s.time/60);
 for(const t of w.towns){if(t.id===0||t.capital)continue;if(s.sharedWorld&&(t.owner>=7?t.owner!==playerOwner(s):s.slot!==0))continue;
  let cap=provinceCap(t);if(t.owner!==playerOwner(s))t.r=t.r.map((v,i)=>Math.min(cap,v+t.level*(i===t.bonus?9:3)*(t.owner===2?1.2:t.owner===3&&i===0?1.3:1)*(t.owner===playerOwner(s)?(1+tech(s,"governance")*.1+(t.role==="industry"&&i>=2||t.role==="farm"&&i===1||t.role==="trade"&&i===0?.5:0)):1)));
  if(w.round%5===0&&!w.missions.some(m=>m.target===t.id&&m.kind==="conquer"))t.loyalty=Math.min(100,t.loyalty+1+(t.owner===playerOwner(s)?Math.floor((s.b.cathedral||0)/3):0));
  if(t.owner>0&&t.owner<7){if(t.troops<t.level*20&&t.r[0]>=16&&t.r[1]>=8&&t.r[2]>=4){t.r[0]-=16;t.r[1]-=8;t.r[2]-=4;t.troops+=t.owner===1&&t.troops+2<=t.level*20?2:1}
   else if(t.level<12&&t.r[0]>=80*t.level&&t.r[2]>=65*t.level&&t.r[3]>=60*t.level){t.r[0]-=80*t.level;t.r[2]-=65*t.level;t.r[3]-=60*t.level;t.level++;t.wall++}}
 }
 if(w.round%12===0&&(!s.sharedWorld||s.slot===0)){let ai=w.towns[1+(w.round*13)%(w.towns.length-1)];if(ai.owner>0&&ai.owner<7&&ai.troops>=15){let t=w.towns.find(t=>t.owner===0&&realmDistance(ai,t)<3&&ai.troops>t.troops*2);if(t){ai.troops-=Math.max(1,Math.ceil(t.troops/3));t.troops=Math.max(1,Math.floor(ai.troops/4));ai.troops-=t.troops;t.owner=ai.owner;t.loyalty=40}}}
 let a=council(s);if(a.heal&&s.b.hospital&&s.r[1]>a.reserve+s.b.hospital*5*3*UNITS.length)realmHeal(s);
 if(a.raid&&w.missions.length===0){let army=realmArmy(s,50);if(crew(s.u)-crew(army)>=a.garrison){let t=w.towns.filter(t=>t.owner===0&&w.intel[t.id]&&militaryAttack(s,army)>=Math.max(1,realmDefense(t,army)*2)).sort((x,y)=>realmDistance(homeTown(s),x)-realmDistance(homeTown(s),y))[0];if(t)realmOrder(s,"raid",t.id,50)}}
}

/* Sparse 125×125 realm. Existing saves retain all IDs, ownership and armies. */
function layoutRealm(w,newWorld=false){
 if(!w.towns?.length||w.towns[0].mapV===2)return w;
 const rand=realmRandom((w.seed||72941)+8261);
 const hubs=[[20,23],[100,22],[21,100],[100,99],[63,16],[64,111]];
 for(const t of w.towns){t.x=+(t.x*5+2.5+(t.id===0?0:(rand()-.5)*1.2)).toFixed(2);t.y=+(t.y*5+2.5+(t.id===0?0:(rand()-.5)*1.2)).toFixed(2);t.mapV=2;
 if(newWorld&&t.owner>0&&t.owner<7){let best=0,dist=Infinity;for(let i=0;i<hubs.length;i++){let d=Math.hypot(t.x-hubs[i][0],t.y-hubs[i][1]);if(d<dist){best=i;dist=d}}t.owner=best+1}
 }
 return w
}
function provinceNumber(t){return Math.min(4,Math.floor(t.x/25))+5*Math.min(4,Math.floor(t.y/25))}
