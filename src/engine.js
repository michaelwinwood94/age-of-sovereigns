const DEFS=[["keep","Keep","Seat of power",0,0,0,[90,0,85,65,0],55],["farm","Farms","Harvest grain for the settlement",3,1,17,[45,0,35,0,0],25],["wood","Lumber camp","Cut timber from the forest",3,0,10,[45,0,20,0,0],25],["stone","Quarry","Extract building stone",3,0,7,[55,0,30,0,0],30],["iron","Iron mine","Extract ore for weapons",4,0,5,[70,0,35,25,0],35],["market","Market","Trade and collect taxes",0,0,14,[65,0,45,0,0],30],["barracks","Barracks","Train your soldiers",0,0,0,[75,0,55,25,0],35],["wall","Walls","Protect the capital",0,0,0,[45,0,20,70,0],40],["house","Housing","Provide homes for your people",0,0,0,[40,0,50,15,0],25],["store","Storehouse","Increase storage capacity",0,0,0,[55,0,45,25,0],30],["smith","Blacksmith","Forge arms and equipment for advanced units",0,0,0,[80,0,40,30,20],40],["stables","Stables","Breed and train mounted troops",0,0,0,[120,40,100,45,20],55],["siege","Siege Workshop","Construct siege engines for fortified targets",0,0,0,[180,0,150,100,40],75]],UNITS=[
["spear","Spearmen",4,8,[16,8,4,0,0],6,"barracks",1,0,1,"Defensive infantry"],
["sword","Swordsmen",8,7,[25,12,0,0,4],8,"barracks",2,1,1,"Balanced close combat"],
["archer","Archers",10,4,[30,12,10,0,2],10,"barracks",4,2,1,"Ranged attack"],
["crossbow","Crossbowmen",15,8,[45,18,12,0,7],14,"barracks",6,3,1,"Armour-piercing ranged infantry"],
["scout","Mounted Scouts",2,3,[40,20,0,0,2],12,"stables",1,1,2,"Fast reconnaissance"],
["light","Light Cavalry",16,7,[65,30,0,0,6],15,"stables",2,2,2,"Fast raiding"],
["heavy","Heavy Cavalry",25,17,[95,40,0,0,15],22,"stables",4,4,3,"Armoured assault"],
["lancer","Lancers",35,20,[135,55,0,0,22],30,"stables",6,5,3,"Elite shock cavalry"],
["ram","Battering Rams",9,3,[70,0,85,0,8],25,"siege",1,3,3,"Breaches walls"],
["ballista","Ballistae",17,5,[90,0,100,10,14],35,"siege",2,3,3,"Precision siege fire"],
["catapult","Catapults",26,4,[125,0,135,40,18],45,"siege",4,4,4,"Heavy fortification damage"],
["trebuchet","Trebuchets",42,6,[190,0,180,65,30],65,"siege",6,5,5,"Long-range heavy siege"]
],TOWNS=[["bandit","Broken Banner",26,50,26,18,[100,60,35,0,0]],["oak","Oakvale",19,18,45,25,[130,120,80,10,0]],["black","Blackwood",72,19,80,32,[240,100,130,45,15]],["iron","Ironhold",83,48,145,42,[340,60,50,130,90]],["north","Highstone",56,6,240,55,[560,150,130,220,140]],["west","Westfield",13,77,65,32,[160,160,95,30,0]]];
const RANKS=[{name:"Frontier Hold",req:[1,1,1,1],bonus:0,desc:"Establish your lordship and secure your frontier.",unlock:"Basic production, trade and spearmen"},{name:"Walled Town",req:[4,3,3,3],bonus:.10,desc:"Build a thriving market town protected by stone.",unlock:"10% production bonus; grow your urban districts"},{name:"Fortified City",req:[7,6,6,6],bonus:.20,desc:"Develop a powerful urban centre and professional army.",unlock:"20% production bonus; expand your city"},{name:"Royal Capital",req:[10,9,9,9],bonus:.35,desc:"Raise a magnificent seat of royal power.",unlock:"Royal status and 35% production bonus"}];
const RANK_KEYS=["keep","house","market","wall"],RANK_LABELS=["Keep","Housing","Market","Walls"],RURAL=["farm","wood","stone","iron"];
function rank(s){let i=0;for(let j=1;j<RANKS.length;j++){if(RANK_KEYS.every((k,n)=>s.b[k]>=RANKS[j].req[n]))i=j;else break}return i}
const BRANCHES=[["barracks","Infantry","⚔"],["stables","Cavalry","♞"],["siege","Siege equipment","⚙"]];
const PREREQ={stables:[["keep",3],["barracks",2],["smith",2]],siege:[["keep",5],["barracks",4],["smith",3]]};
const FORTS={bandit:0,oak:0,black:12,iron:32,north:65,west:6};
function buildingName(id){return DEFS.find(d=>d[0]===id)?.[1]||id}
function unitDef(id){return UNITS.find(u=>u[0]===id)}
function branch(id){return unitDef(id)?.[6]}
function requirementsText(req){return req.map(([k,l])=>buildingName(k)+" level "+l).join(", ")}
function buildReq(s,id){const l=s.b[id],next=l+1,req=[];if(id!=="keep")req.push(["keep",Math.max(1,next-1)]);if(PREREQ[id])req.push(...PREREQ[id]);if(id==="keep"&&next>=3){req.push(["house",Math.max(1,Math.floor((next-1)/2))],["store",Math.max(1,Math.floor(next/2))])}return req}
function buildLock(s,id){if(!DEFS.some(d=>d[0]===id)||!Number.isInteger(s.b[id]))return "Invalid building.";if(s.b[id]>=12)return "Maximum level reached.";const missing=buildReq(s,id).filter(([k,l])=>s.b[k]<l);if(missing.length)return "Requires "+requirementsText(missing)+".";return ""}
function canTrain(s,id){const u=unitDef(id);if(!u)return "Unknown unit.";let req=[[u[6],u[7]]];if(u[8])req.push(["smith",u[8]]);if(u[0]==="berserker"||u[0]==="knight")req.push(["orders",1]);const missing=req.filter(([k,l])=>s.b[k]<l);return missing.length?"Requires "+requirementsText(missing)+".":""}
function crew(army){return UNITS.reduce((sum,u)=>sum+(army[u[0]]||0)*u[9],0)}
function queuedCrew(s){return s.q.filter(q=>q.type==="train").reduce((a,q)=>a+q.n*unitDef(q.id)[9],0)}
function awayCrew(s){return s.march.reduce((a,m)=>a+crew(m.army||{}),0)}
function usedCrew(s){return crew(s.u)+queuedCrew(s)+awayCrew(s)+realmAway(s)+realmWounded(s)+expeditionCrew(s)+transferCrew(s)+(s.pvpAway||0)+(s.allianceReserved||0)}
function siegePower(army){return UNITS.filter(u=>u[6]==="siege").reduce((a,u)=>a+(army[u[0]]||0)*u[2],0)}
function combatPower(army){return UNITS.reduce((a,u)=>a+(army[u[0]]||0)*u[2],0)}
function targetDefence(t,army){return t[4]+Math.max(0,(FORTS[t[0]]||0)-siegePower(army))}
function buildDuration(d,l,s={}){return Math.ceil(d[7]*Math.max(1,l)*pace(s).build)}
function buildingReady(s,d){return !buildLock(s,d[0])&&!s.q.some(q=>q.type==="build"&&q.id===d[0])&&s.q.filter(q=>q.type==="build").length<5&&afford(s,cost(d,s.b[d[0]]))}
function trainLock(s,u,n){const lock=canTrain(s,u[0]);if(lock)return lock;if(!Number.isInteger(n)||n<1||n>100)return "Enter a quantity from 1 to 100.";if(usedCrew(s)+n*u[9]>capacity(s))return "Not enough housing capacity.";if(s.q.filter(q=>q.type==="train"&&branch(q.id)===u[6]).length>=4)return "Recruitment queue full.";if(!afford(s,u[4].map(v=>v*n)))return "Not enough resources.";return ""}
function storage(s){let l=s.b.store;return 500+500*l+100*(l-1)*(l-1)}
function fresh(){return {version:6,r:[480,350,300,220,100],b:Object.fromEntries(DEFS.map(d=>[d[0],(["stables","siege","academy","hospital"].includes(d[0])||EXTRA_BUILDINGS.some(b=>b[0]===d[0]))?0:1])),u:Object.fromEntries(UNITS.map(u=>[u[0],u[0]==="spear"?8:0])),q:[],march:[],scout:{},cool:{},wins:0,losses:0,time:0,speed:50,automation:{build:false,recruit:false,trade:false,raid:false,heal:false,reserve:100,garrison:25},log:["Ashford founded. Develop the barracks to unlock infantry; construct stables and a siege workshop to expand your forces."],last:Date.now()}}
function rates(s){let m=1+RANKS[rank(s)].bonus+tech(s,"industry")*.1+heroBonus(s,"governor")+(s.b.guild||0)*.02+(systems(s).order==="economy"?.1:0)+(s.allianceTech?.economy||0)*.04;m*=pace(s).production;return [(5+14*s.b.market+(s.b.mint||0)*8)*m,17*s.b.farm*m-(extras(s).settings.food?(crew(s.u)+awayCrew(s)+realmAway(s)+expeditionCrew(s)+(s.pvpAway||0))*.12:0),10*s.b.wood*m,7*s.b.stone*m,5*s.b.iron*m]}
function pop(s){return crew(s.u)}
function capacity(s){let l=s.b.house;return l*25+10+8*(l-1)*(l-1)}
function attack(s){return UNITS.reduce((a,u)=>a+(s.u[u[0]]||0)*u[2],0)}
function cost(d,l){return d[6].map(v=>Math.ceil(v*Math.pow(1.38,Math.max(0,l-1))))}
function afford(s,c){return c.every((v,i)=>s.r[i]>=v)}
function pay(s,c){if(!afford(s,c))return false;c.forEach((v,i)=>s.r[i]-=v);return true}
function log(s,t){s.log.unshift(t);s.log=s.log.slice(0,30)}
function advance(s,secs){ensureSystems(s);if(!Number.isFinite(secs)||secs<=0)return;secs=Math.min(secs,86400);let remaining=secs;while(remaining>0){let dt=Math.min(remaining,15-(s.time%15)||15);for(let q of s.q)if(q.left>0)dt=Math.min(dt,q.left);for(let m of s.world?.missions||[])if(m.left>0)dt=Math.min(dt,m.left);for(let m of s.march)if(m.left>0)dt=Math.min(dt,m.left);remaining-=dt;const prior=s.time;s.time+=dt;let cap=storage(s);rates(s).forEach((r,i)=>s.r[i]=Math.max(0,Math.min(cap,s.r[i]+r*dt/60)));for(const type of ["build","barracks","stables","siege"]){const q=s.q.find(q=>type==="build"?q.type==="build":q.type==="train"&&branch(q.id)===type);if(q){q.left-=dt;if(q.left<=0){if(type==="build"){const prev=rank(s);s.b[q.id]++;log(s,DEFS.find(d=>d[0]===q.id)[1]+" upgraded to level "+s.b[q.id]+".");if(rank(s)>prev){let r=RANKS[rank(s)];log(s,"A new era: Ashford is now a "+r.name+"! "+r.unlock+".")}}else{s.u[q.id]+=q.n;log(s,q.n+" "+UNITS.find(u=>u[0]===q.id)[1]+" ready for duty.")}s.q.splice(s.q.indexOf(q),1)}}}for(const m of [...s.march]){m.left-=dt;if(m.left<=0){if(m.scout){s.scout[m.id]=true;log(s,"Scouts returned from "+TOWNS.find(t=>t[0]===m.id)[1]+".")}else{const t=TOWNS.find(t=>t[0]===m.id);const power=UNITS.reduce((a,u)=>a+(m.army[u[0]]||0)*u[2],0);const won=power>=targetDefence(t,m.army);const loss=won?.07:.32;let dead=0;for(const u of UNITS){const n=m.army[u[0]]||0;const d=Math.min(n,Math.floor(n*loss));dead+=d;s.u[u[0]]+=n-d}if(won){s.wins++;t[6].forEach((v,i)=>s.r[i]=Math.min(storage(s),s.r[i]+v));log(s,"Victory at "+t[1]+"! "+dead+" lost; plunder recovered.")}else{s.losses++;log(s,"Defeat at "+t[1]+". "+dead+" soldiers lost.")}s.cool[m.id]=s.time+40}s.march.splice(s.march.indexOf(m),1)}}realmStep(s,dt);if(Math.floor(prior/15)!==Math.floor(s.time/15))provinceStep(s,15);extraStep(s,dt);if(Math.floor(prior/60)!==Math.floor(s.time/60))systemStep(s);if(Math.floor(prior/30)!==Math.floor(s.time/30))runCouncil(s)}}
function order(s,a,id,n=1){if(a==="build"){const d=DEFS.find(x=>x[0]===id);if(!d||s.q.some(q=>q.type==="build"&&q.id===id)||s.q.filter(q=>q.type==="build").length>=5)return "Construction queue full or already ordered.";const lock=buildLock(s,id);if(lock)return lock;if(!pay(s,cost(d,s.b[id])))return "Not enough resources.";const dur=buildDuration(d,s.b[id],s);s.q.push({type:"build",id,n:1,left:dur,dur});return ""}if(a==="train"){const u=UNITS.find(x=>x[0]===id);n=Number(n);if(!u||!Number.isInteger(n)||n<1||n>100)return "Invalid recruit order.";const lock=trainLock(s,u,n);if(lock)return lock;if(!pay(s,u[4].map(v=>v*n)))return "Not enough resources.";const dur=recruitDuration(s,u,n);s.q.push({type:"train",id,n,left:dur,dur});return ""}if(a==="scout"||a==="raid"){const t=TOWNS.find(x=>x[0]===id);if(!t||s.march.some(m=>m.id===id)||s.cool[id]>s.time)return "Target unavailable.";if(a==="scout"){if(!pay(s,[10,0,0,0,0]))return "Need 10 gold.";const dur=s.u.scout>0?Math.ceil(t[5]*.55):t[5];s.march.push({id,scout:true,left:dur,dur});return ""}if(!pop(s))return "Recruit troops first.";const army={...s.u};Object.keys(s.u).forEach(k=>s.u[k]=0);const mounted=UNITS.filter(u=>u[6]==="stables").some(u=>army[u[0]]>0),other=UNITS.some(u=>u[6]!=="stables"&&army[u[0]]>0);const engines=UNITS.some(u=>u[6]==="siege"&&army[u[0]]>0);const dur=Math.ceil(t[5]*2*(engines?1.35:mounted&&!other?.65:1));s.march.push({id,army,left:dur,dur});return ""}if(a==="buy"||a==="sell"){const i=Number(id);if(!Number.isInteger(i)||i<1||i>4)return "Invalid resource.";const p=[0,3,4,5,8][i];if(a==="buy"){if(s.r[i]+25>storage(s))return "Storehouse full.";if(!pay(s,[p*25,0,0,0,0]))return "Not enough gold.";s.r[i]+=25}else{if(s.r[0]+Math.floor(p/2)*25>storage(s))return "Gold storage full.";let c=[0,0,0,0,0];c[i]=25;if(!pay(s,c))return "Not enough stock.";s.r[0]=Math.min(storage(s),s.r[0]+Math.floor(p/2)*25)}return ""}return "Unknown order."}

const COUNCIL_DEFAULTS={build:false,recruit:false,trade:false,raid:false,heal:false,reserve:100,garrison:25};
function council(s){return s.automation ||= {...COUNCIL_DEFAULTS}}
function safeSpend(s,c){return c.every((v,i)=>v===0||s.r[i]-v>=council(s).reserve)}
function runCouncil(s){
 if(s.activePlay)return;const a=council(s);if(governor(s).profile!=="manual"){governorTick(s);return}
 if(a.build&&!s.q.some(q=>q.type==="build")){
  const priorities=["store","house","farm","wood","stone","iron","market","keep","barracks","wall","smith","stables","siege","academy","hospital",...EXTRA_BUILDINGS.map(d=>d[0])];
  const choices=priorities.map(id=>DEFS.find(d=>d[0]===id)).filter(d=>buildingReady(s,d)&&safeSpend(s,cost(d,s.b[d[0]]))).sort((x,y)=>s.b[x[0]]-s.b[y[0]]);
  if(choices.length&&!order(s,"build",choices[0][0]))log(s,"Council commissioned "+choices[0][1]+".");
 }
 if(a.recruit){
  const pending=s.q.filter(q=>q.type==="train").reduce((n,q)=>n+q.n,0);
  const need=Math.min(5,a.garrison-pop(s)-pending,capacity(s)-usedCrew(s));
  const u=unitDef("spear");
  if(need>0&&!trainLock(s,u,need)&&safeSpend(s,u[4].map(v=>v*need))&&!order(s,"train","spear",need))log(s,"Council recruited "+need+" spearmen.");
 }
 if(a.trade&&s.b.market>0){
  const cap=storage(s);
  for(let i=1;i<5;i++)if(s.r[i]>=cap*.9&&s.r[i]-25>=Math.max(a.reserve,cap*.75)&&s.r[0]+Math.floor([0,3,4,5,8][i]/2)*25<=cap){order(s,"sell",i);log(s,"Council sold surplus resources.");break}
 }
}
function catchUp(s,now){ensureSystems(s);s.last=Math.max(now-86400000,Math.min(now,Number(s.last)||now));const elapsed=Math.max(0,(now-s.last)/1000),speed=Math.max(0,s.speed);if(!speed){s.last=now;return 0}const seconds=Math.min(7200,elapsed*speed);s.afk=elapsed>120;if(seconds>0)advance(s,seconds);s.last+=seconds/speed*1000;s.afk=false;return seconds}

DEFS.push(["academy","Royal Academy","Train nobles to claim settlements",0,0,0,[250,50,200,180,80],90],["hospital","Hospital","Recover wounded troops",0,0,0,[120,50,100,100,30],60]);PREREQ.academy=[["keep",4],["market",3]];PREREQ.hospital=[["keep",2],["house",2]];UNITS.push(["axe","Axemen",12,4,[35,15,5,0,4],12,"barracks",5,2,1,"Offensive infantry"],["pike","Pikemen",7,22,[45,18,10,0,8],15,"barracks",8,4,1,"Heavy anti-cavalry infantry"],["men","Men-at-arms",22,20,[70,25,0,0,15],22,"barracks",10,6,2,"Heavy infantry"],["mountedarcher","Mounted Archers",20,10,[80,35,10,0,10],18,"stables",3,3,2,"Mobile ranged force"]);
/* Campaign pacing is fixed at creation; legacy saves retain their original speed. */
const PACES={rapid:{build:1,train:1,production:1},standard:{build:6,train:3,production:.65},marathon:{build:15,train:6,production:.4}};
function pace(s){return PACES[s.pace]||PACES.rapid}
function recruitDuration(s,u,n){return Math.ceil(u[5]*n/Math.sqrt(Math.max(1,s.b[u[6]]))*pace(s).train)}

function activeCampaign(s){if(s.activePlay)return s;s.activePlay=true;s.pace="standard";s.speed=5;afkPreset(s,"off");governor(s).reason="Player-issued orders only";return s}
function constructionQueue(s){return s.q.filter(q=>q.type==="build")}
