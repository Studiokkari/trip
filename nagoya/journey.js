/* Trip Note route and itinerary views. The two editable sheet tabs are the source of truth. */
const JPLAN=window.TRIP_PLAN;
const TRANSIT=[
 {key:"jr",label:"JR 열차",color:"#5263C9",test:/\bJR\b|도카이도선/i},
 {key:"rail",label:"메이테쓰 열차",color:"#287BF4",test:/메이테쓰|메이테츠|열차|특급/i},
 {key:"shuttle",label:"셔틀버스",color:"#008477",test:/셔틀/},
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
function isAirPlace(name){return /국제\s*공항|국제선\s*터미널|인천공항|김포공항|항공편/.test(String(name||""))}
function flightPicto(){return '<img class="picto flight-picto" src="airplane.webp?v=2" width="24" height="24" alt="" aria-hidden="true">'}
function placePicto(p){return isAirPlace(p?.name)?flightPicto():pictogram(p?.category||"교통")}
function journeyIcon(name){return isAirPlace(name)?flightPicto():placePicto(exactPlace(name))}
function stop(name){const p=exactPlace(name);return '<div class="route-stop"><span class="route-stop-icon" data-category="'+esc(p?.category||"교통")+'">'+journeyIcon(name)+'</span>'+placeButton(name)+'</div>'}
function fareText(v){v=String(v??"").trim();return v?v==="0"?"무료":v+"엔":"요금 확인"}
function fareSum(rows){
 let low=0,high=0,unknown=false;
 for(const r of rows){const s=String(r[6]??"").replace(/,/g,"").trim(),m=s.match(/^(\d+)(?:\s*[~–-]\s*(\d+))?$/);if(!m){unknown=true;continue}low+=+m[1];high+=+(m[2]||m[1])}
 const f=n=>n.toLocaleString("en-US");return (low===high?f(low):f(low)+"~"+f(high))+"엔"+(unknown?" + 미정":"");
}
function bindJourney(){
 $$("[data-journey-place]").forEach(b=>b.onclick=()=>selectPlace(b.dataset.journeyPlace,true));
 $$("[data-open-day]").forEach(b=>b.onclick=()=>changeDay(b.dataset.openDay,true));
}
function overviewRows(rows){
 const unique=new Map();for(const r of rows){const mi=modeInfo(r[4]);if(mi.key==="walk")continue;const k=mi.key+"|"+[r[2],r[3]].sort().join("|");if(!unique.has(k))unique.set(k,r)}
 return TRANSIT.map(m=>{const rr=[...unique.values()].filter(r=>modeInfo(r[4]).key===m.key);if(!rr.length)return "";return '<div class="network-mode"><span class="network-mode-name"><i style="--route-color:'+m.color+'"></i>'+esc(m.label)+'</span><div class="network-links">'+rr.map(r=>'<div class="network-link">'+placeButton(r[2],r[2],"network-node")+'<span class="network-connector" style="--route-color:'+m.color+'"><span>↔</span></span>'+placeButton(r[3],r[3],"network-node")+'</div>').join("")+'</div></div>'}).join("");
}
// Merge the route sheet and the detailed activity sheet into one ordered timeline.
// A station can appear more than once; ordered matching preserves round trips.
function routeNodes(rows){
 const nodes=[];
 for(const r of rows){
  if(!nodes.length||matchKey(nodes.at(-1).name)!==matchKey(r[2]))nodes.push({name:r[2],incoming:null});
  nodes.push({name:r[3],incoming:r});
 }
 return nodes;
}
function activityPlace(row,day){
 if(/숙소|호텔|체크인|체크아웃/.test(row[2])&&!/공항|항공/.test(row[2])){
  const hotel=all().find(p=>p.category==="숙소"&&dateList(p).includes(day)&&coordsOK(p));
  return hotel||null;
 }
 return exactPlace(row[3])||null;
}
function samePlace(a,b){const x=exactPlace(a),y=exactPlace(b);return !!a&&!!b&&(matchKey(a)===matchKey(b)||(x&&y&&x.id===y.id))}
function isStay(row){return /숙소|호텔|체크인|체크아웃/.test(row[2])&&!/공항|항공/.test(row[2])}
function aligns(node,row){
 if(!samePlace(node.name,row[3]))return false;
 // A hotel activity at a transit hub is not itself the hub.
 if(isStay(row)&&!row[4]&&!row[5]&&!/이동|버스센터/.test(row[2]))return false;
 return true;
}
function alignDetails(nodes,details){
 const n=nodes.length,m=details.length;const dp=Array.from({length:n+1},()=>Array(m+1).fill(0));
 for(let i=n-1;i>=0;i--)for(let k=m-1;k>=0;k--)dp[i][k]=Math.max(dp[i+1][k],dp[i][k+1],aligns(nodes[i],details[k])?1+dp[i+1][k+1]:-1);
 const matches=new Map();let i=0,k=0;
 while(i<n&&k<m){
  if(aligns(nodes[i],details[k])&&dp[i][k]===dp[i+1][k+1]+1){matches.set(i,k);i++;k++}
  else if(dp[i+1][k]>dp[i][k+1])i++;else k++;
 }
 return matches;
}
function timeText(value){
 const s=String(value||"").trim();
 if(!s||/^(미정|시간 미정|00:00)$/.test(s))return "미정";
 return /\d{1,2}:\d{2}/.test(s)?s:s+" (미정)";
}
function nodeTime(node,row){
 if(!row)return "미정";
 const time=String(row[1]||"").trim();
 if(node.incoming&&row[4]&&samePlace(node.name,row[3])&&modeInfo(node.incoming[4]).key!=="walk"){
  // A transport event's departure time is not its destination's arrival time.
  const pair=time.match(/^(\d{1,2}:\d{2})\s*[–—~\-→]\s*(\d{1,2}:\d{2})(.*)$/);
  return pair?pair[2]+pair[3]:"미정";
 }
 return timeText(time);
}
function eventCategory(row,p){
 if(isStay(row))return "숙소";
 if(/점심|저녁|아침\s*식사|조식|석식|식당|히다규|카페/.test(row[2]))return "음식점";
 if(p)return p.category;
 if(/공항|역\s*이동|버스|지하철|열차/.test(row[2]))return "교통";
 if(/쇼핑|백화점/.test(row[2]))return "쇼핑";
 return "관광";
}
function timelineStop(name,time,p,category,extra="",iconName=name){
 const cat=category||p?.category||"교통",label=p?'<button class="route-stop-label" type="button" data-journey-place="'+esc(p.id)+'">'+esc(name)+'</button>':'<span class="route-stop-label">'+esc(name)+'</span>';
 const icon=isAirPlace(iconName)?flightPicto():pictogram(cat);
 return '<div class="route-visit"><div class="route-stop"><span class="route-stop-icon" data-category="'+esc(cat)+'">'+icon+'</span><div class="route-stop-main"><span class="route-time">'+esc(time)+'</span>'+label+'</div></div>'+extra+'</div>';
}
function activityExtra(row,notes=true,omitCost=false){
 const cost=!omitCost&&row[4]?'<b>'+esc(fareText(row[4]))+'</b>':"",link=!omitCost?tourLink(row[5],"예약·안내"):"";
 return cost||link||(notes&&row[6])?'<div class="visit-extra">'+(cost||link?'<div class="leg-meta">'+cost+link+'</div>':"")+(notes&&row[6]?'<p>'+esc(row[6])+'</p>':"")+'</div>':"";
}
function activityStop(row,day,omitCost=false,notes=false){
 const p=activityPlace(row,day),category=eventCategory(row,p);
 let title=row[2];
 if(isStay(row)){
  if(/체크인/.test(title))title=p?p.name+" 체크인":"숙소 체크인 (미정)";
  else if(/체크아웃/.test(title)&&p)title=p.name+" 체크아웃";
 }
 if(/식당 미정/.test(row[6]||"")&&!/미정/.test(title))title+=" (미정)";
 return timelineStop(title,timeText(row[1]),p,category,activityExtra(row,notes,omitCost),title);
}
function legMarkup(r,detail){
 const m=modeInfo(r[4]),time=detail&&detail[4]&&modeInfo(r[4]).key!=="walk"&&/\d{1,2}:\d{2}/.test(detail[1])?detail[1]:"";
 const listedTimes=String(time).match(/\d{1,2}:\d{2}/g)||[];
 const timeHtml=time&&!listedTimes.every(t=>String(r[8]||"").includes(t))?'<span class="leg-scheduled">'+esc(time)+'</span>':"";
 return '<div class="route-leg" style="--route-color:'+m.color+'"><div class="leg-line"></div><div class="leg-body"><div class="leg-head"><strong>'+esc(r[4])+'</strong><span>'+esc(r[5])+'</span></div>'+timeHtml+'<div class="leg-meta"><b>'+esc(fareText(r[6]))+'</b>'+tourLink(r[7],r[9]||"예매·안내")+'</div>'+(r[8]?'<p>'+esc(r[8])+'</p>':'')+'</div></div>';
}
function timelineFor(day,rows,details){
 const nodes=routeNodes(rows),matching=alignDetails(nodes,details);let cursor=0,out="";
 for(let i=0;i<nodes.length;i++){
  const node=nodes[i],anchor=matching.get(i),row=anchor===undefined?null:details[anchor];
  // Insert activities between the appropriate stops, never render a second itinerary table.
  if(anchor!==undefined)while(cursor<anchor)out+=activityStop(details[cursor++],day);
  if(node.incoming)out+=legMarkup(node.incoming,row);
  const p=exactPlace(node.name),incoming=node.incoming;
  const transportDetail=!!row&&!!incoming&&modeInfo(incoming[4]).key!=="walk"&&(!!row[4]||!!row[5])&&!/지브리 파크$/.test(row[2]);
  const isHotel=row&&isStay(row);
  const displayTitle=row&&isAirPlace(node.name)&&/공항\s*T[12]\s*(도착|출발)/.test(row[2])?row[2]:row&&!transportDetail&&!isHotel&&(!incoming||modeInfo(incoming[4]).key==="walk")&&row[2]&&!/도착|이동|복귀|출발/.test(row[2])?row[2]:node.name;
  // A matched stay/check-out event is one stop, not a second row with the same time.
  if(isHotel){
   const hotel=activityPlace(row,day);
   let title=row[2];
   if(/체크인/.test(title)){
    title=node.name+" · "+(hotel?hotel.name+" 체크인":"숙소 체크인 (미정)");
   }
   out+=timelineStop(title,timeText(row[1]),p||hotel,"숙소",activityExtra(row,false,transportDetail),title);
  }else{
   out+=timelineStop(displayTitle,nodeTime(node,row),p,p?.category||"교통",row&&!transportDetail?activityExtra(row,false,false):"",node.name);
  }
  if(row)cursor=anchor+1;
 }
 while(cursor<details.length)out+=activityStop(details[cursor++],day);
 return out;
}
function renderJourney(){
 const rows=routesFor(),isAll=filterDay==="all";
 const heading=isAll?"교통 연결 노선":dayTitle(filterDay)+" 이동 경로";
 let content=isAll?'<div class="network">'+overviewRows(rows)+'</div>':'<div class="route-timeline">'+timelineFor(filterDay,rows,detailsFor(filterDay))+'</div>';
 if(!isAll&&rows.length)content+='<div class="route-total"><span>1인 교통비 예상 합계</span><b>'+esc(fareSum(rows))+'</b></div>';
 if(!isAll&&!rows.length&&!detailsFor(filterDay).length)content='<p class="route-note">일정 미정</p>';
 $("#journey").innerHTML='<div class="journey-heading"><h2>'+esc(heading)+'</h2></div>'+content;
 const active=TRANSIT.filter(m=>rows.some(r=>modeInfo(r[4]).key===m.key));
 $("#map-legend").innerHTML=active.filter(m=>!isAll||m.key!=="walk").map(m=>'<span><i style="--route-color:'+m.color+'"></i>'+esc(m.label)+'</span>').join("");
}
function tripDaySummary(d){
 const rs=routesFor(d),ds=detailsFor(d);const cities=[...new Set(ds.filter(r=>r[2]).map(r=>r[2]))];
 const headline=activitySlots(d).filter(s=>s.value).map(s=>s.value).slice(0,3).join(" · ");
 const first=rs[0]?.[2],last=rs.at(-1)?.[3];
 return '<button class="trip-day-summary" data-open-day="'+esc(d)+'"><span class="summary-top"><b>'+esc(dayTitle(d))+'</b><span>'+esc(region(d))+' <span aria-hidden="true">›</span></span></span><strong>'+esc(headline||cities.slice(0,2).join(" · ")||"일정 미정")+'</strong>'+(rs.length?'<span class="summary-fare">'+esc(fareSum(rs))+' / 1인 교통비</span>':"")+'</button>';
}
function renderDetailedSchedule(){
 $("#schedule").hidden=filterDay!=="all";
 $("#schedule").innerHTML=filterDay==="all"?dates.map(tripDaySummary).join(""):"";
 bindJourney();
}
function drawTransportRoutes(w,h,left,top){
 const layer=$("#transport-lines");if(!layer)return;
 if(scheduleFocus||(tab==="places"&&(filterCat!=="전체"||search))){layer.innerHTML="";return}
 const ps=all(),lines=[],seen=new Set();
 for(const r of routesFor()){const m=modeInfo(r[4]);if(filterDay==="all"&&m.key==="walk")continue;const a=exactPlace(r[2],ps),b=exactPlace(r[3],ps);if(!a||!b||!coordsOK(a)||!coordsOK(b))continue;const key=m.key+"|"+[a.id,b.id].sort().join("|");if(seen.has(key))continue;seen.add(key);
  const p=project(a.lat,a.lng,zoom),q=project(b.lat,b.lng,zoom);const x1=p.x-left,y1=p.y-top,x2=q.x-left,y2=q.y-top;
  if(![x1,y1,x2,y2].every(Number.isFinite))continue;
  lines.push('<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#fff" stroke-width="8" opacity=".92" stroke-linecap="round"/><line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+m.color+'" stroke-width="5" stroke-dasharray="'+(m.key==="walk"?"3 5":"9 5")+'" stroke-linecap="round"/>');
 }
 layer.innerHTML='<svg viewBox="0 0 '+w+' '+h+'" width="100%" height="100%" aria-hidden="true">'+lines.join("")+'</svg>';
}
