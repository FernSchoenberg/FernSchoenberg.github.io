// Local traffic and precipitation on a station-centered Web Mercator map.
const mapBox=el('map');
let view,requestId=0,retryAt=0,delay=30000,nextPoll=0;
function expireTraffic(){
 const now=Date.now();
 for(const marker of [...el('traffic').children]){
  if(Number(marker.dataset.expires)<=now)marker.remove();
 }
 const label=el('trafficState');
 if(now<retryAt){
  label.textContent='Rate limited · retry in '+Math.ceil((retryAt-now)/1000)+'s';
 }else if(label.textContent.includes('airborne')){
  label.textContent=el('traffic').childElementCount+' airborne ≤15,000 ft';
 }
}
function point(lat,lon,size){
 return [size*(lon+180)/360,size*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2];
}
function precipitation(){
 const {x,y,w,h,size}=view;
 const meters=n=>(n/size-.5)*40075016.686;
 const bbox=[meters(x),-meters(y+h),meters(x+w),-meters(y)].join(',');
 const radar=new Image();
 radar.className='radar';
 radar.alt='Precipitation radar';
 radar.onerror=()=>radar.alt='Radar unavailable';
 radar.src='https://mesonet.agron.iastate.edu/cgi-bin/wms/nexrad/n0q.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=nexrad-n0q&STYLES=&FORMAT=image/png&TRANSPARENT=TRUE&SRS=EPSG:3857&BBOX='+bbox+'&WIDTH='+Math.min(w,1800)+'&HEIGHT='+Math.min(h,1800);
 el('tiles').querySelector('.radar')?.remove();
 el('tiles').append(radar);
}
async function traffic(){
 if(Date.now()<retryAt){expireTraffic();return;}
 nextPoll=Date.now()+15000;
 const id=++requestId;
 const {lat,lon}=current;
 const {x,y,w,h,size}=view;
 try{
  const location=lat.toFixed(4)+'/'+lon.toFixed(4);
  // Only public airport coordinates go to the relay, never credentials or device location.
  const url='https://proxy.cors.dev/https://api.adsb.lol/v2/point/'+location+'/45';
  const response=await fetch(url,{signal:AbortSignal.timeout(9500),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
  if(id!==requestId)return;
  if(response.status===429){
   retryAt=Date.now()+Math.max(delay,1000*(Number(response.headers.get('retry-after'))||0));
   delay=Math.min(180000,delay*2);
   expireTraffic();
   return;
  }
  if(!response.ok)throw Error('HTTP '+response.status);
  const data=await response.json();
  if(id!==requestId)return;
  if(!Array.isArray(data.ac??data.aircraft))throw Error('Invalid feed');
  const timestamp=Number(data.now);
  const age=Date.now()/1000-(timestamp>1e12?timestamp/1000:timestamp);
  if(!Number.isFinite(age)||age>35||age< -60)throw Error('Stale feed');
  delay=30000;
  const markers=[];
  for(const ac of data.ac??data.aircraft){
   if(!Number.isFinite(ac.lat)||!Number.isFinite(ac.lon)||!Number.isFinite(ac.alt_baro)||ac.alt_baro>15000||Number(ac.seen_pos??ac.seen??0)+Math.max(0,age)>35)continue;
   const [px,py]=point(ac.lat,ac.lon,size);
   if(px<x||px>x+w||py<y||py>y+h)continue;
   const tag=document.createElement('span'),icon=document.createElement('b');
   tag.className='plane';
   tag.dataset.expires=Date.now()+1000*(35-Math.max(0,age)-Number(ac.seen_pos??ac.seen??0));
   tag.style.left=px-x+'px';tag.style.top=py-y+'px';
   icon.textContent='✈︎';
   icon.style.transform='rotate('+((Number(ac.track)||0)-90)+'deg)';
   const flight=ac.flight?.trim();
   const registration=ac.r!==flight?ac.r:'';
   tag.title=[flight,registration,ac.t,ac.alt_baro+' ft'].filter(Boolean).join(' · ');
   const label=document.createElement('span');
   label.className='identity';
   label.textContent=[flight||ac.r||ac.hex,[flight&&registration,ac.t].filter(Boolean).join(' ')].filter(Boolean).join('\n');
   tag.append(icon,label);
   markers.push(tag);
  }
  if(mapBox.classList.contains('large'))placeLabels(markers,w,h);
  el('traffic').replaceChildren(...markers);
  el('trafficState').textContent=markers.length+' airborne ≤15,000 ft';
 }catch(error){
  if(id!==requestId)return;
  el('traffic').replaceChildren();
  el('trafficState').textContent='Traffic unavailable · '+(error.message.startsWith('HTTP')||error.message==='Stale feed'?error.message:'connection failed');
 }
}
// Reserve each aircraft symbol before placing any labels. Crowded labels appear on hover.
function placeLabels(markers,w,h){
 const boxes=[[w/2-24,h/2-13,48,37],[w-60,0,60,60],[0,h-34,w,34]];
 const positions=markers.map(tag=>[parseFloat(tag.style.left),parseFloat(tag.style.top)]);
 for(const [x,y] of positions)boxes.push([x-11,y-11,22,22]);
 markers.forEach((tag,i)=>{
  const [x,y]=positions[i],label=tag.lastElementChild;
  const width=8+7*Math.max(...label.textContent.split('\n').map(line=>line.length));
  for(const [dx,dy] of [[-width/2,12],[-width/2,-42],[13,-15],[-width-13,-15]]){
   const l=x+dx,t=y+dy;
   if(l<0||t<0||l+width>w||t+30>h)continue;
   if(boxes.some(([a,b,c,d])=>l<a+c&&l+width>a&&t<b+d&&t+30>b))continue;
   boxes.push([l,t,width,30]);
   label.style.left=dx+11+'px';
   label.style.top=dy+10+'px';
   label.style.width=width+'px';
   label.classList.add('placed');
   return;
  }
 });
}
function drawMap(){
 if(mapBox.hidden||!current)return;
 const w=mapBox.clientWidth,h=mapBox.clientHeight;
 const z=w>850?10:9,size=256*2**z;
 const [cx,cy]=point(current.lat,current.lon,size);
 const x=cx-w/2,y=cy-h/2;
 view={x,y,w,h,size,code:current.code};
 el('tiles').replaceChildren();
 el('traffic').replaceChildren();
 el('station').textContent='⊕\n'+current.code;
 for(let i=Math.floor(x/256);i*256<x+w;i++){
  for(let j=Math.floor(y/256);j*256<y+h;j++){
   const tile=new Image();
   tile.alt='';tile.className='base';
   tile.style.left=i*256-x+'px';tile.style.top=j*256-y+'px';
   tile.src='https://tile.openstreetmap.org/'+z+'/'+i+'/'+j+'.png';
   el('tiles').append(tile);
  }
 }
 precipitation();
 el('trafficState').textContent='Loading traffic';
 traffic();
}
function openRadar(large){
 if(!current)return;
 document.body.classList.remove('compact');
 el('simple').textContent='Simple mode';
 mapBox.hidden=false;
 mapBox.classList.toggle('large',large);
 drawMap();
}
function closeRadar(){
 requestId++;
 mapBox.hidden=true;
 mapBox.classList.remove('large');
}
action('mini',()=>openRadar(false));
action('scope',()=>openRadar(true));
el('closeMap').onclick=closeRadar;
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeRadar();});
el('simple').addEventListener('click',closeRadar);
let resizeTimer;
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(drawMap,300);});
setInterval(()=>{
 if(mapBox.hidden||document.hidden)return;
 expireTraffic();
 if(Date.now()>=Math.max(nextPoll,retryAt))traffic();
},1000);
setInterval(()=>{if(!mapBox.hidden&&!document.hidden)precipitation();},300000);
document.addEventListener("stationchange",()=>{if(view?.code!==current.code)drawMap();});
