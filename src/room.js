
/* Shared campaign core: one persistent room, three independently controlled capitals. */
function makeRoom(now,token,mode="coop",config={}){
 const state=setupCampaign(fresh(),config);state.slot=0;state.homeId=0;state.sharedWorld=true;state.joinTime=0;const w=realmState(state);w.towns[0].capital=true;
 return {version:1,mode:mode==="competitive"?"competitive":"coop",speed:state.speed,last:now,towns:w.towns,members:[{token,state,seen:now}]}
}
function joinRoom(room,token){
 if(room.members.length>=3)return "Room full.";
 let slot=room.members.length,s=fresh(),home=room.towns.filter(t=>t.owner===0&&!t.capital&&!t.founding).sort((a,b)=>{let d=t=>Math.min(...room.members.map(m=>realmDistance(room.towns[m.state.homeId],t)));return Math.abs(d(a)-5)-Math.abs(d(b)-5)||a.id-b.id})[0];if(!home)return "No starting capital.";
 home.owner=7+slot;home.capital=true;home.loyalty=100;home.level=1;home.wall=1;home.troops=0;
 s.slot=slot;s.homeId=home.id;s.sharedWorld=true;s.time=room.members[0].state.time;s.joinTime=s.time;s.speed=room.speed;s.world=newRealm(room.members[0].state.world.seed,room.towns.length);s.world.towns=room.towns;strategy(s).difficulty=strategy(room.members[0].state).difficulty;systems(s).victory=systems(room.members[0].state).victory;s.world.round=Math.floor(s.time/60);extras(s).lastRound=Math.floor(s.time/60);room.members.push({token,state:s,seen:Date.now()});return ""
}
function allianceState(room){let a=room.alliance||={gold:0,tech:{economy:0,warfare:0,logistics:0},chat:[]};a.transfers??=[];return a}
function attachRoom(room){const a=allianceState(room),rivals=aiWorld(room.members[0].state.world);for(const m of room.members){m.state.world.towns=room.towns;m.state.world.rivals=rivals;m.state.speed=room.speed;ensureSystems(m.state);m.state.allianceTech=competitive(room)?{}:{...a.tech};m.state.roomMode=room.mode||"coop"}}
function advanceRoom(room,now){attachRoom(room);room.last=Math.max(now-86400000,room.last);let elapsed=Math.max(0,Math.floor((now-room.last)/1000));if(!elapsed)return;let dt=Math.min(1800,elapsed*room.speed),remaining=dt;for(const m of room.members)m.state.afk=!m.seen||now-m.seen>120000;while(remaining>0){let slice=Math.min(60,remaining);remaining-=slice;for(const m of room.members){advance(m.state,slice);const h=homeTown(m.state);h.level=m.state.b.keep;h.wall=m.state.b.wall;h.troops=crew(m.state.u)}pvpStep(room,now);allianceStep(room)}for(const m of room.members){m.state.afk=false;m.state.last=now}room.last=room.speed?Math.min(now,room.last+dt/room.speed*1000):now}
function roomCommand(room,index,cmd){
 const s=room.members[index].state,{a,k,n}=cmd;
 if(a==="reinforce")return allianceReinforce(room,index,Number(k),Number(n));if(a==="joint")return allianceJoint(room,index,Number(k),Number(n));if(a==="pvp")return pvpOrder(room,index,Number(k),Number(n));if(a==="chat"){let msg=String(k||"").trim();if(!msg||msg.length>200)return "Message must contain 1–200 characters.";let al=allianceState(room);al.chat.push({slot:index,text:msg,at:Date.now()});al.chat=al.chat.slice(-50);return ""}
 if(a==="donate"){if(competitive(room))return "Alliance treasury is unavailable in competitive mode.";let v=Number(n);if(!Number.isInteger(v)||v<1||v>1000||!pay(s,[v,0,0,0,0]))return "Invalid donation or insufficient gold.";allianceState(room).gold+=v;return ""}
 if(a==="allianceResearch"){if(competitive(room))return "Alliance research is unavailable in competitive mode.";let al=allianceState(room);if(!Object.hasOwn(al.tech,k))return "Unknown alliance technology.";let level=al.tech[k],cost=500*(level+1);if(level>=5||al.gold<cost)return "Maximum level or insufficient treasury funds.";al.gold-=cost;al.tech[k]++;attachRoom(room);return ""}
 if(a==="speed"){let v=Number(k);if(index!==0)return "Only the host can change speed.";if(![0,1,5,10,25,50].includes(v))return "Invalid speed.";room.speed=v;for(const m of room.members)m.state.speed=v;return ""}
 if(a==="build"||a==="train"||a==="buy"||a==="sell")return order(s,a,k,Number(n));
 if(a==="council"){if(!["build","recruit","trade","raid","heal"].includes(k))return "Invalid standing order.";council(s)[k]=!council(s)[k];return ""}
 if(a==="reserve"||a==="garrison"){let v=Number(k);if(!Number.isInteger(v)||v<0||v>10000)return "Invalid setting.";council(s)[a]=v;return ""}
 if(a==="worldnoble")return realmNoble(s);
 if(a==="worldheal")return realmHeal(s);
 if(a==="worldtruce"){let id=Number(k);return diplomacyOrder(s,id,peaceful(s,id)?"war":"truce")}
 if(["worldscout","worldraid","worldconquer","worldsupport","worldtransfer"].includes(a)){let id=Number(k);if(!Number.isInteger(id)||id<0||id>=room.towns.length)return "Invalid settlement.";return realmOrder(s,a.slice(5),id,Number(n))}
 if(typeof a==="string"&&a.startsWith("extra:"))return extraOrder(s,a.slice(6),k,Number(n));
 if(a==="gift"){if(competitive(room))return "Resource gifts are disabled in competitive mode.";const target=room.members[Number(k)];let amount=Number(n);if(!target||target===room.members[index]||!Number.isInteger(amount)||amount<1||amount>1000)return "Invalid recipient or amount.";let t=target.state;if(t.r[0]+amount>storage(t)||!pay(s,[amount,0,0,0,0]))return "Not enough gold or recipient storage.";t.r[0]+=amount;realmReport(t,"An ally sent "+amount+" gold.");return ""}
 return "Unsupported command."
}
function roomView(room,index){attachRoom(room);return {state:room.members[index].state,players:room.members.map((m,i)=>({slot:i,capital:homeTown(m.state).name,level:m.state.b.keep})),host:index===0,mode:room.mode||"coop",pvp:pvpView(room,index),alliance:{...allianceState(room),transfers:allianceState(room).transfers.map(v=>({from:v.from,to:v.to,at:v.at,pop:crew(v.army)})),holdings:room.towns.filter(t=>t.owner>=7).length,victory:!competitive(room)&&room.towns.filter(t=>t.owner>=7).length>=50},speed:room.speed,backlog:Math.max(0,Date.now()-room.last)}}
function packRoom(room){return JSON.stringify({...room,members:room.members.map(m=>({token:m.token,seen:m.seen,state:{...m.state,world:{...m.state.world,towns:[]}}}))})}

function allianceReinforce(room,index,target,pct){
 if(competitive(room))return "Reinforcements are only available in cooperative campaigns.";
 let from=room.members[index],to=room.members[target];if(!to||target===index||!Number.isInteger(pct)||pct<1||pct>100)return "Invalid reinforcement.";
 let s=from.state,t=to.state,army=realmArmy(s,pct),n=crew(army),a=allianceState(room);
 if(!n)return "No troops available.";if(a.transfers.length>=12)return "Alliance transport limit reached.";
 let reserved=0;
 if(usedCrew(t)+n+reserved>capacity(t))return "Recipient needs more housing.";
 for(let k in army)s.u[k]-=army[k];a.transfers.push({from:index,to:target,army,at:s.time+marchTime(s,homeTown(s),homeTown(t),army)});
 t.allianceReserved=(t.allianceReserved||0)+n;realmReport(s,"Reinforcements sent to player "+(target+1)+".");return ""
}
function allianceStep(room){
 if(competitive(room))return;let a=allianceState(room);
 for(let m of [...a.transfers]){let t=room.members[m.to].state;if(t.time<m.at)continue;for(let k in m.army)t.u[k]+=m.army[k];t.allianceReserved=Math.max(0,(t.allianceReserved||0)-crew(m.army));a.transfers.splice(a.transfers.indexOf(m),1);realmReport(t,"Allied reinforcements arrived.")}
}
function allianceJoint(room,index,id,pct){
 if(competitive(room))return "Joint attack planning is only available in cooperative campaigns.";
 let s=room.members[index].state,w=realmState(s),target=w.towns[id];if(!target||target.owner>=7)return "Choose a neutral or rival AI settlement.";
 let existing=room.members.flatMap(m=>realmState(m.state).missions.filter(v=>v.kind==="raid"&&v.target===id).map(v=>({state:m.state,mission:v}))).sort((a,b)=>b.mission.left-a.mission.left)[0];
 let error=realmOrder(s,"raid",id,pct);if(error)return error;
 let m=w.missions.at(-1);if(existing){let common=Math.max(m.left,existing.mission.left);for(let member of room.members)for(let q of realmState(member.state).missions)if(q.kind==="raid"&&q.target===id){q.left=common;q.total=Math.max(common,q.total||0)}}
 realmReport(s,"Coordinated raid planned for "+target.name+".");return ""
}
