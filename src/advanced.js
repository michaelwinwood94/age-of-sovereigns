
const TECHS=[["industry","Engineering","Production +10% per level","smith",2,[100,0,130,90,60]],["logistics","Logistics","Marches 10% faster per level","market",3,[150,80,150,50,40]],["tactics","Military tactics","Attack +10% per level","barracks",3,[150,70,100,0,100]],["medicine","Medicine","More wounded recover","hospital",1,[100,100,100,50,30]],["governance","Governance","More efficient holdings","academy",1,[200,100,120,120,80]]];
const QUESTS=[["settle","Establish a stronghold",s=>s.b.keep>=3,[150,100,200,150,50]],["trade","Build a market town",s=>s.b.market>=3,[300,100,150,100,100]],["army","Raise 25 troops",s=>crew(s.u)>=25,[100,250,100,100,100]],["victory","Win your first battle",s=>s.wins>0,[200,200,200,150,100]],["noble","Train a noble",s=>realmState(s).nobles>0,[400,100,200,200,150]],["conquest","Capture a second settlement",s=>realmState(s).towns.filter(t=>t.owner===playerOwner(s)).length>=2,[600,500,500,500,300]],["capital","Build a royal capital",s=>rank(s)===3,[1000,1000,1000,1000,1000]],["empire","Control 20 settlements",s=>realmState(s).towns.filter(t=>t.owner===playerOwner(s)).length>=20,[2000,2000,2000,2000,2000]]];
function extras(s){return s.extra||=( {tech:{},research:null,hero:{xp:0,role:"marshal",points:0,equipment:0},claimed:{},expeditions:[],incoming:[],templates:{},presets:{},auto:{research:false,collect:false,expedition:false,govern:false,quests:false,defend:false},settings:{food:true,protection:true},lastRound:0,tradeOrders:[]})}
function tech(s,id){return extras(s).tech[id]||0}
function heroBonus(s,role){let h=extras(s).hero;return h.role===role?Math.min(.4,Math.floor(h.xp/100)*.03+h.equipment*.02):0}
function techOrder(s,id){let x=extras(s),t=TECHS.find(t=>t[0]===id),l=tech(s,id);if(!t||l>=5)return "Unknown or maximum technology.";if(x.research)return "Research already underway.";if(s.b[t[3]]<t[4])return "Requires "+buildingName(t[3])+" level "+t[4]+".";let c=t[5].map(v=>v*(l+1));if(!pay(s,c))return "Insufficient resources.";x.research={id,at:s.time+120*(l+1)};return ""}
function questClaim(s,id){let x=extras(s),q=QUESTS.find(q=>q[0]===id);if(!q||x.claimed[id]||!q[2](s))return "Quest not ready.";if(q[3].some((v,i)=>s.r[i]+v>storage(s)))return "Upgrade storage or use resources before claiming.";q[3].forEach((v,i)=>s.r[i]+=v);x.claimed[id]=true;realmReport(s,"Quest completed: "+q[1]+".");return ""}
function expedition(s,pct=25){let x=extras(s),army=realmArmy(s,pct);if(!Number.isInteger(pct)||pct<1||pct>100||crew(army)<2)return "Send at least two population.";if(x.expeditions.length>=3)return "Expedition limit reached.";for(const k in army)s.u[k]-=army[k];x.expeditions.push({army,at:s.time+180});return ""}
function holdingUpgrade(s,id){let t=realmState(s).towns[id];if(!t||id===homeId(s)||t.owner!==playerOwner(s))return "Select an owned outpost.";if(t.province)return provinceOrder(s,id,"build","keep");if(t.level>=12)return "Maximum level.";let c=[60,40,75,60,30].map(v=>v*t.level);if(c.some((v,i)=>t.r[i]<v))return "Outpost needs more resources.";c.forEach((v,i)=>t.r[i]-=v);t.level++;return ""}
function holdingSpecialize(s,id,role){let t=realmState(s).towns[id];if(!t||id===homeId(s)||t.owner!==playerOwner(s)||!["balanced","industry","farm","fortress","trade"].includes(role))return "Invalid holding or role.";if(t.province)return provinceOrder(s,id,"role",role);t.role=role;return ""}
function holdingGarrison(s,id,n){let t=realmState(s).towns[id];if(!t||id===homeId(s)||t.owner!==playerOwner(s)||!Number.isInteger(n)||n<1||n>50)return "Invalid garrison order.";if(t.province)return provinceOrder(s,id,"train","spear",n);let c=[16,8,4,0,0].map(v=>v*n);if(t.troops+n>t.level*20||c.some((v,i)=>t.r[i]<v))return "Outpost capacity or resources insufficient.";c.forEach((v,i)=>t.r[i]-=v);t.troops+=n;return ""}
function worldTransfer(s,id,amount=100){let t=realmState(s).towns[id];if(!t||id===homeId(s)||t.owner!==playerOwner(s))return "Select owned holding.";let take=t.r.map((v,i)=>Math.min(v,Math.max(0,storage(s)-s.r[i]),amount));if(!take.some(Boolean))return "Nothing to collect.";take.forEach((v,i)=>{t.r[i]-=v;s.r[i]+=v});return ""}
function extraOrder(s,a,k,n){
 let x=extras(s),w=realmState(s);
 if(s.activePlay&&(a==="auto"||a==="afkpreset"||["strategy:profile","strategy:toggle"].includes(a)))return "Active-play campaigns use manual orders.";if(a==="found")return foundOrder(s,String(k));if(a==="exploration"){x.settings.fog=!x.settings.fog;return ""}if(a==="afkpreset")return afkPreset(s,k);if(a==="province")return provinceCommand(s,k,n);if(a.startsWith("strategy:"))return strategyOrder(s,a.slice(9),k,n);if(a.startsWith("system:"))return systemOrder(s,a.slice(7),k,n);if(a==="research")return techOrder(s,k);
 if(a==="quest")return questClaim(s,k);
 if(a==="expedition")return expedition(s,Number(n)||25);
 if(a==="holdingUpgrade")return holdingUpgrade(s,Number(k));
 if(a==="holdingRecruit")return holdingGarrison(s,Number(k),5);
 if(a==="holdingRole"){let [id,role]=String(k).split(":");return holdingSpecialize(s,Number(id),role)}
 if(a==="collect"){let changed=false;for(const t of w.towns)if(t.owner===playerOwner(s)&&t.id!==homeId(s)&&!worldTransfer(s,t.id))changed=true;return changed?"":"No resources available."}
 if(a==="hero"){if(!["marshal","warden","governor","scout"].includes(k))return "Unknown role.";x.hero.role=k;return ""}
 if(a==="equipment"){if(x.hero.equipment>=5+(s.b.heroes||0))return "Maximum equipment.";if(!pay(s,[250,0,100,0,150]))return "Need 250 gold, 100 timber, 150 iron.";x.hero.equipment++;return ""}
 if(a==="auto"){if(!Object.hasOwn(x.auto,k))return "Unknown standing order.";x.auto[k]=!x.auto[k];return ""}
 if(a==="setting"){if(!Object.hasOwn(x.settings,k))return "Unknown setting.";x.settings[k]=!x.settings[k];return ""}
 return "Unknown order."
}
function extraStep(s,dt){
 let x=extras(s),w=realmState(s);
 if(x.research&&s.time>=x.research.at){let id=x.research.id;x.tech[id]=tech(s,id)+1;x.research=null;realmReport(s,"Research completed: "+TECHS.find(t=>t[0]===id)[1]+".")}
 for(let ex of [...x.expeditions])if(s.time>=ex.at){for(const k in ex.army)s.u[k]+=ex.army[k];let gain=crew(ex.army)*5;[gain,gain,gain,gain,gain].forEach((v,i)=>s.r[i]=Math.min(storage(s),s.r[i]+v));x.expeditions.splice(x.expeditions.indexOf(ex),1);x.hero.xp+=10;realmReport(s,"Scavengers returned with resources.")}
 for(let m of [...x.incoming])if(s.time>=m.at){let defence=UNITS.reduce((a,u)=>a+s.u[u[0]]*u[3],0)*(1+s.b.wall*.1+heroBonus(s,"warden")+(s.b.fort||0)*.08+(systems(s).order==="defence"?.12:0)),win=defence>=m.power;if(!win){for(let i=0;i<5;i++)s.r[i]=Math.max(0,s.r[i]-Math.max(0,Math.min(100,(s.r[i]-(s.b.vault||0)*25)*.12)));for(const u of UNITS){let n=Math.floor(s.u[u[0]]*Math.max(.05,.15-(s.b.guard||0)*.008));s.u[u[0]]-=n;if(s.b.hospital)w.wounded[u[0]]=(w.wounded[u[0]]||0)+Math.floor(n*.3)}s.losses++}else{s.wins++;x.hero.xp+=20}realmReport(s,(win?"Repelled":"Lost")+" an attack from "+w.towns[m.from].name+".");x.incoming.splice(x.incoming.indexOf(m),1)}
 let round=Math.floor(s.time/60);if(round<=x.lastRound)return;x.lastRound=round;
 if(round%(strategy(s).difficulty==="hard"?15:strategy(s).difficulty==="easy"?60:30)===0&&s.b.keep>=3&&(!x.settings.protection||s.time>=14400)&&!(s.afk&&x.settings.offlineSafe)&&x.incoming.length===0){let near=w.towns.filter(t=>t.owner>0&&t.owner<7&&!peaceful(s,t.owner)&&t.troops>=10).sort((a,b)=>realmDistance(homeTown(s),a)-realmDistance(homeTown(s),b))[0];if(near){let soldiers=Math.max(1,Math.floor(near.troops*.25));near.troops-=soldiers;x.incoming.push({from:near.id,power:soldiers*4,at:s.time+120+(s.b.watch||0)*30});realmReport(s,"Incoming attack from "+near.name+"! Prepare defences.")}}
 if(s.activePlay)return;
 if(x.auto.research&&!x.research){let t=TECHS.find(t=>tech(s,t[0])<5&&s.b[t[3]]>=t[4]&&safeSpend(s,t[5].map(v=>v*(tech(s,t[0])+1))));if(t)techOrder(s,t[0])}
 if(x.auto.collect){if(governor(s).profile!=="manual")governorCollect(s);else for(const t of w.towns)if(t.owner===playerOwner(s)&&t.id!==homeId(s))worldTransfer(s,t.id)}
 if(x.auto.govern)for(const t of w.towns)if(t.owner===playerOwner(s)&&t.id!==homeId(s)){provinceGovern(s,t)}
 if(x.auto.quests)for(const q of QUESTS)questClaim(s,q[0]);
 if(x.auto.expedition&&(!strategy(s).auto.suspend||!x.incoming.length)&&x.expeditions.length<1&&crew(s.u)-crew(realmArmy(s,25))>=council(s).garrison)expedition(s,25);
 if(x.auto.defend&&x.incoming.length){let u=unitDef("spear");if(!trainLock(s,u,5)&&safeSpend(s,u[4].map(v=>v*5)))order(s,"train","spear",5)}
}
function expeditionCrew(s){return extras(s).expeditions.reduce((n,e)=>n+crew(e.army),0)}
