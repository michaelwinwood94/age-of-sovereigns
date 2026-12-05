
/* Provincial settlements have independent building levels, stockpiles, queues and armies. */
function province(s,t){
 if(!t||t.owner!==playerOwner(s)||t.id===homeId(s))return null;
 if(!t.province||t.province.owner!==t.owner){let b=Object.fromEntries(DEFS.map(d=>[d[0],["stables","siege","academy","hospital"].includes(d[0])||EXTRA_BUILDINGS.some(x=>x[0]===d[0])?0:1]));b.keep=Math.max(1,t.level);b.wall=Math.max(0,t.wall);b.house=Math.max(1,Math.ceil((t.troops||0)/25));b.store=Math.max(1,Math.floor(t.level/2));let u=Object.fromEntries(UNITS.map(x=>[x[0],0]));u.spear=t.troops||0;t.province={b,u,q:[],role:t.role||"balanced",owner:t.owner}}
 return t.province
}
function provinceCap(t){return t.province?storage(t.province):500+t.level*250}
function provincePop(p){return crew(p.u)+p.q.filter(q=>q.type==="train").reduce((n,q)=>n+q.n*unitDef(q.id)[9],0)}
function provinceSync(t){let p=t.province;if(p){t.level=p.b.keep;t.wall=p.b.wall;t.troops=crew(p.u);t.role=p.role}}
function provinceOrder(s,id,kind,key,n=1){
 let t=realmState(s).towns[id],p=province(s,t);if(!p)return "Select one of your provincial settlements.";
 let f={pace:s.pace,b:p.b,u:p.u,q:p.q,r:t.r,march:[],world:{missions:[],wounded:{}},extra:{expeditions:[]}};
 if(kind==="build"){let d=DEFS.find(d=>d[0]===key);if(!d)return "Unknown building.";let err=buildLock(f,key);if(err)return err;if(p.q.filter(q=>q.type==="build").length>=5||p.q.some(q=>q.type==="build"&&q.id===key))return "Construction queue full or already ordered.";if(!pay(f,cost(d,p.b[key])))return "Insufficient provincial resources.";let dur=buildDuration(d,p.b[key],s);p.q.push({type:"build",id:key,left:dur,n:1});return ""}
 if(kind==="train"){let u=unitDef(key);if(!u||!Number.isInteger(n)||n<1||n>100)return "Invalid recruit order.";let err=canTrain(f,key);if(err)return err;if(provincePop(p)+n*u[9]>capacity(f)||p.q.filter(q=>q.type==="train"&&branch(q.id)===u[6]).length>=4)return "Housing or recruitment queue full.";if(!pay(f,u[4].map(v=>v*n)))return "Insufficient provincial resources.";p.q.push({type:"train",id:key,n,left:recruitDuration(f,u,n)});return ""}
 if(kind==="governor"){if(!["on","off"].includes(key))return "Invalid governor setting.";p.governor=key;return ""}if(kind==="role"){if(!["balanced","industry","farm","fortress","trade"].includes(key))return "Invalid role.";p.role=key;provinceSync(t);return ""}
 if(kind==="move"){let u=unitDef(key);if(!u||!Number.isInteger(n)||n<1||n>100||p.u[key]<n)return "Insufficient troops.";let z=strategy(s);z.troopTransfers??=[];if(z.troopTransfers.length>=12)return "Transfer limit reached.";if(usedCrew(s)+n*u[9]>capacity(s))return "Capital housing is full.";p.u[key]-=n;z.troopTransfers.push({from:id,unit:key,n,at:s.time+Math.ceil(realmDistance(homeTown(s),t)*20)});provinceSync(t);return ""}
 return "Unknown provincial order."
}
function provinceStep(s,dt){
 let w=realmState(s),z=strategy(s);
 for(let t of w.towns){if(t.id===homeId(s)||t.owner!==playerOwner(s))continue;let p=province(s,t);let b=p.b,m=pace(s).production*(1+tech(s,"governance")*.1)*(0.5+t.loyalty*.005),r=[5+14*b.market+8*b.mint,17*b.farm-(extras(s).settings.food?crew(p.u)*.12:0),10*b.wood,7*b.stone,5*b.iron];t.r=t.r.map((v,i)=>Math.max(0,Math.min(provinceCap(t),v+r[i]*m*dt/60*(i===t.bonus?1.25:1)*(p.role==="industry"&&i>=2||p.role==="farm"&&i===1||p.role==="trade"&&i===0?1.5:1))));
 for(let type of ["build","barracks","stables","siege"]){let q=p.q.find(q=>type==="build"?q.type==="build":q.type==="train"&&branch(q.id)===type);if(q){q.left-=dt;if(q.left<=0){if(q.type==="build")p.b[q.id]++;else p.u[q.id]+=q.n;p.q.splice(p.q.indexOf(q),1);provinceSync(t);realmReport(s,t.name+": "+(q.type==="build"?buildingName(q.id)+" upgraded":q.n+" "+unitDef(q.id)[1]+" ready")+".")}}}
 }
 for(let m of [...(z.troopTransfers||[])])if(m.at<=s.time){s.u[m.unit]+=m.n;z.troopTransfers.splice(z.troopTransfers.indexOf(m),1);realmReport(s,"Provincial troops arrived at the capital.")}
}
function transferCrew(s){return (strategy(s).troopTransfers||[]).reduce((n,m)=>n+m.n*unitDef(m.unit)[9],0)}
function provinceGovern(s,t){let p=province(s,t);if(!p||p.governor==="off")return;if(!p.q.some(q=>q.type==="build")){let ids=["store","house","farm","wood","stone","iron","market","keep","wall","barracks"];let role=p.role;const priority=role==="fortress"?["wall","house","barracks"]:role==="industry"?["wood","stone","iron"]:role==="farm"?["farm","store"]:role==="trade"?["market","store"]:[];ids.sort((a,b)=>(p.b[a]-(priority.includes(a)?2:0))-(p.b[b]-(priority.includes(b)?2:0)));for(let id of ids){let d=DEFS.find(d=>d[0]===id);if(t.r.every((v,i)=>v-cost(d,p.b[id])[i]>=Math.min(50,v))&&!provinceOrder(s,t.id,"build",id))break}}
 if(p.u.spear<p.b.keep*(p.role==="fortress"?8:5)&&!p.q.some(q=>q.type==="train")&&t.r.every((v,i)=>v-unitDef("spear")[4][i]>=Math.min(50,v)))provinceOrder(s,t.id,"train","spear",1)
}
function provinceCommand(s,k,n){let [id,kind,key]=String(k).split(":");return provinceOrder(s,Number(id),kind,key,Number(n))}
function unitClass(u){return u[6]==="stables"?1:["archer","crossbow","ballista"].includes(u[0])?2:0}
function unitDefence(u){let d=u[3];return u[0]==="spear"||u[0]==="pike"?[d*.7,d*1.7,d*.65]:u[0]==="sword"||u[0]==="men"?[d*1.35,d*.7,d*1.1]:unitClass(u)===2?[d*1.1,d*.55,d*1.5]:[d,d,d]}
function typedDefence(defenders,attackers){let mix=[0,0,0];for(let u of UNITS)mix[unitClass(u)]+=(attackers[u[0]]||0)*u[2];let total=mix.reduce((a,b)=>a+b,0)||1;return UNITS.reduce((n,u)=>n+(defenders[u[0]]||0)*unitDefence(u).reduce((a,v,i)=>a+v*mix[i]/total,0),0)}
function enemyArmy(t){if(t.province)return t.province.u;let n=t.troops||0,arch=Math.floor(n*(t.owner===4?.35:.2)),cav=Math.floor(n*(t.owner===1?.15:.05)/2);return {spear:Math.max(0,n-arch-cav*2),archer:arch,light:cav}}
function troopCarry(army){return UNITS.reduce((n,u)=>n+(army[u[0]]||0)*(u[6]==="siege"?0:u[6]==="stables"?24:8),0)}
function marchTime(s,from,to,army){let mounted=UNITS.some(u=>u[6]==="stables"&&army[u[0]]),foot=UNITS.some(u=>u[6]!=="stables"&&army[u[0]]),siege=siegePower(army)>0;return Math.ceil(realmDistance(from,to)*20*terrainTravel(s,from,to).factor*(siege?1.5:mounted&&!foot?.6:1)/(1+tech(s,"logistics")*.1+(s.allianceTech?.logistics||0)*.04))}
function provincialDamage(t,loss){if(!t.province){t.troops=Math.max(0,t.troops-Math.round(t.troops*loss));return}for(let u of UNITS)t.province.u[u[0]]=Math.max(0,t.province.u[u[0]]-Math.round(t.province.u[u[0]]*loss));provinceSync(t)}
