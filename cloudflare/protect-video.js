const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
// Admin-only operation (called by the authenticated, CSRF-protected Studio route).
// Verify source and destination content before removing the re-creatable public object.
async function hashObject(object){
 if(!object?.body)throw Error("Video could not be read.");
 const digest=new crypto.DigestStream("SHA-256");await object.body.pipeTo(digest);return hex(await digest.digest);
}
export async function protectVideoObject(env,name){
 if(!env.VIDEOS||!env.PAID_VIDEOS)throw Error("Public video bucket cannot be migrated: private storage is unavailable.");
 const source=await env.VIDEOS.get(name);
 if(!source?.body){if(await env.PAID_VIDEOS.head(name))return "Already private.";throw Error("No uploaded video found.");}
 const digest=await hashObject(source);
 let dest=await env.PAID_VIDEOS.head(name);
 if(!dest){
  const copy=await env.VIDEOS.get(name,{onlyIf:{etagMatches:source.etag}});
  if(!copy?.body||copy.version!==source.version)throw Error("Public video changed. Retry without uploading at the same time.");
  const pipe=new FixedLengthStream(source.size);
  const pumping=copy.body.pipeTo(pipe.writable);
  const writing=env.PAID_VIDEOS.put(name,pipe.readable,{onlyIf:new Headers({"If-None-Match":"*"}),sha256:digest,httpMetadata:source.httpMetadata,customMetadata:source.customMetadata});
  const [result]=await Promise.all([writing,pumping]);if(!result)throw Error("A private video already exists. Refresh and retry.");
  dest=await env.PAID_VIDEOS.head(name);
 }
 if(!dest||dest.size!==source.size)throw Error("Private video does not match; the public copy was retained.");
 const destHash=dest.checksums?.sha256?hex(new Uint8Array(dest.checksums.sha256)):await hashObject(await env.PAID_VIDEOS.get(name));
 if(destHash!==digest)throw Error("Private video does not match; the public copy was retained.");
 const [latestPublic,latestPrivate]=await Promise.all([env.VIDEOS.head(name),env.PAID_VIDEOS.head(name)]);
 if(!latestPublic||latestPublic.version!==source.version||!latestPrivate||latestPrivate.version!==dest.version)throw Error("Video changed during verification; stopped without deletion.");
 await env.VIDEOS.delete(name);
 if(await env.VIDEOS.head(name))throw Error("Public copy still exists. Check storage before trying again.");
 return "Verified private copy; public file removed.";
}
