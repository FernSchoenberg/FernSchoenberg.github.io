// Local traffic and precipitation on a station-centered Web Mercator map.
const mapBox=el('map');
let view,requestId=0;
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
 const id=++requestId;
 const {lat,lon}=current;
 const {x,y,w,h,size}=view;
 try{
  const location=lat.toFixed(4)+'/'+lon.toFixed(4);
  const sources=[
   ['adsb.lol','https://api.adsb.lol/v2/point/'+location+'/45'],
   ['adsb.fi','https://opendata.adsb.fi/api/v3/lat/'+lat.toFixed(4)+'/lon/'+lon.toFixed(4)+'/dist/45']
  ];
  let data;
  for(const [provider,url] of sources){
   if(id!==requestId)return;
   try{
    const response=await fetch(url,{signal:AbortSignal.timeout(5500)});
    if(!response.ok)continue;
    const payload=await response.json();
    if(!Array.isArray(payload.ac??payload.aircraft))continue;
    if(id!==requestId)return;
    data=payload;
    el('provider').textContent=provider;
    el('provider').href='https://'+provider+'/';
    break;
   }catch{ /* Try the other public feed. */ }
  }
  if(!data)throw Error('No traffic data');
  if(id!==requestId)return;
  const markers=[];
  for(const ac of data.ac??data.aircraft){
   if(!Number.isFinite(ac.lat)||!Number.isFinite(ac.lon)||!Number.isFinite(ac.alt_baro)||ac.alt_baro>15000||ac.seen_pos>35)continue;
   const [px,py]=point(ac.lat,ac.lon,size);
   if(px<x||px>x+w||py<y||py>y+h)continue;
   const tag=document.createElement('span'),icon=document.createElement('b');
   tag.className='plane';
   tag.style.left=px-x+'px';tag.style.top=py-y+'px';
   icon.textContent='✈︎';
   icon.style.transform='rotate('+((Number(ac.track)||0)-90)+'deg)';
   tag.title=[ac.flight?.trim(),ac.r,ac.t,ac.alt_baro+' ft'].filter(Boolean).join(' · ');
   tag.append(icon,ac.flight?.trim()||ac.r||ac.hex||'', '\n',[ac.r,ac.t].filter(Boolean).join(' '));
   markers.push(tag);
  }
  el('traffic').replaceChildren(...markers);
  el('trafficState').textContent=markers.length+' airborne ≤15,000 ft';
 }catch{
  if(id!==requestId)return;
  el('traffic').replaceChildren();
  el('trafficState').textContent='Traffic unavailable';
 }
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
setInterval(()=>{if(!mapBox.hidden&&!document.hidden)traffic();},15000);
setInterval(()=>{if(!mapBox.hidden&&!document.hidden)precipitation();},300000);
document.addEventListener("stationchange",()=>{if(view?.code!==current.code)drawMap();});
