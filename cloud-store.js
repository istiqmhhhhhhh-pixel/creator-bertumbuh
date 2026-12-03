(() => {
 const featureByKey={
  notes:"ideas",
  bank:"content",
  posts:"calendar",
  tasks:"dashboard",
  mood:"dashboard",
  brand:"brand",
  research:"research",
  reminders:"reminders",
  ads:"adsBudgeting",
  adExpenses:"adsBudgeting",
  collabs:"collaboration",
  invoices:"collaboration",
  rates:"rateCard",
  rateCard:"rateCard",
  rateCalculator:"rateCalculator",
  targetCreator:"targetCreator",
  account:"account"
 };
 const knownKeys=Object.keys(featureByKey);
 const pageSize=100;
 const cacheDatabaseName="creator_bertumbuh_cloud_v1";
 const cacheDatabaseVersion=1;
 let firestore=null,uid="",workspace={},knownDocs=new Map(),writeQueue=Promise.resolve(),databasePromise=null,initializationPromise=null,migrationPending=false,migrationExpectedKeys=[];

 function openDatabase(){
  if(databasePromise)return databasePromise;
  databasePromise=new Promise((resolve,reject)=>{
   if(!("indexedDB" in window)){reject(new Error("IndexedDB tidak tersedia untuk cache cloud/offline."));return}
   const request=indexedDB.open(cacheDatabaseName,cacheDatabaseVersion);
   request.onupgradeneeded=()=>{
    const database=request.result;
    if(!database.objectStoreNames.contains("documents"))database.createObjectStore("documents",{keyPath:"id"});
    if(!database.objectStoreNames.contains("outbox"))database.createObjectStore("outbox",{keyPath:"id"});
    if(!database.objectStoreNames.contains("assets"))database.createObjectStore("assets",{keyPath:"path"});
   };
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error||new Error("Gagal membuka cache offline IndexedDB."));
  });
  return databasePromise;
 }

 async function migrateLegacyStorageQueue(){
  const pending=(await getAllRecords("outbox")).filter(item=>(
   item.uid===uid||item.path?.startsWith(`users/${uid}/assets/`)
  )&&(item.action==="upload"||item.action==="storage-delete"));
  for(const item of pending){
   if(item.action==="upload"&&item.blob){
    await storeRecord("assets",{path:item.path,uid,blob:item.blob,mimeType:item.mimeType||item.blob.type,cachedAt:Date.now()});
   }
   await removeRecord("outbox",item.id);
  }
 }

 async function storeRecord(storeName,record){
  const database=await openDatabase();
  await new Promise((resolve,reject)=>{
   const transaction=database.transaction(storeName,"readwrite");
   transaction.objectStore(storeName).put(record);
   transaction.oncomplete=resolve;
   transaction.onerror=()=>reject(transaction.error||new Error(`Gagal menulis cache ${storeName}.`));
   transaction.onabort=()=>reject(transaction.error||new Error(`Penulisan cache ${storeName} dibatalkan.`));
  });
 }

 async function removeRecord(storeName,id){
  const database=await openDatabase();
  await new Promise((resolve,reject)=>{
   const transaction=database.transaction(storeName,"readwrite");
   transaction.objectStore(storeName).delete(id);
   transaction.oncomplete=resolve;
   transaction.onerror=()=>reject(transaction.error||new Error(`Gagal menghapus cache ${storeName}.`));
  });
 }

 async function getAllRecords(storeName){
  const database=await openDatabase();
  return new Promise((resolve,reject)=>{
   const request=database.transaction(storeName,"readonly").objectStore(storeName).getAll();
   request.onsuccess=()=>resolve(request.result||[]);
   request.onerror=()=>reject(request.error||new Error(`Gagal membaca cache ${storeName}.`));
  });
 }

 function encodeDocumentId(value){
  return encodeURIComponent(String(value));
 }

 function documentId(feature,key,itemId){
  return Array.isArray(itemId)?`${key}_${encodeDocumentId(itemId.join("_"))}`:`${key}_${encodeDocumentId(itemId)}`;
 }

 function makeRecord(feature,key,value,index){
  const isArray=Array.isArray(value);
  if(isArray){
   const seenIds=new Set();
   return value.filter(item=>item&&typeof item==="object").map((item,order)=>{
    let id=documentId(feature,key,item.id??order);
    if(seenIds.has(id))id=`${id}_${order}`;
    seenIds.add(id);
    return {id,feature,key,kind:"item",order,value:item};
   });
  }
  return [{
   id:documentId(feature,key,"data"),
   feature,
   key,
   kind:"value",
   order:index||0,
   value
  }];
 }

 function recordsFromWorkspace(source){
  const records=new Map();
  Object.entries(source||{}).forEach(([key,value],index)=>{
   if(value===undefined) return;
   const feature=featureByKey[key]||"workspace";
   for(const record of makeRecord(feature,key,value,index))records.set(`${feature}/${record.id}`,record);
  });
  return records;
 }

 function plainValue(record){
  return {feature:record.feature,key:record.key,kind:record.kind,order:record.order,value:record.value};
 }

 function recordSignature(record){
  function normalize(value){
   if(Array.isArray(value))return value.map(normalize);
   if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,normalize(item)]));
   return value;
  }
  return JSON.stringify(normalize(plainValue(record)));
 }

 function toWorkspace(records){
  const result={};
  for(const key of knownKeys)result[key]=Array.isArray(workspaceDefaults[key])?[]:undefined;
  const groups=new Map();
  records.forEach(record=>{
   if(!record||typeof record.key!=="string"||!record.key)return;
   if(!groups.has(record.key))groups.set(record.key,[]);
   groups.get(record.key).push(record);
  });
  groups.forEach((items,key)=>{
   if(items[0].kind==="item")result[key]=items.sort((a,b)=>(a.order||0)-(b.order||0)).map(item=>item.value);
   else result[key]=items[0].value;
  });
  Object.keys(result).forEach(key=>{if(result[key]===undefined)delete result[key]});
  return result;
 }

 const workspaceDefaults={
  notes:[],bank:[],posts:[],tasks:[],research:[],reminders:[],ads:[],adExpenses:[],collabs:[],invoices:[],rates:[],
  mood:undefined,brand:undefined,account:undefined,rateCard:undefined,rateCalculator:undefined,targetCreator:undefined
 };

 function collection(feature){return firestore.collection("users").doc(uid).collection(feature)}

 function asStoredRecord(record){return {key:record.key,kind:record.kind,order:record.order,value:record.value}}

 async function cacheDocument(feature,id,data){
  const cacheId=`${uid}/${feature}/${id}`;
  await storeRecord("documents",{id:cacheId,uid,feature,documentId:id,data,updatedAt:Date.now()});
 }

 async function getCachedDocuments(featureSet=null){
  const all=await getAllRecords("documents");
  return all.filter(item=>item.uid===uid&&(!featureSet||featureSet.has(item.feature))).map(item=>({
   id:item.documentId,feature:item.feature,...item.data
  }));
 }

 async function fetchCollection(feature,source){
  const result=[];
  let cursor=null;
  while(true){
   let query=collection(feature).orderBy(firebase.firestore.FieldPath.documentId()).limit(pageSize);
   if(cursor)query=query.startAfter(cursor);
   const page=source?await query.get({source}):await query.get();
   if(page.empty)break;
   page.docs.forEach(snapshot=>result.push({id:snapshot.id,feature,...snapshot.data()}));
   cursor=page.docs[page.docs.length-1];
   if(page.size<pageSize)break;
  }
  return result;
 }

 async function fetchAllDocuments(source){
  const features=[...new Set([...Object.values(featureByKey),"workspace","contentDrafts","collaborationDrafts","_meta"])];
  const pages=await Promise.all(features.map(feature=>fetchCollection(feature,source)));
  return pages.flat();
 }

 function featureListForPage(page){
  const features={
   dashboard:[...new Set(Object.values(featureByKey))],
   create:["content"],
   notes:["ideas"],
   calendar:["calendar","content"],
   bank:["content","calendar"],
   templates:["content"],
   research:["research"],
   brand:["brand","account"],
   reminders:["reminders"],
   ads:["adsBudgeting"],
   collab:["collaboration"],
   rateCard:["rateCard","account","brand"],
   rateCalculator:["rateCalculator","rateCard"],
   targetCreator:["targetCreator"],
   account:["account","rateCard","brand"],
   academy:[],
   more:["account","rateCard","targetCreator"]
  }[page]||[...new Set(Object.values(featureByKey))];
  return [...new Set([...features,"workspace","contentDrafts","collaborationDrafts","_meta"])];
 }

 async function fetchPageDocuments(page){
  const features=featureListForPage(page);
  const pages=await Promise.all(features.map(feature=>fetchCollection(feature)));
  return pages.flat();
 }

 function asMap(documents){
  const result=new Map();
  documents.forEach(document=>result.set(`${document.feature}/${document.id}`,{
   id:document.id,feature:document.feature,key:document.key,kind:document.kind,order:document.order,value:document.value
  }));
  return result;
 }

 async function migrateLegacyAsset(value){
  if(!value||typeof value!=="object"||typeof value.id==="undefined"||!Number.isFinite(Number(value.size))||!/^image\/|^video\/|^application\/pdf|^audio\//.test(value.type||""))return value;
  const {storagePath,...localMetadata}=value;
  return localMetadata;
 }

 async function migrateLegacyFileReferences(value){
  if(Array.isArray(value))return Promise.all(value.map(migrateLegacyFileReferences));
  if(value&&typeof value==="object"){
   const asset=await migrateLegacyAsset(value);
   if(asset!==value)return asset;
   const entries=await Promise.all(Object.entries(value).map(async([key,item])=>[key,await migrateLegacyFileReferences(item)]));
   return Object.fromEntries(entries);
  }
  return value;
 }

 async function migrateLegacyDraftAssets(draft){
  return migrateLegacyFileReferences(draft);
 }

 async function legacyDrafts(){
  const result=[];
  try{
   const session=JSON.parse(sessionStorage.getItem(`ccw_feature_session_${uid}`)||"{}");
   if(session?.createDraft)result.push({feature:"contentDrafts",id:"current",key:"",kind:"value",order:0,value:{createDraft:await migrateLegacyDraftAssets(session.createDraft)}});
  }catch(error){console.error("Draft sementara lama tidak dapat dibaca.",error)}
  try{
   const draft=localStorage.getItem(`ccw_collab_draft_v1_${uid}`);
   if(draft)result.push({feature:"collaborationDrafts",id:"current",key:"",kind:"value",order:0,value:JSON.parse(draft)});
  }catch(error){console.error("Draft Collaboration lama tidak dapat dibaca.",error)}
  return result;
 }

 async function recordsFromLocal(localData,profile){
  const records=recordsFromWorkspace(localData);
  for(const [key,record] of records)records.set(key,{...record,value:await migrateLegacyFileReferences(record.value)});
  (await legacyDrafts()).forEach(record=>records.set(`${record.feature}/${record.id}`,record));
  if(profile&&typeof profile==="object"){
   const current=localData.account&&typeof localData.account==="object"?localData.account:{};
   const account={...current,profile:{...(current.profile||{}),name:current.profile?.name||profile.name||"",username:current.profile?.username||profile.username||"",email:current.profile?.email||profile.email||"",photo:current.profile?.photo||profile.photo||""}};
   for(const record of makeRecord("account","account",account,0))records.set(`${record.feature}/${record.id}`,record);
  }
  return records;
 }

 function collectionSnapshot(records){
  return new Map(records);
 }

 async function getCachedAsset(path){
  const database=await openDatabase();
  return new Promise((resolve,reject)=>{
   const request=database.transaction("assets","readonly").objectStore("assets").get(path);
   request.onsuccess=()=>resolve(request.result||null);
   request.onerror=()=>reject(request.error||new Error("Gagal membaca cache aset."));
  });
 }

 async function cacheLocalDataUrl(dataUrl){
  const match=dataUrl.match(/^data:([^;,]+);base64,([\s\S]+)$/);
  if(!match)throw new Error("Format gambar lokal tidak valid.");
  const binary=atob(match[2]);
  const bytes=new Uint8Array(binary.length);
  for(let offset=0;offset<binary.length;offset+=32768){
   const chunk=binary.slice(offset,offset+32768);
   for(let index=0;index<chunk.length;index++)bytes[offset+index]=chunk.charCodeAt(index);
  }
  const blob=new Blob([bytes],{type:match[1]});
  const digest=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());
  const hash=[...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,"0")).join("");
  const path=`local/${uid}/${hash}`;
  if(!await getCachedAsset(path))await storeRecord("assets",{path,uid,blob,mimeType:blob.type,cachedAt:Date.now()});
  return {__creatorLocalAssetId:path};
 }

 async function toCloudValue(value){
  if(typeof value==="string"){
   if(/^data:[^;,]+;base64,/.test(value))return cacheLocalDataUrl(value);
   return value;
  }
  if(Array.isArray(value))return Promise.all(value.map(async item=>Array.isArray(item)
   ?{__creatorArrayValue:await toCloudValue(item)}
   :toCloudValue(item)));
  if(value&&typeof value==="object"){
   if(typeof value.__creatorLocalAssetId==="string")return value;
   if(Array.isArray(value.__creatorArrayValue))return value;
   if(typeof value.__creatorStoragePath==="string"){
    const cached=await getCachedAsset(value.__creatorStoragePath);
    if(cached?.blob)return cacheLocalDataUrl(await blobAsDataUrl(cached.blob));
    return {__creatorLocalAssetId:`unavailable/${uid}`};
   }
   const entries=await Promise.all(Object.entries(value).filter(([key])=>key!=="storagePath").map(async([key,item])=>[key,await toCloudValue(item)]));
   return Object.fromEntries(entries);
  }
  return value;
 }

 function blobAsDataUrl(blob){
  return new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(String(reader.result));
   reader.onerror=()=>reject(reader.error||new Error("Gagal membaca gambar dari cache lokal."));
   reader.readAsDataURL(blob);
  });
 }

 async function fromCloudValue(value,fallback){
  if(Array.isArray(value))return Promise.all(value.map((item,index)=>fromCloudValue(item,fallback?.[index])));
  if(value&&typeof value==="object"){
   if(Array.isArray(value.__creatorArrayValue))return fromCloudValue(value.__creatorArrayValue,fallback);
   if(typeof value.__creatorLocalAssetId==="string"){
    const cached=await getCachedAsset(value.__creatorLocalAssetId);
    return cached?.blob?blobAsDataUrl(cached.blob):typeof fallback==="string"&&/^data:[^;,]+;base64,/.test(fallback)?fallback:"";
   }
   if(typeof value.__creatorStoragePath==="string"){
    const cached=await getCachedAsset(value.__creatorStoragePath);
    return cached?.blob?blobAsDataUrl(cached.blob):typeof fallback==="string"&&/^data:[^;,]+;base64,/.test(fallback)?fallback:"";
   }
   const entries=await Promise.all(Object.entries(value).map(async([key,item])=>[key,await fromCloudValue(item,fallback?.[key])]));
   return Object.fromEntries(entries);
  }
  if(typeof value==="string"&&/^data:[^;,]+;base64,/.test(value)){
   await cacheLocalDataUrl(value);
   return value;
  }
  return value;
 }

 function omitUndefined(value){
  if(Array.isArray(value))return value.map(omitUndefined);
  if(value&&typeof value==="object"){
   return Object.fromEntries(Object.entries(value).filter(([,item])=>item!==undefined).map(([key,item])=>[key,omitUndefined(item)]));
  }
  return value;
 }

 async function persistDocument(record){
  const ref=collection(record.feature).doc(record.id);
  const prepared=await toCloudValue(record.value);
  const data=omitUndefined({key:record.key,kind:record.kind,order:record.order,value:prepared});
  try{await ref.update(data)}
  catch(error){
   if(error.code!=="not-found")throw error;
   await ref.set(data);
  }
  await cacheDocument(record.feature,record.id,data);
  await removeRecord("outbox",`${uid}/${record.feature}/${record.id}`);
  knownDocs.set(`${record.feature}/${record.id}`,record);
 }

 async function queueDocument(record){
  const key=`${record.feature}/${record.id}`;
  await storeRecord("outbox",{id:`${uid}/${key}`,uid,action:"set",feature:record.feature,documentId:record.id,record});
  try{
   await persistDocument(record);
  }catch(error){
   console.error(`Sinkronisasi ${record.feature}/${record.id} tertunda.`,error);
   if(navigator.onLine)dispatchSyncError(error);
  }
 }

 async function queueDelete(key,feature,id){
  const outboxId=`${uid}/${key}`;
  await storeRecord("outbox",{id:outboxId,uid,action:"delete",feature,documentId:id});
  try{
   await collection(feature).doc(id).delete();
   await removeRecord("documents",`${uid}/${feature}/${id}`);
   await removeRecord("outbox",outboxId);
   knownDocs.delete(key);
  }catch(error){
   console.error(`Penghapusan ${feature}/${id} tertunda.`,error);
   if(navigator.onLine)dispatchSyncError(error);
  }
 }

 function dispatchSyncError(error){
  window.dispatchEvent(new CustomEvent("creator-cloud-error",{detail:{message:error.message||"Data gagal disinkronkan ke cloud."}}));
 }

 function scheduleChanges(nextRecords){
  const changes=[];
  nextRecords.forEach((record,key)=>{
   const previous=knownDocs.get(key);
   if(!previous||recordSignature(previous)!==recordSignature(record)){
    knownDocs.set(key,record);
    changes.push({type:"set",key,record});
   }
  });
  knownDocs.forEach((record,key)=>{
   if(record.key&& !nextRecords.has(key)){
    knownDocs.delete(key);
    changes.push({type:"delete",key,feature:record.feature,id:record.id});
   }
  });
  if(!changes.length)return writeQueue;
  writeQueue=writeQueue.then(async()=>{
   for(const change of changes){
    if(change.type==="set")await queueDocument(change.record);
    else await queueDelete(change.key,change.feature,change.id);
   }
  }).catch(error=>{
   console.error("Antrian sinkronisasi Firestore gagal.",error);
   dispatchSyncError(error);
  });
  return writeQueue;
 }

 async function flushOutbox(){
  if(!uid||!navigator.onLine)return;
  const pending=(await getAllRecords("outbox")).filter(item=>item.uid===uid&&item.record?.feature);
  for(const item of pending){
   try{
    if(item.action==="delete"){
     await collection(item.feature).doc(item.documentId).delete();
     await removeRecord("documents",`${uid}/${item.feature}/${item.documentId}`);
     await removeRecord("outbox",item.id);
    }else if(item.action==="set"&&item.record){
     await persistDocument(item.record);
    }
   }catch(error){
    console.error("Antrian offline belum dapat disinkronkan.",error);
    dispatchSyncError(error);
    break;
   }
  }
 }

 async function finalizeMigration(){
  if(!migrationPending||!uid||!navigator.onLine)return false;
  await writeQueue;
  await flushOutbox();
  const pending=(await getAllRecords("outbox")).filter(item=>item.uid===uid);
  if(pending.length)return false;
  try{
   await firestore.waitForPendingWrites();
   const verified=asMap(await fetchAllDocuments("server"));
   if(!migrationExpectedKeys.every(key=>verified.has(key)))return false;
   for(const record of verified.values()){
    await cacheDocument(record.feature,record.id,asStoredRecord(record));
   }
   await collection("_meta").doc("migration-v1").set({
    status:"complete",version:1,documents:verified.size,
    completedAt:firebase.firestore.FieldValue.serverTimestamp()
   });
   migrationPending=false;
   knownDocs=collectionSnapshot(verified);
   if(window.CREATOR_CLOUD_STATUS){
    window.CREATOR_CLOUD_STATUS={...window.CREATOR_CLOUD_STATUS,synced:true,migrationComplete:true,pending:0};
   }
   return true;
  }catch(error){
   console.error("Verifikasi migrasi Firestore tertunda.",error);
   return false;
  }
 }

 async function initialize(user,localData,legacyProfile){
  if(initializationPromise)return initializationPromise;
  initializationPromise=(async()=>{
   uid=user.uid;
   firestore=firebase.firestore();
   await migrateLegacyStorageQueue();
   try{await firestore.enablePersistence({synchronizeTabs:true})}
   catch(error){
    if(!["failed-precondition","unimplemented"].includes(error.code)){
     console.error("Firestore offline persistence tidak dapat diaktifkan.",error);
    }
   }
   let marker=null;
   try{marker=await collection("_meta").doc("migration-v1").get()}
   catch(error){console.error("Status migrasi cloud tidak dapat dibaca.",error)}
   const migrationComplete=marker?.exists&&marker.data()?.status==="complete";
   migrationPending=!migrationComplete;
   let remoteDocuments=[],remoteAvailable=navigator.onLine;
   if(remoteAvailable){
    try{
     if(migrationComplete){
      const cached=await getCachedDocuments();
      if(cached.length){
       const pageFeatures=featureListForPage(user.page||"dashboard");
       const current=await fetchPageDocuments(user.page||"dashboard");
       const merged=asMap(cached);
       pageFeatures.forEach(feature=>{
        [...merged.keys()].forEach(key=>{if(key.startsWith(`${feature}/`))merged.delete(key)});
       });
       asMap(current).forEach((record,key)=>merged.set(key,record));
       remoteDocuments=[...merged.values()];
      }else remoteDocuments=await fetchAllDocuments();
     }else remoteDocuments=await fetchAllDocuments();
    }
    catch(error){
     remoteAvailable=false;
     console.error("Firestore tidak dapat dibaca; mencoba cache offline.",error);
     try{remoteDocuments=await getCachedDocuments()}
     catch(cacheError){console.error("Cache IndexedDB tidak dapat dibaca.",cacheError)}
    }
   }else{
    try{remoteDocuments=await getCachedDocuments()}
    catch(error){console.error("Cache IndexedDB tidak dapat dibaca.",error)}
   }
   let remoteMap=asMap(remoteDocuments);
   for(const [key,record] of remoteMap){
    const cloudValue=await toCloudValue(record.value);
    if(JSON.stringify(cloudValue)===JSON.stringify(record.value))continue;
    const normalized={...record,value:cloudValue};
    remoteMap.set(key,normalized);
    if(remoteAvailable&&navigator.onLine){
     try{await persistDocument(normalized)}
     catch(error){remoteAvailable=false;console.error("Pembersihan data media lama di Firestore tertunda.",error);await storeRecord("outbox",{id:`${uid}/${record.feature}/${record.id}`,uid,action:"set",feature:record.feature,documentId:record.id,record:normalized})}
    }else{
     await storeRecord("outbox",{id:`${uid}/${record.feature}/${record.id}`,uid,action:"set",feature:record.feature,documentId:record.id,record:normalized});
    }
   }
   let localDataValue={};
   try{localDataValue=typeof localData==="function"?await localData():localData||{}}
   catch(error){console.error("Workspace lama tidak dapat dimuat untuk pemulihan media lokal.",error)}
   const localRecords=migrationComplete?new Map():await recordsFromLocal(localDataValue,legacyProfile);
   const localFallbackRecords=recordsFromWorkspace(localDataValue);
   migrationExpectedKeys=[...localRecords.keys()];
   const imported=[];
   if(!migrationComplete){
    localRecords.forEach((record,key)=>{
     if(!remoteMap.has(key)){
      remoteMap.set(key,record);
      imported.push(record);
     }
    });
    for(const record of imported){
     if(remoteAvailable){
      try{await persistDocument(record)}
      catch(error){console.error("Migrasi dokumen lokal ke Firestore tertunda.",error);remoteAvailable=false;      await storeRecord("outbox",{id:`${uid}/${record.feature}/${record.id}`,uid,action:"set",feature:record.feature,documentId:record.id,record})}
     }else{
      await storeRecord("outbox",{id:`${uid}/${record.feature}/${record.id}`,uid,action:"set",feature:record.feature,documentId:record.id,record});
     }
    }
    if(remoteAvailable&&navigator.onLine)await flushOutbox();
    if(remoteAvailable&&navigator.onLine){
     try{
      const verified=asMap(await fetchAllDocuments("server"));
      const allPresent=[...localRecords.keys()].every(key=>verified.has(key));
      if(allPresent){
       remoteMap=verified;
       await collection("_meta").doc("migration-v1").set({status:"complete",version:1,documents:verified.size,completedAt:firebase.firestore.FieldValue.serverTimestamp()});
       migrationPending=false;
      }else remoteAvailable=false;
     }catch(error){remoteAvailable=false;console.error("Verifikasi migrasi Firestore gagal.",error)}
    }
   }
   if(remoteMap.size===0&&!remoteAvailable){
    localRecords.forEach((record,key)=>remoteMap.set(key,record));
   }
   const cacheRows=[...remoteMap.values()];
   for(const record of cacheRows){
    try{await cacheDocument(record.feature,record.id,asStoredRecord(record))}
    catch(error){console.error("Cache cloud lokal gagal diperbarui.",error)}
   }
   knownDocs=collectionSnapshot(remoteMap);
   let resolved=[];
   try{
    resolved=await Promise.all([...remoteMap.values()].map(async record=>({
     ...record,value:await fromCloudValue(record.value,localFallbackRecords.get(`${record.feature}/${record.id}`)?.value)
    })));
   }catch(error){
    console.error("Aset cloud gagal dipulihkan ke cache lokal.",error);
    resolved=[...remoteMap.values()];
   }
   const remoteWorkspace=toWorkspace(new Map(resolved.filter(record=>record.key).map(record=>[`${record.feature}/${record.id}`,record])));
   const localFallback=Object.keys(remoteWorkspace).length?{}:localDataValue||{};
   workspace={...localFallback,...remoteWorkspace};
   const extraDocuments={};
   resolved.forEach(record=>{
    if(!record.key){
     if(!extraDocuments[record.feature])extraDocuments[record.feature]={};
     extraDocuments[record.feature][record.id]=record.value;
    }
   });
   window.CREATOR_CLOUD_DOCUMENTS=extraDocuments;
   await flushOutbox();
   const pendingCount=(await getAllRecords("outbox")).filter(item=>item.uid===uid).length;
   window.CREATOR_CLOUD_STATUS={synced:remoteAvailable&&navigator.onLine&&!pendingCount,migrationComplete:!migrationPending,pending:pendingCount};
   return workspace;
  })();
  return initializationPromise;
 }

 function saveWorkspace(nextWorkspace){
  workspace=nextWorkspace||{};
  return scheduleChanges(recordsFromWorkspace(workspace));
 }

 function mergeWorkspace(partial){
  return saveWorkspace({...workspace,...partial});
 }

 function getWorkspace(){return workspace}

 function getDocument(feature,id){
  return window.CREATOR_CLOUD_DOCUMENTS?.[feature]?.[id]||null;
 }

 function saveDocument(feature,id,value){
  const key=`${feature}/${id}`;
  const record={id:String(id),feature,key:"",kind:"value",order:0,value};
  const previous=knownDocs.get(key);
  if(!previous||recordSignature(previous)!==recordSignature(record)){
   knownDocs.set(key,record);
   writeQueue=writeQueue.then(()=>queueDocument(record)).catch(error=>{console.error("Gagal menyimpan dokumen cloud.",error);dispatchSyncError(error)});
  }
  if(!window.CREATOR_CLOUD_DOCUMENTS[feature])window.CREATOR_CLOUD_DOCUMENTS[feature]={};
  window.CREATOR_CLOUD_DOCUMENTS[feature][id]=value;
  return writeQueue;
 }

 function deleteDocument(feature,id){
  const key=`${feature}/${id}`;
  const record=knownDocs.get(key);
  if(!record)return;
  knownDocs.delete(key);
  writeQueue=writeQueue.then(()=>queueDelete(key,feature,String(id))).catch(error=>{
   console.error("Gagal menghapus dokumen cloud.",error);
   dispatchSyncError(error);
  });
  if(window.CREATOR_CLOUD_DOCUMENTS[feature])delete window.CREATOR_CLOUD_DOCUMENTS[feature][id];
  return writeQueue;
 }

 async function flushWrites(){
  await writeQueue;
  await flushOutbox();
 }

 window.addEventListener("online",()=>{
  flushOutbox().then(finalizeMigration).catch(error=>{
   console.error("Sinkronisasi cloud setelah online gagal.",error);
   dispatchSyncError(error);
  });
 });
 window.creatorCloud={
  initialize,
  saveWorkspace,
  mergeWorkspace,
  getWorkspace,
  flushWrites,
  getDocument,
  saveDocument,
  deleteDocument,
  flushOutbox
 };
})();
