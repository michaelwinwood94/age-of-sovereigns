
import { DurableObject } from "cloudflare:workers";
export class CampaignRoom extends DurableObject {
 constructor(ctx,env){super(ctx,env);this.sql=ctx.storage.sql;this.sql.exec("CREATE TABLE IF NOT EXISTS campaign (id INTEGER PRIMARY KEY, data TEXT NOT NULL)")}
 async run(action,body){
  const row=this.sql.exec("SELECT data FROM campaign WHERE id=1").toArray()[0];let room=row?JSON.parse(row.data):null,token,index;
  if(action==="create"){if(room)return {error:"Room already exists."};token=crypto.randomUUID()+crypto.randomUUID();room=makeRoom(Date.now(),token,body.mode,body.config);index=0}
  else if(!room)return {error:"Room not found."};
  else if(action==="info"){return {mode:room.mode||"coop",players:room.members.length}}else if(action==="join"){if(competitive(room)&&body.mode!=="competitive")return {error:"Competitive campaign requires explicit acceptance."};attachRoom(room);advanceRoom(room,Date.now());token=crypto.randomUUID()+crypto.randomUUID();const err=joinRoom(room,token);if(err)return {error:err};index=room.members.length-1}
  else {index=room.members.findIndex(m=>m.token===body.token);if(index<0)return {error:"Invalid room session."};attachRoom(room);advanceRoom(room,Date.now());if(action==="command"){let err=roomCommand(room,index,body.command||{});if(err){this.sql.exec("INSERT INTO campaign (id,data) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",packRoom(room));return {error:err,...roomView(room,index)}}}else if(action!=="state")return {error:"Unknown request."}}
  room.members[index].seen=Date.now();this.sql.exec("INSERT INTO campaign (id,data) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",packRoom(room));
  return {...roomView(room,index),...(token?{token}:{}),slot:index}
 }
}
async function campaignAPI(request,env){
 const url=new URL(request.url),m=url.pathname.match(/^\/api\/room\/([a-f0-9]{24,32})\/(create|join|state|command|info)$/);
 const respond=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 if(!m)return respond({error:"Invalid room URL."},404);
 if(request.method!=="POST")return respond({error:"POST required."},405);
 if(request.headers.get("Origin")&&request.headers.get("Origin")!==url.origin)return respond({error:"Origin rejected."},403);
 try{const raw=await request.text();if(raw.length>4096)return respond({error:"Request too large."},413);const body=JSON.parse(raw||"{}");if(!body||typeof body!=="object")return respond({error:"Invalid request."},400);const result=await env.CAMPAIGNS.getByName(m[1]).run(m[2],body);return respond(result,result.error?400:200)}catch(e){return respond({error:"Campaign service unavailable."},503)}
}
