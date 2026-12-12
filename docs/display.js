const el=id=>document.getElementById(id);
const input=el('airport');
let current, pending, sequence=0, light=false, decimals=false, lastMinute;
const time=(date,zone,seconds=false)=>date.toLocaleTimeString('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',...(seconds?{second:'2-digit'}:{})});
function paint(cat){
 const colors=palettes[cat];
 const css=document.body.style;
 css.setProperty('--bg',colors[light?2:0]);
 css.setProperty('--fg',colors[light?3:1]);
 css.setProperty('--dot',colors[4]);
 el('category').textContent=cat;
}
function drawSky(w,sun){
 const desc=w.description.toLowerCase();
 const type=/thunder/.test(desc)?'storm':/snow|flurr|ice pellet/.test(desc)?'snow':/rain|drizzle|shower/.test(desc)?'rain':/fog|mist|haze|smoke/.test(desc)?'fog':'';
 const cloud=!!type||w.cover>0||/cloud|overcast/.test(desc);
 const orb=sun.day?'sun':'moon';
 const showOrb=!cloud||(!type&&w.cover<90);
 el(orb).setAttribute('transform',cloud?'translate(103 86) scale(.8)':'translate(150 116) scale(1.24)');
 for(const id of ['sun','moon','cloud','storm','rain','snow','fog']){
  el(id).style.display=(id===orb&&showOrb||id==='cloud'&&cloud||id===type)?'':'none';
 }
 el('icon').style.visibility=w.cover<0&&!type&&desc==='—'?'hidden':'visible';
 const container=el('daylight');
 container.replaceChildren();
 if(sun.tomorrow&&sun.events.length){
  const label=document.createElement('div');
  label.style.width='100%';
  label.textContent='Tomorrow · '+sun.events[0].date.toLocaleDateString('en-US',{timeZone:current.zone,weekday:'short',month:'short',day:'numeric'});
  container.append(label);
 }
 for(const event of sun.events){
  const item=document.createElement('span'),value=document.createElement('b');
  value.textContent=time(event.date,current.zone);
  item.append(event.label,value);
  container.append(item);
 }
}
function tick(force=false){
 if(!current)return;
 const {zone,lat,lon,w,date,checked}=current,now=new Date();
 const offset=now.toLocaleTimeString('en-US',{timeZone:zone,timeZoneName:'shortOffset'}).split(' ').pop().replace('GMT','UTC');
 el('clock').textContent=time(now,'UTC',true)+' UTC  ·  '+time(now,zone)+' local ('+offset+')';
 const age=Math.floor((now-date)/60000);
 const stale=age>=60||age< -2;
 paint(stale?'UNKNOWN':category(w.prefix==='<'?w.vis-.0001:w.vis,w.ceiling));
 el('age').textContent=(stale?'STALE · ':'')+'Weather last updated: '+(age<1?'just now':age+' min ago')+' · Last checked: '+time(checked,'UTC')+'Z';
 if(force||lastMinute!==now.getMinutes()){
  drawSky(w,solar(lat,lon,zone,now));
  lastMinute=now.getMinutes();
 }
}
function render(){
 if(!current)return;
 const {code,name,w,raw}=current;
 el('title').textContent=name+' | '+code;
 document.title=code+' · PiWOS';
 const reading=(v,unit)=>v==null?'—':v.toFixed(decimals?2:0)+unit;
 const rows=[
 ['Wind',w.windText],['Visibility',w.prefix+(w.vis!=null&&w.vis<1?+w.vis.toFixed(2)+' SM':reading(w.vis,' SM'))],
 ['Present weather',w.description],['Ceiling',w.ceiling===Infinity?'No ceiling reported':w.ceiling==null?'—':w.ceiling.toLocaleString('en-US')+' ft AGL'],
 ['Cloud cover (est.)',w.cover<0?'—':w.cover+'%'],['Temperature',reading(w.temp,' °C')],['Dew point',reading(w.dew,' °C')],
 ['Altimeter',w.pressure==null?'—':w.pressure.toFixed(2)+' inHg']
 ];
 el('readings').replaceChildren();
 for(const [key,val] of rows){
  const label=document.createElement('dt'),value=document.createElement('dd');
  label.textContent=key.toUpperCase();value.textContent=val;
  el('readings').append(label,value);
 }
 el('raw').textContent=raw||'';
 tick(true);
}
async function get(path){
 const response=await fetch('https://api.weather.gov/stations/'+path,{signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error(response.status);
 return response.json();
}
async function loadAirport(code,quiet=false){
 const token=++sequence;
 pending=code;
 if(!quiet)el('notice').textContent='Checking '+code+'…';
 try{
  const same=current?.code===code;
  const [station,obs]=await Promise.all([same?current.station:get(code),get(code+'/observations/latest')]);
  if(sequence!==token)return;
  const [lon,lat]=station.geometry.coordinates,zone=station.properties.timeZone;
  const date=new Date(obs.properties.timestamp);
  if(!Number.isFinite(+date)||!zone)throw Error('Incomplete');
  time(date,zone);
  const name=station.properties.name.replace(/ International Airport/i,' Intl').replace(/ Airport$/i,'');
  current={code,station,lat,lon,zone,name,w:decode(obs.properties),raw:obs.properties.rawMessage,date,checked:new Date()};
  if(!quiet)input.value=code;
  el('notice').textContent='';
  render();
  document.dispatchEvent(new Event("stationchange"));
 }catch(error){
  if(token!==sequence)return;
  el('notice').textContent='No observation available for '+code+'. '+(current?'Still showing '+current.code+'. ':'')+'Check the U.S. station code or try again.';
 }finally{if(token===sequence)pending=null;}
}
input.onfocus=()=>input.select();
el('switcher').onsubmit=e=>{
 e.preventDefault();
 const id=input.value.toUpperCase();
 loadAirport(id.length===3?'K'+id:id);
};
const menu=document.querySelector('details');
function action(id,handler){
 const button=el(id);
 button.onclick=()=>{menu.open=false;handler(button);};
}
action('theme',b=>{light=!light;b.textContent=light?'Dark mode':'Light mode';tick(true);});
action('simple',b=>b.textContent=document.body.classList.toggle('compact')?'Detailed mode':'Simple mode');
action('round',b=>{decimals=!decimals;b.textContent=decimals?'Round readings':'Show decimals';render();});
action('refresh',()=>loadAirport(current?.code||input.value||'KJFK'));
action('full',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen());
if(!document.fullscreenEnabled)el('full').hidden=true;
document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false;});
async function start(){
 let codes=[];
 try{
  const r=await fetch('airports.txt',{cache:'no-cache'});
  if(r.ok)codes=(await r.text()).toUpperCase().split(/\s+/).filter(c=>/^[A-Z0-9]{4}$/.test(c));
 }catch{}
 const code=codes[Math.floor(Math.random()*codes.length)]||'KJFK';
 if(sequence)return;
 input.value=code;
 loadAirport(code);
}
document.addEventListener("DOMContentLoaded",start);
setInterval(()=>tick(),1000);
setInterval(()=>{if(!pending&&!document.hidden)loadAirport(current?.code||input.value||'KJFK',true);},120000);
