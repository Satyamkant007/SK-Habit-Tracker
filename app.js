
// Configure Firebase in firebase-config.js before enabling cloud sync.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const starter = [
  ["BPSC Study","Study","Focused study session"],["Revise Previous Topics","Study","Active recall / revision"],
  ["Practice MCQs","Study","Daily question practice"],["Mains Answer Writing","Study","Write or evaluate an answer"],
  ["Strength Workout","Fitness","Gym or home strength session"],["Run / Cardio","Fitness","Run or planned cardio session"],
  ["8,000+ Steps","Fitness","Daily movement target"],["Follow Nutrition Plan","Health","Stay broadly on your planned diet"],
  ["Fruit / Vegetables","Health","Include fruit or vegetables"],["Drink Enough Water","Health","Stay hydrated through the day"],
  ["Sleep 7+ Hours","Health","Aim for adequate sleep"],["Plan Tomorrow","Personal","Set priorities for the next day"]
];
const KEY="sk_habit_tracker_v2";
const $=id=>document.getElementById(id);
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const fresh=()=>({habits:starter.map((x,i)=>({id:i+1,name:x[0],category:x[1],note:x[2]})),logs:{},nextId:starter.length+1});
let state;
try { state=JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { state=fresh(); }
let user=null, cloudReady=!!firebaseConfig.apiKey, saveTimer=null, syncing=false;
let auth,db;
if(cloudReady) {
  const app=initializeApp(firebaseConfig); auth=getAuth(app); db=getFirestore(app);
}
function persistLocal(){localStorage.setItem(KEY,JSON.stringify(state));}
function status(msg,kind=""){ $("syncStatus").textContent=msg; $("syncStatus").className="sync "+kind; }
function dayPct(day){const n=state.habits.length;return n?Math.round(state.habits.filter(h=>(state.logs[day]||{})[h.id]).length/n*100):0;}
function doneCount(day){return state.habits.filter(h=>(state.logs[day]||{})[h.id]).length;}
function streak(){let d=new Date(),n=0;while(true){const k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;if(state.habits.length && dayPct(k)===100){n++;d.setDate(d.getDate()-1)}else break;}return n;}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
 const day=$("date").value||today(), count=doneCount(day), p=dayPct(day);
 $("percent").textContent=p+"%";$("bar").style.width=p+"%";$("done").textContent=`${count} / ${state.habits.length}`;$("streak").textContent=streak()+" days";
 const month=day.slice(0,7), scores=Object.keys(state.logs).filter(k=>k.startsWith(month)).map(k=>dayPct(k));
 $("best").textContent=scores.length?Math.max(...scores)+"%":"—";
 $("dayLabel").textContent=new Date(day+"T12:00:00").toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric",year:"numeric"});
 const q=$("search").value.toLowerCase(), cat=$("category").value;
 const items=state.habits.filter(h=>h.name.toLowerCase().includes(q)&&(cat==="All"||h.category===cat));
 $("habitList").innerHTML=items.length?items.map(h=>`<div class="habit"><input type="checkbox" data-check="${h.id}" ${(state.logs[day]||{})[h.id]?"checked":""}><div class="habitText"><b>${esc(h.name)}</b><small>${esc(h.note||"")}</small></div><span class="tag">${esc(h.category)}</span><button class="tiny" data-edit="${h.id}" aria-label="Edit">Edit</button><button class="tiny remove" data-del="${h.id}" aria-label="Delete">×</button></div>`).join(""):'<p class="muted">No matching tasks.</p>';
 $("history").innerHTML=Array.from({length:7},(_,i)=>{let d=new Date();d.setDate(d.getDate()-(6-i));let k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;return `<div class="day"><small>${d.toLocaleDateString(undefined,{weekday:"short"})}</small><b>${dayPct(k)}%</b></div>`}).join("");
}
async function cloudSave(){
 if(!user||!db)return;
 try { status("Syncing to cloud…"); await setDoc(doc(db,"users",user.uid,"private","tracker"),{state,updatedAt:serverTimestamp()}); status("Synced to your Google account","ok"); }
 catch(e){status("Cloud sync failed — saved on this device. Check connection/settings.","warn");console.error(e);}
}
function changed(){persistLocal();render();if(user){clearTimeout(saveTimer);saveTimer=setTimeout(cloudSave,650)}else status("Saved on this device · sign in to enable cloud backup","warn");}
async function signIn(){
 if(!cloudReady){alert("Firebase is not configured yet. Follow SETUP.md in the project folder.");return;}
 try{const provider=new GoogleAuthProvider();await signInWithPopup(auth,provider);}catch(e){alert("Sign-in failed: "+e.message);}
}
async function loadCloud(u){
 try{
  status("Loading your cloud data…");
  const snap=await getDoc(doc(db,"users",u.uid,"private","tracker"));
  if(snap.exists() && snap.data().state){state=snap.data().state;persistLocal();}
  else await cloudSave();
  status("Synced to your Google account","ok");render();
 }catch(e){status("Couldn't load cloud data. Local data remains available.","warn");console.error(e);}
}
$("date").value=today();
$("date").addEventListener("change",render);$("todayBtn").onclick=()=>{$("date").value=today();render()};
$("search").oninput=render;$("category").onchange=render;
$("habitList").addEventListener("change",e=>{if(e.target.matches("[data-check]")){const day=$("date").value;state.logs[day]??={};state.logs[day][e.target.dataset.check]=e.target.checked;changed();}});
$("habitList").addEventListener("click",e=>{
 const id=Number(e.target.dataset.edit||e.target.dataset.del);if(!id)return;const h=state.habits.find(x=>x.id===id);if(!h)return;
 if(e.target.dataset.del){if(confirm(`Delete “${h.name}” and its completion history?`)){state.habits=state.habits.filter(x=>x.id!==id);Object.values(state.logs).forEach(l=>delete l[id]);changed();}}
 if(e.target.dataset.edit!==undefined){const n=prompt("Habit name:",h.name);if(n===null)return;const c=prompt("Category (Study, Fitness, Health, Personal, Other):",h.category);if(n.trim()){h.name=n.trim();h.category=(c||h.category).trim();changed();}}
});
$("addForm").addEventListener("submit",e=>{e.preventDefault();state.habits.push({id:state.nextId++,name:$("newName").value.trim(),category:$("newCat").value,note:$("newNote").value.trim()});$("newName").value="";$("newNote").value="";changed();});
$("exportBtn").onclick=()=>{const a=document.createElement("a"),blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});a.href=URL.createObjectURL(blob);a.download="SK-Habit-Tracker-Backup.json";a.click();URL.revokeObjectURL(a.href);};
$("importBtn").onclick=()=>$("importFile").click();
$("importFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(!data.habits||!data.logs)throw Error("Invalid backup");if(confirm("Replace this device's tracker with the selected backup?")){state=data;changed();}}catch(err){alert("Could not import backup: "+err.message)}e.target.value="";};
$("signBtn").onclick=()=>user?signOut(auth):signIn();
if(cloudReady){
 onAuthStateChanged(auth,async u=>{user=u;$("signBtn").textContent=u?"Sign out":"Sign in with Google";$("userLabel").textContent=u?u.email:"Not signed in";if(u)await loadCloud(u);else status("Saved on this device · sign in to enable cloud backup","warn");});
}else{ $("signBtn").textContent="Set up Google sync";$("userLabel").textContent="Cloud sync not configured";status("Local-only mode · complete Firebase setup to enable sync","warn");}
persistLocal();render();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));
