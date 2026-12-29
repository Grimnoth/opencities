import { NEAR } from "./near.ts";

/** Asks for the map while the page's own scripts get ready. Without it, nothing of the map is asked for until all of them have run.
 *  Connecting begins at once, and so do the two small files that say what the map is made of. The large ones wait until the scripts are here, so they never slow them down.
 *  The first name holds the streets and the ground. Nothing can be built without it, so it comes alone, and the squares follow.
 *  Each link must match the viewer's own request, or it is downloaded twice: the same address, `crossorigin`, and no `cache` or `integrity`.
 *  If the first one can't be loaded, the squares aren't asked for here, because the viewer may then need the whole map instead.
 *  Once the viewer runs, it asks for the rest itself, so this stops. `HERE` on the page's root says so. Both once asked for every square within 10 ms of each other, and all of them came twice.
 *  With `near`, which is the page without a place in its address, it stays out of the way of someone who asked for the closest city or came with an older link. */
/** The attribute that says the viewer has taken over. */
export const HERE = "data-map";
const ASK = `function(folder,at,names,near){if(near){try{if(localStorage.getItem(near))return}catch(e){}if(/[?&]place=/.test(location.search))return}
var link=function(rel,href,then){var l=document.createElement("link");l.rel=rel;if(rel=="preload")l.as="fetch";l.crossOrigin="anonymous";l.href=href;if(then)l.onload=then;document.head.appendChild(l)},left=1,here=function(){return document.documentElement.hasAttribute("${HERE}")},go=function(){if(!--left&&!here())link("preload",at+"/"+names[0]+".json",function(){if(!here())names.slice(1).forEach(function(n){link("preload",at+"/"+n+".json")})})};
link("preconnect",at);["place","edits-light"].forEach(function(n){link("preload",folder+"/"+n+".json")});
[].forEach.call(document.scripts,function(s){if(s.src&&s.async&&!performance.getEntriesByName(s.src).length){left++;s.addEventListener("load",go);s.addEventListener("error",go)}});go()}`;
/** The script for a page that opens this place. `home` is a page without a place in its address. */
export const early = ({ folder, at, names }: { folder: string; at: string; names: string[] }, home = false) => `(${ASK})(${[folder, at, names, home ? NEAR : ""].map((x) => JSON.stringify(x).replaceAll("<", "\\u003c")).join()})`;
