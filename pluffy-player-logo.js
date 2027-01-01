/* Only known published Studio image URLs and the bundled P.S. title logo are allowed. */
(function(){
 const defaultLogo="assets/ps-logo-white.png",legacy="https://tonysigan-rgb.github.io/tony-sigan-portfolio/"+defaultLogo,primary="https://pluffyminis.tonysiganlapok.com/"+defaultLogo;
 function logoURL(value,key){
  if(value===undefined||value===null)return key==="ps"?defaultLogo:"";
  if(value===defaultLogo||value===legacy||value===primary)return key==="ps"?defaultLogo:"";
  if(typeof value!=="string"||!value)return "";
  try{const u=new URL(value);if(u.origin==="https://pluffy-studio.tonysigan.workers.dev"&&/^\/api\/media\/m-[a-f0-9]{32}$/.test(u.pathname)&&!u.search&&!u.hash&&!u.username&&!u.password)return u.href;}catch{}
  return "";
 }
 function apply(img,value,key){
  if(!img)return;
  const src=logoURL(value,key);
  if(!src){img.hidden=true;img.removeAttribute("src");return;}
  img.onerror=()=>{img.hidden=true;};
  img.hidden=false;if(img.getAttribute("src")!==src)img.src=src;
 }
 window.PLUFFY_PLAYER_LOGO={apply,logoURL};
})();