(() => {
 const auth=window.creatorFirebaseAuth;
 document.documentElement.style.visibility="hidden";
 const domReady=new Promise(resolve=>{
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",resolve,{once:true});
  else resolve();
 });
 let loaded=false;

 function showGateError(error){
  console.error("Halaman aplikasi gagal dimuat setelah autentikasi.",error);
  document.documentElement.style.visibility="";
  const notice=document.createElement("main");
  notice.style.cssText="max-width:560px;margin:12vh auto;padding:24px;font:16px/1.6 Arial,sans-serif;color:#173b5b";
  notice.innerHTML="<h1>Halaman gagal dimuat</h1><p>Periksa koneksi internet, konfigurasi Firebase, lalu muat ulang halaman.</p>";
  document.body.replaceChildren(notice);
 }

 function loadScript(placeholder){
  if(!placeholder.hasAttribute("data-auth-src")){
   const script=document.createElement("script");
   script.textContent=placeholder.textContent;
   placeholder.replaceWith(script);
   return Promise.resolve();
  }
  return new Promise((resolve,reject)=>{
   const script=document.createElement("script");
   script.src=new URL(placeholder.dataset.authSrc,document.baseURI).href;
   script.async=false;
   script.onload=resolve;
   script.onerror=()=>reject(new Error(`Gagal memuat ${placeholder.dataset.authSrc}`));
   placeholder.replaceWith(script);
  });
 }

 function loadExternalScript(src){
  return new Promise((resolve,reject)=>{
   const script=document.createElement("script");
   script.src=src;
   script.onload=resolve;
   script.onerror=()=>reject(new Error(`Gagal memuat layanan Firebase: ${src}`));
   document.head.appendChild(script);
  });
 }

 function pageName(){
  const queryPage=new URLSearchParams(location.search).get("page");
  if(queryPage)return queryPage;
  if(document.body.dataset.initialPage)return document.body.dataset.initialPage;
  const file=location.pathname.split("/").pop();
  if(file==="collaboration.html")return "collab";
  if(file==="rate-card.html")return "rateCard";
  if(file==="academy.html")return "academy";
  return "dashboard";
 }

 async function loadProtectedPage(user){
  if(loaded)return;
  loaded=true;
  const metadataKey=`cb_profile_${user.uid}`;
  let metadata={};
  try{
   const stored=localStorage.getItem(metadataKey);
   if(stored)metadata=JSON.parse(stored);
   if(!metadata||typeof metadata!=="object"||Array.isArray(metadata))throw new Error("Format metadata profil tidak valid.");
  }catch(error){
   console.error("Metadata profil akun tidak valid.",error);
   metadata={};
  }
  if(typeof firebase.firestore!=="function"){
   await loadExternalScript("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js");
  }
  let licenseVerified=false;
  try{
   const license=await firebase.firestore().collection("users").doc(user.uid).collection("license").doc("status").get({source:"server"});
   licenseVerified=license.exists&&license.data().verified===true&&license.data().code==="CB26-V8K4-Q3MR";
  }catch(error){
   console.error("Status lisensi Firestore tidak dapat dibaca.",error);
   throw new Error("Status lisensi belum dapat diperiksa dari server.");
  }
  if(!licenseVerified){
   location.replace(new URL("license.html",document.baseURI).href);
   return;
  }
  window.CREATOR_ACCOUNT={
   id:user.uid,
   name:metadata.name||user.displayName||user.email?.split("@")[0]||"Kreator",
   email:user.email||"",
   username:metadata.username||""
  };
  await domReady;
  await loadExternalScript(new URL("cloud-store.js",document.baseURI).href);
  window.CREATOR_CLOUD_WORKSPACE=await window.creatorCloud.initialize({uid:user.uid,page:pageName()},()=>{
   try{
    const stored=localStorage.getItem(`ccw_v1_${user.uid}`);
    const localWorkspace=stored?JSON.parse(stored):{};
    if(!localWorkspace||typeof localWorkspace!=="object"||Array.isArray(localWorkspace))throw new Error("Format workspace lokal tidak valid.");
    return localWorkspace;
   }catch(error){console.error("Workspace lama tidak dapat dibaca untuk migrasi.",error);return {}}
  },metadata);
  const profile=window.CREATOR_CLOUD_WORKSPACE.account?.profile||{};
  window.CREATOR_ACCOUNT.name=profile.name||window.CREATOR_ACCOUNT.name;
  window.CREATOR_ACCOUNT.username=profile.username||window.CREATOR_ACCOUNT.username;
  window.CREATOR_FEATURE_SESSION=window.creatorCloud.getDocument("contentDrafts","current")||{};
  if(window.CREATOR_CLOUD_STATUS?.pending){
   console.warn("Beberapa perubahan tersimpan di antrean offline dan menunggu sinkronisasi.");
  }
  const scripts=[...document.querySelectorAll("script[type='application/x-auth-gated']")];
  for(const script of scripts)await loadScript(script);
  document.documentElement.style.visibility="";
  if(typeof window.toast==="function"&&!window.CREATOR_CLOUD_STATUS?.synced){
   window.toast(window.CREATOR_CLOUD_STATUS?.pending
    ?"Migrasi data menunggu koneksi; salinan lokal tetap aman."
    :"Sinkronisasi cloud belum aktif. Periksa koneksi dan aturan Firebase.");
  }
 }

 document.addEventListener("click",event=>{
  if(!event.target.closest("[data-auth-logout]"))return;
   const button=event.target.closest("[data-auth-logout]");
   button.disabled=true;
   Promise.resolve(window.creatorCloud?.flushWrites?.()).catch(error=>{
    console.error("Sinkronisasi terakhir sebelum keluar gagal.",error);
    throw error;
   }).then(()=>auth.signOut()).catch(error=>{
    console.error("Keluar dari Firebase gagal.",error);
    window.alert("Keluar gagal. Periksa koneksi internet lalu coba lagi.");
    button.disabled=false;
   });
  });
 window.addEventListener("creator-cloud-error",event=>{
  const message=event.detail?.message||"Data belum berhasil disinkronkan ke cloud.";
  if(typeof window.toast==="function")window.toast(message);
  else console.error(message);
 });
 document.addEventListener("click",event=>{
  const button=event.target.closest("[data-auth-reset-password]");
  if(!button)return;
  button.disabled=true;
  auth.sendPasswordResetEmail(window.CREATOR_ACCOUNT.email).then(()=>{
   window.alert("Jika email akun terdaftar, tautan reset password akan dikirim.");
  }).catch(error=>{
   console.error("Permintaan reset password Firebase gagal.",error);
   window.alert("Tautan reset password gagal dikirim. Periksa koneksi dan pengaturan Firebase.");
  }).finally(()=>{button.disabled=false});
 });

 auth.onAuthStateChanged(user=>{
  if(!user){
   location.replace(new URL("auth.html",document.baseURI).href);
   return;
  }
  loadProtectedPage(user).catch(showGateError);
 },error=>{
  showGateError(error);
 });
})();
