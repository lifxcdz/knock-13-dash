import {guard,send,method,database} from "./_lib/admin.js";
export default async function handler(req,res){
  if(!method(req,res,["GET"]))return;
  const user=await guard(req,res);if(!user)return;
  try{const s=await database().ref("webAdminLogs").limitToLast(100).get();const logs=Object.values(s.val()||{}).reverse();send(res,200,{logs});}
  catch(e){send(res,500,{error:e.message});}
}