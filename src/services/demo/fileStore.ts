function openFiles(): Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{const request=indexedDB.open('salesdesk-demo-files',1);request.onupgradeneeded=()=>request.result.createObjectStore('files');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
}
export async function saveDemoFile(id:string,contentBase64:string) {
  const database=await openFiles();
  try {await new Promise<void>((resolve,reject)=>{const tx=database.transaction('files','readwrite');tx.objectStore('files').put(contentBase64,id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});} finally {database.close();}
}
export async function readDemoFile(id:string): Promise<string|undefined> {
  const database=await openFiles();
  try {return await new Promise((resolve,reject)=>{const request=database.transaction('files').objectStore('files').get(id);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});} finally {database.close();}
}

export async function deleteDemoFile(id?:string) {
  const database=await openFiles();
  try {await new Promise<void>((resolve,reject)=>{const tx=database.transaction('files','readwrite');if(id)tx.objectStore('files').delete(id);else tx.objectStore('files').clear();tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});}finally{database.close();}
}
