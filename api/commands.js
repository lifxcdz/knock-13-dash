import {guard,send,method,database,logAction} from "./_lib/admin.js";
const validId=v=>/^[0-9]{1,20}$/.test(String(v||""));
export default async function handler(req,res){
  if(!method(req,res,["POST"]))return;
  const user=await guard(req,res);if(!user)return;
  const b=req.body||{};let command;
  if(b.type==="announcement"){
    const title=String(b.title||"").trim(),message=String(b.message||"").trim();
    if(!title||!message||title.length>60||message.length>500)return send(res,400,{error:"Judul/pesan tidak valid."});
    command={type:"announcement",title,message};
  }else if(["kick","ban","unban"].includes(b.type)){
    if(!validId(b.userId))return send(res,400,{error:"UserId tidak valid."});
    const reason=String(b.reason||"").trim().slice(0,180);if(!reason)return send(res,400,{error:"Alasan wajib diisi."});
    const duration=Math.max(0,Math.min(Number(b.duration)||0,31536000));
    command={type:b.type,userId:Number(b.userId),reason,duration};
  }else if(b.type==="title"){
    if(!validId(b.userId))return send(res,400,{error:"UserId tidak valid."});
    const action=b.action==="remove"?"remove":"set",title=String(b.title||"").trim().slice(0,30),color=/^#[0-9a-fA-F]{6}$/.test(b.color)?b.color:"#d94b55";
    if(action==="set"&&!title)return send(res,400,{error:"Title wajib diisi."});
    command={type:"title",action,userId:Number(b.userId),title,color};
  }else return send(res,400,{error:"Jenis perintah tidak dikenal."});
  try{const ref=database().ref("knock13/commands").push();await ref.set({ ...command,id:ref.key,status:"pending",createdAt:Date.now(),createdBy:user.email});await logAction(user,`command:${command.type}`,{id:ref.key});send(res,200,{id:ref.key,status:"pending"});}
  catch(e){send(res,500,{error:e.message});}
}