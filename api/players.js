import {guard,send,method,database} from "./_lib/admin.js";
export default async function handler(req,res){
  if(!method(req,res,["GET"]))return;
  const user=await guard(req,res);if(!user)return;
  try{const snap=await database().ref("knock13/players").limitToLast(200).get();const value=snap.val()||{};send(res,200,{players:Object.entries(value).map(([userId,p])=>({userId,...p})).sort((a,b)=>(b.lastSeen||0)-(a.lastSeen||0))});}
  catch(e){send(res,500,{error:e.message});}
}