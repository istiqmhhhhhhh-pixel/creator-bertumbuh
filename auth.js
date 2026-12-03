const auth=window.creatorFirebaseAuth;
const LICENSE_CODE="CB26-V8K4-Q3MR";
const LICENSE_VERIFIED_KEY="cb_license_verified_v1";
const PROFILE_KEY_PREFIX="cb_profile_";
const LICENSE_UID_PREFIX="cb_license_uid_";
const authTabs={login:document.getElementById("loginTab"),register:document.getElementById("registerTab")};
const authPanels={login:document.getElementById("loginPanel"),register:document.getElementById("registerPanel")};
let authToastTimer;
let authSubmitting=false;

function openPolicy(event,title,content){
 event.preventDefault();
 document.getElementById("policyTitle").textContent=title;
 document.getElementById("policyContent").textContent=content;
 document.getElementById("policyDialog").showModal();
}
document.getElementById("termsLink")?.addEventListener("click",event=>{
 event.preventDefault();
 openPolicy(event,"Syarat & Ketentuan","Pengguna wajib menjaga kerahasiaan akun dan tidak menyalahgunakan layanan Creator Bertumbuh. Kode lisensi hanya diberikan kepada pengguna yang berhak dan dapat dihentikan apabila terjadi penyalahgunaan.");
});
document.getElementById("privacyLink")?.addEventListener("click",event=>{
 event.preventDefault();
 openPolicy(event,"Kebijakan Privasi","Creator Bertumbuh menggunakan informasi akun untuk menyediakan dan mengamankan layanan. Data akun tidak dijual kepada pihak lain. Pengguna dapat meminta penghapusan data sesuai ketentuan yang berlaku.");
});

function showAuthMessage(message){
 const toast=document.getElementById("authToast");
 toast.textContent=message;
 toast.classList.add("show");
 clearTimeout(authToastTimer);
 authToastTimer=setTimeout(()=>toast.classList.remove("show"),5000);
}

function authErrorMessage(error){
 const messages={
  "auth/email-already-in-use":"Email ini sudah terdaftar. Silakan masuk.",
  "auth/invalid-email":"Format email tidak valid.",
  "auth/weak-password":"Password terlalu lemah. Gunakan minimal 8 karakter.",
  "auth/user-not-found":"Email atau password tidak sesuai.",
  "auth/wrong-password":"Email atau password tidak sesuai.",
  "auth/invalid-credential":"Email atau password tidak sesuai.",
  "auth/operation-not-allowed":"Metode masuk belum diaktifkan di Firebase Console.",
  "auth/popup-blocked":"Popup Google diblokir browser. Izinkan popup lalu coba lagi.",
  "auth/popup-closed-by-user":"Jendela masuk Google ditutup sebelum selesai.",
  "auth/unauthorized-domain":"Domain ini belum diizinkan. Tambahkan domain di Firebase Authentication settings.",
  "auth/network-request-failed":"Koneksi ke Firebase gagal. Periksa internet lalu coba lagi.",
  "auth/too-many-requests":"Terlalu banyak percobaan. Coba lagi beberapa saat."
 };
 return messages[error.code]||error.message||"Autentikasi gagal. Coba lagi.";
}

function setAuthTab(tab){
 Object.entries(authTabs).forEach(([key,button])=>{
  const active=key===tab;
  button.classList.toggle("active",active);
  button.setAttribute("aria-selected",String(active));
  authPanels[key].hidden=!active;
 });
 authTabs[tab].focus();
}

function profileMetadata(user){
 try{
  const metadata=JSON.parse(localStorage.getItem(`${PROFILE_KEY_PREFIX}${user.uid}`)||"{}");
  if(!metadata||typeof metadata!=="object"||Array.isArray(metadata))throw new Error("Format metadata profil tidak valid.");
  return metadata;
 }catch(error){
  console.error("Profil lokal Firebase tidak dapat dibaca.",error);
  return {};
 }
}

function saveProfileMetadata(user,metadata){
 try{
  localStorage.setItem(`${PROFILE_KEY_PREFIX}${user.uid}`,JSON.stringify(metadata));
 }catch(error){
  console.error("Metadata profil lokal gagal disimpan.",error);
 }
}

function migrateLegacyAccount(user){
 try{
  const legacyAccounts=JSON.parse(localStorage.getItem("cb_accounts_v1")||"[]");
  if(!Array.isArray(legacyAccounts))throw new Error("Format akun lama tidak valid.");
  const legacy=legacyAccounts.find(account=>account&&String(account.email||"").toLowerCase()===String(user.email||"").toLowerCase());
  if(!legacy)return;
  const oldWorkspaceKey=`ccw_v1_${legacy.id}`;
  const newWorkspaceKey=`ccw_v1_${user.uid}`;
  const oldWorkspace=localStorage.getItem(oldWorkspaceKey);
  if(oldWorkspace!==null&&localStorage.getItem(newWorkspaceKey)===null){
   localStorage.setItem(newWorkspaceKey,oldWorkspace);
   localStorage.removeItem(oldWorkspaceKey);
  }
  const existing=profileMetadata(user);
  saveProfileMetadata(user,{
   ...existing,
   name:existing.name||user.displayName||legacy.name||"",
   username:existing.username||legacy.username||""
  });
  const remaining=legacyAccounts.filter(account=>account!==legacy);
  if(remaining.length)localStorage.setItem("cb_accounts_v1",JSON.stringify(remaining));
  else localStorage.removeItem("cb_accounts_v1");
 }catch(error){
  console.error("Migrasi data akun lokal lama gagal.",error);
 }
}

async function redirectToApp(user=auth.currentUser){
 if(user&&!(await accountHasLicense(user))){
  location.replace(new URL("license.html",document.baseURI).href);
  return;
 }
 if(!user){
  return;
 }
 location.replace(new URL("index.html",document.baseURI).href);
}

async function ensurePersistence(){
 await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
}

async function registerAccount(form){
 const values=Object.fromEntries(new FormData(form).entries());
 const name=String(values.name||"").trim();
 const email=String(values.email||"").trim();
 const username=String(values.username||"").trim().toLowerCase();
 const password=String(values.password||"");
 if(!name||!email||!username||password.length<8)throw new Error("Lengkapi semua data dan gunakan password minimal 8 karakter.");
 if(!/^[a-z0-9._-]{3,30}$/.test(username))throw new Error("Username harus 3–30 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.");
 await ensurePersistence();
 const credential=await auth.createUserWithEmailAndPassword(email,password);
 await credential.user.updateProfile({displayName:name});
 saveProfileMetadata(credential.user,{name,username});
 migrateLegacyAccount(credential.user);
 await redirectToApp(credential.user);
}

async function loginAccount(form){
 const values=Object.fromEntries(new FormData(form).entries());
 const email=String(values.identity||"").trim();
 const password=String(values.password||"");
 await ensurePersistence();
 const credential=await auth.signInWithEmailAndPassword(email,password);
 migrateLegacyAccount(credential.user);
 await redirectToApp(credential.user);
}

async function loginWithGoogle(){
 const provider=new firebase.auth.GoogleAuthProvider();
 provider.setCustomParameters({prompt:"select_account"});
 const credential=await auth.signInWithPopup(provider);
 const metadata=profileMetadata(credential.user);
 if(!metadata.name&&credential.user.displayName){
  saveProfileMetadata(credential.user,{...metadata,name:credential.user.displayName});
 }
 migrateLegacyAccount(credential.user);
 await redirectToApp(credential.user);
}

async function submitAuth(button,action){
 if(authSubmitting)return;
 authSubmitting=true;
 button.disabled=true;
 try{await action()}
 catch(error){
  console.error("Autentikasi Firebase gagal.",error);
  showAuthMessage(authErrorMessage(error));
 }finally{
  authSubmitting=false;
  button.disabled=false;
 }
}

document.querySelector(".auth-tabs").addEventListener("click",event=>{
 const tab=event.target.closest("[role='tab']");
 if(tab)setAuthTab(tab.id==="registerTab"?"register":"login");
});

document.querySelectorAll("[data-auth-tab]").forEach(button=>{
 button.addEventListener("click",()=>setAuthTab(button.dataset.authTab));
});

document.querySelectorAll("[data-password-toggle]").forEach(button=>{
 button.addEventListener("click",()=>{
  const input=button.parentElement.querySelector("input");
  const show=input.type==="password";
  input.type=show?"text":"password";
  button.setAttribute("aria-pressed",String(show));
  button.setAttribute("aria-label",show?"Sembunyikan password":"Tampilkan password");
 });
});

document.getElementById("registerForm").addEventListener("submit",event=>{
 event.preventDefault();
 const form=event.currentTarget;
 submitAuth(form.querySelector("[type='submit']"),()=>registerAccount(form));
});

document.getElementById("loginForm").addEventListener("submit",event=>{
 event.preventDefault();
 const form=event.currentTarget;
 submitAuth(form.querySelector("[type='submit']"),()=>loginAccount(form));
});

document.querySelectorAll("[data-google-auth]").forEach(button=>{
 button.addEventListener("click",()=>{
  submitAuth(button,()=>loginWithGoogle());
 });
});

document.getElementById("resetPasswordButton").addEventListener("click",event=>{
 const email=document.getElementById("loginForm").elements.identity.value.trim();
 if(!email){
  showAuthMessage("Masukkan email terlebih dahulu untuk menerima tautan reset password.");
  document.getElementById("loginForm").elements.identity.focus();
  return;
 }
 submitAuth(event.currentTarget,async()=>{
  await ensurePersistence();
  await auth.sendPasswordResetEmail(email);
  showAuthMessage("Jika email terdaftar, tautan reset password akan dikirim.");
 });
});

async function accountHasLicense(user){
 const metadata=profileMetadata(user);
 const verifiedUid=localStorage.getItem(`${LICENSE_UID_PREFIX}${user.uid}`);
 try{
  const remote=await firebase.firestore().collection("users").doc(user.uid).collection("license").doc("status").get({source:"server"});
  if(remote.exists)return remote.data().verified===true&&remote.data().code===LICENSE_CODE;
  return false;
 }catch(error){
  console.error("Status lisensi Firestore tidak dapat dibaca.",error);
  showAuthMessage("Status lisensi belum dapat diperiksa. Periksa koneksi internet lalu coba lagi.");
  return null;
 }
}

auth.onAuthStateChanged(async user=>{
 if(!user||authSubmitting)return;
 const verified=await accountHasLicense(user);
 if(verified===true)redirectToApp(user);
 else if(verified===false)location.replace(new URL("license.html",document.baseURI).href);
},error=>{
 console.error("Status autentikasi Firebase gagal diperiksa.",error);
 showAuthMessage(authErrorMessage(error));
});
