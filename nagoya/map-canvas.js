/* TRIP NOTE: a lightweight, WebGL-independent renderer for OpenMapTiles MVT data.
   Data: OpenFreeMap, OpenMapTiles and OpenStreetMap. */
(function(){
"use strict";
const dec=new TextDecoder(),wanted=new Set(["landcover","landuse","park","water","waterway","building","transportation","transportation_name","place","poi","water_name","aerodrome_label","boundary"]);
class Reader{
 constructor(a){this.a=a;this.i=0;this.n=a.length;this.v=new DataView(a.buffer,a.byteOffset,a.byteLength)}
 uint(){let x=0,s=1;for(let j=0;j<10&&this.i<this.n;j++){const b=this.a[this.i++];x+=(b&127)*s;if(!(b&128))return x;s*=128}throw Error("invalid varint")}
 bytes(){const n=this.uint(),e=this.i+n;if(!Number.isSafeInteger(e)||e>this.n)throw Error("invalid mvt length");const a=this.a.subarray(this.i,e);this.i=e;return a}
 skip(w){if(w===0){this.uint();return}if(w===2){this.bytes();return}if(w===1)this.i+=8;else if(w===5)this.i+=4;else throw Error("invalid mvt wire");if(this.i>this.n)throw Error("invalid mvt field")}
 each(fn){while(this.i<this.n){const tag=this.uint(),field=Math.floor(tag/8),wire=tag%8;if(!field)throw Error("invalid mvt field");if(!fn(field,wire,this))this.skip(wire)}}
}
function numbers(a){const r=new Reader(a),v=[];while(r.i<r.n)v.push(r.uint());return v}
const zig=n=>n%2?-(n+1)/2:n/2;
function parseVal(a){let v;new Reader(a).each((f,w,r)=>{if(f===1&&w===2)v=dec.decode(r.bytes());else if(f===2&&w===5){v=r.v.getFloat32(r.i,true);r.i+=4}else if(f===3&&w===1){v=r.v.getFloat64(r.i,true);r.i+=8}else if(f>=4&&f<=7&&w===0){v=r.uint();if(f===6)v=zig(v);if(f===7)v=!!v}else return false;return true});return v}
function geom(raw){const paths=[];let x=0,y=0,path=null,i=0;while(i<raw.length){const cmd=raw[i++],kind=cmd%8,count=Math.floor(cmd/8);if(!count)throw Error("invalid geometry");if(kind===1||kind===2){if(i+count*2>raw.length)throw Error("invalid geometry");for(let j=0;j<count;j++){x+=zig(raw[i++]);y+=zig(raw[i++]);if(kind===1||!path){path=[];paths.push(path)}path.push(x,y)}}else if(kind===7){if(path?.length>=2)path.push(path[0],path[1])}else throw Error("unknown geometry")}return paths}
function parseLayer(a){let name="",extent=4096;const keys=[],values=[],raw=[];new Reader(a).each((f,w,r)=>{if(f===1&&w===2)name=dec.decode(r.bytes());else if(f===2&&w===2)raw.push(r.bytes());else if(f===3&&w===2)keys.push(dec.decode(r.bytes()));else if(f===4&&w===2)values.push(parseVal(r.bytes()));else if(f===5&&w===0)extent=r.uint()||4096;else return false;return true});if(!wanted.has(name))return null;
 const features=[];for(const a of raw){let type=0,tags=[],geometry=[];new Reader(a).each((f,w,r)=>{if(f===2&&w===2)tags=numbers(r.bytes());else if(f===3&&w===0)type=r.uint();else if(f===4&&w===2)geometry=numbers(r.bytes());else return false;return true});if(!geometry.length||!type)continue;const p=Object.create(null);for(let i=0;i+1<tags.length;i+=2){const key=keys[tags[i]];if(key!==undefined)p[key]=values[tags[i+1]]}try{const paths=geom(geometry);if(paths.length)features.push({p,paths,type})}catch(e){}}
 return {name,extent,features}
}
function parseTile(a){const layers=Object.create(null);new Reader(a).each((f,w,r)=>{if(f!==3||w!==2)return false;const l=parseLayer(r.bytes());if(l)layers[l.name]=l;return true});return layers}
function english(p){const names=[p["name:en"],p.name_en,p["name:latin"],p.name_int,p.name];for(const n of names)if(typeof n==="string"&&n.trim()&&!/[\u3040-\u30ff\u3400-\u9fff]/u.test(n))return n.trim();return ""}
function mercator(lat,lng,z){lat=Math.max(-85.05112878,Math.min(85.05112878,lat));const n=256*2**z,s=Math.sin(lat*Math.PI/180);return {x:(lng+180)/360*n,y:(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n}}
function create(pane,onReady,onFail){
 pane.replaceChildren();const canvas=document.createElement("canvas");canvas.className="trip-vector-canvas";canvas.setAttribute("aria-hidden","true");pane.append(canvas);const ctx=canvas.getContext("2d");if(!ctx)throw Error("no canvas");
 let camera=null,template="",maxZoom=14,minZoom=0,dead=false,ready=false,raf=0,timer;const cache=new Map(),pending=new Map(),failed=new Map(),queue=new Map();let workers=0,frameTiles=[];
 const dispose=()=>{dead=true;clearTimeout(timer);if(raf)cancelAnimationFrame(raf);for(const c of pending.values())c.abort();pending.clear();queue.clear();canvas.remove()};
 function fail(){if(dead)return;dispose();onFail()}
 function schedule(){if(!dead&&!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})}
 function fetchTimeout(url,ms){const c=new AbortController(),id=setTimeout(()=>c.abort(),ms);return fetch(url,{signal:c.signal}).finally(()=>clearTimeout(id))}
 function getTile(key,z,x,y){
  if(cache.has(key)||pending.has(key)||queue.has(key)||failed.has(key)||dead)return;
  queue.set(key,{key,z,x,y});pump();
 }
 function pump(){while(!dead&&workers<6&&queue.size){const item=queue.values().next().value;queue.delete(item.key);const c=new AbortController();pending.set(item.key,c);workers++;let id=setTimeout(()=>c.abort(),14000);
   const url=template.replaceAll("{z}",item.z).replaceAll("{x}",item.x).replaceAll("{y}",item.y);
   fetch(url,{signal:c.signal}).then(async r=>{if(!r.ok)throw Error("tile");let ab=await r.arrayBuffer(),a=new Uint8Array(ab);if(a[0]===31&&a[1]===139&&typeof DecompressionStream!=="undefined"){a=new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())}return parseTile(a)}).then(data=>{if(!dead){cache.set(item.key,data);while(cache.size>64){const oldest=cache.keys().next().value;cache.delete(oldest)}}}).catch(()=>{if(!dead)failed.set(item.key,Date.now())}).finally(()=>{clearTimeout(id);pending.delete(item.key);workers--;schedule();pump()});
  }}
 function setCamera(center,zoom,w,h){if(dead)return;camera={center:{lat:center.lat,lng:center.lng},zoom,w,h};schedule()}
 function path(f,t){const sc=t.size/t.extent;ctx.beginPath();for(const points of f.paths){if(points.length<2)continue;ctx.moveTo(t.left+points[0]*sc,t.top+points[1]*sc);for(let i=2;i<points.length;i+=2)ctx.lineTo(t.left+points[i]*sc,t.top+points[i+1]*sc);if(f.type===3)ctx.closePath()}}
 function eachFeature(layer,fn){for(const t of frameTiles){const l=t.data[layer];if(!l)continue;const tile={...t,extent:l.extent};ctx.save();ctx.beginPath();ctx.rect(t.left,t.top,t.size,t.size);ctx.clip();for(const f of l.features)fn(f,tile);ctx.restore()}}
 function fill(layer,choose){eachFeature(layer,(f,t)=>{if(f.type!==3)return;const color=choose(f.p);if(!color)return;path(f,t);ctx.fillStyle=color;ctx.fill("evenodd")})}
 function strokes(layer,choose){eachFeature(layer,(f,t)=>{if(f.type!==2)return;const v=choose(f.p);if(!v)return;path(f,t);ctx.strokeStyle=v[0];ctx.lineWidth=v[1];ctx.lineCap="round";ctx.lineJoin="round";ctx.setLineDash(v[2]||[]);ctx.stroke();ctx.setLineDash([])})}
 function point(f,t){const a=f.paths[0];if(!a||a.length<2)return null;let i=0;if(f.type===2)i=Math.max(0,Math.floor(a.length/4)*2);const sc=t.size/t.extent;return {x:t.left+a[i]*sc,y:t.top+a[i+1]*sc}}
 function candidates(layer,rule,list){for(const t of frameTiles){const l=t.data[layer];if(!l)continue;const tile={...t,extent:l.extent};for(const f of l.features){const name=english(f.p),style=rule(f.p);if(!name||!style)continue;const q=point(f,tile);if(!q||q.x<t.left||q.x>t.left+t.size||q.y<t.top||q.y>t.top+t.size||q.x<5||q.x>camera.w-5||q.y<9||q.y>camera.h-9)continue;list.push({name,x:q.x,y:q.y,...style})}}}
 function labels(z){
  const all=[],placed=[],seen=new Map(),W=camera.w,H=camera.h;
  candidates("place",p=>{const c=p.class||"",rank=Number(p.rank)||10;if(z<8&&!["country","state","city","town"].includes(c))return null;if(z<11&&["suburb","neighbourhood","quarter"].includes(c))return null;const big=["country","city","town"].includes(c);return {priority:big?2+rank/20:6+rank/20,size:big?16:12,color:big?"#2F4051":"#516574",weight:big?"700":"600"}},all);
  if(z>=11)candidates("poi",p=>{const c=p.class||"",sub=p.subclass||"";if(c==="rail"||c==="airport"||["station","subway","railway","halt"].includes(sub))return {priority:0,size:13,color:"#1A63B5",weight:"700",station:true};return null},all);
  if(z>=9)candidates("aerodrome_label",()=>({priority:1,size:13,color:"#1A63B5",weight:"700",station:true}),all);
  if(z>=12)candidates("transportation_name",p=>{const c=p.class||"";if(!["motorway","trunk","primary","secondary","tertiary","minor"].includes(c)||z<14&&["minor","tertiary"].includes(c))return null;return {priority:10,size:11,color:"#5D6975",weight:"500"}},all);
  candidates("water_name",()=>({priority:15,size:11,color:"#437E9D",weight:"500"}),all);
  all.sort((a,b)=>a.priority-b.priority);for(const a of all){if(placed.length>=100)break;const s=a.size;ctx.font=a.weight+" "+s+"px system-ui,sans-serif";const w=Math.min(W-8,ctx.measureText(a.name).width),extra=a.station?17:0,x=a.x-w/2-extra/2,y=a.y-s/2;if(x<3||x+w+extra>W-3||y<3||y+s>H-3)continue;
   const duplicates=seen.get(a.name)||[];if(duplicates.some(q=>Math.hypot(a.x-q.x,a.y-q.y)<110))continue;const b={x:x-4,y:y-4,w:w+extra+8,h:s+8};if(placed.some(q=>b.x<q.x+q.w&&b.x+b.w>q.x&&b.y<q.y+q.h&&b.y+b.h>q.y))continue;placed.push(b);duplicates.push(a);seen.set(a.name,duplicates);
   if(a.station){ctx.fillStyle="#3582C6";ctx.strokeStyle="#FFFFFF";ctx.lineWidth=1.4;ctx.beginPath();ctx.roundRect?ctx.roundRect(x,a.y-7,13,14,3):ctx.rect(x,a.y-7,13,14);ctx.fill();ctx.stroke();ctx.strokeStyle="#FFFFFF";ctx.lineWidth=1.2;ctx.strokeRect(x+3,a.y-4,7,6);ctx.beginPath();ctx.moveTo(x+4,a.y+3);ctx.lineTo(x+3,a.y+5);ctx.moveTo(x+9,a.y+3);ctx.lineTo(x+10,a.y+5);ctx.stroke()}
   ctx.textAlign="left";ctx.textBaseline="middle";ctx.lineJoin="round";ctx.strokeStyle="#FFFFFF";ctx.lineWidth=3;ctx.strokeText(a.name,x+extra,a.y,w);ctx.fillStyle=a.color;ctx.fillText(a.name,x+extra,a.y,w)
  }}
 function draw(){
  if(dead||!camera||!template||!camera.w||!camera.h)return;const {zoom,w,h,center}=camera,z=Math.max(minZoom,Math.min(maxZoom,Math.floor(zoom-1))),size=256*2**(zoom-z),c=mercator(center.lat,center.lng,zoom),left=c.x-w/2,top=c.y-h/2,n=2**z;
  frameTiles=[];const necessary=new Set();let requested=0,errors=0;
  for(let x=Math.floor(left/size);x<=Math.floor((left+w)/size);x++)for(let y=Math.floor(top/size);y<=Math.floor((top+h)/size);y++){if(y<0||y>=n)continue;const xx=(x%n+n)%n,key=z+"/"+xx+"/"+y;necessary.add(key);requested++;const data=cache.get(key);if(data){cache.delete(key);cache.set(key,data);frameTiles.push({data,left:x*size-left,top:y*size-top,size})}else{if(failed.has(key)&&Date.now()-failed.get(key)>20000)failed.delete(key);if(failed.has(key))errors++;else getTile(key,z,xx,y)}}
  for(const key of queue.keys())if(!necessary.has(key))queue.delete(key);
  if(!frameTiles.length){if(!ready&&requested>0&&requested===errors)fail();return}
  const ratio=Math.min(window.devicePixelRatio||1,2),ww=Math.round(w*ratio),hh=Math.round(h*ratio);
  if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh;canvas.style.width=w+"px";canvas.style.height=h+"px"}ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle="#F4F2EB";ctx.fillRect(0,0,w,h);
  fill("landuse",p=>["residential","commercial","industrial","retail"].includes(p.class)?"#EAE6DF":p.class==="cemetery"?"#CFE3C4":null);
  fill("landcover",p=>["wood","grass","farmland"].includes(p.class)?(p.class==="wood"?"#C5DDB8":"#D8E7C7"):null);
  fill("park",()=>"#C6E2C0");fill("water",()=>"#B6DDEB");strokes("waterway",()=>["#9ACBDF",Math.max(1,zoom-11)]);
  if(zoom>=13)fill("building",()=>"#E2DDD6");
  strokes("boundary",p=>["#B4BBC3",p.admin_level<=4?1.2:0.7,[4,5]]);
  const high=["motorway","trunk","primary","secondary"],minor=["tertiary","minor","service","track","path","footway","pedestrian","cycleway"],rails=["rail","transit","subway","tram","light_rail","monorail"];
  strokes("transportation",p=>{const c=p.class||"";if(!minor.includes(c))return null;if(zoom<11||zoom<13&&["service","path","footway","track","cycleway"].includes(c))return null;return [c==="tertiary"?"#FFFDFC":"#FFFFFF",c==="tertiary"?3:zoom>=16?2.2:1.2,p.brunnel==="tunnel"?[3,3]:[]]});
  const mainRoad=p=>high.includes(p.class)&&(zoom>=9.5||p.class!=="secondary");
  strokes("transportation",p=>mainRoad(p)?["#D4CCBE",zoom>=14?6.5:2.5]:null);
  strokes("transportation",p=>mainRoad(p)?[["motorway","trunk"].includes(p.class)?"#F6D99A":"#FFFEFA",zoom>=14?4.6:1.5,p.brunnel==="tunnel"?[4,3]:[]]:null);
  strokes("transportation",p=>zoom>=11&&rails.includes(p.class)?["#FFFFFF",zoom>=14?4.5:2.5]:null);
  strokes("transportation",p=>zoom>=11&&rails.includes(p.class)?["#8295A5",zoom>=14?1.8:1,[4,3]]:null);labels(zoom-1);
  if(!ready&&frameTiles.length+errors>=requested&&frameTiles.length){ready=true;clearTimeout(timer);onReady()}
 }
 timer=setTimeout(()=>{if(!ready)fail()},18000);
 fetchTimeout("https://tiles.openfreemap.org/planet",10000).then(r=>{if(!r.ok)throw Error("tilejson");return r.json()}).then(v=>{if(dead)return;const t=v.tiles?.[0];if(typeof t!=="string"||!t.startsWith("https://")||!t.includes("{z}")||!t.includes("{x}")||!t.includes("{y}"))throw Error("tilejson shape");template=t;maxZoom=Number.isFinite(+v.maxzoom)?Math.min(16,+v.maxzoom):14;minZoom=Number.isFinite(+v.minzoom)?+v.minzoom:0;schedule()}).catch(fail);
 return {setCamera,remove:dispose};
}
window.TripCanvasMap={create};
if(typeof module!=="undefined")module.exports={parseTile,english,mercator};
})();
