const LICENSE_CODE="CB26-V8K4-Q3MR";
const PROFILE_KEY_PREFIX="cb_profile_";
const LICENSE_UID_PREFIX="cb_license_uid_";
const auth=window.creatorFirebaseAuth;
const firestore=firebase.firestore();

function profileMetadata(user){
 try{
  const metadata=JSON.parse(localStorage.getItem(`${PROFILE_KEY_PREFIX}${user.uid}`)||"{}");
  return metadata&&typeof metadata==="object"&&!Array.isArray(metadata)?metadata:{};
 }catch(error){
  console.error("Metadata profil tidak dapat dibaca.",error);
  return {};
 }
}

function saveProfileMetadata(user,metadata){
 localStorage.setItem(`${PROFILE_KEY_PREFIX}${user.uid}`,JSON.stringify(metadata));
}

async function licenseIsVerified(user){
 try{
  const remote=await firestore.collection("users").doc(user.uid).collection("license").doc("status").get({source:"server"});
  if(remote.exists){
   const data=remote.data();
   return data.code===LICENSE_CODE&&data.verified===true;
  }
 }catch(error){
  console.error("Status lisensi Firestore tidak dapat dibaca.",error);
  document.getElementById("licenseError").textContent="Status lisensi belum dapat diperiksa dari server. Periksa koneksi lalu coba lagi.";
  return null;
 }
 return false;
}

auth.onAuthStateChanged(async user=>{
 if(!user){
  location.replace(new URL("auth.html",document.baseURI).href);
  return;
 }
 if(await licenseIsVerified(user)){
  location.replace(new URL("index.html",document.baseURI).href);
 }
});

document.getElementById("licenseForm").addEventListener("submit",async event=>{
 event.preventDefault();
 const user=auth.currentUser;
 const code=document.getElementById("licenseCode").value.trim().toUpperCase();
 if(!user)return;
 if(code!==LICENSE_CODE){
  document.getElementById("licenseError").textContent="Kode lisensi tidak valid. Periksa kembali kode yang diberikan.";
  return;
 }
 try{
  await firestore.collection("users").doc(user.uid).collection("license").doc("status").set({
   code,
   verified:true,
   verifiedAt:firebase.firestore.FieldValue.serverTimestamp(),
   email:user.email||""
  });
 }catch(error){
  console.error("Status lisensi gagal disimpan ke Firestore.",error);
  document.getElementById("licenseError").textContent="Status lisensi gagal disimpan ke server. Periksa koneksi lalu coba lagi.";
  localStorage.removeItem(`${LICENSE_UID_PREFIX}${user.uid}`);
  return;
 }
 saveProfileMetadata(user,{...profileMetadata(user),licenseCode:code,licenseVerifiedAt:new Date().toISOString()});
 localStorage.setItem(`${LICENSE_UID_PREFIX}${user.uid}`,LICENSE_CODE);
 location.replace(new URL("index.html",document.baseURI).href);
});

document.getElementById("licenseLogout").addEventListener("click",()=>{
 auth.signOut().then(()=>location.replace(new URL("auth.html",document.baseURI).href));
});
