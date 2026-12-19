"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const config={"id":"nagoya-2027","title":"나고야여행","brandSubtitle":"JAPAN 2027","dateLabel":"JAN 21 — 26, 2027","subtitle":"일본 중부 · 5박 6일","scheduleLabel":"1월 21일 — 26일","sheetUrl":"https://docs.google.com/spreadsheets/d/126YnDmEDiImDpdGOCMhqShanVt1wiR1GCAQaHCDRARM/edit?usp=drivesdk#gid=0","mapUrl":"https://maps.app.goo.gl/LggATWqHua45nkKD8?g_st=i","sheetGid":"0","dates":["1/21","1/22","1/23","1/24","1/25","1/26"],"weekdays":["목","금","토","일","월","화"],"seed":[{"id":"donki","name":"돈키호테 사카에 본점","jp":"ドン・キホーテ 栄本店","area":"나고야 · 사카에","category":"쇼핑","lat":35.170189,"lng":136.906417,"query":"ドン・キホーテ 栄本店 名古屋","aliases":["돈키","돈키호테","ドン・キホーテ"]},{"id":"sakae","name":"사카에 역","jp":"栄駅","area":"나고야 · 사카에","category":"교통","lat":35.16999,"lng":136.90882,"query":"栄駅 名古屋","aliases":["사카에역","사카에 역","栄駅"]},{"id":"shirakawa","name":"시라카와고","jp":"白川郷","area":"기후 · 시라카와","category":"관광","lat":36.2573,"lng":136.9068,"query":"白川郷 荻町","aliases":["시라카와고","시라카와","白川郷"]},{"id":"morning","name":"미야가와 아침시장","jp":"宮川朝市","area":"다카야마","category":"쇼핑","lat":36.14469,"lng":137.25785,"query":"宮川朝市 高山","aliases":["미야가와","아침시장","시장 후 이동","朝市"]},{"id":"ghibli","name":"지브리 파크","jp":"ジブリパーク","area":"나가쿠테 · 아이치","category":"관광","lat":35.1725,"lng":137.0898,"query":"ジブリパーク 長久手","aliases":["지브리","ジブリ"]},{"id":"airport","name":"츄부국제공항","jp":"中部国際空港","area":"도코나메 · 아이치","category":"교통","lat":34.85833,"lng":136.80528,"query":"中部国際空港 セントレア","aliases":["츄부국제공항","주부국제공항","츄부 국제공항","공항","中部国際空港"]}],"rows":[["","1/21(목)","1/22(금)","1/23(토)","1/24(일)","1/25(월)","1/26(화)"],["장소","다카야마","다카야마","다카야마-나고야","나고야","나고야","나고야"],["오전","주부국제공항 도착","시라카와고","미야가와 아침시장","지브리","",""],["낮","공항-다카야마 이동","시라카와고","","지브리","","주부국제공항 출발"],["저녁","동네 구경","자유시간","","","",""],["밤","동네 구경","자유시간","","","",""],["식당","","","","","",""],["아침","","","","","",""],["점심","","","","","",""],["저녁","","","","","",""]],"mapCenter":{"lat":35.59,"lng":136.99,"zoom":8},"placesGid":15052027};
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
 "숙소":'<path d="M3 10.5 12 3l9 7.5M5 9v12h14V9M9.5 21v-7h5v7"/>',
 "기타":'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'
};
const icons=iconPaths;
const canonicalCategory=c=>["맛집","식당"].includes(c)?"음식점":["숙박","호텔","숙박시설","숙소"].includes(c)?"숙소":Object.hasOwn(iconPaths,c)?c:"기타";
function pictogram(category){return '<svg class="picto" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+iconPaths[canonicalCategory(category)]+'</svg>'}

const cats=Object.keys(icons);
let data={custom:[],overrides:{},hidden:[],visited:[],notes:{},sharedPlaces:null,rows:original,syncAt:null}; 
try{const raw=JSON.parse(localStorage.getItem(key)||"null");if(raw&&typeof raw==="object")data={...data,...raw};}catch(e){}
// Retain old local data for backup; only personal notes and visit checks affect the shared view.
if(!data.notes||typeof data.notes!=="object")data.notes={};
for(const p of [...Object.values(data.overrides||{}),...(data.custom||[])])if(p?.id&&p.note&&!(p.id in data.notes))data.notes[p.id]=p.note;
let filterDay="all",filterCat="전체",selection=null,tab="places",search="",toastTimer,scheduleFocus=null;
const store=()=>{try{localStorage.setItem(key,JSON.stringify(data));}catch(e){toast("기기 저장소에 저장할 수 없어요.");}};
function toast(message){const node=$("#toast");node.textContent=message;node.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.hidden=true,2900)}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s??"").toLowerCase().replace(/\s+/g,"");
const basePlaces=()=>(Array.isArray(data.sharedPlaces)?data.sharedPlaces:seed).filter(p=>p&&p.id&&p.name).map(p=>({...p,note:typeof data.notes[p.id]==="string"?data.notes[p.id]:"",category:canonicalCategory(p.category)}));
const all=()=>mergeLodgings(basePlaces());
const PLACE_SHEET="장소목록",PLACE_HEADERS=["장소명","분류","지역","위도","경도","지도 링크","검색어","별칭","일정","일본어명","ID"];
function placeSheetURL(){const u=new URL(config.sheetUrl);if(config.placesGid!==undefined&&/^\d+$/.test(String(config.placesGid)))u.hash="gid="+config.placesGid;return u.href;}
function sourceEdit(places=false){window.open(places?placeSheetURL():config.sheetUrl,"_blank","noopener");}
function stablePlaceId(name,area){let n=2166136261;for(const c of name+"|"+area){n^=c.charCodeAt(0);n=Math.imul(n,16777619)}return "row-"+(n>>>0).toString(36)}
function parseSharedPlaces(table){
 const normHead=v=>String(v??"").trim().replace(/\s+/g,"");
 if(!table||!Array.isArray(table.cols)||!PLACE_HEADERS.every((h,i)=>normHead(table.cols[i]?.label)===normHead(h))||!Array.isArray(table.rows))throw Error("place-sheet");
 const used=new Set(),result=[];
 for(const row of table.rows){const val=i=>String(row.c?.[i]?.f??row.c?.[i]?.v??"").trim(),num=i=>{const raw=row.c?.[i]?.v;return raw==null||String(raw).trim()===""?null:Number(raw)};
  const name=val(0),area=val(2);if(!name)continue;let id=val(10)||stablePlaceId(name,area);if(used.has(id))id=stablePlaceId(id,name+"|"+area);if(used.has(id))continue;used.add(id);
  const link=val(5),p={id,name,category:canonicalCategory(val(1)),area,lat:num(3),lng:num(4),link,query:val(6),aliases:val(7).split(/[,，|]/).map(x=>x.trim()).filter(Boolean),date:val(8),jp:val(9)};if(!coordsOK(p)){const pair=fromLink(link);p.lat=pair?.lat??null;p.lng=pair?.lng??null}result.push(p);
 }return result;
}
const dayCol=d=>dates.indexOf(d)+1;
function region(d){const row=data.rows.find(r=>["장소","지역"].includes(norm(r[0])));return String(row?.[dayCol(d)]||"미정")}
const matchKey=s=>String(s??"").normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,"");
function matches(p,value){const v=matchKey(value);return !!v&&[p.name,p.jp,p.query,...(p.aliases||[])].map(matchKey).filter(Boolean).some(a=>v.includes(a))}
function slotReferencesPlace(p,slot,day){
 if(!slot.value)return false;
 if(matches(p,slot.value)||matches(p,slot.budget))return true;
 // Named shopping destinations listed under a generic department-store activity also apply to another department-store slot that day.
 return p.category==="쇼핑"&&norm(slot.value).includes("백화점")&&activitySlots(day).some(s=>norm(s.value).includes("백화점")&&matches(p,s.budget));
}
function dateList(p){if(p.category==="숙소"&&p.stayDays?.length)return p.stayDays;const scheduled=dates.filter(d=>daySlots(d).some(slot=>slotReferencesPlace(p,slot,d)));if(scheduled.length)return scheduled;if(p.category==="숙소"&&p.date){const ds=String(p.date).split(/[,，·|\s]+/);return dates.filter(d=>ds.includes(d))}return p.date?[p.date]:[]}
const dateLabel=p=>p.stayRange||dateList(p).join(" · ")||"일정 미정";
const mealTypes=[{name:"아침",aliases:["아침","조식"]},{name:"점심",aliases:["점심","중식"]},{name:"저녁",aliases:["저녁","석식"]}];
function mealPicto(){return pictogram("음식점")}
const lodgingHeadings=new Set(["숙소","숙박","호텔","숙박시설"]);
const sectionHeadings=new Set(["식당","식사","음식점","숙소","숙박","호텔","숙박시설","비행기","항공","항공편","항공권","교통편","참고자료","예산합계","합계"]);
function mealStart(){return data.rows.findIndex((row,i)=>i>=2&&["식당","식사","음식점"].includes(norm(row[0])))}
function sectionEnd(start){const next=data.rows.findIndex((row,i)=>i>start&&sectionHeadings.has(norm(row[0])));return next<0?data.rows.length:next}
const moneyLike=v=>/^(?:예산|가격|비용|금액|숙박비|결제|합계|총액)\s*[:：]?|^(?:[¥￥₩$]\s*)?[\d,.]+\s*(?:엔|원|円|JPY|KRW)?$/i.test(String(v??"").trim());
function lodgingPlan(){
 // The first date-aligned "숙소" row in the itinerary is the source of truth.
 // The later free-form reservation/packing memo is deliberately ignored.
 const index=data.rows.findIndex((row,i)=>i>=2&&lodgingHeadings.has(norm(row[0])));
 if(index<0)return [];
 const row=data.rows[index],next=data.rows[index+1],records=[];
 const regions=new Set(dates.flatMap(d=>region(d).split(/[-–—/·~→]/).map(x=>norm(x)).filter(x=>x&&x!=="미정")));
 for(let k=1;k<=dates.length;k++){
  const name=String(row?.[k]??"").trim(),day=dates[k-1];
  if(!name||moneyLike(name)||["미정","없음","-","예약전","예약미정","예약예정"].includes(norm(name)))continue;
  const place=regions.has(norm(name))?name:region(day);
  const adjacent=isBudgetRow(next)?String(next?.[k]??"").trim():"";
  const budget=adjacent&&moneyLike(adjacent)?adjacent:"";
  let r=records.find(x=>norm(x.name)===norm(name));
  if(!r){r={name,location:place,stayDays:[],lodgingBudget:"",planOnly:regions.has(norm(name))};records.push(r)}
  if(!r.stayDays.includes(day))r.stayDays.push(day);
  if(budget&&!r.lodgingBudget)r.lodgingBudget=budget;
 }
 for(const r of records){
  const indices=r.stayDays.map(d=>dates.indexOf(d));
  const contiguous=indices.every((n,i)=>i===0||n===indices[i-1]+1);
  r.stayRange=r.stayDays.length>1&&contiguous?r.stayDays[0]+" – "+r.stayDays.at(-1):r.stayDays.join(" · ");
 }
 return records;
}
function mergeLodgings(base){
 const result=base.slice(),used=new Set();
 for(const r of lodgingPlan()){
  let hits=result.filter(p=>p.category==="숙소"&&!p.lodgingVirtual&&!used.has(p.id)&&(matches(p,r.name)||norm(r.name).length>=3&&norm(p.name).includes(norm(r.name))));
  if(!hits.length&&r.planOnly&&r.location)hits=result.filter(p=>p.category==="숙소"&&!p.lodgingVirtual&&!used.has(p.id)&&norm(p.area||"").includes(norm(r.location)));
  const match=hits.length===1?hits[0]:null;
  if(match){used.add(match.id);Object.assign(match,{stayDays:r.stayDays,stayRange:r.stayRange,stayLabel:r.name,lodgingBudget:r.lodgingBudget});continue}
  const id=stablePlaceId("숙소:"+r.name,r.location||"");
  if(result.some(p=>p.id===id))continue;
  result.push({id,name:r.name,category:"숙소",area:r.location||"",lat:null,lng:null,stayDays:r.stayDays,stayRange:r.stayRange,lodgingVirtual:true,lodgingPlanOnly:r.planOnly,lodgingBudget:r.lodgingBudget,note:typeof data.notes[id]==="string"?data.notes[id]:""});
 }
 return result;
}
// The row directly under each named time slot is its budget, not a separate event.
function isBudgetRow(row){return !!row&&["","예산","가격","비용","금액"].includes(norm(row[0]))}
function sheetText(row,day){return String(row?.[dayCol(day)]??"").trim()}
function slotAt(index,day,type,limit=data.rows.length){
 const next=index+1;
 return {type,index,value:index<0?"":sheetText(data.rows[index],day),budget:index>=0&&next<limit&&isBudgetRow(data.rows[next])?sheetText(data.rows[next],day):""};
}
function activitySlots(day){const end=data.rows.findIndex((r,i)=>i>=2&&sectionHeadings.has(norm(r[0]))),limit=end<0?data.rows.length:end;return data.rows.slice(2,limit).flatMap((row,i)=>isBudgetRow(row)?[]:[slotAt(i+2,day,String(row[0]).trim(),limit)])}
function mealSlots(day){const start=mealStart(),limit=start<0?data.rows.length:sectionEnd(start);return mealTypes.map(type=>{const index=start<0?-1:data.rows.findIndex((r,i)=>i>start&&i<limit&&type.aliases.includes(norm(r[0])));return slotAt(index,day,type.name,limit)})}
function daySlots(day){return [...activitySlots(day),...mealSlots(day)]}
function placeBudgets(p){const days=filterDay==="all"?dates:[filterDay];return [...new Set([...(p.lodgingBudget?[p.lodgingBudget]:[]),...days.flatMap(day=>daySlots(day).filter(slot=>slot.budget&&matches(p,slot.value)).map(slot=>slot.budget))])]}
function budgetLine(value){return value?'<p class="budget">'+esc(value)+'</p>':""}
function restaurantMatches(value){return value?all().filter(p=>["음식점","카페"].includes(p.category)&&matches(p,value)):[]}
function mealKinds(p){if(!["음식점","카페"].includes(p.category))return [];const days=filterDay==="all"?dates:[filterDay];return [...new Set(days.flatMap(d=>mealSlots(d).filter(slot=>slot.value&&matches(p,slot.value)).map(slot=>slot.type)))]}
function mealSourceURL(day,index){const url=new URL(config.sheetUrl);url.hash="gid="+SHEET_GID+(index>=0?"&range="+String.fromCharCode(65+dayCol(day))+(index+1):"");return url.href}
function renderMeals(){const ds=filterDay==="all"?dates:[filterDay];$("#meal-list").innerHTML=ds.map(day=>'<section class="meal-day schedule-day"><div class="schedule-title"><strong>'+esc(day+" ("+weekdays[dates.indexOf(day)]+")")+'</strong><span>'+esc(region(day))+'</span></div>'+mealSlots(day).map(slot=>{
 const ps=restaurantMatches(slot.value),url=mealSourceURL(day,slot.index);
 const content=!slot.value?'<a class="meal-add" href="'+esc(url)+'" target="_blank" rel="noopener">＋ 식당 추가</a>':ps.length===1?'<button class="meal-place" data-meal-place="'+esc(ps[0].id)+'">'+esc(slot.value)+'</button>':ps.length>1?'<div class="meal-text">'+esc(slot.value)+'</div><div class="meal-options">'+ps.map(p=>'<button class="meal-place" data-meal-place="'+esc(p.id)+'">'+esc(p.name)+'</button>').join("")+'</div>':'<div class="meal-text">'+esc(slot.value)+'</div><a class="meal-map-link" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query='+encodeURIComponent(slot.value+" "+region(day)+" 日本")+'">지도 검색</a>';
 return '<div class="meal-row"><span class="meal-badge" data-meal="'+esc(slot.type)+'">'+mealPicto(slot.type)+'</span><div class="meal-slot"><strong>'+esc(slot.type)+'</strong><div class="meal-content">'+content+'</div>'+budgetLine(slot.budget)+'</div>'+(slot.value?'<a class="meal-edit" aria-label="'+esc(day+" "+slot.type+" 수정")+'" href="'+esc(url)+'" target="_blank" rel="noopener">수정</a>':'')+'</div>'
 }).join("")+'</section>').join("");$$("[data-meal-place]").forEach(b=>b.onclick=()=>selectPlace(b.dataset.mealPlace,true));}

const coordsOK=p=>p.lat!=null&&p.lng!=null&&Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lng))&&Math.abs(p.lat)<=90&&Math.abs(p.lng)<=180;
const safeURL=s=>{try{const u=new URL(s);return u.protocol==="https:"||u.protocol==="http:"?u.href:"";}catch(e){return ""}};
function mapsLink(p){return safeURL(p.link)||"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(p.query||p.name+" "+(p.area||""));}
function dirLink(p){return "https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(p.query|| (coordsOK(p)?[p.lat,p.lng].join(","):p.name+" "+(p.area||"")));}
function lodgingVisible(){return all().filter(p=>p.category==="숙소"&&(filterDay==="all"||dateList(p).includes(filterDay)))}
function visible(){if(tab==="itinerary"&&scheduleFocus)return all().filter(p=>scheduleFocus.has(p.id));if(tab==="meals")return all().filter(p=>mealKinds(p).length);if(tab==="lodgings")return lodgingVisible();return all().filter(p=>(filterDay==="all"||dateList(p).includes(filterDay))&&(filterCat==="전체"||filterCat===p.category)&&(!search||norm([p.name,p.area,p.jp,p.note].join(" ")).includes(norm(search))))}
function renderDays(){
 $("#days").innerHTML=[["all","전체","여행 일정"],...dates.map((d,i)=>[d,d+" ("+weekdays[i]+")",region(d)])].map(([d,title,sub])=>'<button class="day '+(filterDay===d?'active':'')+'" data-day="'+esc(d)+'"><b>'+esc(title)+'</b><span>'+esc(sub)+'</span></button>').join("");
 $$("#days button").forEach(b=>b.onclick=()=>{filterDay=b.dataset.day;selection=null;if(!["meals","lodgings"].includes(tab))switchTab(filterDay==="all"?"places":"itinerary");render();fitMap();syncSheet(false);});
}
function renderFilters(){$("#filters").innerHTML=["전체","관광","쇼핑","교통","음식점","숙소",...cats.filter(c=>!["관광","쇼핑","교통","음식점","숙소"].includes(c)&&all().some(p=>p.category===c))].map(c=>'<button class="filter '+(filterCat===c?"active":"")+'" data-cat="'+esc(c)+'">'+(c==="전체"?'':pictogram(c))+esc(c==="음식점"?"식당":c)+'</button>').join("");$$("#filters button").forEach(b=>b.onclick=()=>{filterCat=b.dataset.cat;selection=null;render();fitMap()})}
function renderPlaces(){
 let items=visible();$("#scope").textContent=(filterDay==="all"?"전체 저장 장소":filterDay+" 일정 장소")+" · "+items.length+"곳";
 $("#places").innerHTML=items.length?items.map(p=>'<article class="place-card '+(selection===p.id?"selected":"")+'" tabindex="0" role="button" data-id="'+esc(p.id)+'" aria-label="'+esc(p.name)+' 지도에서 보기"><span class="category-icon" data-category="'+esc(p.category)+'">'+pictogram(p.category)+'</span><div class="place-info"><h3>'+esc(p.name)+'</h3>'+budgetLine(placeBudgets(p).join(" · "))+'</div></article>').join(""):'<div class="empty-state">해당하는 장소가 없어요.<br>전체 날짜를 보거나 원본 시트에서 장소를 추가해 보세요.</div>';
 $$("#places .place-card").forEach(el=>{const id=el.dataset.id;el.onclick=()=>selectPlace(id,true);el.onkeydown=e=>{if(e.target===el&&(e.key==="Enter"||e.key===" ")){e.preventDefault();selectPlace(id,true)}}});
 $("#tab-count").textContent=all().length;
}
function renderLodgings(){
 const items=lodgingVisible();
 $("#lodging-list").innerHTML=items.length?items.map(p=>'<article class="place-card lodging-card '+(selection===p.id?"selected":"")+'" tabindex="0" role="button" data-lodging-id="'+esc(p.id)+'" aria-label="'+esc(p.stayLabel||p.name)+' 숙소 보기"><span class="category-icon" data-category="숙소">'+pictogram("숙소")+'</span><div class="place-info"><h3>'+esc(p.stayLabel||p.name)+'</h3>'+(p.stayRange||dateList(p).length?'<p class="lodging-date">'+esc(dateLabel(p))+'</p>':'')+budgetLine(placeBudgets(p).join(" · "))+'</div></article>').join(""):'<div class="empty-state">등록된 숙소가 없어요.</div>';
 $$("[data-lodging-id]").forEach(el=>{el.onclick=()=>selectPlace(el.dataset.lodgingId,true);el.onkeydown=e=>{if(e.target===el&&["Enter"," "].includes(e.key)){e.preventDefault();selectPlace(el.dataset.lodgingId,true)}}});
 $("#lodging-location-status").hidden=!items.some(p=>!coordsOK(p));
}
function renderSchedule(){
 const ds=filterDay==="all"?dates:[filterDay];
 $("#schedule").innerHTML=ds.map(d=>'<section class="schedule-day"><div class="schedule-title"><strong>'+esc(d+" ("+weekdays[dates.indexOf(d)]+")")+'</strong><span>'+esc(region(d))+'</span></div>'+activitySlots(d).map(slot=>{
  const v=slot.value,ps=all().filter(p=>slotReferencesPlace(p,slot,d));const title=!v?'<span class="unset">미정</span>':ps.length===1?'<button data-sel="'+esc(ps[0].id)+'">'+esc(v)+'</button>':ps.length>1?'<button data-sel-group="'+esc(JSON.stringify(ps.map(p=>p.id)))+'">'+esc(v)+'</button>':'<span class="slot-main">'+esc(v)+'</span>';
  return '<div class="schedule-row"><span class="slot">'+esc(slot.type)+'</span><div class="slot-content">'+title+budgetLine(slot.budget)+'</div></div>'
 }).join("")+'</section>').join("");
 $$("[data-sel]").forEach(b=>b.onclick=()=>selectPlace(b.dataset.sel,true));
 $$("[data-sel-group]").forEach(b=>b.onclick=()=>focusScheduleGroup(JSON.parse(b.dataset.selGroup)));
}
function focusScheduleGroup(ids){
 const ps=all().filter(p=>ids.includes(p.id)&&coordsOK(p));
 if(!ps.length){toast("등록된 좌표가 없어요. 장소목록에서 위치를 확인해 주세요.");return}
 selection=null;scheduleFocus=new Set(ids);render();fitMap();
 if(window.innerWidth<=900)$("#map").scrollIntoView({block:"start",behavior:"smooth"});
}
function renderDetail(){
 const p=all().find(p=>p.id===selection); if(!p){$("#detail").innerHTML="";$("#detail").hidden=true;return}$("#detail").hidden=false;
 $("#detail").innerHTML='<span class="category-icon" data-category="'+esc(p.category)+'">'+pictogram(p.category)+'</span><div><strong>'+esc(p.name)+'</strong><p>'+esc([p.jp,p.area,dateLabel(p)].filter(Boolean).join(" · "))+'</p>'+budgetLine(placeBudgets(p).join(" · "))+(p.note?'<p>'+esc(p.note)+'</p>':'')+(!coordsOK(p)?'<p>'+esc(p.lodgingPlanOnly?"숙소명·위치 미등록":"좌표 미등록 · Google Maps에서 위치 확인")+'</p>':'')+'<div class="detail-cta">'+(p.lodgingPlanOnly?'':'<a href="'+esc(mapsLink(p))+'" target="_blank" rel="noopener">Google Maps</a><a class="route" href="'+esc(dirLink(p))+'" target="_blank" rel="noopener">길찾기</a>')+'<button id="detail-note">개인 메모</button></div></div>';
 $("#detail-note").onclick=()=>editNote(p.id);
}
function switchTab(name){scheduleFocus=null;tab=name;$$(".tab").forEach(el=>{el.classList.toggle("active",el.dataset.tab===name);el.setAttribute("aria-selected",el.dataset.tab===name)});$("#places-panel").hidden=name!=="places";$("#itinerary-panel").hidden=name!=="itinerary";$("#meals-panel").hidden=name!=="meals";$("#lodgings-panel").hidden=name!=="lodgings"}
function render(){renderDays();renderFilters();renderPlaces();renderSchedule();renderMeals();renderLodgings();renderDetail();drawMap();$("#map-caption").textContent=tab==="itinerary"&&scheduleFocus?"선택한 일정 장소 · "+visible().filter(coordsOK).length+"곳":tab==="lodgings"?(lodgingVisible().some(coordsOK)?"숙소 위치":"숙소 위치 등록 후 지도에 표시됩니다."):tab==="meals"?(filterDay==="all"?"날짜별 식당 위치":filterDay+" 식당 위치"):filterDay==="all"?"저장한 장소를 지도에 표시합니다.":filterDay+" · "+region(filterDay)+" 일정 장소";}
function selectPlace(id,focusMap,fromMap=false){
 const p=all().find(e=>e.id===id);if(!p)return;scheduleFocus=null;selection=id;
 if(fromMap){
  if(!["meals","lodgings"].includes(tab))switchTab("places");
  if(!visible().some(e=>e.id===id)){filterDay="all";filterCat="전체";search="";$("#search").value=""}
 }else if(!visible().some(e=>e.id===id)){
  filterCat="전체";search="";$("#search").value="";if(!dateList(p).includes(filterDay))filterDay="all";
 }
 const hasCoordinates=coordsOK(p);
 if(focusMap&&hasCoordinates){center={lat:Number(p.lat),lng:Number(p.lng)};zoom=16}
 render();
 if(fromMap){
  const cards=tab==="meals"?$$("[data-meal-place]"):tab==="lodgings"?$$("[data-lodging-id]"):$$("#places .place-card");
  const card=cards.find(el=>(el.dataset.mealPlace||el.dataset.lodgingId||el.dataset.id)===id);
  if(window.innerWidth>900&&card)card.scrollIntoView({block:"nearest",behavior:"smooth"});
  else $("#detail").scrollIntoView({block:"nearest",behavior:"smooth"});
 }else if(focusMap){
  // Show a useful Google Maps lookup for places that do not yet have sheet coordinates.
  if(!hasCoordinates){
   $("#detail").scrollIntoView({block:"nearest",behavior:"smooth"});
   toast(p.lodgingPlanOnly?"숙소명을 등록하면 위치를 확인할 수 있어요.":"좌표가 아직 없어요. 아래 Google Maps에서 검색할 수 있어요.");
  }else if(window.innerWidth<=900)$("#map").scrollIntoView({block:"start",behavior:"smooth"});
 }
}
$$(".tab").forEach(b=>b.onclick=()=>{selection=null;switchTab(b.dataset.tab);render();fitMap()});
$("#search").oninput=e=>{search=e.target.value;selection=null;renderPlaces();renderDetail();drawMap()};
const map=$("#map"),tiles=$("#tiles"),markerLayer=$("#markers");
let center={...defaultCenter},zoom=defaultZoom,drag=null,pinch=null,userLocation=null,mapErrors=0,mapSuccess=0,ignoreMarkerClicksUntil=0;
const activePointers=new Map();
function project(lat,lng,z){const n=256*2**z;let s=Math.sin(Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180);return {x:(lng+180)/360*n,y:(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n}}
function unproject(x,y,z){const n=256*2**z;return {lat:Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI,lng:x/n*360-180}}
let tileCache=new Map();
// The original 256-pixel Web Mercator camera also drives a 512-pixel
// MapLibre vector base. Pins, pinch/drag, selection and fit remain unchanged.
let vectorMap=null,vectorReady=false,vectorSize="",vectorCamera="",vectorTimer=null,canvasRenderer=null,canvasAttempted=false;
function syncVector(w,h){
 if(canvasRenderer){canvasRenderer.setCamera(center,zoom,w,h);return}
 if(!vectorMap)return;
 try{
  const size=w+"/"+h;if(size!==vectorSize){vectorSize=size;vectorMap.resize()}
  const lat=Math.max(-85.05112878,Math.min(85.05112878,center.lat)),camera=[center.lng,lat,zoom-1].join("/");
  if(camera!==vectorCamera){vectorCamera=camera;vectorMap.jumpTo({center:[center.lng,lat],zoom:zoom-1,bearing:0,pitch:0})}
 }catch(e){useRasterMap()}
}
function activateCanvasMap(){
 vectorReady=true;$("#vector-map").style.opacity="1";tiles.hidden=true;
 $("#vector-attribution").hidden=false;$("#map-language-status").hidden=true;$("#map-error").hidden=true;
 for(const img of tileCache.values())img.remove();tileCache.clear();drawMap();
}
function useRasterMap(){
 clearTimeout(vectorTimer);vectorReady=false;const prev=vectorMap;vectorMap=null;vectorSize="";vectorCamera="";
 const pane=$("#vector-map");pane.style.opacity="0";tiles.hidden=false;$("#vector-attribution").hidden=true;
 if(prev){try{prev.remove()}catch(e){}}
 if(!canvasAttempted&&window.TripCanvasMap){
  canvasAttempted=true;$("#map-language-status").hidden=true;
  try{
   canvasRenderer=window.TripCanvasMap.create(pane,activateCanvasMap,()=>{canvasRenderer=null;vectorReady=false;pane.style.opacity="0";tiles.hidden=false;$("#vector-attribution").hidden=true;$("#map-language-status").hidden=false;drawMap()});
   drawMap();return;
  }catch(e){canvasRenderer=null}
 }
 $("#map-language-status").hidden=false;drawMap();
}
function initEnglishMap(){
 const pane=$("#vector-map");if(!pane||!config)return;
 const link=document.createElement("link");link.rel="stylesheet";link.href="https://unpkg.com/maplibre-gl@5.16.0/dist/maplibre-gl.css";document.head.append(link);
 const script=document.createElement("script");script.async=true;script.src="https://unpkg.com/maplibre-gl@5.16.0/dist/maplibre-gl.js";
 let aborted=false;
 vectorTimer=setTimeout(()=>{aborted=true;useRasterMap()},18000);
 script.onerror=()=>{aborted=true;useRasterMap()};
 script.onload=()=>{
  if(aborted||!window.maplibregl?.Map){if(!aborted)useRasterMap();return}
  try{
   vectorMap=new window.maplibregl.Map({container:pane,style:"map-light-en.json?v=2",center:[center.lng,Math.max(-85,Math.min(85,center.lat))],zoom:zoom-1,minZoom:3,maxZoom:17,interactive:false,attributionControl:false,renderWorldCopies:true,fadeDuration:0,refreshExpiredTiles:true});
   vectorMap.on("load",()=>{
    if(aborted||!vectorMap)return;
    clearTimeout(vectorTimer);vectorReady=true;pane.style.opacity="1";tiles.hidden=true;
    $("#vector-attribution").hidden=false;$("#map-language-status").hidden=true;$("#map-error").hidden=true;
    for(const img of tileCache.values())img.remove();tileCache.clear();drawMap();
   });
   vectorMap.on("webglcontextlost",()=>{aborted=true;useRasterMap()});
   // Style or network errors during loading fall back after the timeout.
   vectorMap.on("error",()=>{});
  }catch(e){aborted=true;useRasterMap()}
 };
 document.head.append(script);
}
function drawMap(){if(!config)return;const w=map.clientWidth,h=map.clientHeight;if(!w||!h)return;const c=project(center.lat,center.lng,zoom),left=c.x-w/2,top=c.y-h/2;syncVector(w,h);if(!vectorReady){const tileZoom=Math.round(zoom),tileSize=256*2**(zoom-tileZoom),minX=Math.floor(left/tileSize),maxX=Math.floor((left+w)/tileSize),minY=Math.floor(top/tileSize),maxY=Math.floor((top+h)/tileSize),n=2**tileZoom;const needed=new Set();for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++){if(y<0||y>=n)continue;const key=tileZoom+"/"+x+"/"+y;needed.add(key);let img=tileCache.get(key);if(!img){img=document.createElement("img");img.alt="";img.draggable=false;img.referrerPolicy="strict-origin-when-cross-origin";img.src="https://tile.openstreetmap.org/"+tileZoom+"/"+((x%n+n)%n)+"/"+y+".png";img.onload=()=>{mapSuccess++;$("#map-error").hidden=true};img.onerror=()=>{mapErrors++;if(mapSuccess===0&&mapErrors>=2)$("#map-error").hidden=false};tileCache.set(key,img);tiles.appendChild(img)}const tileLeft=Math.floor(x*tileSize-left),tileTop=Math.floor(y*tileSize-top);img.style.left=tileLeft+"px";img.style.top=tileTop+"px";img.style.width=(Math.ceil((x+1)*tileSize-left)-tileLeft)+"px";img.style.height=(Math.ceil((y+1)*tileSize-top)-tileTop)+"px"}for(const [k,img] of tileCache){if(!needed.has(k)){img.remove();tileCache.delete(k)}}}
 markerLayer.replaceChildren();const locs=visible().filter(coordsOK).map(p=>{let a=project(Number(p.lat),Number(p.lng),zoom);return {p,x:a.x-left,y:a.y-top}});if(selection&&!locs.some(x=>x.p.id===selection)){let p=all().find(p=>p.id===selection);if(p&&coordsOK(p)){let a=project(Number(p.lat),Number(p.lng),zoom);locs.push({p,x:a.x-left,y:a.y-top})}}
 const groups=[];for(let l of locs){const g=groups.find(g=>Math.hypot(g.x-l.x,g.y-l.y)<34);if(g&&zoom<17){g.items.push(l);g.x=g.items.reduce((s,i)=>s+i.x,0)/g.items.length;g.y=g.items.reduce((s,i)=>s+i.y,0)/g.items.length}else groups.push({x:l.x,y:l.y,items:[l]})}
 for(const g of groups){if(g.x<-25||g.x>w+25||g.y<-25||g.y>h+25)continue;const l=g.items[0],p=l.p,button=document.createElement("button"),active=selection===p.id;button.className="marker "+(g.items.length>1?"cluster":active?"selected":"");if(g.items.length===1){button.dataset.category=p.category;if(tab==="meals"){const kinds=mealKinds(p);if(kinds.length===1)button.dataset.meal=kinds[0]}}button.style.left=g.x+"px";button.style.top=g.y+"px";if(g.items.length>1)button.textContent=String(g.items.length);else button.innerHTML=button.dataset.meal?mealPicto(button.dataset.meal):pictogram(p.category);button.setAttribute("aria-label",g.items.length>1?g.items.length+"개 장소 모음":p.name);button.title=g.items.map(i=>i.p.name).join(", ");if(active&&g.items.length===1){const label=document.createElement("span");label.className="marker-label";label.textContent=p.name;button.append(label)}button.onclick=e=>{e.stopPropagation();if(Date.now()<ignoreMarkerClicksUntil)return;if(g.items.length>1){let mid=unproject(g.x+left,g.y+top,zoom);center=mid;zoom=Math.min(18,zoom+Math.max(2,15-zoom));drawMap()}else selectPlace(p.id,true,true)};markerLayer.append(button)}
 if(userLocation){const u=project(userLocation.lat,userLocation.lng,zoom);let dot=document.createElement("span");dot.style.cssText="position:absolute;left:"+(u.x-left)+"px;top:"+(u.y-top)+"px;transform:translate(-50%,-50%);width:16px;height:16px;border-radius:50%;background:#287BF4;border:3px solid #fff;box-shadow:0 0 0 5px #287BF455;";markerLayer.append(dot)}
}
function fitMap(){if(!config)return;let ps=visible().filter(coordsOK);if(!ps.length){center={...defaultCenter};zoom=defaultZoom;drawMap();return}if(ps.length===1){center={lat:+ps[0].lat,lng:+ps[0].lng};zoom=13;drawMap();return}let minLat=Math.min(...ps.map(p=>+p.lat)),maxLat=Math.max(...ps.map(p=>+p.lat)),minLng=Math.min(...ps.map(p=>+p.lng)),maxLng=Math.max(...ps.map(p=>+p.lng));center={lat:(minLat+maxLat)/2,lng:(minLng+maxLng)/2};zoom=16;for(;zoom>4;zoom--){let a=project(maxLat,minLng,zoom),b=project(minLat,maxLng,zoom);if(b.x-a.x<map.clientWidth-80&&b.y-a.y<map.clientHeight-75)break}drawMap()}
$("#zoom-in").onclick=()=>{zoom=Math.min(18,zoom+1);drawMap()};$("#zoom-out").onclick=()=>{zoom=Math.max(4,zoom-1);drawMap()};$("#fit").onclick=()=>{if(scheduleFocus){scheduleFocus=null;render()}fitMap()};$("#locate").onclick=()=>{if(!navigator.geolocation)return toast("이 브라우저는 현재 위치를 지원하지 않아요.");navigator.geolocation.getCurrentPosition(g=>{userLocation={lat:g.coords.latitude,lng:g.coords.longitude};center=userLocation;zoom=15;drawMap()},()=>toast("위치 권한을 확인해 주세요."),{timeout:10000,enableHighAccuracy:false})};
function pointerPair(){const [a,b]=[...activePointers.values()];if(!a||!b)return null;return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}}
function startDrag(){const p=[...activePointers.values()][0];pinch=null;drag=p?{id:p.id,x:p.x,y:p.y,base:project(center.lat,center.lng,zoom),started:false}:null;}
function capturePointer(id){try{if(!map.hasPointerCapture(id))map.setPointerCapture(id)}catch{}}
function startPinch(){const p=pointerPair();if(!p)return;const r=map.getBoundingClientRect(),c=project(center.lat,center.lng,zoom);pinch={zoom,d:p.d,anchor:unproject(c.x+p.x-r.left-map.clientWidth/2,c.y+p.y-r.top-map.clientHeight/2,zoom)};drag=null;for(const id of activePointers.keys())capturePointer(id);map.classList.add("dragging");ignoreMarkerClicksUntil=Date.now()+350;}
map.addEventListener("pointerdown",e=>{
 if((e.pointerType==="mouse"&&e.button!==0)||e.target.closest(".map-controls,a"))return;
 activePointers.set(e.pointerId,{id:e.pointerId,x:e.clientX,y:e.clientY});
 if(activePointers.size>=2){startPinch();return}
 startDrag();if(!e.target.closest(".marker"))capturePointer(e.pointerId);
});
map.addEventListener("pointermove",e=>{
 if(!activePointers.has(e.pointerId))return;activePointers.set(e.pointerId,{id:e.pointerId,x:e.clientX,y:e.clientY});
 if(activePointers.size>=2){if(!pinch)startPinch();const p=pointerPair();if(!pinch||!p)return;const r=map.getBoundingClientRect();zoom=Math.max(4,Math.min(18,pinch.zoom+Math.log2(p.d/pinch.d)));const a=project(pinch.anchor.lat,pinch.anchor.lng,zoom);center=unproject(a.x-(p.x-r.left-map.clientWidth/2),a.y-(p.y-r.top-map.clientHeight/2),zoom);ignoreMarkerClicksUntil=Date.now()+350;drawMap();return}
 if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.started&&Math.hypot(dx,dy)<4)return;drag.started=true;capturePointer(e.pointerId);map.classList.add("dragging");ignoreMarkerClicksUntil=Date.now()+350;center=unproject(drag.base.x-dx,drag.base.y-dy,zoom);drawMap();
});
function endPointer(e){if(!activePointers.has(e.pointerId))return;const moved=!!pinch||!!drag?.started;activePointers.delete(e.pointerId);if(moved)ignoreMarkerClicksUntil=Date.now()+350;if(activePointers.size>=2)startPinch();else if(activePointers.size===1)startDrag();else{drag=null;pinch=null;map.classList.remove("dragging")}}
map.addEventListener("pointerup",endPointer);map.addEventListener("pointercancel",endPointer);map.addEventListener("lostpointercapture",e=>{if(e.target===map)endPointer(e)});map.addEventListener("gesturestart",e=>e.preventDefault(),{passive:false});map.addEventListener("gesturechange",e=>e.preventDefault(),{passive:false});
map.addEventListener("wheel",e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom=Math.max(4,Math.min(18,zoom+(e.deltaY<0?1:-1)));drawMap()},{passive:false});map.addEventListener("keydown",e=>{if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","+","-","="].includes(e.key))return;e.preventDefault();if(e.key==="+"||e.key==="=")zoom=Math.min(18,zoom+1);else if(e.key==="-")zoom=Math.max(4,zoom-1);else{let p=project(center.lat,center.lng,zoom);center=unproject(p.x+({ArrowLeft:-80,ArrowRight:80}[e.key]||0),p.y+({ArrowUp:-80,ArrowDown:80}[e.key]||0),zoom)}drawMap()});
new ResizeObserver(()=>drawMap()).observe(map);
function editNote(id){const p=all().find(p=>p.id===id);if(!p)return;$("#note-name").textContent=p.name;$("#edit-id").value=p.id;$("#note").value=p.note||"";$("#place-dialog").showModal()}
$$("[data-close]").forEach(b=>b.onclick=()=>b.closest("dialog").close());
function parseCoords(s){let m=s.match(/(-?\d+(?:\.\d+)?)[,\s]+\s*(-?\d+(?:\.\d+)?)/);if(!m)return null;let p={lat:+m[1],lng:+m[2]};return coordsOK(p)?p:null}function fromLink(s){if(!s)return null;let d=s;try{d=decodeURIComponent(s)}catch(e){}let m=d.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/);if(m)return parseCoords(m[1]+","+m[2]);m=d.match(/@(-?[\d.]+),(-?[\d.]+)/);return m?parseCoords(m[1]+","+m[2]):null}
$("#place-form").onsubmit=e=>{e.preventDefault();const id=$("#edit-id").value;if(!id)return;const note=$("#note").value.trim();if(note)data.notes[id]=note;else delete data.notes[id];store();$("#place-dialog").close();render();toast("개인 메모를 저장했어요.")};
function syncStatus(message){$("#sync-status").textContent=message;}
let syncBusy=false,requestSequence=0;
function readGviz(params){
 return new Promise((resolve,reject)=>{
  const cb="tripSheetResponse_"+Date.now()+"_"+(++requestSequence),script=document.createElement("script");let timer,done=false;
  function finish(error,value){if(done)return;done=true;clearTimeout(timer);delete window[cb];script.remove();error?reject(error):resolve(value)}
  window[cb]=response=>response?.status==="error"||!response?.table?finish(Error("sheet")):finish(null,response.table);
  script.onerror=()=>finish(Error("network"));timer=setTimeout(()=>finish(Error("timeout")),12000);
  const q=new URLSearchParams({...params,tqx:"out:json;responseHandler:"+cb,_:String(Date.now())});script.src="https://docs.google.com/spreadsheets/d/"+SHEET_ID+"/gviz/tq?"+q.toString();document.head.append(script);
 });
}
async function syncSheet(user=false){if(!config||!SHEET_ID||syncBusy)return;syncBusy=true;const before=JSON.stringify([data.rows,data.sharedPlaces]);syncStatus("Google Sheets에서 일정을 불러오는 중…");
 const scheduleJob=readGviz({gid:SHEET_GID,range:"A1:"+String.fromCharCode(65+Math.min(dates.length,25))+"50",headers:"0"}).then(table=>{const rows=table.rows.map(r=>Array.from({length:dates.length+1},(_,i)=>String(r.c?.[i]?.f??r.c?.[i]?.v??"")));if(rows.length<3||!rows[0].slice(1).some(Boolean))throw Error("shape");data.rows=rows;data.syncAt=new Date().toISOString();syncStatus("원본 일정표 갱신 완료 · "+new Date(data.syncAt).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Seoul"}));return true}).catch(()=>{syncStatus("원본을 읽지 못했어요. 저장된 일정 표시 중");return false});
 const placeJob=readGviz({gid:String(config.placesGid),range:"A1:K1000",headers:"1"}).then(table=>{data.sharedPlaces=parseSharedPlaces(table);$("#places-sync-status").hidden=true;$("#places-sync-status").textContent="";return true}).catch(()=>{$("#places-sync-status").hidden=false;$("#places-sync-status").textContent=Array.isArray(data.sharedPlaces)?"장소 목록 연결 지연 · 마지막으로 읽은 목록 표시 중":"장소목록 시트 연결 전 · 기본 장소 표시 중";return false});
 const [scheduleOk,placeOk]=await Promise.all([scheduleJob,placeJob]);store();if(before!==JSON.stringify([data.rows,data.sharedPlaces])){if(selection&&!all().some(p=>p.id===selection))selection=null;render();if(!selection)fitMap()}syncBusy=false;if(user)toast(scheduleOk&&placeOk?"일정과 장소 목록을 갱신했어요.":scheduleOk?"일정을 갱신했어요. 장소 목록 연결을 확인해 주세요.":"연결을 확인해 주세요.");
}
function setTripFields(){
 $("#trip-content").hidden=false;
 document.title=config.title;$("#trip-title").textContent=config.title;$("#trip-date").textContent=config.dateLabel||"";
 $("#trip-subtitle").textContent=config.subtitle||"";
 $("#schedule-label").textContent=config.scheduleLabel||dates[0]+" — "+dates.at(-1);
 $("#footer-title").textContent=config.title;
 $$(".sheet-link").forEach(a=>{a.href=config.sheetUrl;a.hidden=false});
}
setTripFields();
if(config){
 window.addEventListener("online",()=>syncSheet(false));window.addEventListener("focus",()=>syncSheet(false));document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncSheet(false)});setInterval(()=>{if(!document.hidden)syncSheet(false)},45000);switchTab("places");render();fitMap();syncSheet(false);initEnglishMap();
}
