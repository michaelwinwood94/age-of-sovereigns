
/* Additional buildings, army planning, intelligence, military orders and campaign goals. */
const EXTRA_BUILDINGS=[
 ["tavern","Tavern","Hire agents for intelligence and sabotage",[90,30,80,40,20],45,[["keep",2]]],
 ["watch","Watchtower","Extends incoming-attack warning time",[90,0,80,100,20],50,[["keep",2],["wall",2]]],
 ["guard","Guardhouse","Reduces raid casualties and protects the garrison",[100,30,70,90,40],50,[["keep",3],["barracks",3]]],
 ["vault","Hidden vault","Protects resources from enemy raids",[120,0,90,120,20],55,[["keep",3],["store",3]]],
 ["fort","Fortress","Strengthens the capital's defensive bonus",[200,0,180,240,100],90,[["keep",5],["wall",5]]],
 ["rally","Rally Point","Increases the number of simultaneous marches",[80,40,100,60,20],45,[["keep",2],["barracks",2]]],
 ["range","Archery Range","Improves ranged military effectiveness",[110,30,130,50,40],55,[["keep",3],["barracks",4]]],
 ["mint","Mint","Produces additional gold",[150,0,120,100,80],60,[["keep",4],["market",4]]],
 ["guild","Guild Hall","Improves economic production",[160,40,150,100,50],70,[["keep",4],["market",3]]],
 ["cathedral","Cathedral","Improves morale and loyalty in conquered holdings",[220,60,170,220,60],90,[["keep",5],["market",4]]],
 ["heroes","Hall of Heroes","Improves commander bonuses and equipment capacity",[180,60,150,140,80],70,[["keep",4],["barracks",4]]],
 ["embassy","Embassy","Unlocks formal diplomatic truces",[140,30,100,100,60],60,[["keep",3],["market",2]]],
 ["orders","Hall of Orders","Allows military and economic specialisation",[250,80,200,200,100],100,[["keep",6],["barracks",5],["smith",4]]]
];
for(const [id,name,desc,c,d,req] of EXTRA_BUILDINGS){DEFS.push([id,name,desc,0,0,0,c,d]);PREREQ[id]=req}
UNITS.push(["berserker","Berserkers",32,8,[90,40,10,0,20],25,"barracks",11,7,2,"Elite offensive infantry"],["knight","Royal Knights",48,30,[180,85,0,0,55],40,"stables",12,9,4,"Elite heavy cavalry"]);
function militaryAttack(s,army){let total=combatPower(army),ranged=UNITS.filter(u=>["archer","crossbow","mountedarcher","ballista"].includes(u[0])).reduce((a,u)=>a+(army[u[0]]||0)*u[2],0);let x=systems(s);return (total+ranged*(s.b.range||0)*.025)*(1+tech(s,"tactics")*.1+heroBonus(s,"marshal")+(x.order==="offence"?.12:0)+(s.b.cathedral||0)*.01+(s.allianceTech?.warfare||0)*.04)}
function systems(s){return s.systems||={preset:"all",order:"balanced",spies:0,spyReady:0,operations:[],spyReports:[],flags:[],victory:"conquest",won:false,achievement:{},provinceClaims:[]}}
function ensureSystems(s){for(const [id] of EXTRA_BUILDINGS)if(!Number.isInteger(s.b[id]))s.b[id]=0;for(const u of UNITS)if(!Number.isInteger(s.u[u[0]]))s.u[u[0]]=0;systems(s);let x=extras(s);x.settings.offlineSafe??=true;strategyInit(s);issueContracts(s);return s}
function presetArmy(s,pct){let preset=systems(s).preset;return Object.fromEntries(UNITS.map(u=>[u[0],Math.floor((s.u[u[0]]||0)*pct/100)*(preset==="all"||preset==="infantry"&&u[6]==="barracks"||preset==="cavalry"&&u[6]==="stables"||preset==="siege"&&u[6]==="siege"||preset==="defence"&&u[3]>=u[2]?1:0)]))}
function spyOrder(s,id,mode){
 let x=systems(s),t=realmState(s).towns[id];if(!s.b.tavern||x.spies<1)return "Build a tavern and train spies first.";
 if(!t||t.founding||t.owner>=7||!["scout","sabotage"].includes(mode))return "Select a non-human target.";
 if(x.operations.length>=s.b.tavern||x.operations.some(o=>o.target===id))return "Agents already deployed.";
 if(mode==="sabotage"&&s.b.tavern<3)return "Requires Tavern level 3.";
 if(!pay(s,[mode==="sabotage"?100:25,0,0,0,0]))return "Need more gold.";
 x.spies--;x.operations.push({target:id,mode,at:s.time+Math.ceil(realmDistance(homeTown(s),t)*10+30)});return ""
}
function systemOrder(s,a,k,n){
 let x=systems(s),w=realmState(s);
 if(a==="contract")return claimContract(s,Number(k));if(a==="formation"){if(!["balanced","assault","skirmish"].includes(k))return "Invalid formation.";x.formation=k;return ""}if(a==="siegetarget"){if(!["wall","keep","supplies"].includes(k))return "Invalid siege target.";systems(s).siegeTarget=k;return ""}if(a==="preset"){if(!["all","infantry","cavalry","siege","defence"].includes(k))return "Invalid army preset.";x.preset=k;return ""}
 if(a==="order"){if(!s.b.orders)return "Construct the Hall of Orders.";if(!["balanced","offence","defence","economy"].includes(k))return "Invalid military order.";x.order=k;return ""}
 if(a==="trainspy"){if(!s.b.tavern)return "Construct the Tavern.";if(x.spyReady)return "Spy training already underway.";if(!pay(s,[120,25,0,0,15]))return "Need 120 gold, 25 food and 15 iron.";x.spyReady=s.time+90;return ""}
 if(a==="spy")return spyOrder(s,Number(k),"scout");
 if(a==="sabotage")return spyOrder(s,Number(k),"sabotage");
 if(a==="recall"){let m=w.missions.find(m=>m.id===Number(k));if(!m||!["raid","conquer","support"].includes(m.kind))return "Army cannot be recalled.";m.kind="return";m.left=Math.max(10,Math.ceil(realmDistance(homeTown(s),w.towns[m.target])*10));m.loot=[];return ""}
 if(a==="victory"){if(!["conquest","economy","sandbox"].includes(k))return "Invalid victory mode.";x.victory=k;x.won=false;return ""}
 return "Unknown order."
}
function systemStep(s){
 let x=systems(s),w=realmState(s);
 if(x.spyReady&&s.time>=x.spyReady){x.spies++;x.spyReady=0;realmReport(s,"An intelligence agent is ready.")}
 for(const o of [...x.operations])if(s.time>=o.at){const t=w.towns[o.target];let success=t.owner<7&&((t.wall||0)<s.b.tavern+3||o.mode==="scout");if(success){w.intel[t.id]={at:Math.floor(s.time),troops:t.troops,wall:t.wall,loyalty:t.loyalty,resources:[...t.r]};if(o.mode==="sabotage"){t.wall=Math.max(0,t.wall-1);t.r[0]=Math.max(0,t.r[0]-50)}x.spies++;extras(s).hero.xp+=10}x.spyReports.unshift({target:t.name,mode:o.mode,success});x.spyReports=x.spyReports.slice(0,20);realmReport(s,(success?"Successful":"Failed")+" "+o.mode+" operation at "+t.name+".");x.operations.splice(x.operations.indexOf(o),1)}
 strategyStep(s);contractsStep(s);const own=w.towns.filter(t=>t.owner===playerOwner(s)),provinces=new Set(own.map(t=>provinceNumber(t)));
 const goal=x.victory==="conquest"?own.length>=50:x.victory==="economy"?rank(s)===3&&s.r.every(v=>v>=storage(s)*.9)&&own.length>=10:false;
 if(goal&&!x.won){x.won=true;realmReport(s,"Campaign victory achieved. Continue in sandbox or start another world.")}
 if(own.length>=5&&!x.achievement.expansion){x.achievement.expansion=true;x.flags.push("Banner of expansion");realmReport(s,"Achievement unlocked: five settlements.")}
 if(rank(s)===3&&!x.achievement.royal){x.achievement.royal=true;x.flags.push("Royal standard")}
 if(s.wins>=10&&!x.achievement.veteran){x.achievement.veteran=true;x.flags.push("Veteran banner")}
 x.provinceClaims=[...provinces];
}

/* Persistent, rotating campaign contracts with fixed baselines and one-time rewards. */
function contractState(s){let x=systems(s);return x.contracts||={active:[],next:1,lastIssue:-1,completed:0,expired:0,history:[]}}
function contractMetric(s,kind){let w=realmState(s);if(kind==="develop")return Object.values(s.b).reduce((a,b)=>a+b,0);if(kind==="scout")return Object.keys(w.intel).length;if(kind==="victory")return s.wins;return w.towns.filter(t=>t.owner===playerOwner(s)).length}
function issueContracts(s){let c=contractState(s),period=Math.floor(s.time/1800);if(c.lastIssue===period)return;c.lastIssue=period;
 const options=[["develop","Master builders",3,[100,50,100,80,30]],["scout","Chart the frontier",3,[150,50,80,50,50]],["victory","Defend the realm",2,[180,80,60,70,60]],["expand","Expand your domain",1,[250,150,200,150,100]]];
 for(let i=0;i<4&&c.active.length<3;i++){let [kind,title,goal,reward]=options[(period+i)%4];if(c.active.some(v=>v.kind===kind))continue;c.active.push({id:c.next++,kind,title,goal,base:contractMetric(s,kind),reward,expires:s.time+7200*Math.max(1,Math.sqrt(pace(s).build))});}
}
function contractsStep(s){let c=contractState(s);for(let v of [...c.active]){if(!v.ready&&contractMetric(s,v.kind)-v.base>=v.goal&&s.time<=v.expires)v.ready=true;if(!v.ready&&s.time>=v.expires){c.expired++;c.active.splice(c.active.indexOf(v),1)}}issueContracts(s)}
function claimContract(s,id){let c=contractState(s),v=c.active.find(v=>v.id===id);if(!v||!v.ready&&s.time>v.expires)return "Contract expired or unavailable.";if(!v.ready&&contractMetric(s,v.kind)-v.base<v.goal)return "Contract objective not completed.";if(v.reward.some((n,i)=>s.r[i]+n>storage(s)))return "Free storage space before claiming.";v.reward.forEach((n,i)=>s.r[i]+=n);c.completed++;c.history.unshift(v.title);c.history=c.history.slice(0,15);c.active.splice(c.active.indexOf(v),1);realmReport(s,"Campaign contract completed: "+v.title+".");return ""}
