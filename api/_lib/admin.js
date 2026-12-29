import admin from "firebase-admin";
let initialized=false;
function db(){
  if(!initialized){
    const raw=process.env.FIREBASE_SERVICE_ACCOUNT;
    if(!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT belum diatur.");
    const serviceAccount=JSON.parse(raw);
    admin.initializeApp({credential:admin.credential.cert(serviceAccount),databaseURL:process.env.FIREBASE_DATABASE_URL});
    initialized=true;
  }
  return admin.database();
}
export async function authenticate(req){
  const header=req.headers.authorization||"";
  if(!header.startsWith("Bearer ")) throw Object.assign(new Error("Login diperlukan."),{status:401});
  db();
  const decoded=await admin.auth().verifyIdToken(header.slice(7));
  const email=(decoded.email||"").toLowerCase();
  const owner=(process.env.OWNER_EMAIL||"").toLowerCase();
  const role=email===owner?"owner":(await db().ref(`webAdmins/${decoded.uid}`).get()).val()?.role;
  if(!role) throw Object.assign(new Error("Akun belum diberi akses oleh Owner."),{status:403});
  return {uid:decoded.uid,email,role};
}
export function database(){return db();}
export async function logAction(actor,action,details={}){
  await db().ref("webAdminLogs").push({actor:actor.email,action,details,createdAt:Date.now()});
}
export function send(res,status,data){res.status(status).json(data);}
export function method(req,res,allowed){if(!allowed.includes(req.method)){send(res,405,{error:"Method tidak diizinkan."});return false;}return true;}
export async function guard(req,res,roles=["owner","admin"]){
  try{return await authenticate(req);}catch(e){send(res,e.status||401,{error:e.message});return null;}
}