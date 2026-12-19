"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const configKey="trip-private-config:v1:"+location.pathname.replace(/index\.html$/,"").replace(/\/?$/,"/");
function validConfig(c){
 if(!c||c.format!=="trip-private-config"||c.version!==1||typeof c.id!=="string"||!c.id||typeof c.title!=="string"||!c.title)throw Error("format");
 if(!Array.isArray(c.dates)||!c.dates.length||c.dates.length>25||!c.dates.every(d=>typeof d==="string")||!Array.isArray(c.weekdays)||c.weekdays.length!==c.dates.length)throw Error("dates");
 if(!Array.isArray(c.seed)||!c.seed.every(p=>p&&typeof p.id==="string"&&typeof p.name==="string"&&typeof p.category==="string"&&(!p.aliases||Array.isArray(p.aliases))))throw Error("places");
 if(!Array.isArray(c.rows)||c.rows.length<2||!c.rows.every(r=>Array.isArray(r)))throw Error("rows");
 const u=new URL(c.sheetUrl);
 if(u.protocol!=="https:"||u.hostname!=="docs.google.com"||!/^\/spreadsheets\/d\/[A-Za-z0-9_-]+(?:\/|$)/.test(u.pathname))throw Error("sheet");
 if(c.mapUrl){const m=new URL(c.mapUrl);if(m.protocol!=="https:"||!(m.hostname==="maps.app.goo.gl"||m.hostname==="www.google.com"||m.hostname==="google.com"||m.hostname==="maps.google.com"))throw Error("map")}
 return c;
}
let config=null;
try {const raw=localStorage.getItem(configKey); if(raw)config=validConfig(JSON.parse(raw));}catch(e){}
const key="trip-private-records:v1:"+location.pathname.replace(/index\.html$/,"").replace(/\/?$/,"/")+":"+(config?.id||"setup");
const SHEET_ID=config?new URL(config.sheetUrl).pathname.match(/\/d\/([A-Za-z0-9_-]+)/)[1]:"";
const SHEET_GID=config&&/^\d+$/.test(String(config.sheetGid))?String(config.sheetGid):"0";
const dates=config?.dates||[],weekdays=config?.weekdays||[],seed=config?.seed||[],original=config?.rows||[];
const defaultCenter=config?.mapCenter&&Number.isFinite(config.mapCenter.lat)&&Number.isFinite(config.mapCenter.lng)?{lat:config.mapCenter.lat,lng:config.mapCenter.lng}:{lat:0,lng:0};
const defaultZoom=config?.mapCenter?.zoom>=4&&config.mapCenter.zoom<=18?config.mapCenter.zoom:4;
const iconPaths={
 "관광":'<path d="M5 21V4m0 1c4-2 5 2 9 0l4-1v10l-4 1c-4 2-5-2-9 0"/>',
 "쇼핑":'<path d="M5 8h14l1.5 12h-17L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
 "교통":'<rect x="5.5" y="3" width="13" height="16" rx="3"/><path d="M6 11h12M12 3v8M8.5 19l-2 3m9-3 2 3"/><path d="M9 15h.01M15 15h.01" stroke-width="3"/>',
 "음식점":'<path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v19M18 3c-2.5 1.5-4 4.5-4 8v2h4m0-10v19"/>',
 "카페":'<path d="M4 5h13v8a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V5Zm13 1h2a3 3 0 0 1 0 6h-2M3 21h17"/>',
 "숙소":'<path d="M3 20V6m18 14V11a3 3 0 0 0-3-3h-5v7M3 15h18M7 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/>',
 "기타":'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'
};
const icons=iconPaths;
const canonicalCategory=c=>c==="맛집"?"음식점":Object.hasOwn(iconPaths,c)?c:"기타";
function pictogram(category){return '<svg class="picto" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+iconPaths[canonicalCategory(category)]+'</svg>'}

const cats=Object.keys(icons);
let data={custom:[],overrides:{},hidden:[],visited:[],rows:original,syncAt:null}; 
try{const raw=JSON.parse(localStorage.getItem(key)||"null");if(raw&&typeof raw==="object")data={...data,...raw};}catch(e){}
let filterDay="all",filterCat="전체",selection=null,tab="places",search="",toastTimer;
const store=()=>{try{localStorage.setItem(key,JSON.stringify(data));}catch(e){toast("기기 저장소에 저장할 수 없어요.");}};
function toast(message){const node=$("#toast");node.textContent=message;node.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.hidden=true,2900)}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s??"").toLowerCase().replace(/\s+/g,"");
const all=()=>[...seed.filter(p=>!data.hidden.includes(p.id)).map(p=>({...p,...data.overrides[p.id]})),...data.custom].filter(p=>p&&p.id&&p.name).map(p=>({...p,category:canonicalCategory(p.category)}));
const dayCol=d=>dates.indexOf(d)+1;
function region(d){const row=data.rows.find(r=>["장소","지역"].includes(norm(r[0])));return String(row?.[dayCol(d)]||"미정")}
function matches(p,value){const v=norm(value);return v&&[p.name,p.jp,...(p.aliases||[])].filter(Boolean).some(a=>v.includes(norm(a)))}
function dateList(p){const scheduled=dates.filter(d=>data.rows.slice(2).some(row=>matches(p,row[dayCol(d)])));return scheduled.length?scheduled:(p.date?[p.date]:[])}
const dateLabel=p=>dateList(p).join(" · ")||"일정 미정";
const coordsOK=p=>p.lat!=null&&p.lng!=null&&Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lng))&&Math.abs(p.lat)<=90&&Math.abs(p.lng)<=180;
const safeURL=s=>{try{const u=new URL(s);return u.protocol==="https:"||u.protocol==="http:"?u.href:"";}catch(e){return ""}};
function mapsLink(p){return safeURL(p.link)||"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(p.query||p.name+" "+(p.area||""));}
function dirLink(p){return "https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(p.query|| (coordsOK(p)?[p.lat,p.lng].join(","):p.name+" "+(p.area||"")));}
function visible(){return all().filter(p=>(filterDay==="all"||dateList(p).includes(filterDay))&&(filterCat==="전체"||filterCat===p.category)&&(!search||norm([p.name,p.area,p.jp,p.note].join(" ")).includes(norm(search))))}
function renderDays(){
 $("#days").innerHTML=[["all","전체","여행 일정"],...dates.map((d,i)=>[d,d+" ("+weekdays[i]+")",region(d)])].map(([d,title,sub])=>'<button class="day '+(filterDay===d?'active':'')+'" data-day="'+esc(d)+'"><b>'+esc(title)+'</b><span>'+esc(sub)+'</span></button>').join("");
 $$("#days button").forEach(b=>b.onclick=()=>{filterDay=b.dataset.day;selection=null;switchTab(filterDay==="all"?"places":"itinerary");render();fitMap();syncSheet(false);});
}
function renderFilters(){$("#filters").innerHTML=["전체",...cats.filter(c=>all().some(p=>p.category===c))].map(c=>'<button class="filter '+(filterCat===c?"active":"")+'" data-cat="'+esc(c)+'">'+(c==="전체"?'':pictogram(c))+esc(c)+'</button>').join("");$$("#filters button").forEach(b=>b.onclick=()=>{filterCat=b.dataset.cat;selection=null;render();fitMap()})}
function renderPlaces(){
 let items=visible();$("#scope").textContent=(filterDay==="all"?"전체 저장 장소":filterDay+" 일정 장소")+" · "+items.length+"곳";
 $("#places").innerHTML=items.length?items.map(p=>'<article class="place-card '+(selection===p.id?"selected":"")+'" tabindex="0" role="button" data-id="'+esc(p.id)+'" aria-label="'+esc(p.name)+' 지도에서 보기"><span class="category-icon" data-category="'+esc(p.category)+'">'+pictogram(p.category)+'</span><div class="place-info"><h3>'+esc(p.name)+'</h3><p>'+esc(p.area||"지역 미정")+' · '+esc(dateLabel(p))+'</p>'+(p.note?'<p class="note">'+esc(p.note)+'</p>':'')+'</div><div class="place-actions"><button class="icon-btn edit-btn" title="장소 편집" aria-label="'+esc(p.name)+' 편집">✎</button><button class="icon-btn visit-btn '+(data.visited.includes(p.id)?"done":"")+'" aria-pressed="'+data.visited.includes(p.id)+'" title="방문 체크" aria-label="'+esc(p.name)+' 방문 체크">'+(data.visited.includes(p.id)?"✓":"○")+'</button></div></article>').join(""):'<div class="empty-state">해당하는 장소가 없어요.<br>전체 날짜를 보거나 새 장소를 추가해 보세요.</div>';
 $$("#places .place-card").forEach(el=>{const id=el.dataset.id;el.onclick=()=>selectPlace(id,true);el.onkeydown=e=>{if(e.target===el&&(e.key==="Enter"||e.key===" ")){e.preventDefault();selectPlace(id,true)}};el.querySelector(".edit-btn").onclick=e=>{e.stopPropagation();editPlace(id)};el.querySelector(".visit-btn").onclick=e=>{e.stopPropagation();visit(id)}});
 $("#tab-count").textContent=all().length;$("#place-count").textContent=all().length;$("#visited-count").textContent=all().filter(p=>data.visited.includes(p.id)).length;
}
function renderSchedule(){
 const ds=filterDay==="all"?dates:[filterDay];
 $("#schedule").innerHTML=ds.map(d=>'<section class="schedule-day"><div class="schedule-title"><strong>'+esc(d+" ("+weekdays[dates.indexOf(d)]+")")+'</strong><span>'+esc(region(d))+'</span></div>'+data.rows.slice(2).filter(row=>row[0]||row.slice(1).some(Boolean)).map(row=>{
  const v=row[dayCol(d)]||"",p=all().find(item=>matches(item,v));return '<div class="schedule-row"><span class="slot">'+esc(row[0]||"기타")+'</span><div class="slot-content">'+(v?(p?'<button data-sel="'+esc(p.id)+'">'+esc(v)+'</button>':esc(v)):'<span class="unset">미정</span>')+'</div></div>'
 }).join("")+'</section>').join("");
 $$("[data-sel]").forEach(b=>b.onclick=()=>selectPlace(b.dataset.sel,true));
}
function renderDetail(){
 const p=all().find(p=>p.id===selection); if(!p){$("#detail").innerHTML='<span class="pin-placeholder">⌖</span><div><strong>지도와 목록을 함께 사용하세요</strong><p>핀 또는 장소를 누르면 상세 정보가 표시돼요.</p></div>';return}
 $("#detail").innerHTML='<span class="category-icon" data-category="'+esc(p.category)+'">'+pictogram(p.category)+'</span><div><strong>'+esc(p.name)+'</strong><p>'+esc([p.jp,p.area,dateLabel(p)].filter(Boolean).join(" · "))+'</p>'+(p.note?'<p>'+esc(p.note)+'</p>':'')+(!coordsOK(p)?'<p>좌표 미등록 · Google Maps에서 위치 확인</p>':'')+'<div class="detail-cta"><a href="'+esc(mapsLink(p))+'" target="_blank" rel="noopener">Google Maps</a><a class="route" href="'+esc(dirLink(p))+'" target="_blank" rel="noopener">길찾기</a><button id="detail-visit">'+(data.visited.includes(p.id)?"✓ 방문 완료":"○ 방문 체크")+'</button><button id="detail-edit">편집</button></div></div>';
 $("#detail-visit").onclick=()=>visit(p.id);$("#detail-edit").onclick=()=>editPlace(p.id);
}
function switchTab(name){tab=name;$$(".tab").forEach(el=>{el.classList.toggle("active",el.dataset.tab===name);el.setAttribute("aria-selected",el.dataset.tab===name)});$("#places-panel").hidden=name!=="places";$("#itinerary-panel").hidden=name!=="itinerary"}
function render(){renderDays();renderFilters();renderPlaces();renderSchedule();renderDetail();drawMap();$("#map-caption").textContent=filterDay==="all"?"저장한 장소를 지도에 표시합니다.":filterDay+" · "+region(filterDay)+" 일정 장소";}
function selectPlace(id,focusMap,fromMap=false){const p=all().find(e=>e.id===id);if(!p)return;selection=id;if(fromMap){switchTab("places");if(!visible().some(e=>e.id===id)){filterDay="all";filterCat="전체";search="";$("#search").value=""}}else if(!visible().some(e=>e.id===id)){filterCat="전체";search="";$("#search").value="";if(!dateList(p).includes(filterDay))filterDay="all"}if(focusMap&&coordsOK(p)){center={lat:Number(p.lat),lng:Number(p.lng)};zoom=16}render();if(fromMap){const card=$$("#places .place-card").find(el=>el.dataset.id===id);if(card&&window.innerWidth>900)card.scrollIntoView({block:"nearest",behavior:"smooth"})}else if(focusMap&&window.innerWidth<=900){$("#map").scrollIntoView({block:"start",behavior:"smooth"})}}
function visit(id){data.visited=data.visited.includes(id)?data.visited.filter(v=>v!==id):[...data.visited,id];store();render();toast(data.visited.includes(id)?"방문 완료로 표시했어요.":"방문 체크를 해제했어요.")}
$$(".tab").forEach(b=>b.onclick=()=>{switchTab(b.dataset.tab);render()});
$("#search").oninput=e=>{search=e.target.value;selection=null;renderPlaces();renderDetail();drawMap()};
const map=$("#map"),tiles=$("#tiles"),markerLayer=$("#markers");
let center={...defaultCenter},zoom=defaultZoom,drag=null,userLocation=null,mapErrors=0,mapSuccess=0;
function project(lat,lng,z){const n=256*2**z;let s=Math.sin(Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180);return {x:(lng+180)/360*n,y:(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n}}
function unproject(x,y,z){const n=256*2**z;return {lat:Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI,lng:x/n*360-180}}
let tileCache=new Map();
function drawMap(){if(!config)return;const w=map.clientWidth,h=map.clientHeight;if(!w||!h)return;const c=project(center.lat,center.lng,zoom),left=c.x-w/2,top=c.y-h/2;const minX=Math.floor(left/256),maxX=Math.floor((left+w)/256),minY=Math.floor(top/256),maxY=Math.floor((top+h)/256),n=2**zoom;const needed=new Set();for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++){if(y<0||y>=n)continue;const key=zoom+"/"+x+"/"+y;needed.add(key);let img=tileCache.get(key);if(!img){img=document.createElement("img");img.alt="";img.draggable=false;img.referrerPolicy="strict-origin-when-cross-origin";img.src="https://tile.openstreetmap.org/"+zoom+"/"+((x%n+n)%n)+"/"+y+".png";img.onload=()=>{mapSuccess++;$("#map-error").hidden=true};img.onerror=()=>{mapErrors++;if(mapSuccess===0&&mapErrors>=2)$("#map-error").hidden=false};tileCache.set(key,img);tiles.appendChild(img)}img.style.left=Math.floor(x*256-left)+"px";img.style.top=Math.floor(y*256-top)+"px"}for(const [k,img] of tileCache){if(!needed.has(k)){img.remove();tileCache.delete(k)}}
 markerLayer.replaceChildren();const locs=visible().filter(coordsOK).map(p=>{let a=project(Number(p.lat),Number(p.lng),zoom);return {p,x:a.x-left,y:a.y-top}});if(selection&&!locs.some(x=>x.p.id===selection)){let p=all().find(p=>p.id===selection);if(p&&coordsOK(p)){let a=project(Number(p.lat),Number(p.lng),zoom);locs.push({p,x:a.x-left,y:a.y-top})}}
 const groups=[];for(let l of locs){const g=groups.find(g=>Math.hypot(g.x-l.x,g.y-l.y)<34);if(g&&zoom<17){g.items.push(l);g.x=g.items.reduce((s,i)=>s+i.x,0)/g.items.length;g.y=g.items.reduce((s,i)=>s+i.y,0)/g.items.length}else groups.push({x:l.x,y:l.y,items:[l]})}
 for(const g of groups){if(g.x<-25||g.x>w+25||g.y<-25||g.y>h+25)continue;const l=g.items[0],p=l.p,button=document.createElement("button"),active=selection===p.id;button.className="marker "+(g.items.length>1?"cluster":active?"selected":data.visited.includes(p.id)?"visited":"");if(g.items.length===1)button.dataset.category=p.category;button.style.left=g.x+"px";button.style.top=g.y+"px";if(g.items.length>1)button.textContent=String(g.items.length);else button.innerHTML=pictogram(p.category);button.setAttribute("aria-label",g.items.length>1?g.items.length+"개 장소 모음":p.name);button.title=g.items.map(i=>i.p.name).join(", ");if(active&&g.items.length===1){const label=document.createElement("span");label.className="marker-label";label.textContent=p.name;button.append(label)}button.onclick=e=>{e.stopPropagation();if(g.items.length>1){let mid=unproject(g.x+left,g.y+top,zoom);center=mid;zoom=Math.min(18,zoom+Math.max(2,15-zoom));drawMap()}else selectPlace(p.id,true,true)};markerLayer.append(button)}
 if(userLocation){const u=project(userLocation.lat,userLocation.lng,zoom);let dot=document.createElement("span");dot.style.cssText="position:absolute;left:"+(u.x-left)+"px;top:"+(u.y-top)+"px;transform:translate(-50%,-50%);width:16px;height:16px;border-radius:50%;background:#3090ff;border:3px solid #fff;box-shadow:0 0 0 5px #3090ff55;";markerLayer.append(dot)}
}
function fitMap(){if(!config)return;let ps=visible().filter(coordsOK);if(!ps.length){center={...defaultCenter};zoom=defaultZoom;drawMap();return}if(ps.length===1){center={lat:+ps[0].lat,lng:+ps[0].lng};zoom=13;drawMap();return}let minLat=Math.min(...ps.map(p=>+p.lat)),maxLat=Math.max(...ps.map(p=>+p.lat)),minLng=Math.min(...ps.map(p=>+p.lng)),maxLng=Math.max(...ps.map(p=>+p.lng));center={lat:(minLat+maxLat)/2,lng:(minLng+maxLng)/2};zoom=16;for(;zoom>4;zoom--){let a=project(maxLat,minLng,zoom),b=project(minLat,maxLng,zoom);if(b.x-a.x<map.clientWidth-80&&b.y-a.y<map.clientHeight-75)break}drawMap()}
$("#zoom-in").onclick=()=>{zoom=Math.min(18,zoom+1);drawMap()};$("#zoom-out").onclick=()=>{zoom=Math.max(4,zoom-1);drawMap()};$("#fit").onclick=()=>{fitMap()};$("#locate").onclick=()=>{if(!navigator.geolocation)return toast("이 브라우저는 현재 위치를 지원하지 않아요.");navigator.geolocation.getCurrentPosition(g=>{userLocation={lat:g.coords.latitude,lng:g.coords.longitude};center=userLocation;zoom=15;drawMap()},()=>toast("위치 권한을 확인해 주세요."),{timeout:10000,enableHighAccuracy:false})};
map.addEventListener("pointerdown",e=>{if(e.target.closest("button,a")||e.button!==0)return;map.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,base:project(center.lat,center.lng,zoom),id:e.pointerId};map.classList.add("dragging")});map.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;center=unproject(drag.base.x-(e.clientX-drag.x),drag.base.y-(e.clientY-drag.y),zoom);drawMap()});function stop(){drag=null;map.classList.remove("dragging")}map.addEventListener("pointerup",stop);map.addEventListener("pointercancel",stop);map.addEventListener("wheel",e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom=Math.max(4,Math.min(18,zoom+(e.deltaY<0?1:-1)));drawMap()},{passive:false});map.addEventListener("keydown",e=>{if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","+","-","="].includes(e.key))return;e.preventDefault();if(e.key==="+"||e.key==="=")zoom=Math.min(18,zoom+1);else if(e.key==="-")zoom=Math.max(4,zoom-1);else{let p=project(center.lat,center.lng,zoom);center=unproject(p.x+({ArrowLeft:-80,ArrowRight:80}[e.key]||0),p.y+({ArrowUp:-80,ArrowDown:80}[e.key]||0),zoom)}drawMap()});
new ResizeObserver(()=>drawMap()).observe(map);
function editPlace(id){const p=all().find(p=>p.id===id)||{};$("#dialog-title").textContent=p.id?"장소 편집":"장소 추가";$("#edit-id").value=p.id||"";$("#name").value=p.name||"";$("#category").value=p.category||"관광";$("#date").value=p.date||"";$("#area").value=p.area||"";$("#link").value=p.link||"";$("#coords").value=coordsOK(p)?p.lat+", "+p.lng:"";$("#note").value=p.note||"";$("#delete-place").hidden=!p.id;$("#place-dialog").showModal()}
$("#add").onclick=()=>editPlace();$$("[data-close]").forEach(b=>b.onclick=()=>b.closest("dialog").close());function parseCoords(s){let m=s.match(/(-?\d+(?:\.\d+)?)[,\s]+\s*(-?\d+(?:\.\d+)?)/);if(!m)return null;let p={lat:+m[1],lng:+m[2]};return coordsOK(p)?p:null}function fromLink(s){if(!s)return null;let d=s;try{d=decodeURIComponent(s)}catch(e){}let m=d.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/);if(m)return parseCoords(m[1]+","+m[2]);m=d.match(/@(-?[\d.]+),(-?[\d.]+)/);return m?parseCoords(m[1]+","+m[2]):null}
$("#place-form").onsubmit=e=>{e.preventDefault();const id=$("#edit-id").value||crypto.randomUUID(),old=all().find(p=>p.id===id)||{},link=$("#link").value.trim(),typed=$("#coords").value.trim(),coords=parseCoords(typed)||fromLink(link);if(typed&&!coords)return toast("위도, 경도를 올바르게 입력해 주세요.");const p={...old,id,name:$("#name").value.trim(),category:$("#category").value,date:$("#date").value,area:$("#area").value.trim(),link,note:$("#note").value.trim(),lat:coords?.lat??null,lng:coords?.lng??null};if(!p.name)return;if(seed.some(s=>s.id===id))data.overrides[id]=p;else{data.custom=data.custom.filter(p=>p.id!==id);data.custom.push(p)}store();$("#place-dialog").close();filterDay="all";filterCat="전체";search="";$("#search").value="";switchTab("places");selectPlace(id,coordsOK(p));toast("장소를 저장했어요.")};
$("#delete-place").onclick=()=>{const id=$("#edit-id").value;if(!confirm("이 기기의 장소 목록에서 삭제할까요?"))return;if(seed.some(p=>p.id===id))data.hidden.push(id);else data.custom=data.custom.filter(p=>p.id!==id);data.visited=data.visited.filter(v=>v!==id);if(selection===id)selection=null;store();$("#place-dialog").close();render();fitMap();toast("장소를 삭제했어요.")};
$("#backup").onclick=()=>$("#backup-dialog").showModal();$("#download").onclick=()=>{const blob=new Blob([JSON.stringify({format:"trip-note",version:1,custom:data.custom,overrides:data.overrides,hidden:data.hidden,visited:data.visited},null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="trip-records-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)};
$("#import").onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const b=JSON.parse(await file.text());if(!["nagoya-trip-note","trip-note"].includes(b.format)||b.version!==1||!Array.isArray(b.custom)||!Array.isArray(b.hidden)||!Array.isArray(b.visited)||!b.overrides||typeof b.overrides!=="object")throw Error("format");if(!confirm("현재 기기의 장소 및 방문 기록을 이 백업으로 교체할까요?"))return;data={...data,custom:b.custom.filter(p=>p&&typeof p.name==="string"&&typeof p.id==="string"),overrides:b.overrides,hidden:b.hidden.filter(v=>typeof v==="string"),visited:b.visited.filter(v=>typeof v==="string")};store();selection=null;render();fitMap();$("#backup-dialog").close();toast("기록을 가져왔어요.")}catch{toast("올바른 백업 파일인지 확인해 주세요.")}finally{e.target.value=""}};
function syncStatus(message){$("#sync-status").textContent=message;$("#refresh").title=message;$("#refresh").setAttribute("aria-label","일정 갱신 — "+message);}
let syncBusy=false;function syncSheet(user=false){if(!config||!SHEET_ID||syncBusy)return;syncBusy=true;$("#refresh").disabled=true;syncStatus("Google Sheets에서 일정을 불러오는 중…");const cb="tripSheetResponse_"+Date.now(),script=document.createElement("script");let timer;function finish(ok,msg){clearTimeout(timer);delete window[cb];script.remove();syncBusy=false;$("#refresh").disabled=false;syncStatus(msg);if(user)toast(msg)}window[cb]=response=>{try{if(response?.status==="error"||!response?.table?.rows)throw Error("sheet");const rows=response.table.rows.map(r=>Array.from({length:dates.length+1},(_,i)=>String(r.c?.[i]?.f??r.c?.[i]?.v??"")));if(rows.length<3||!rows[0].slice(1).some(Boolean))throw Error("shape");const changed=JSON.stringify(rows)!==JSON.stringify(data.rows);data.rows=rows;data.syncAt=new Date().toISOString();store();if(changed){if(selection&&!visible().some(p=>p.id===selection))selection=null;render();if(!selection)fitMap()}finish(true,"원본 일정표 갱신 완료 · "+new Date(data.syncAt).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Seoul"}))}catch(e){finish(false,"원본을 읽지 못했어요. 저장된 일정 표시 중")}};script.onerror=()=>finish(false,"원본을 읽지 못했어요. 저장된 일정 표시 중");timer=setTimeout(()=>finish(false,"연결이 지연돼 저장된 일정을 표시합니다."),12000);script.src="https://docs.google.com/spreadsheets/d/"+SHEET_ID+"/gviz/tq?gid="+encodeURIComponent(SHEET_GID)+"&range="+encodeURIComponent("A1:"+String.fromCharCode(65+Math.min(dates.length,25))+"50")+"&headers=0&tqx="+encodeURIComponent("out:json;responseHandler:"+cb)+"&_="+Date.now();document.head.append(script)}
$("#refresh").onclick=()=>syncSheet(true);
function setPrivateFields(){
 if(!config){$("#setup").hidden=false;$("#trip-content").hidden=true;$("#refresh").hidden=true;$$(".sheet-link").forEach(a=>a.hidden=true);return}
 $("#setup").hidden=true;$("#trip-content").hidden=false;$("#refresh").hidden=false;
 document.title=config.title;$("#trip-title").textContent=config.title;$("#trip-date").textContent=config.dateLabel||"";
 $("#trip-subtitle").textContent=config.subtitle||"";$("#brand-subtitle").textContent=config.brandSubtitle||"MY TRAVEL";
 $("#schedule-label").textContent=config.scheduleLabel||dates[0]+" — "+dates.at(-1);
 $("#footer-title").textContent=config.title;
 $$(".sheet-link").forEach(a=>{a.href=config.sheetUrl;a.hidden=false});
 $("#map-list-link").href=config.mapUrl||"#";$("#map-list-link").hidden=!config.mapUrl;
 $("#date").replaceChildren(new Option("미정",""),...dates.map(d=>new Option(d,d)));
}
async function importConfig(input){
 const file=input.files?.[0];if(!file)return;
 try{
  const c=validConfig(JSON.parse(await file.text()));
  if(config&&!confirm("현재 기기의 여행 설정을 이 파일로 교체할까요?"))return;
  localStorage.setItem(configKey,JSON.stringify(c));location.reload();
 }catch(e){toast("올바른 여행 설정 파일인지 또는 기기 저장소 사용이 가능한지 확인해 주세요.");input.value=""}
}
$("#setup-file").onchange=e=>importConfig(e.target);
$("#replace-config").onchange=e=>importConfig(e.target);
$("#settings").onclick=()=>$("#config-dialog").showModal();
$("#export-config").onclick=()=>{
 if(!config)return toast("먼저 여행 설정을 불러와 주세요.");
 const blob=new Blob([JSON.stringify(config,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="trip-private-config.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
};
setPrivateFields();
if(config){
 window.addEventListener("online",()=>syncSheet(false));window.addEventListener("focus",()=>syncSheet(false));document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncSheet(false)});setInterval(()=>{if(!document.hidden)syncSheet(false)},45000);switchTab("places");render();fitMap();syncSheet(false);
}
