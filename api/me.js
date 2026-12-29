import {guard,send,method} from "./_lib/admin.js";
export default async function handler(req,res){
  if(!method(req,res,["GET"]))return;
  const user=await guard(req,res);if(!user)return;
  send(res,200,{email:user.email,role:user.role});
}