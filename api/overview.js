import {guard,send,method,database} from "./_lib/admin.js";
export default async function handler(req,res){
  if(!method(req,res,["GET"]))return;
  const user=await guard(req,res);if(!user)return;
  try{
    const d=database();
    const [players,commands,admins]=await Promise.all([d.ref("knock13/players").get(),d.ref("knock13/commands").get(),d.ref("webAdmins").get()]);
    const pending=Object.values(commands.val()||{}).filter(x=>x.status==="pending").length;
    send(res,200,{players:Object.keys(players.val()||{}).length,pendingCommands:pending,admins:Object.keys(admins.val()||{}).length+1});
  }catch(e){send(res,500,{error:e.message});}
}