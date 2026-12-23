import {cpSync,copyFileSync,existsSync,mkdirSync,readFileSync,readdirSync} from "node:fs";
import {join,extname} from "node:path";
const dest=".pluffy-pages-build";
mkdirSync(dest,{recursive:true});
const extensions=new Set([".html",".js",".css",".json",".webmanifest",".png",".jpg",".jpeg",".webp",".gif",".ico",".svg",".txt",".xml",".woff",".woff2"]);
for(const name of ["assets","subs"])if(existsSync(name))cpSync(name,join(dest,name),{recursive:true,force:true});
for(const entry of readdirSync(".",{withFileTypes:true})){
 if(!entry.isFile())continue;
 if(extensions.has(extname(entry.name))||entry.name==="_routes.json")copyFileSync(entry.name,join(dest,entry.name));
}
// The repository index.html belongs to the personal portfolio; pluffyminis needs app.html as its homepage.
copyFileSync("app.html",join(dest,"index.html"));
const index=readFileSync(join(dest,"index.html"),"utf8");
const player=readFileSync(join(dest,"pluffy-watch.html"),"utf8");
if(!index.includes('data-pluffy-page="app"')||!player.includes('data-pluffy-page="viewer"'))throw Error("Pages build missing streaming homepage or player");
if(!existsSync(join(dest,"pluffy-watch.js"))||!existsSync(join(dest,"pluffy-unified-player.css")))throw Error("Pages build missing video-player scripts");
console.log("Curated Pages build:",readdirSync(dest,{recursive:true}).length,"items, streaming player ready.");
