
/* Shared campaign core: one persistent room, three independently controlled capitals. */
function makeRoom(now,token){
 const state=fresh();state.slot=0;state.homeId=0;state.sharedWorld=true;state.speed=10;const w=realmState(state);w.towns[0].capital=true;
 return {version:1,speed:10,last:now,towns:w.towns,members:[{token,state,seen:now}]}
}
function joinRoom(room,token){
 if(room.members.length>=3)return "Room full.";
 let slot=room.members.length,s=fresh(),home=room.towns.filter(t=>t.owner===0&&!t.capital).sort((a,b)=>{let d=t=>Math.min(...room.members.map(m=>realmDistance(room.towns[m.state.homeId],t)));return Math.abs(d(a)-5)-Math.abs(d(b)-5)||a.id-b.id})[0];if(!home)return "No starting capital.";
 home.owner=7+slot;home.capital=true;home.loyalty=100;home.level=1;home.wall=1;home.troops=0;
 s.slot=slot;s.homeId=home.id;s.sharedWorld=true;s.time=room.members[0].state.time;s.speed=room.speed;s.world=newRealm();s.world.towns=room.towns;s.world.round=Math.floor(s.time/60);extras(s).lastRound=Math.floor(s.time/60);room.members.push({token,state:s,seen:Date.now()});return ""
}
function attachRoom(room){for(const m of room.members){m.state.world.towns=room.towns;m.state.speed=room.speed;ensureSystems(m.state)}}
function advanceRoom(room,now){attachRoom(room);room.last=Math.max(now-86400000,room.last);let elapsed=Math.max(0,Math.floor((now-room.last)/1000));if(!elapsed)return;let dt=Math.min(86400,elapsed*room.speed);for(const m of room.members){m.state.afk=!m.seen||now-m.seen>120000;advance(m.state,dt);m.state.afk=false;m.state.last=now;const h=homeTown(m.state);h.level=m.state.b.keep;h.wall=m.state.b.wall;h.troops=crew(m.state.u)}room.last=room.speed?Math.min(now,Math.max(now-86400000,room.last)+dt/room.speed*1000):now}
function roomCommand(room,index,cmd){
 const s=room.members[index].state,{a,k,n}=cmd;
 if(a==="speed"){let v=Number(k);if(index!==0)return "Only the host can change speed.";if(![0,1,5,10,25,50].includes(v))return "Invalid speed.";room.speed=v;for(const m of room.members)m.state.speed=v;return ""}
 if(a==="build"||a==="train"||a==="buy"||a==="sell")return order(s,a,k,Number(n));
 if(a==="council"){if(!["build","recruit","trade","raid","heal"].includes(k))return "Invalid standing order.";council(s)[k]=!council(s)[k];return ""}
 if(a==="reserve"||a==="garrison"){let v=Number(k);if(!Number.isInteger(v)||v<0||v>10000)return "Invalid setting.";council(s)[a]=v;return ""}
 if(a==="worldnoble")return realmNoble(s);
 if(a==="worldheal")return realmHeal(s);
 if(a==="worldtruce"){if(!s.b.embassy)return "Construct an embassy first.";let id=Number(k);if(!Number.isInteger(id)||id<1||id>6)return "Invalid faction.";let w=realmState(s);w.diplomacy[id]=w.diplomacy[id]==="truce"?"war":"truce";return ""}
 if(["worldscout","worldraid","worldconquer","worldsupport","worldtransfer"].includes(a)){let id=Number(k);if(!Number.isInteger(id)||id<0||id>=500)return "Invalid settlement.";return realmOrder(s,a.slice(5),id,Number(n))}
 if(typeof a==="string"&&a.startsWith("extra:"))return extraOrder(s,a.slice(6),k,Number(n));
 if(a==="gift"){const target=room.members[Number(k)];let amount=Number(n);if(!target||target===room.members[index]||!Number.isInteger(amount)||amount<1||amount>1000)return "Invalid recipient or amount.";let t=target.state;if(t.r[0]+amount>storage(t)||!pay(s,[amount,0,0,0,0]))return "Not enough gold or recipient storage.";t.r[0]+=amount;realmReport(t,"An ally sent "+amount+" gold.");return ""}
 return "Unsupported command."
}
function roomView(room,index){return {state:room.members[index].state,players:room.members.map((m,i)=>({slot:i,capital:homeTown(m.state).name,level:m.state.b.keep})),host:index===0,speed:room.speed,backlog:Math.max(0,Date.now()-room.last)}}
function packRoom(room){return JSON.stringify({...room,members:room.members.map(m=>({token:m.token,seen:m.seen,state:{...m.state,world:{...m.state.world,towns:[]}}}))})}
