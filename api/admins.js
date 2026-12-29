import admin from "firebase-admin";
import {guard,send,method,database,logAction} from "./_lib/admin.js";
export default async function handler(req,res){
  if(!method(req,res,["GET","POST","DELETE"]))return;
  const user=await guard(req,res,["owner"]);if(!user)return;
  try{
    const db=database();
    if(req.method==="GET"){
      const s=await db.ref("webAdmins").get();const rows=Object.entries(s.val()||{}).map(([uid,a])=>({uid,...a}));
      return send(res,200,{admins:rows});
    }
    const email=String(req.body?.email||"").trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return send(res,400,{error:"Email tidak valid."});
    const record=await admin.auth().getUserByEmail(email);
    if(record.email.toLowerCase()===(process.env.OWNER_EMAIL||"").toLowerCase())return send(res,400,{error:"Email Owner tidak dapat ditambahkan sebagai admin."});
    if(req.method==="POST"){
      await db.ref(`webAdmins/${record.uid}`).set({email,role:"admin",createdAt:Date.now(),createdBy:user.email});
      await logAction(user,"admin:add",{email});return send(res,200,{ok:true});
    }
    await db.ref(`webAdmins/${record.uid}`).remove();await logAction(user,"admin:remove",{email});return send(res,200,{ok:true});
  }catch(e){send(res,e.code==="auth/user-not-found"?404:500,{error:e.code==="auth/user-not-found"?"Buat akun tersebut di Firebase Authentication terlebih dahulu.":e.message});}
}