import {database} from "../_lib/admin.js";
function authorized(req){return req.headers["x-knock13-secret"]&&req.headers["x-knock13-secret"]===process.env.ROBLOX_API_SECRET;}
export default async function handler(req,res){
  if(req.method!=="GET")return res.status(405).json({error:"Method tidak diizinkan."});
  if(!authorized(req))return res.status(401).json({error:"Unauthorized"});
  try{
    const s=await database().ref("knock13/commands").orderByChild("status").equalTo("pending").limitToFirst(10).get();
    const commands=Object.entries(s.val()||{}).map(([id,c])=>({id,...c}));
    res.status(200).json({commands});
  }catch(e){res.status(500).json({error:e.message});}
}