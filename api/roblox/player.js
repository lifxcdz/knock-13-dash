import {database} from "../_lib/admin.js";
function authorized(req){return req.headers["x-knock13-secret"]&&req.headers["x-knock13-secret"]===process.env.ROBLOX_API_SECRET;}
export default async function handler(req,res){
  if(req.method!=="POST")return res.status(405).json({error:"Method tidak diizinkan."});
  if(!authorized(req))return res.status(401).json({error:"Unauthorized"});
  const {userId,username,jobId}=req.body||{};
  if(!/^[0-9]{1,20}$/.test(String(userId))||typeof username!=="string")return res.status(400).json({error:"Player tidak valid."});
  try{await database().ref(`knock13/players/${userId}`).update({username:username.slice(0,30),lastSeen:Date.now(),jobId:String(jobId||"").slice(0,80)});res.status(200).json({ok:true});}
  catch(e){res.status(500).json({error:e.message});}
}