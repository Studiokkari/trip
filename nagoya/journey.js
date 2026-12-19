/* Trip Note route and itinerary views. The two editable sheet tabs are the source of truth. */
const JPLAN=window.TRIP_PLAN;
const TRANSIT=[
 {key:"rail",label:"메이테쓰 열차",color:"#287BF4",test:/메이테쓰|메이테츠|열차|특급|JR/i},
 {key:"bus",label:"고속버스",color:"#FF8538",test:/버스/},
 {key:"metro",label:"지하철",color:"#E5AE00",test:/지하철|히가시야마/},
 {key:"linimo",label:"리니모",color:"#7200F5",test:/리니모|linimo/i},
 {key:"walk",label:"도보",color:"#8994A3",test:/도보|걷기/}
];
function modeInfo(mode){return TRANSIT.find(m=>m.test.test(String(mode)))||{key:"other",label:mode,color:"#667789"}}
function tripDate(s){const m=String(s??"").match(/(?:\d{4}[-/.])?(\d{1,2})\s*[/월.-]\s*(\d{1,2})/);return m?(+m[1])+"/"+(+m[2]):String(s??"").trim()}
function parsePlanTable(table,head,isRoute){
 if(!table||!Array.isArray(table.cols)||!head.every((h,i)=>norm(table.cols[i]?.label)===norm(h)))throw Error("plan headers");
 const list=table.rows.map(r=>head.map((h,i)=>String(r.c?.[i]?.f??r.c?.[i]?.v??"").trim())).filter(r=>r[0]&&r[2]&&(!isRoute||r[3]));
 return list.map(r=>{r[0]=tripDate(r[0]);return r});
}
function routesFor(day=filterDay){return (Array.isArray(data.routes)?data.routes:JPLAN.routes).filter(r=>(day==="all"||tripDate(r[0])===day)&&r[2]&&r[3]).sort((a,b)=>dates.indexOf(tripDate(a[0]))-dates.indexOf(tripDate(b[0]))||Number(a[1])-Number(b[1]))}
function detailsFor(day=filterDay){return (Array.isArray(data.details)?data.details:JPLAN.details).filter(r=>(day==="all"||tripDate(r[0])===day)&&r[2])}
function exactPlace(name,ps=all()){
 const k=matchKey(name);if(!k)return null;
 return ps.find(p=>matchKey(p.name)===k)||ps.find(p=>[p.jp,p.query,...(p.aliases||[])].some(a=>matchKey(a)===k))||null;
}
function planMatches(p,name){const k=matchKey(name);return !!k&&[p.name,p.jp,p.query,...(p.aliases||[])].some(a=>matchKey(a)===k)}
function namedDays(p){return dates.filter(d=>routesFor(d).some(r=>planMatches(p,r[2])||planMatches(p,r[3]))||detailsFor(d).some(r=>planMatches(p,r[3])))}
function dayTitle(d){return d+" ("+(weekdays[dates.indexOf(d)]||"")+")"}
function sourceTab(gid){const u=new URL(config.sheetUrl);u.hash="gid="+gid;return u.href}
function tourLink(url,label,css="journey-book"){const link=safeURL(url);return link?'<a class="'+css+'" href="'+esc(link)+'" target="_blank" rel="noopener">'+esc(label)+' <span aria-hidden="true">↗</span></a>':""}
function placeButton(name,label,css="route-stop-label"){
 const p=exactPlace(name);
 if(p)return '<button type="button" class="'+css+'" data-journey-place="'+esc(p.id)+'">'+esc(label||name)+'</button>';
 return '<span class="'+css+'">'+esc(label||name)+'</span>';
}
function journeyIcon(name){if(/국제공항/.test(name))return '<svg class="picto" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m17 4-5 5-8-2-2 2 7 4-3 4-3 1 2 2 4-1 4-4 4 7 2-2-2-8 5-5a2 2 0 0 0-3-3Z"/></svg>';const p=exactPlace(name);return pictogram(p?.category||"교통")}
function stop(name){const p=exactPlace(name);return '<div class="route-stop"><span class="route-stop-icon" data-category="'+esc(p?.category||"교통")+'">'+journeyIcon(name)+'</span>'+placeButton(name)+'</div>'}
function fareText(v){v=String(v??"").trim();return v?v==="0"?"무료":v+"엔":"요금 확인"}
function fareSum(rows){
 let low=0,high=0,unknown=false;
 for(const r of rows){const s=String(r[6]??"").replace(/,/g,"").trim(),m=s.match(/^(\d+)(?:\s*[~–-]\s*(\d+))?$/);if(!m){unknown=true;continue}low+=+m[1];high+=+(m[2]||m[1])}
 const f=n=>n.toLocaleString("en-US");return (low===high?f(low):f(low)+"~"+f(high))+"엔"+(unknown?" + 미정":"");
}
function bindJourney(){ $$("[data-journey-place]").forEach(b=>b.onclick=()=>selectPlace(b.dataset.journeyPlace,true));$$("[data-open-day]").forEach(b=>b.onclick=()=>{filterDay=b.dataset.openDay;selection=null;filterCat="전체";search="";scheduleFocus=null;switchTab("itinerary");render();fitMap();if(window.innerWidth<=900)$("#journey").scrollIntoView({block:"start",behavior:"smooth"})}) }
function overviewRows(rows){
 const unique=new Map();for(const r of rows){const mi=modeInfo(r[4]);if(mi.key==="walk")continue;const k=mi.key+"|"+[r[2],r[3]].sort().join("|");if(!unique.has(k))unique.set(k,r)}
 return TRANSIT.map(m=>{const rr=[...unique.values()].filter(r=>modeInfo(r[4]).key===m.key);if(!rr.length)return "";return '<div class="network-mode"><span class="network-mode-name"><i style="--route-color:'+m.color+'"></i>'+esc(m.label)+'</span><div class="network-links">'+rr.map(r=>'<div class="network-link">'+placeButton(r[2],r[2],"network-node")+'<span class="network-connector" style="--route-color:'+m.color+'"><span>↔</span></span>'+placeButton(r[3],r[3],"network-node")+'</div>').join("")+'</div></div>'}).join("");
}
function renderJourney(){
 const rows=routesFor(),isAll=filterDay==="all";
 const heading=isAll?"교통 연결 노선":dayTitle(filterDay)+" 이동 경로";
 let content="";
 if(isAll){
  content='<div class="network">'+overviewRows(rows)+'</div>';
  content+='<p class="route-note">숙소 추천: 1/21–23 다카야마역·노히 버스센터 도보권 (2박) · 1/23–26 사카에역 도보권 (3박). 호텔은 미정.</p>';
 }else if(rows.length){
  let last="";content='<div class="route-timeline">';
  for(const r of rows){const m=modeInfo(r[4]);if(last!==r[2])content+=stop(r[2]);content+='<div class="route-leg" style="--route-color:'+m.color+'"><div class="leg-line"></div><div class="leg-body"><div class="leg-head"><strong>'+esc(r[4])+'</strong><span>'+esc(r[5])+'</span></div><div class="leg-meta"><b>'+esc(fareText(r[6]))+'</b>'+tourLink(r[7],r[9]||"예매·안내")+'</div>'+(r[8]?'<p>'+esc(r[8])+'</p>':'')+'</div></div>'+stop(r[3]);last=r[3]}
  content+='</div><div class="route-total"><span>1인 교통비 예상 합계</span><b>'+esc(fareSum(rows))+'</b></div>';
 }else content='<p class="route-note">이 날짜의 교통 노선이 아직 없어요.</p>';
 const active=TRANSIT.filter(m=>rows.some(r=>modeInfo(r[4]).key===m.key));
 $("#journey").innerHTML='<div class="journey-heading"><h2>'+esc(heading)+'</h2><a class="text-link" href="'+esc(sourceTab(JPLAN.routeGid))+'" target="_blank" rel="noopener">교통 시트</a></div>'+content+'<div class="route-legend">'+active.map(m=>'<span><i style="--route-color:'+m.color+'"></i>'+esc(m.label)+'</span>').join("")+'</div>';
 $("#journey").querySelector?.(".route-timeline");bindJourney();
}
function detailItem(r){
 const p=exactPlace(r[3]),has=!!p,title=has?placeButton(r[3],r[2],"detail-main detail-place"):'<span class="detail-main">'+esc(r[2])+'</span>';
 const cost=r[4]?'<span class="detail-cost">'+esc(fareText(r[4]))+'</span>':"";
 return '<div class="detail-route-row"><span class="detail-time">'+esc(r[1]||"시간 미정")+'</span><div class="detail-route-content">'+title+(r[6]?'<p class="detail-description">'+esc(r[6])+'</p>':"")+(cost||r[5]?'<div class="detail-small">'+cost+tourLink(r[5],"예약·안내")+'</div>':"")+'</div></div>';
}
function tripDaySummary(d){
 const rs=routesFor(d),ds=detailsFor(d);const cities=[...new Set(ds.filter(r=>r[2]).map(r=>r[2]))];
 const headline=activitySlots(d).filter(s=>s.value).map(s=>s.value).slice(0,3).join(" · ");
 const first=rs[0]?.[2],last=rs.at(-1)?.[3];
 return '<button class="trip-day-summary" data-open-day="'+esc(d)+'"><span class="summary-top"><b>'+esc(dayTitle(d))+'</b><span>'+esc(region(d))+' <span aria-hidden="true">›</span></span></span><strong>'+esc(headline||cities.slice(0,2).join(" · ")||"일정 미정")+'</strong>'+(rs.length?'<span class="summary-fare">'+esc(fareSum(rs))+' / 1인 교통비</span>':"")+'</button>';
}
function renderDetailedSchedule(){
 const d=filterDay,allDays=d==="all";
 const detailHeader='<div class="detail-sheet-heading"><h3>'+(allDays?"날짜별 일정":"시간별 상세 일정")+'</h3><a class="text-link" href="'+esc(sourceTab(JPLAN.detailGid))+'" target="_blank" rel="noopener">세부일정 시트</a></div>';
 const body=allDays?dates.map(tripDaySummary).join(""):detailsFor(d).map(detailItem).join("");
 $("#schedule").innerHTML=detailHeader+(body||'<p class="route-note">세부일정 시트에 내용을 입력하면 여기 표시돼요.</p>')+(!allDays?'<details class="coarse-plan"><summary>원본 일정 요약</summary>'+activitySlots(d).map(slot=>{const v=slot.value,ps=all().filter(p=>slotReferencesPlace(p,slot,d));const t=!v?'<span class="unset">미정</span>':ps.length===1?'<button data-journey-place="'+esc(ps[0].id)+'">'+esc(v)+'</button>':'<span class="slot-main">'+esc(v)+'</span>';return '<div class="schedule-row"><span class="slot">'+esc(slot.type)+'</span><div class="slot-content">'+t+budgetLine(slot.budget)+'</div></div>'}).join("")+'</details>':"");
 bindJourney();
}
function drawTransportRoutes(w,h,left,top){
 const layer=$("#transport-lines");if(!layer)return;
 if(tab==="meals"||tab==="lodgings"||scheduleFocus||(tab==="places"&&(filterCat!=="전체"||search))){layer.innerHTML="";return}
 const ps=all(),lines=[],seen=new Set();
 for(const r of routesFor()){const m=modeInfo(r[4]);if(filterDay==="all"&&m.key==="walk")continue;const a=exactPlace(r[2],ps),b=exactPlace(r[3],ps);if(!a||!b||!coordsOK(a)||!coordsOK(b))continue;const key=m.key+"|"+[a.id,b.id].sort().join("|");if(seen.has(key))continue;seen.add(key);
  const p=project(a.lat,a.lng,zoom),q=project(b.lat,b.lng,zoom);const x1=p.x-left,y1=p.y-top,x2=q.x-left,y2=q.y-top;
  if(![x1,y1,x2,y2].every(Number.isFinite))continue;
  lines.push('<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#fff" stroke-width="8" opacity=".92" stroke-linecap="round"/><line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+m.color+'" stroke-width="5" stroke-dasharray="'+(m.key==="walk"?"3 5":"9 5")+'" stroke-linecap="round"/>');
 }
 layer.innerHTML='<svg viewBox="0 0 '+w+' '+h+'" width="100%" height="100%" aria-hidden="true">'+lines.join("")+'</svg>';
}
