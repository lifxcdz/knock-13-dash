import {database} from "../_lib/admin.js";
function authorized(req){return req.headers["x-knock13-secret"]&&req.headers["x-knock13-secret"]===process.env.ROBLOX_API_SECRET;}
export default async function handler(req,res){
  if(req.method!=="POST")return res.status(405).json({error:"Method tidak diizinkan."});
  if(!authorized(req))return res.status(401).json({error:"Unauthorized"});
  const {id,status,detail}=req.body||{};
  if(typeof id!=="string"||!["done","failed"].includes(status))return res.status(400).json({error:"Payload tidak valid."});
  try{await database().ref(`knock13/commands/${id}`).update({status,detail:String(detail||"").slice(0,300),processedAt:Date.now()});res.status(200).json({ok:true});}
  catch(e){res.status(500).json({error:e.message});}
}