// ESAM BUSINESS — Firebase Auth + Cloud Firestore
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyB1KEGd48JZtZPDb0uRyK-M5Q0rZONqHAI",
  authDomain: "esam-business.firebaseapp.com",
  projectId: "esam-business",
  storageBucket: "esam-business.firebasestorage.app",
  messagingSenderId: "1016797122475",
  appId: "1:1016797122475:web:b5044f70db4dc4f681ccee5",
  measurementId: "G-5447NV75KN"
};
const ADMIN_UID = "XlJ4KvqaJQh3X9mUtSNEBMLUMPt1";
const $ = id => document.getElementById(id);
const app = firebase.initializeApp(FIREBASE_CONFIG);
const auth = firebase.auth();
const db = firebase.firestore();
let products = [];
let unsubscribeProducts = null;
let busy = false;

const pageNames = {
  dashboard:"لوحة التحكم", inventory:"المخزون", production:"التصنيع والحاسبة",
  sales:"المبيعات", expenses:"المصروفات", customers:"العملاء",
  orders:"الطلبات", marketing:"التسويق", reports:"التقارير", settings:"الإعدادات"
};
function money(value){ return new Intl.NumberFormat("ar-EG",{maximumFractionDigits:2}).format(Number(value)||0) + " ج.س"; }
function toast(message){ const el=$("toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2600); }
function setAuthMessage(message, error=false){ const el=$("authMessage"); el.textContent=message; el.classList.toggle("error",error); }
function showLogin(){ $("loginScreen").hidden=false; $("appShell").hidden=true; }
function showApp(user){ $("loginScreen").hidden=true; $("appShell").hidden=false; $("userEmail").textContent=user.email||"المدير"; }
function setBusy(value){ busy=value; $("loginBtn").disabled=value; $("loginBtn").textContent=value?"جارٍ تسجيل الدخول...":"دخول إلى النظام"; }

$("loginForm").addEventListener("submit", async e=>{
  e.preventDefault(); if(busy) return;
  const email=$("loginEmail").value.trim(); const password=$("loginPassword").value;
  if(!email || !password){ setAuthMessage("أدخل البريد الإلكتروني وكلمة المرور.",true); return; }
  setBusy(true); setAuthMessage("جارٍ التحقق من بيانات الدخول...");
  try {
    const credential=await auth.signInWithEmailAndPassword(email,password);
    if(credential.user.uid!==ADMIN_UID){ await auth.signOut(); setAuthMessage("هذا الحساب غير مصرح له باستخدام النظام.",true); }
  } catch(err){
    const messages={"auth/invalid-credential":"البريد الإلكتروني أو كلمة المرور غير صحيحة.","auth/user-not-found":"الحساب غير موجود.","auth/wrong-password":"كلمة المرور غير صحيحة.","auth/too-many-requests":"محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى.","auth/network-request-failed":"تعذر الاتصال بالإنترنت. تحقق من الشبكة."};
    setAuthMessage(messages[err.code]||("تعذر تسجيل الدخول: "+err.message),true);
  } finally { setBusy(false); }
});
$("logoutBtn").addEventListener("click",()=>auth.signOut());

auth.onAuthStateChanged(async user=>{
  if(!user){ if(unsubscribeProducts) unsubscribeProducts(); unsubscribeProducts=null; products=[]; showLogin(); return; }
  if(user.uid!==ADMIN_UID){ await auth.signOut(); setAuthMessage("هذا الحساب غير مصرح له باستخدام النظام.",true); return; }
  showApp(user); setAuthMessage(""); startProductsListener();
});

function startProductsListener(){
  if(unsubscribeProducts) unsubscribeProducts();
  $("inventoryRows").innerHTML=""; $("inventoryEmpty").textContent="جارٍ تحميل المخزون..."; $("inventoryEmpty").style.display="block";
  unsubscribeProducts=db.collection("products").orderBy("createdAt","desc").onSnapshot(snapshot=>{
    products=snapshot.docs.map(doc=>({id:doc.id,...doc.data()})); render();
  },err=>{ console.error(err); toast("تعذر تحميل المخزون. راجع اتصالك وقواعد Firestore."); $("inventoryEmpty").textContent="تعذر تحميل البيانات."; });
}

function navigate(page){
  document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
  $("page-"+page)?.classList.add("active");
  document.querySelectorAll(".nav-link[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  $("pageTitle").textContent=pageNames[page]||"لوحة التحكم";
  $("sidebar").classList.remove("open");
  $("welcomeTitle").textContent=page==="dashboard"?"مرحباً بك 👋":pageNames[page];
}
function render(){
  const totalProducts=products.length;
  const low=products.filter(p=>Number(p.qty)<=Number(p.limit)).length;
  $("statProducts").textContent=totalProducts;
  $("statLow").textContent=low;
  $("inventoryCount").textContent=totalProducts+" منتج";
  const q=($("inventorySearch").value||"").trim().toLowerCase();
  const filtered=products.filter(p=>(p.name||"").toLowerCase().includes(q)||(p.category||"").toLowerCase().includes(q));
  $("inventoryRows").innerHTML=filtered.map(p=>`<tr><td><b>${escapeHtml(p.name)}</b></td><td>${escapeHtml(p.category)}</td><td>${money(p.qty).replace(" ج.س","")}</td><td>${money(p.cost)}</td><td>${money(p.price)}</td><td><span class="stock-pill ${Number(p.qty)<=Number(p.limit)?"low":""}">${Number(p.qty)<=Number(p.limit)?"مخزون منخفض":"متوفر"}</span></td><td><button class="row-action" data-delete="${escapeHtml(p.id)}" title="حذف">×</button></td></tr>`).join("");
  $("inventoryEmpty").style.display=filtered.length?"none":"block";
  if(!filtered.length) $("inventoryEmpty").textContent=q?"ما لقينا منتج مطابق للبحث.":"لا توجد منتجات. اضغط «إضافة منتج» للبدء.";
  const recent=products.slice(0,4);
  $("recentProducts").className=recent.length?"":"empty-row";
  $("recentProducts").innerHTML=recent.length?recent.map(p=>`<div class="recent-item"><b>${escapeHtml(p.name)}</b> <span class="muted"> — ${escapeHtml(p.category)} · ${money(p.qty).replace(" ج.س","")} متوفر</span></div>`).join(""):"ما في منتجات لسه. ابدأ بإضافة أول منتج.";
}
function escapeHtml(str){return String(str==null?"":str).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function openProductDialog(){ $("productForm").reset(); $("productDialog").showModal(); }
function closeProductDialog(){ $("productDialog").close(); }

document.querySelectorAll("[data-page]").forEach(btn=>btn.addEventListener("click",()=>navigate(btn.dataset.page)));
document.querySelectorAll("[data-go]").forEach(btn=>btn.addEventListener("click",()=>navigate(btn.dataset.go)));
$("menuToggle").addEventListener("click",()=>$ ("sidebar").classList.toggle("open"));
$("quickAddBtn").addEventListener("click",openProductDialog);
$("addProductBtn").addEventListener("click",openProductDialog);
$("closeDialog").addEventListener("click",closeProductDialog);
$("cancelDialog").addEventListener("click",closeProductDialog);
$("productForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const name=$("productName").value.trim(); if(!name) return;
  const product={name,category:$("productCategory").value,qty:Number($("productQty").value),cost:Number($("productCost").value),price:Number($("productPrice").value),limit:Number($("productLimit").value),createdAt:firebase.firestore.FieldValue.serverTimestamp(),updatedAt:firebase.firestore.FieldValue.serverTimestamp()};
  try { await db.collection("products").add(product); closeProductDialog(); toast("تم حفظ المنتج في السحابة بنجاح"); }
  catch(err){ console.error(err); toast("فشل حفظ المنتج. تأكد من تسجيل الدخول وقواعد Firestore."); }
});
$("inventoryRows").addEventListener("click",async e=>{
  const btn=e.target.closest("[data-delete]"); if(!btn)return;
  if(!confirm("متأكد من حذف المنتج؟")) return;
  try { await db.collection("products").doc(btn.dataset.delete).delete(); toast("تم حذف المنتج من قاعدة البيانات"); }
  catch(err){ console.error(err); toast("تعذر حذف المنتج."); }
});
$("inventorySearch").addEventListener("input",render);
$("calculateBtn").addEventListener("click",()=>{
  const bottles=Math.max(0,Number($("calcBottles").value));
  const size=Math.max(0,Number($("calcSize").value));
  const concentration=Math.min(100,Math.max(0,Number($("calcConcentration").value)));
  const oil=bottles*size*concentration/100, alcohol=bottles*size-oil;
  const cost=oil*Number($("calcOilPrice").value)+alcohol*Number($("calcAlcoholPrice").value)+bottles*Number($("calcBottleCost").value);
  const vals=[oil.toFixed(2)+" مل",alcohol.toFixed(2)+" مل",money(cost),money(bottles?cost/bottles:0)];
  $("calcResults").innerHTML=vals.map((v,i)=>`<div><small>${["إجمالي الزيت","إجمالي الكحول","تكلفة الإنتاج","تكلفة الزجاجة"][i]}</small><strong>${v}</strong></div>`).join("");
});
$("clearDataBtn").addEventListener("click",async()=>{
  if(!confirm("سيتم حذف كل منتجات المخزون نهائياً من قاعدة البيانات السحابية. هل تريد المتابعة؟")) return;
  try { const snap=await db.collection("products").get(); const batches=[]; let batch=db.batch(),count=0; snap.docs.forEach(doc=>{batch.delete(doc.ref);count++;if(count===450){batches.push(batch.commit());batch=db.batch();count=0;}});if(count)batches.push(batch.commit());await Promise.all(batches);toast("تم حذف منتجات المخزون السحابية"); }
  catch(err){console.error(err);toast("تعذر مسح بيانات المخزون.");}
});
$("todayLabel").textContent=new Intl.DateTimeFormat("ar-EG",{weekday:"long",day:"numeric",month:"long"}).format(new Date());
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(()=>{});
