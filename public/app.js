import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "REPLACE_WITH_FIREBASE_WEB_API_KEY",
  authDomain: "REPLACE_WITH_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://REPLACE_WITH_PROJECT_ID-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "REPLACE_WITH_PROJECT_ID",
  appId: "REPLACE_WITH_FIREBASE_WEB_APP_ID"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const $ = id => document.getElementById(id);
let currentRole = "admin";
let idToken = "";

async function api(path, options={}) {
  const response = await fetch(`/api/${path}`, {
    ...options,
    headers: { "Content-Type":"application/json", "Authorization":`Bearer ${idToken}`, ...(options.headers||{}) }
  });
  const data = await response.json().catch(()=>({error:"Respons server tidak valid"}));
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  return data;
}
function message(text){ $("appMessage").textContent=text; setTimeout(()=>{$("appMessage").textContent=""},4500); }
function escapeHTML(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showPage(name){
  document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
  $(`page-${name}`).classList.remove("hidden");
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===name));
  $("pageTitle").textContent=({overview:"Overview",players:"Players",announcements:"Announcements",moderation:"Moderation",titles:"Title management",admins:"Admin access",logs:"Activity logs"})[name];
  if(name==="players") loadPlayers();
  if(name==="admins") loadAdmins();
  if(name==="logs") loadLogs();
}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault(); $("loginMessage").textContent="Memeriksa akun...";
  try{await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);}
  catch(err){$("loginMessage").textContent="Login gagal. Periksa email dan password.";}
});
onAuthStateChanged(auth,async user=>{
  if(!user){$("loginView").classList.remove("hidden");$("appView").classList.add("hidden");return;}
  try{
    idToken=await user.getIdToken(true);
    const result=await api("me");
    currentRole=result.role;
    $("userEmail").textContent=user.email;
    $("userRole").textContent=result.role.toUpperCase();
    $("nav").querySelector('[data-page="admins"]').classList.toggle("hidden",result.role!=="owner");
    $("loginView").classList.add("hidden");$("appView").classList.remove("hidden");
    await loadOverview();
  }catch(err){await signOut(auth);$("loginMessage").textContent=err.message;}
});
$("logoutBtn").addEventListener("click",()=>signOut(auth));
async function loadOverview(){
  try{const d=await api("overview");$("statPlayers").textContent=d.players;$("statCommands").textContent=d.pendingCommands;$("statAdmins").textContent=d.admins;}
  catch(e){message(e.message);}
}
async function loadPlayers(){
  try{const d=await api("players");$("playersBody").innerHTML=d.players.length?d.players.map(p=>`<tr><td>${escapeHTML(p.username||"Unknown")}</td><td>${escapeHTML(p.userId)}</td><td>${p.lastSeen?new Date(p.lastSeen).toLocaleString("id-ID"):"—"}</td></tr>`).join(""):`<tr><td colspan="3">Belum ada data pemain.</td></tr>`;}
  catch(e){message(e.message);}
}
$("refreshPlayers").addEventListener("click",loadPlayers);
$("announcementForm").addEventListener("submit",async e=>{
  e.preventDefault();try{await api("commands",{method:"POST",body:JSON.stringify({type:"announcement",title:$("announcementTitle").value,message:$("announcementText").value})});message("Pengumuman dimasukkan ke antrean.");e.target.reset();}catch(x){message(x.message);}
});
$("moderationForm").addEventListener("submit",async e=>{
  e.preventDefault();try{await api("commands",{method:"POST",body:JSON.stringify({type:$("moderationAction").value,userId:$("moderationUserId").value,reason:$("moderationReason").value,duration:Number($("banDuration").value)})});message("Perintah moderasi dimasukkan ke antrean.");}catch(x){message(x.message);}
});
$("titleForm").addEventListener("submit",async e=>{
  e.preventDefault();try{await api("commands",{method:"POST",body:JSON.stringify({type:"title",action:$("titleAction").value,userId:$("titleUserId").value,title:$("titleName").value,color:$("titleColor").value})});message("Perintah title dimasukkan ke antrean.");}catch(x){message(x.message);}
});
$("adminForm").addEventListener("submit",async e=>{
  e.preventDefault();try{await api("admins",{method:"POST",body:JSON.stringify({email:$("adminEmail").value.trim()})});message("Admin berhasil ditambahkan.");e.target.reset();loadAdmins();}catch(x){message(x.message);}
});
async function loadAdmins(){
  if(currentRole!=="owner")return;
  try{const d=await api("admins");$("adminsList").innerHTML=d.admins.map(a=>`<div class="list-item"><span>${escapeHTML(a.email)} · ${escapeHTML(a.role)}</span>${a.role==="admin"?`<button data-email="${escapeHTML(a.email)}">Hapus akses</button>`:"OWNER"}</div>`).join("")||"Belum ada admin.";
    $("adminsList").querySelectorAll("button").forEach(b=>b.addEventListener("click",async()=>{if(confirm(`Cabut akses ${b.dataset.email}?`)){try{await api("admins",{method:"DELETE",body:JSON.stringify({email:b.dataset.email})});loadAdmins();}catch(e){message(e.message);}}}));
  }catch(e){message(e.message);}
}
async function loadLogs(){
  try{const d=await api("logs");$("logsList").innerHTML=d.logs.map(l=>`<div class="list-item"><span>${escapeHTML(l.action)} — ${escapeHTML(l.actor||"")}</span><span>${l.createdAt?new Date(l.createdAt).toLocaleString("id-ID"):""}</span></div>`).join("")||"Belum ada aktivitas.";
  }catch(e){message(e.message);}
}
$("refreshLogs").addEventListener("click",loadLogs);