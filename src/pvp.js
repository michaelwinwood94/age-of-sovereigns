
/* Competitive campaigns are opt-in at creation. Capitals cannot be permanently captured. */
function competitive(room){return room.mode==="competitive"}
function pvpOrders(room){return room.pvp||={marches:[],next:1,score:{}}}
function pvpOrder(room,index,target,pct){
 if(!competitive(room))return "This campaign is cooperative.";
 let s=room.members[index].state,other=room.members[target];if(!other||target===index||!Number.isInteger(pct)||pct<1||pct>100)return "Invalid opponent or army size.";
 if(s.b.keep<3||other.state.b.keep<3)return "Both capitals must reach Keep level 3.";
 if(other.state.time-(other.state.joinTime||0)<3600||s.time-(s.joinTime||0)<3600)return "New-player protection is active.";
 if(extras(other.state).settings.offlineSafe&&(!other.seen||Date.now()-other.seen>120000))return "Opponent is protected while away.";
 let x=pvpOrders(room);if(x.marches.some(m=>m.from===index&&m.kind==="attack"))return "An attack is already marching.";
 let army=realmArmy(s,pct);if(!crew(army))return "No troops available.";
 for(let k in army)s.u[k]-=army[k];let id=x.next++,at=s.time+Math.max(300,marchTime(s,homeTown(s),homeTown(other.state),army));x.marches.push({id,from:index,to:target,army,kind:"attack",at,loot:[]});s.pvpAway=(s.pvpAway||0)+crew(army);realmReport(other.state,"Rival player "+(index+1)+" is marching on your capital.");return ""
}
function pvpStep(room,now){
 if(!competitive(room))return;let x=pvpOrders(room);
 for(let m of [...x.marches]){let s=room.members[m.from].state,t=room.members[m.to].state;if(s.time<m.at)continue;
 if(m.kind==="return"){for(let k in m.army)s.u[k]+=m.army[k];m.loot.forEach((v,i)=>s.r[i]=Math.min(storage(s),s.r[i]+v));s.pvpAway=Math.max(0,(s.pvpAway||0)-crew(m.army));x.marches.splice(x.marches.indexOf(m),1);continue}
 let before=crew(m.army),protectedAway=extras(t).settings.offlineSafe&&(!room.members[m.to].seen||now-room.members[m.to].seen>120000);
 if(!protectedAway){
 let power=militaryAttack(s,m.army),def=typedDefence(t.u,m.army)*(1+t.b.wall*.1+heroBonus(t,"warden")+(t.b.fort||0)*.08),result=battleForecast(power,def),loss=result.loss,dead=0,wounded=0;
 for(let u of UNITS){let n=m.army[u[0]]||0,k=Math.round(n*loss),h=s.b.hospital?Math.floor(k*.35):0;m.army[u[0]]=n-k;realmState(s).wounded[u[0]]=(realmState(s).wounded[u[0]]||0)+h;dead+=k-h;wounded+=h;let d=Math.round(t.u[u[0]]*(result.win?.25:.05));t.u[u[0]]-=d;if(t.b.hospital)realmState(t).wounded[u[0]]=(realmState(t).wounded[u[0]]||0)+Math.floor(d*.35)}
 if(result.win){s.wins++;t.losses++;x.score[m.from]=(x.score[m.from]||0)+1;m.loot=t.r.map(v=>Math.max(0,Math.floor(Math.min(v*.1,troopCarry(m.army)/5,v-(t.b.vault||0)*25))));m.loot.forEach((v,i)=>t.r[i]-=v)}else{s.losses++;t.wins++;x.score[m.to]=(x.score[m.to]||0)+1}
 battleRecord(s,homeTown(t),power,def,result.win,dead,wounded,m.loot,100);realmReport(s,(result.win?"Victory":"Defeat")+" against player "+(m.to+1)+".");realmReport(t,result.win?"Your capital was raided.":"You repelled a rival army.");
 }else realmReport(s,"Raid cancelled: opponent has offline protection.");
 s.pvpAway=Math.max(0,(s.pvpAway||0)-before+crew(m.army));m.kind="return";m.at=s.time+marchTime(s,homeTown(s),homeTown(t),m.army);
 }
}
function pvpView(room,index){let x=pvpOrders(room);return {score:x.score,marches:x.marches.filter(m=>m.from===index||m.to===index).map(m=>({id:m.id,from:m.from,to:m.to,kind:m.kind,at:m.at}))}}
