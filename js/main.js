'use strict';
const $=id=>document.getElementById(id), cv=$('view'), ctx=cv.getContext('2d'), mini=$('mini'), mx=mini.getContext('2d');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), TAU=Math.PI*2, lerp=(a,b,t)=>a+(b-a)*t, angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const World=window.OverdriveWorld||{streetLabel:e=>e?.name||e?.ref||'',truncateLabel:(t,m)=>String(t||'').slice(0,m||28),selectStreetSigns:()=>[],drivingSideForCountry:()=>'right',parseOneway:()=>0,allowedDirections:e=>e?[[e.a,e.b],[e.b,e.a]]:[],trafficOffsetSign:()=>1,LEVEL_HEIGHT:4.2,structureFromTags:()=>({bridge:false,tunnel:false,covered:false,layer:null,level:0,bridgeType:'',tunnelType:'',maxheight:null}),edgeLevel:e=>e?.level||0,isStructureEdge:()=>false,edgeSurfaceLevel:e=>e?.level||0,pickRoad:(c)=>c?.[0]||null,levelConnectorAllowed:()=>true,junctionLevel:()=>0,TILE_SIZE:1000,desiredTiles:()=>[],tileGeoBounds:()=>null,tilesIntersecting:()=>[],evictionCandidates:()=>[],normalizeLon:v=>v,lonDelta:(a,b)=>a-b,boundsAroundKm:(lat,lon)=>[lat-.015,lon-.02,lat+.015,lon+.02],boundsSizeKm:()=>({widthKm:3,heightKm:3}),crossesAntimeridian:()=>false,splitBoundsForOverpass:b=>[b],parsePlaceResult:()=>null,placeKey:()=>'',upsertRecentPlace:(l,x)=>[x],toggleFavoritePlace:(l,x)=>[x],approxTimezoneForLon:()=>'Etc/GMT',tileCacheKey:b=>'tile:'+b.join(','),pruneTileEntries:()=>[],buildingStyle:()=>({type:'yes',seed:1,levels:0,roofLevels:0,roofShape:'flat',roofMaterial:'gravel',facadeMaterial:'plaster',facadeColor:'#c9b8a3',roofColor:'#8b8b84',groundUse:'residential',litRatio:.5}),sunVector:()=>({x:.4,y:.6,z:.6,elevation:.6,isDay:true,dusk:false}),faceShade:()=>1,roofPlan:()=>({kind:'flat',ridge:null}),buildingVolumes:(poly)=>({volumes:[{corners:poly,center:{x:0,y:0},axis:{x:1,y:0},along:5,across:5,kind:'flat',area:1,ridge:[{x:0,y:0},{x:0,y:0}]}],simplified:poly,coverage:1}),roofMesh:(poly)=>({kind:'flat',outline:poly,faces:[{pts:poly.map(p=>({x:p.x,y:p.y,h:0}))}],creases:[],boundary:[],apex:null,axis:{x:1,y:0},across:0,coverage:1}),offsetPolygon:(poly)=>poly,buildingLOD:()=>1,shadeHex:(c)=>c,hash01:()=>.5,ignRoofMeasure:()=>({eavesHeight:0,roofHeight:null,ridgeHeight:null,measured:false}),ignBuildingsToElements:()=>[],mergeIgnBuildings:(o)=>o||[],TERRAIN_N:17,makeTerrainGrid:()=>null,sampleTerrainGrid:()=>null,terrainGradient:()=>({gx:0,gy:0,grade:0}),slopeAlong:()=>0,buildingBaseElevation:()=>({base:0,floor:0,min:0,max:0,drop:0}),terrariumHeight:(r,g,b)=>r*256+g+b/256-32768,slippyTile:()=>({z:14,x:0,y:0}),mercatorPixel:()=>({x:0,y:0}),worldToLatLon:(o,x,y)=>({lat:o.lat-y/111320,lon:o.lon}),terrainTileCacheKey:()=>'terrain',poiWeight:()=>0,poiKind:()=>'amenity',densityScore:()=>({ped:.2,traffic:.2,label:'quartier habité'}),activityFactor:()=>({ped:.6,traffic:.6}),streetLifeSetting:v=>['off','calme','normale','animee'].includes(v)?v:'normale',streetLifeTargets:()=>({pedestrians:0,traffic:6}),trafficSpeedForEdge:()=>8,crossingClear:()=>true,pedestrianThreat:()=>null,weatherSetting:v=>['real','soleil','pluie','neige','brouillard','nuit'].includes(v)?v:'real',seasonFor:()=>({key:'ete',label:'été',grass:'#71836a',park:'#63865a',forest:'#315b3d',tree:'#3e7a45',leafFall:0,bare:0,flowers:0}),dayOfYearFromISO:()=>null,weatherStateFromCurrent:()=>({kind:'clear',label:'Ciel dégagé',icon:'☀️',temp:20,intensity:0,cloudCover:0,wetness:0,snowCover:0,iceRisk:0,grip:1,isDay:true,season:{key:'ete',label:'été',grass:'#71836a',park:'#63865a',forest:'#315b3d',tree:'#3e7a45',leafFall:0,bare:0,flowers:0}}),weatherParticleBudget:()=>0,forcedWeatherState:()=>null,groundSurfaceStyle:()=>({wet:0,snow:0,ice:0,raining:false,road:'#364448',shoulder:'#c2bbab',sidewalk:'#d8cfba',groundShade:1,parkShade:1,sheenAlpha:0,puddleAlpha:0,rippleAlpha:0,wearAlpha:.16,patchAlpha:.12,markingAlpha:.88,label:'sol sec'}),driveStep:(st)=>({a:st.a,vx:st.vx||0,vy:st.vy||0,v:st.v||0,speed:Math.abs(st.v||0),slip:0,drifting:false,boosting:false,boost:st.boost||0,boostGain:0,dx:(st.vx||0)/60,dy:(st.vy||0)/60})};
let territoryConfig=null;let pendingCountryCode='';let pendingPlace=null;let autoPlayPlace=null;let autoPlayPau=false;let territoryLocalHour=null,clockTerritoryId='';
function territoryBounds(){const b=territoryConfig?.bounds;if(!b||![b.south,b.west,b.north,b.east].every(Number.isFinite)||b.south>=b.north||b.west>=b.east)throw Error('Manifeste territorial invalide : emprise absente ou incorrecte');return[b.south,b.west,b.north,b.east]}
async function loadTerritoryConfig(){const response=await fetch('./data/territories/pau.json',{cache:'no-store',headers:{Accept:'application/json'}});if(!response.ok)throw Error('Manifeste territorial indisponible (HTTP '+response.status+')');const config=await response.json();if(config.schemaVersion!==1||!config.id||!config.displayName||!config.center||!Number.isFinite(config.center.latitude)||!Number.isFinite(config.center.longitude)||!config.spawn||!Number.isFinite(config.spawn.latitude)||!Number.isFinite(config.spawn.longitude)||!config.data?.roads||!config.data?.buildings)throw Error('Manifeste territorial incomplet');territoryConfig=config;territoryBounds();const lat=$('lat'),lon=$('lon'),load=$('load');if(lat)lat.value=String(config.center.latitude);if(lon)lon.value=String(config.center.longitude);document.title=config.displayName+' — WORLD OVERDRIVE';const label=$('citylabel');if(label)label.textContent=config.displayName.toLocaleUpperCase('fr-FR');return config}let seed=71;function rand(){seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296}function pick(a){return a[Math.floor(rand()*a.length)]}
const HAS_LOCAL_TERRITORY=true;
const cars=[{name:'CLUB 90',color:'#f5c769',max:44,acc:15,turn:2.5,price:0,grip:1,drift:1,boostPower:1},{name:'VOLT S',color:'#78ebce',max:53,acc:22,turn:2.65,price:450,grip:1.18,drift:.88,boostPower:1.1},{name:'RALLY X',color:'#ff795a',max:61,acc:25,turn:2.9,price:1000,grip:.92,drift:1.28,boostPower:1.05},{name:'NIGHT GT',color:'#b8a8ff',max:72,acc:31,turn:2.8,price:1800,grip:1.05,drift:.95,boostPower:1.3},{name:'POLICE GT',color:'#f0f3f5',max:62,acc:25,turn:2.75,price:2200,kind:'police',grip:1.1,drift:.95,boostPower:1.15},{name:'POMPIERS 4x4',color:'#e84b3c',max:48,acc:19,turn:2.35,price:2600,kind:'fire',grip:1.15,drift:.7,boostPower:.85}];
let save={cash:0,car:0,unlocked:[0],best:0,completed:0,km:0,sound:true,music:true,musicVol:1,sfxVol:1,quality:'auto',leftHanded:false,weather:'real',camera:'oblique',driftAssist:true,terrain:'accentue',streetLife:'normale'};try{Object.assign(save,JSON.parse(localStorage.getItem('pau-overdrive-v1')||'{}'));}catch{}save.weather=World.weatherSetting(save.weather);if(typeof save.music!=='boolean')save.music=true;save.musicVol=Number.isFinite(save.musicVol)?Math.min(1,Math.max(0,save.musicVol)):1;save.sfxVol=Number.isFinite(save.sfxVol)?Math.min(1,Math.max(0,save.sfxVol)):1;if(!['auto','high','eco'].includes(save.quality))save.quality='auto';save.leftHanded=!!save.leftHanded;if(!Array.isArray(save.unlocked)||!cars[save.car]){save.unlocked=[0];save.car=0}function persist(){try{localStorage.setItem('pau-overdrive-v1',JSON.stringify(save))}catch{}}
function openMapDB(){return new Promise((resolve,reject)=>{if(!('indexedDB'in window)){reject(Error('IndexedDB indisponible'));return}let q=indexedDB.open('pau-overdrive-cache',3);q.onupgradeneeded=()=>{for(const store of ['maps','tiles','places','terrain'])if(!q.result.objectStoreNames.contains(store))q.result.createObjectStore(store)};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}
function mapCacheKey(v){const id=String(v?.territoryId||'custom').replace(/[^a-z0-9_-]/gi,'_'),box=Array.isArray(v?.bbox)?v.bbox:[];return 'v2:'+id+':'+box.map(n=>Number(n).toFixed(5)).join(',')}
async function cacheMap(v){let db=await openMapDB();try{v={...v,cachedAt:Date.now()};await new Promise((resolve,reject)=>{let tx=db.transaction('maps','readwrite'),store=tx.objectStore('maps');store.put(v,mapCacheKey(v));store.put(v,'current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});const snapshot=await new Promise((resolve,reject)=>{let tx=db.transaction('maps','readonly'),store=tx.objectStore('maps'),keys=store.getAllKeys(),values=store.getAll();tx.oncomplete=()=>resolve({keys:keys.result||[],values:values.result||[]});tx.onerror=()=>reject(tx.error)});const entries=snapshot.keys.map((key,i)=>({key,value:snapshot.values[i]})).filter(x=>x.key!=='current').sort((a,b)=>(b.value?.cachedAt||0)-(a.value?.cachedAt||0));if(entries.length>8){await new Promise((resolve,reject)=>{let tx=db.transaction('maps','readwrite'),store=tx.objectStore('maps');entries.slice(8).forEach(x=>store.delete(x.key));tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}}finally{db.close()}}
async function restoreMapCache(key){let db=await openMapDB();try{return await new Promise((resolve,reject)=>{let tx=db.transaction('maps','readonly'),store=tx.objectStore('maps'),q=store.get(key);q.onsuccess=()=>{if(q.result){resolve(q.result);return}let legacy=store.get('current');legacy.onsuccess=()=>resolve(legacy.result&&mapCacheKey(legacy.result)===key?legacy.result:null);legacy.onerror=()=>reject(legacy.error)};q.onerror=()=>reject(q.error)})}finally{db.close()}}
async function clearMapCache(){try{let db=await openMapDB();try{await new Promise((resolve,reject)=>{let tx=db.transaction(['maps','tiles','terrain'],'readwrite');tx.objectStore('maps').clear();tx.objectStore('tiles').clear();tx.objectStore('terrain').clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}finally{db.close()}}catch{}}
// Lieux récents/favoris persistés dans IndexedDB (repli localStorage).
async function loadPlaces(){try{let db=await openMapDB();try{return await new Promise((resolve,reject)=>{let tx=db.transaction('places','readonly'),store=tx.objectStore('places'),r=store.get('recent'),f=store.get('favorites');tx.oncomplete=()=>resolve({recent:Array.isArray(r.result)?r.result:[],favorites:Array.isArray(f.result)?f.result:[]});tx.onerror=()=>reject(tx.error)})}finally{db.close()}}catch{try{return{recent:JSON.parse(localStorage.getItem('overdrive-recent-places')||'[]'),favorites:JSON.parse(localStorage.getItem('overdrive-favorite-places')||'[]')}}catch{return{recent:[],favorites:[]}}}}
async function savePlaces(places){try{let db=await openMapDB();try{await new Promise((resolve,reject)=>{let tx=db.transaction('places','readwrite'),store=tx.objectStore('places');store.put(places.recent,'recent');store.put(places.favorites,'favorites');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}finally{db.close()}}catch{try{localStorage.setItem('overdrive-recent-places',JSON.stringify(places.recent));localStorage.setItem('overdrive-favorite-places',JSON.stringify(places.favorites))}catch{}}}
// Tuiles streamées persistées : expiration 14 jours, plafonds entrées/octets.
const TILE_CACHE_TTL=14*24*60*60*1000,TILE_CACHE_MAX_ENTRIES=120,TILE_CACHE_MAX_BYTES=40*1024*1024,TILE_CACHE_MAX_TILE_BYTES=3*1024*1024;
async function restoreStreamTile(geoBounds){try{let db=await openMapDB();try{const key=World.tileCacheKey(geoBounds);const entry=await new Promise((resolve,reject)=>{let tx=db.transaction('tiles','readonly'),q=tx.objectStore('tiles').get(key);q.onsuccess=()=>resolve(q.result||null);q.onerror=()=>reject(q.error)});if(entry&&Date.now()-(entry.cachedAt||0)<=TILE_CACHE_TTL&&Array.isArray(entry.elements))return entry;return null}finally{db.close()}}catch{return null}}
async function persistStreamTile(geoBounds,elements){try{const bytes=JSON.stringify(elements).length;if(bytes>TILE_CACHE_MAX_TILE_BYTES)return;let db=await openMapDB();try{const key=World.tileCacheKey(geoBounds);await new Promise((resolve,reject)=>{let tx=db.transaction('tiles','readwrite');tx.objectStore('tiles').put({key,geoBounds,elements,bytes,cachedAt:Date.now()},key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});const entries=await new Promise((resolve,reject)=>{let tx=db.transaction('tiles','readonly'),store=tx.objectStore('tiles'),keys=store.getAllKeys(),values=store.getAll();tx.oncomplete=()=>resolve((keys.result||[]).map((k,i)=>({key:k,cachedAt:values.result[i]?.cachedAt||0,bytes:values.result[i]?.bytes||0})));tx.onerror=()=>reject(tx.error)});const remove=World.pruneTileEntries(entries,{ttlMs:TILE_CACHE_TTL,maxEntries:TILE_CACHE_MAX_ENTRIES,maxBytes:TILE_CACHE_MAX_BYTES});if(remove.length)await new Promise((resolve,reject)=>{let tx=db.transaction('tiles','readwrite'),store=tx.objectStore('tiles');remove.forEach(k=>store.delete(k));tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}finally{db.close()}}catch{}}
async function clearPersistentCache(){await clearMapCache();resetTerrain();try{navigator.serviceWorker?.controller?.postMessage({type:'CLEAR_DATA_CACHE'})}catch{}notify('Cache des cartes et données vidé');}
let ended=false;let map,player,traffic=[],police=[],keys={},touchSteer=0,touchThrottle=0,pauRoadData=null,buildingsLoading=false,buildingsLoaded=false,mode='free',mission=null,running=false,heat=0,heatTimer=0,elapsed=0,weather='dry',clock=18.5,cam={x:0,y:0,zoom:1,rot:0},W=0,H=0,dpr=1,toastTime=0,loadedMap=null,worldCache=null,muted=false,startPoint=null,fallbackDinos=[];let pauseTab='carte',menuReturn='home',sessionStartKm=null,sessionTopKmh=0;let skidMarks=[],driveParticles=[],boostFx=0,lastSkidPoint=null,touchBoostLatch=false;
let pedestrians=[],streetLifeTimer=0,lastPedNotify=0,pedContactCooldown=0;let baseDpr=1,adaptiveScale=1,fpsValue=0,fpsFrames=0,fpsWindowStart=0,adaptiveTimer=0;
let realWeather={icon:'🌤️',label:'Météo réelle',temp:null,rain:false,updated:0};
let weatherState=null,realWeatherState=null,weatherMemo={at:0,setting:'',state:null},weatherFetchPoint=null,weatherFetchAt=0,weatherLocalDate=null,weatherUtcOffset=null;
const WEATHER_CACHE_KEY='pau-overdrive-weather-v1',WEATHER_TTL=30*60*1000;
function weatherLatLon(){
  if(map?.geoOrigin&&player)return World.worldToLatLon(map.geoOrigin,player.x,player.y);
  const c=territoryConfig?.center;
  return c?{lat:c.latitude,lon:c.longitude}:null;
}
function weatherMonthDay(){
  // Mois/jour locaux du lieu depuis la réponse Open-Meteo, sinon date locale.
  if(weatherLocalDate)return weatherLocalDate;
  const d=new Date();return{month:d.getMonth()+1,doy:World.dayOfYearFromISO(d.toISOString().slice(0,10))||80};
}
function applyWeatherState(state){
  weatherState=state;
  weather=!state?'dry':['rain','drizzle','thunder','hail'].includes(state.kind)?'rain'
    :state.kind==='snow'?'snow':state.kind==='fog'?'fog':'dry';
  if(state&&state.forcedNight&&clock>5&&clock<21)clock=23.2;
  return state;
}
function currentWeather(){
  const setting=World.weatherSetting(save.weather);
  // Lu par cellule de terrain, arbre et piéton : mémoïsé 300 ms.
  if(weatherMemo.state&&weatherMemo.setting===setting&&Date.now()-weatherMemo.at<300)
    return weatherMemo.state;
  const memo=state=>{weatherMemo={at:Date.now(),setting,state};return state};
  if(setting!=='real'){
    const ll=weatherLatLon(),md=weatherMonthDay();
    return memo(applyWeatherState(World.forcedWeatherState(setting,{
      latitude:ll?.lat,month:md.month,elevation:player?terrainElevationAt(player):null,
      temp:realWeather.temp,isDay:weatherState?weatherState.isDay:true})));
  }
  if(realWeatherState)return memo(applyWeatherState(realWeatherState));
  return memo(applyWeatherState(World.weatherStateFromCurrent(
    {weather_code:1,temperature_2m:16,cloud_cover:35,is_day:clock>=7&&clock<19},
    {latitude:weatherLatLon()?.lat,month:weatherMonthDay().month,source:'fallback'})));
}
function weatherCacheRead(key){
  try{const all=JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY)||'{}');
    const hit=all[key];return hit&&Date.now()-hit.at<WEATHER_TTL?hit:null}catch{return null}
}
function weatherCacheWrite(key,data){
  try{const all=JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY)||'{}');
    all[key]={at:Date.now(),data};
    const keys=Object.keys(all);if(keys.length>12)delete all[keys[0]];
    localStorage.setItem(WEATHER_CACHE_KEY,JSON.stringify(all))}catch{}
}
async function refreshRealWeather(force=false){
  const ll=weatherLatLon();if(!ll)return false;
  const key=ll.lat.toFixed(1)+','+ll.lon.toFixed(1);
  const moved=!weatherFetchPoint||Math.hypot((ll.lat-weatherFetchPoint.lat)*111,(ll.lon-weatherFetchPoint.lon)*85)>25;
  if(!force&&!moved&&Date.now()-weatherFetchAt<WEATHER_TTL&&weatherState)return true;
  const cached=weatherCacheRead(key);
  const useData=(data)=>{
    const c=data.current||{};
    if(data.timezone&&territoryConfig)territoryConfig.timezone=data.timezone;
    if(Number.isFinite(data.utc_offset_seconds))weatherUtcOffset=data.utc_offset_seconds/3600;
    const localTime=String(c.time||'').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if(localTime){
      weatherLocalDate={month:Number(localTime[2]),
        doy:World.dayOfYearFromISO(localTime[1]+'-'+localTime[2]+'-'+localTime[3])||80};
      territoryLocalHour=Number(localTime[4])+Number(localTime[5])/60;
      if(clockTerritoryId!==territoryConfig?.id){clockTerritoryId=territoryConfig?.id||'';clock=territoryLocalHour}
    }
    let visibility=null;
    const hourKey=String(c.time||'').slice(0,13);
    const hi=(data.hourly?.time||[]).findIndex(t=>String(t).startsWith(hourKey));
    if(hi>=0)visibility=data.hourly.visibility?.[hi]??null;
    const state=World.weatherStateFromCurrent(c,{
      latitude:ll.lat,month:weatherMonthDay().month,
      elevation:player?terrainElevationAt(player):null,visibility,
      sunrise:data.daily?.sunrise?.[0],sunset:data.daily?.sunset?.[0],source:'real'});
    realWeather={icon:state.icon,label:state.label,
      temp:state.temp==null?null:Math.round(state.temp),
      rain:state.wetness>.3,updated:Date.now()};
    weatherFetchPoint=ll;weatherFetchAt=Date.now();
    realWeatherState=state;
    if(World.weatherSetting(save.weather)==='real')applyWeatherState(state);
    return true;
  };
  if(cached&&!force)return useData(cached.data);
  try{
    const url='https://api.open-meteo.com/v1/forecast?latitude='+encodeURIComponent(ll.lat.toFixed(4))
      +'&longitude='+encodeURIComponent(ll.lon.toFixed(4))
      +'&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m'
      +'&hourly=visibility&daily=sunrise,sunset&timezone=auto&forecast_days=1';
    const response=await fetch(url,{cache:'no-store'});
    if(!response.ok)throw Error('HTTP '+response.status);
    const data=await response.json();
    weatherCacheWrite(key,data);
    return useData(data);
  }catch(e){
    if(cached)return useData(cached.data);
    if(territoryConfig&&!territoryConfig.timezone)
      territoryConfig.timezone=World.approxTimezoneForLon(territoryConfig.center?.longitude||0);
    // Repli propre : dernière météo connue, sinon saison/heure seules.
    if(!realWeatherState)currentWeather();
    realWeather={...realWeather,icon:'⚠️',label:'Météo indisponible'};
    return false;
  }
}
setInterval(()=>{refreshRealWeather()},600000);
function applyRenderResolution(){dpr=Math.max(.55,baseDpr*adaptiveScale);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
function applyQuality(){const target=save.quality==='high'?1:save.quality==='eco'?.62:null;if(target!=null&&Math.abs(adaptiveScale-target)>.001){adaptiveScale=target;applyRenderResolution()}}function resize(){baseDpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;applyRenderResolution()}addEventListener('resize',resize);resize();
let fxPipeline=null,fxDisabled=false;
function initCinematicPipeline(){
 const canvas=$('fx'),gl=canvas?.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power',depth:false,stencil:false,preserveDrawingBuffer:false});
 if(!gl){fxDisabled=true;if(canvas)canvas.style.display='none';return}
 const vertex='#version 300 es\nin vec2 aPos;out vec2 vUv;void main(){vUv=aPos*.5+.5;gl_Position=vec4(aPos,0.,1.);}';
 const fragment='#version 300 es\nprecision mediump float;in vec2 vUv;out vec4 outColor;uniform sampler2D uScene;uniform sampler2D uHistory;uniform vec2 uResolution;uniform vec2 uMotion;uniform float uTime;uniform float uHistoryMix;uniform float uStrength;float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec2 uv=vUv;vec2 px=1./uResolution;vec3 c=texture(uScene,uv).rgb;vec2 blur=uMotion; if(length(blur)>0.00005){vec3 b=c; b+=texture(uScene,uv+blur*.65).rgb; b+=texture(uScene,uv-blur*.65).rgb; b+=texture(uScene,uv+blur*1.3).rgb; b+=texture(uScene,uv-blur*1.3).rgb;c=b/5.;}vec3 bloom=vec3(0.);vec2 o=px*1.7;bloom+=max(texture(uScene,uv+vec2(o.x,0.)).rgb-vec3(.72),vec3(0.));bloom+=max(texture(uScene,uv-vec2(o.x,0.)).rgb-vec3(.72),vec3(0.));bloom+=max(texture(uScene,uv+vec2(0.,o.y)).rgb-vec3(.72),vec3(0.));bloom+=max(texture(uScene,uv-vec2(0.,o.y)).rgb-vec3(.72),vec3(0.));c+=bloom*.10*uStrength;vec3 mapped=aces(c);c=mix(c,mapped,.42);float haze=smoothstep(.58,1.,uv.y)*.055*uStrength;c=mix(c,vec3(.55,.67,.70),haze);float vignette=1.-smoothstep(.24,.92,distance(uv,vec2(.5)));c*=mix(.91,1.,vignette);vec3 history=texture(uHistory,uv).rgb;c=mix(c,history,uHistoryMix);float grain=(fract(sin(dot(uv*uResolution+uTime,vec2(12.9898,78.233)))*43758.5453)-.5)*.006;c+=grain;c=mix(vec3(lum(c)),c,1.055);outColor=vec4(clamp(c,0.,1.),1.); }';
 const compile=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||'Shader compilation failed');return sh};
 try{
  const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Program link failed');
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'aPos');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const makeTexture=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
  const scene=makeTexture(),history=makeTexture();
  fxPipeline={gl,canvas,program,scene,history,uniforms:Object.fromEntries(['uScene','uHistory','uResolution','uMotion','uTime','uHistoryMix','uStrength'].map(n=>[n,gl.getUniformLocation(program,n)])),ready:false};
 }catch(err){fxDisabled=true;canvas.style.display='none';console.warn('OVERDRIVE post-processing disabled:',err)}
}
function postProcess(t){
 if(fxDisabled)return;if(!fxPipeline)initCinematicPipeline();if(!fxPipeline)return;
 const p=fxPipeline,{gl,canvas,uniforms:u}=p,w=cv.width,h=cv.height;if(!w||!h)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 gl.viewport(0,0,w,h);gl.useProgram(p.program);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,p.scene);const resized=p.width!==w||p.height!==h;if(resized){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);p.width=w;p.height=h;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,p.history);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);p.ready=false;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,p.scene)}gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,cv);if(!p.ready){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,p.history);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,cv);p.ready=true}
 gl.uniform1i(u.uScene,0);gl.uniform1i(u.uHistory,1);gl.uniform2f(u.uResolution,w,h);
 const speed=player?Math.min(1,Math.abs(player.v)/(cars[save.car]?.max||60)):0;
 gl.uniform2f(u.uMotion,0,Math.min(.0016,speed*.00115)*adaptiveScale);
 gl.uniform1f(u.uTime,t*.001);gl.uniform1f(u.uHistoryMix,document.hidden?0:.025);gl.uniform1f(u.uStrength,clamp(adaptiveScale*(fpsValue>0&&fpsValue<48?.55:1),.35,1));
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,p.history);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,p.scene);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,p.history);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,cv);
}

function graph(name,source){return{name,source,nodes:[],edges:[],buildings:[],parks:[],water:[],vegetation:[],powerLines:[],powerPoles:[],pois:[],crossings:[],landuse:[],pedPaths:[],poiKeys:new Set(),crossingKeys:new Set(),bounds:{minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity},grid:new Map(),edgeGrid:new Map(),nodeMap:new Map(),buildingKeys:new Set(),polyKeys:new Set(),edgeKeys:new Set(),streaming:false,geoOrigin:null}}
// Un nœud = une position ET un niveau : le pont et la route du dessous
// ne fusionnent jamais, même si un endpoint OSM coïncide en plan. Les
// raccords de rampe entre niveaux sont des liens explicites posés par
// connectLevelNodes() quand les routes se prolongent réellement.
function nodeKey(x,y,level){return Math.round(x*2)+','+Math.round(y*2)+','+(level||0)}
function node(m,x,y,level=0){let k=nodeKey(x,y,level);if(m.nodeMap.has(k))return m.nodeMap.get(k);let id=m.nodes.length;m.nodes.push({x,y,level:level||0,links:[]});m.nodeMap.set(k,id);return id}
function edge(m,a,b,width=10,name='',structure=null){if(a===b)return;const level=structure?.level||0;const key=(a<b?a+':'+b:b+':'+a)+':'+level+(structure?.bridge?'b':structure?.tunnel?'t':'');if(m.edgeKeys.has(key))return;let A=m.nodes[a],B=m.nodes[b],l=dist(A,B);if(l<1)return;m.edgeKeys.add(key);let e={a,b,A,B,l,width,name,...(structure||{})};if(e.oneway==null)e.oneway=0;if(e.level==null)e.level=level;m.edges.push(e);if(e.oneway>=0)A.links.push({to:b,e});if(e.oneway<=0)B.links.push({to:a,e});}
// Raccords entre nœuds de même position et niveaux différents, plus
// hauteurs de jonction des segments (hA/hB). Recalculé à chaque
// indexation : streaming et éviction restent cohérents. Un raccord
// n'existe que si les routes se prolongent (continuation ou même
// nom/référence) : aucun virage fantôme à un croisement dénivelé.
function connectLevelNodes(m){
  // Positions portant un nœud dénivelé : seuls ces endroits peuvent
  // avoir un raccord (le reste du réseau est au sol, sans doublon).
  const elevated=new Map();
  m.nodes.forEach((n,i)=>{
    n.junctionLevel=n.level||0;
    if(!n.level)return;
    const k=Math.round(n.x*2)+','+Math.round(n.y*2);
    if(!elevated.has(k))elevated.set(k,[]);
    elevated.get(k).push(i);
  });
  if(!elevated.size){for(const e of m.edges){e.hA=m.nodes[e.a].level||0;e.hB=m.nodes[e.b].level||0}return}
  const byPosition=new Map();
  m.nodes.forEach((n,i)=>{
    const k=Math.round(n.x*2)+','+Math.round(n.y*2);
    if(!elevated.has(k))return;
    if(!byPosition.has(k))byPosition.set(k,[]);
    byPosition.get(k).push(i);
  });
  const candidates=new Set();
  for(const group of byPosition.values())if(group.length>1)for(const id of group)candidates.add(id);
  const incident=new Map();
  for(const e of m.edges){
    if(candidates.has(e.a)){if(!incident.has(e.a))incident.set(e.a,[]);incident.get(e.a).push(e)}
    if(candidates.has(e.b)){if(!incident.has(e.b))incident.set(e.b,[]);incident.get(e.b).push(e)}
  }
  const dirsCache=new Map();
  const dirsOf=id=>{
    if(!dirsCache.has(id))dirsCache.set(id,(incident.get(id)||[]).map(e=>{
      const other=e.a===id?e.B:e.A,dx=other.x-m.nodes[id].x,dy=other.y-m.nodes[id].y,l=Math.hypot(dx,dy)||1;
      return{x:dx/l,y:dy/l,e};
    }));
    return dirsCache.get(id);
  };
  // Union-find des nœuds raccordés : la jonction partage une hauteur.
  const parent=new Map([...candidates].map(i=>[i,i]));
  const find=i=>parent.get(i)===i?i:(parent.set(i,find(parent.get(i))),parent.get(i));
  const union=(a,b)=>{parent.set(find(a),find(b))};
  for(const group of byPosition.values()){
    if(group.length<2)continue;
    for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
      const a=group[i],b=group[j];
      if(m.nodes[a].level===m.nodes[b].level)continue;
      const dirsA=dirsOf(a),dirsB=dirsOf(b);
      const sameRoad=dirsA.some(d=>dirsB.some(o=>(d.e.name&&d.e.name===o.e.name)||(d.e.ref&&d.e.ref===o.e.ref)));
      if(!World.levelConnectorAllowed(dirsA,dirsB,sameRoad))continue;
      const structureEdge=[...(incident.get(a)||[]),...(incident.get(b)||[])].find(e=>World.isStructureEdge(e))||(incident.get(a)||[])[0]||(incident.get(b)||[])[0];
      m.nodes[a].links.push({to:b,e:structureEdge,connector:true});
      m.nodes[b].links.push({to:a,e:structureEdge,connector:true});
      union(a,b);
    }
  }
  // Hauteur de jonction : niveau le plus haut des segments incidents
  // du groupe raccordé (pont 1 au raccord d'approche, portail 0,
  // intérieur de tunnel -1). Hors groupe, le nœud garde son niveau.
  const junction=new Map();
  for(const id of candidates){
    const root=find(id);
    if(!junction.has(root))junction.set(root,[]);
    junction.get(root).push(...(incident.get(id)||[]).map(e=>World.edgeLevel(e)));
  }
  for(const id of candidates)m.nodes[id].junctionLevel=World.junctionLevel(junction.get(find(id)));
  for(const e of m.edges){e.hA=m.nodes[e.a].junctionLevel;e.hB=m.nodes[e.b].junctionLevel}
}
function bbox(poly){return {minX:Math.min(...poly.map(p=>p.x)),maxX:Math.max(...poly.map(p=>p.x)),minY:Math.min(...poly.map(p=>p.y)),maxY:Math.max(...poly.map(p=>p.y))}}
function forestTreePoints(v){if(v.trees)return v.trees;const wooded=/^(forest|wood|orchard)$/.test(v.type||'');if(!wooded||!v.poly||v.poly.length<3)return v.trees=[];const step=v.type==='orchard'?10.5:13.5,trees=[];let index=0;for(let x=v.minX+step*.5;x<v.maxX&&trees.length<900;x+=step){for(let y=v.minY+step*.5;y<v.maxY&&trees.length<900;y+=step){const h=Math.abs(Math.sin(x*12.9898+y*78.233)*43758.5453)%1,xx=x+(h-.5)*step*.48,yy=y+(Math.abs(Math.sin(y*39.346+x*11.135)*96321.912)%1-.5)*step*.48;if(h>.14&&inPoly({x:xx,y:yy},v.poly)){trees.push({x:xx,y:yy,type:v.type==='orchard'?'broadleaved':(index++%5===0?'needleleaved':'broadleaved')})}}}v.trees=trees;return trees}
function parkTreePoints(poly){if(poly._trees)return poly._trees;const b=bbox(poly),step=14.5,trees=[];for(let x=b.minX+step*.5;x<b.maxX&&trees.length<520;x+=step){for(let y=b.minY+step*.5;y<b.maxY&&trees.length<520;y+=step){const h=Math.abs(Math.sin(x*17.17+y*41.73)*96321.7)%1,pt={x:x+(h-.5)*3,y:y+(Math.abs(Math.sin(y*13.7+x*29.1)*731.9)%1-.5)*3};if(inPoly(pt,poly))trees.push({...pt,type:h>.88?'needleleaved':'broadleaved',seed:h})}}poly._trees=trees;return trees}
function dinosaurSpecies(seed){const types=['trex','triceratops','utahraptor','carnotaurus','spinosaurus','ankylosaurus','parasaurolophus','stego','brachio'];return types[Math.min(types.length-1,Math.floor((seed||0)*types.length))]}
const dinosaurNames={trex:'T-Rex',triceratops:'Tricératops',utahraptor:'Utahraptor',carnotaurus:'Carnotaurus',spinosaurus:'Spinosaurus',ankylosaurus:'Ankylosaure',parasaurolophus:'Parasaurolophus',stego:'Stégosaure',brachio:'Brachiosaure'};
function spreadDinoCandidates(candidates,target,minGap=22){const selected=[];if(!candidates.length)return selected;const center=candidates.reduce((a,p)=>({x:a.x+p.x/candidates.length,y:a.y+p.y/candidates.length}),{x:0,y:0});let pool=candidates.slice();while(pool.length&&selected.length<target){let best=-1,bestScore=-Infinity;for(let i=0;i<pool.length;i++){const p=pool[i];let score=selected.length?Math.min(...selected.map(q=>(p.x-q.x)**2+(p.y-q.y)**2)):(p.x-center.x)**2+(p.y-center.y)**2;if(score>bestScore){bestScore=score;best=i}}if(best<0)break;if(selected.length&&bestScore<minGap*minGap)break;selected.push(pool.splice(best,1)[0])}return selected}
function meadowDinoPoints(v){if(v.dinos)return v.dinos;if(!/^(grass|meadow|grassland)$/.test(v.type||'')||!v.poly||v.poly.length<3)return v.dinos=[];const span=Math.max(v.maxX-v.minX,v.maxY-v.minY),target=span>190?5:span>125?4:span>65?3:1,step=17,candidates=[];for(let x=v.minX+step*.5;x<v.maxX;x+=step)for(let y=v.minY+step*.5;y<v.maxY;y+=step){const seed=Math.abs(Math.sin(x*17.17+y*41.73)*96321.7)%1;if(inPoly({x,y},v.poly)&&seed>.18)candidates.push({x,y,type:dinosaurSpecies(seed),seed})}const points=spreadDinoCandidates(candidates,target,24);if(!points.length){const c={x:(v.minX+v.maxX)/2,y:(v.minY+v.maxY)/2};if(inPoly(c,v.poly))points.push({...c,type:'trex',seed:.5});else{for(let i=0;i<v.poly.length&&!points.length;i++){const a=v.poly[i],b=v.poly[(i+1)%v.poly.length],p={x:(a.x+b.x+c.x)/3,y:(a.y+b.y+c.y)/3};if(inPoly(p,v.poly))points.push({...p,type:'trex',seed:.5})}}}v.dinos=points;return points}
function meadowDinoPose(dino,poly){const t=elapsed*.28+(dino.seed||0)*TAU,r=dino.walkRadius||4.5,phase=t*.72+(dino.seed||0)*3;let x=dino.x+Math.sin(t)*r,y=dino.y+Math.sin(phase)*r*.42;if(!inPoly({x,y},poly)){x=dino.x+Math.sin(t)*r*.22;y=dino.y+Math.sin(phase)*r*.18}return{x,y,walk:t*5,dir:Math.cos(t)>=0?1:-1}}
function parkDinoPoints(poly){if(poly._dinos)return poly._dinos;const b=bbox(poly),span=Math.max(b.maxX-b.minX,b.maxY-b.minY),target=span>190?5:span>125?4:span>65?3:1,candidates=[];for(let x=b.minX+8;x<b.maxX;x+=17)for(let y=b.minY+8;y<b.maxY;y+=17){const seed=Math.abs(Math.sin(x*17.17+y*41.73)*96321.7)%1,p={x,y};if(seed>.16&&inPoly(p,poly))candidates.push({...p,type:dinosaurSpecies(seed),seed})}const points=spreadDinoCandidates(candidates,target,24);if(!points.length){const c={x:(b.minX+b.maxX)/2,y:(b.minY+b.maxY)/2};if(inPoly(c,poly))points.push({...c,type:'trex',seed:.5})}poly._dinos=points;return points}
function checkDinosaurRewards(){
 if(!map||!player||Math.abs(player.level||0)>.5)return;
 const check=(dino,pose)=>{
  const separation=dist(player,pose);
  if(separation>16){dino.touchingPlayer=false;return}
  if(separation<12.5&&!dino.touchingPlayer&&!player.roll){
   dino.touchingPlayer=true;
   // Rencontre amicale : la cascade reste spectaculaire, mais ne cause aucun dégât.
   reward(25,'Prime de rencontre : +25 €');
   dinosaurGrowl();
   if(Math.abs(player.v)>=17&&player.rollCooldown<=0){
    const impactSpeed=Math.abs(player.v),side=Math.sign(Math.sin(player.a)*.7+Math.cos(player.a)*.3)||1;
    player.roll={elapsed:0,duration:1.18,spin:side*TAU*(impactSpeed>=31?1.5:1),lift:9};
    player.rollCooldown=2.1;player.v=Math.max(8,impactSpeed*.58);player.vx=Math.cos(player.a)*player.v;player.vy=Math.sin(player.a)*player.v;player.slip=0;player.drifting=false;
    sfx(72,.24);setTimeout(()=>sfx(118,.18),90);
   }
   notify((player.roll?'Cascade ! ':'')+(dinosaurNames[dino.type]||'Dinosaure')+' percuté ! +25 €');
  }
 };
 for(const v of map.vegetation||[]){if(v.kind!=='area'||!v.poly||!/^(grass|meadow|grassland)$/.test(v.type||''))continue;for(const dino of meadowDinoPoints(v))check(dino,meadowDinoPose(dino,v.poly))}
 for(const p of map.parks||[])for(const dino of parkDinoPoints(p))check(dino,meadowDinoPose(dino,p));
 for(const dino of fallbackDinos){const t=elapsed*.24+dino.seed*TAU;check(dino,{x:dino.x+Math.sin(t)*3.2,y:dino.y+Math.cos(t*1.3)*1.8})}
}
function dinosaurSprite(q,type='trex',seed=0,walk=0,dir=1){
 const k=clamp(z*1.55,3.2,13),palette={
  trex:['#668f4d','#a9c77a','#426d3d','#294b31'],
  triceratops:['#8b9b61','#c4c58a','#63734a','#3e5035'],
  utahraptor:['#b17b4e','#dfb77b','#815538','#4d382b'],
  carnotaurus:['#b85f4e','#e39a70','#8d443d','#512f32'],
  spinosaurus:['#4f8d91','#91c1ad','#34676f','#244b54'],
  ankylosaurus:['#8a9360','#c1bd83','#687344','#424d31'],
  parasaurolophus:['#7c9b8b','#b8d2b0','#52796e','#34554d'],
  stego:['#72945a','#b9c982','#526f42','#354e32'],
  brachio:['#a28a58','#d4bd83','#786641','#4d4432']
 }[type]||['#668f4d','#a9c77a','#426d3d','#294b31'];
 const [body,light,mid,dark]=palette;
 const facet=(pts,fill,stroke=dark)=>{ctx.beginPath();ctx.moveTo(q.x+pts[0][0]*k*dir,q.y+pts[0][1]*k);for(let i=1;i<pts.length;i++)ctx.lineTo(q.x+pts[i][0]*k*dir,q.y+pts[i][1]*k);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(.65,k*.075);ctx.lineJoin='miter';ctx.stroke()};
 const gait=Math.sin(walk)*.5,other=Math.sin(walk+Math.PI)*.5;
 const shadow=(rx=9)=>{ctx.fillStyle='#10251e88';ctx.beginPath();ctx.ellipse(q.x+1.5*k,q.y+3*k,rx*k,2*k,0,0,TAU);ctx.fill()};
 const eye=(x,y)=>{ctx.fillStyle='#fff2d0';ctx.beginPath();ctx.arc(q.x+x*k*dir,q.y+y*k,k*.25,0,TAU);ctx.fill();ctx.fillStyle='#18251d';ctx.beginPath();ctx.arc(q.x+(x+.06)*k*dir,q.y+y*k,k*.12,0,TAU);ctx.fill()};
 shadow(type==='brachio'?10:type==='ankylosaurus'?10:9);
 if(type==='triceratops'){
  facet([[-5,-1],[-10,-2],[-15,-1],[-11,1],[-7,1]],dark);
  facet([[-6,-1],[-2,-3],[4,-3],[8,-1],[6,2],[-3,2]],body);
  facet([[-3,-3],[1,-4],[5,-2],[1,0]],light);
  facet([[3,-3],[6,-5],[9,-4],[11,-1],[7,1],[4,0]],mid);
  facet([[6,-5],[8,-8],[9,-5],[8,-4]],light);facet([[7,-4],[11,-7],[10,-4]],light);facet([[5,-4],[3,-7],[6,-5]],light);
  facet([[-4,1],[-3,1],[-3,2.8+gait],[-5,2.8+gait]],mid);facet([[3,1],[4,1],[5,2.8+other],[3,2.8+other]],dark);eye(8,-3.1);
 }else if(type==='trex'){
  facet([[-5,-1],[-10,-2],[-17,-5],[-12,-1],[-7,1]],dark);facet([[-6,-2],[-3,-4],[3,-4],[7,-2],[5,1],[-4,2]],body);
  facet([[-3,-4],[1,-5],[5,-3],[1,-1]],light);facet([[2,-4],[4,-7],[8,-8],[10,-6],[14,-5],[15,-3],[11,-1],[6,-1]],mid);
  facet([[4,-6],[8,-9],[11,-7],[8,-6]],light);facet([[-4,1],[-2,1],[-2,2.8+gait],[-5,2.8+gait]],dark);facet([[3,1],[5,1],[7,2.8+other],[4,2.8+other]],mid);
  facet([[1,-1],[3,0],[4,-.5]],light);eye(10,-5.8);
 }else if(type==='utahraptor'){
  facet([[-5,-1],[-12,-2],[-20,-5],[-16,-2],[-9,1]],dark);facet([[-7,-2],[-3,-4],[3,-4],[7,-2],[5,1],[-4,2]],body);
  facet([[-3,-4],[2,-5],[6,-3],[1,-1]],light);facet([[3,-4],[5,-7],[9,-8],[12,-6],[14,-4],[10,-2],[6,-1]],mid);
  for(let i=0;i<5;i++)facet([[-4+i*2,-4],[-6+i*2,-7-(i%2)],[-2+i*2,-5]],i%2?light:mid);
  facet([[-3,1],[-1,1],[0,2.5+gait],[-3,2.5+gait]],dark);facet([[3,1],[5,1],[6,2.5+other],[3,2.5+other]],mid);
  facet([[-1,2.1+gait],[-.2,2.1+gait],[1,1.3+gait],[.2,2.7+gait]],light);facet([[5,2.1+other],[5.8,2.1+other],[7,1.3+other],[6.2,2.7+other]],light);eye(11,-5);
 }else if(type==='carnotaurus'){
  facet([[-5,-1],[-11,-2],[-18,-3],[-13,0],[-7,1]],dark);facet([[-7,-2],[-3,-5],[4,-4],[7,-2],[5,1],[-4,2]],body);
  facet([[-2,-4],[2,-5],[6,-3],[2,-1]],light);facet([[3,-5],[6,-7],[10,-7],[13,-5],[14,-3],[10,-1],[6,-1]],mid);
  facet([[7,-6],[6,-10],[8,-8],[9,-6]],light);facet([[11,-6],[13,-10],[14,-8],[13,-5]],light);
  facet([[1,-1],[2,0],[2.5,1],[1,0]],dark);facet([[4,-1],[5,0],[5.5,1],[4,0]],dark);
  facet([[-4,1],[-2,1],[-2,2.8+gait],[-5,2.8+gait]],dark);facet([[3,1],[5,1],[6,2.8+other],[3,2.8+other]],mid);eye(11,-4.5);
 }else if(type==='spinosaurus'){
  facet([[-6,-1],[-12,-2],[-19,-4],[-14,0],[-7,1]],dark);facet([[-7,-2],[-3,-4],[4,-4],[7,-2],[5,1],[-4,2]],body);
  facet([[-3,-4],[2,-5],[6,-3],[1,-1]],light);
  facet([[-2,-4],[-1,-10],[2,-13],[4,-9],[7,-12],[9,-5],[7,-3],[2,-3]],mid);
  facet([[4,-4],[7,-6],[12,-6],[16,-4],[18,-2],[13,-1],[7,-1]],body);facet([[10,-5],[15,-5],[18,-3],[12,-3]],light);
  facet([[-4,1],[-2,1],[-2,2.8+gait],[-5,2.8+gait]],dark);facet([[3,1],[5,1],[6,2.8+other],[3,2.8+other]],mid);eye(14,-4);
 }else if(type==='ankylosaurus'){
  facet([[-7,0],[-13,-1],[-17,0],[-13,2],[-7,2]],dark);facet([[-8,-2],[-5,-4],[5,-4],[9,-2],[8,1],[-6,2]],body);
  facet([[-5,-4],[-1,-6],[4,-4],[1,-2]],light);
  for(let i=0;i<5;i++){const x=-5+i*2.7;facet([[x,-3],[x+.8,-5],[x+2,-3.5],[x+1,0]],i%2?light:mid)}
  facet([[8,-2],[11,-3],[14,-2],[16,0],[14,2],[11,1]],mid);facet([[14,-1],[17,-3],[19,-1],[17,2]],dark);
  facet([[-5,1],[-2,1],[-2,2.7+gait],[-5,2.7+gait]],dark);facet([[4,1],[6,1],[7,2.7+other],[4,2.7+other]],mid);eye(8,-2);
 }else if(type==='parasaurolophus'){
  facet([[-6,-1],[-12,-2],[-19,-3],[-14,0],[-7,1]],dark);facet([[-6,-2],[-2,-4],[4,-4],[7,-2],[5,1],[-4,2]],body);
  facet([[-2,-4],[2,-5],[5,-3],[1,-1]],light);facet([[3,-4],[6,-7],[9,-8],[12,-6],[13,-4],[10,-2],[6,-1]],mid);
  facet([[8,-7],[10,-11],[14,-13],[16,-12],[14,-10],[11,-8]],light);
  facet([[-3,1],[-1,1],[-1,2.8+gait],[-4,2.8+gait]],dark);facet([[4,1],[6,1],[7,2.8+other],[4,2.8+other]],mid);eye(11,-5);
 }else if(type==='stego'){
  facet([[-7,-1],[-13,-2],[-19,-2],[-14,0],[-8,1]],dark);facet([[-7,-2],[-4,-4],[5,-4],[8,-2],[6,1],[-5,2]],body);
  for(let i=0;i<6;i++){const x=-5+i*2.2,h=i%2?7:9;facet([[x,-3],[x+.9,-h],[x+2.2,-3]],i%2?light:mid)}
  facet([[7,-3],[10,-5],[12,-3],[10,-1]],light);facet([[-5,1],[-3,1],[-3,2.8+gait],[-6,2.8+gait]],dark);facet([[4,1],[6,1],[7,2.8+other],[4,2.8+other]],mid);eye(9,-3);
 }else if(type==='brachio'){
  facet([[-7,-1],[-13,-2],[-18,-2],[-13,0],[-7,1]],dark);facet([[-7,-2],[-4,-4],[4,-4],[8,-2],[6,1],[-5,2]],body);
  facet([[3,-4],[5,-8],[7,-13],[9,-17],[11,-18],[12,-15],[10,-11],[9,-6],[7,-2]],mid);
  facet([[9,-17],[12,-20],[16,-19],[17,-17],[14,-15],[11,-15]],light);
  facet([[-5,1],[-3,1],[-3,3+gait],[-6,3+gait]],dark);facet([[4,1],[6,1],[7,3+other],[4,3+other]],mid);eye(14,-17);
 }
}
function drawTreeSprite(q,type='broadleaved',targetCtx=ctx,zoom=z){
 const context=targetCtx;
 const k=2*clamp(zoom,.45,2.2),conifer=/needle|conifer|evergreen/i.test(type);
 context.fillStyle='#10251e88';context.beginPath();context.ellipse(q.x+1.1*k,q.y+3.4*k,5.3*k,2.5*k,0,0,TAU);context.fill();
 context.strokeStyle='#654b32';context.lineWidth=Math.max(.7,1.3*k);context.beginPath();context.moveTo(q.x,q.y+2*k);context.lineTo(q.x,q.y-2.2*k);context.stroke();
 const facet=(cx,cy,rx,ry,fill,seed)=>{context.fillStyle=fill;context.beginPath();for(let i=0;i<9;i++){const a=-Math.PI/2+i*TAU/8,variation=1+Math.sin(i*7.13+seed)*.13,x=cx+Math.cos(a)*rx*variation,y=cy+Math.sin(a)*ry*variation;if(i===0)context.moveTo(x,y);else context.lineTo(x,y)}context.closePath();context.fill()};
 const ws=typeof currentWeather==='function'?currentWeather():null;
 const season=ws?.season||{key:'ete',tree:'#3e7a45',bare:0};
 const snowCap=(ws?.snowCover||0)>.35;
 if(conifer){
  for(let j=0;j<3;j++){const yy=q.y-2.2*k+j*2.35*k,ww=(5-j*.7)*k;context.fillStyle=snowCap?['#35594a','#47755c','#5d8a6e'][j]:['#214c35','#2d6540','#3d7848'][j];context.beginPath();context.moveTo(q.x,yy-5.5*k);context.lineTo(q.x-ww,yy+2.3*k);context.lineTo(q.x+ww,yy+2.3*k);context.closePath();context.fill();context.strokeStyle='#173e2c';context.lineWidth=.55*k;context.stroke()}
  context.fillStyle='#8aaa62';context.beginPath();context.moveTo(q.x-1.1*k,q.y-4.1*k);context.lineTo(q.x+.3*k,q.y-5.4*k);context.lineTo(q.x+1.2*k,q.y-3.8*k);context.closePath();context.fill();
 }else if(season.bare>.65){
  // Hiver : branches nues encrées, quelques feuilles restantes.
  context.strokeStyle='#4a3828';context.lineWidth=Math.max(.8,1.15*k);context.lineCap='round';
  context.beginPath();
  for(const [dx,dy] of [[-4.6,-6.4],[-2.4,-7.6],[0,-8.2],[2.6,-7.4],[4.8,-6.2],[-3.4,-4.8],[3.6,-4.6]]){
    context.moveTo(q.x,q.y-2.2*k);context.lineTo(q.x+dx*k,q.y+dy*k);
  }
  context.stroke();
  facet(q.x-2.6*k,q.y-5.6*k,1.5*k,1.2*k,snowCap?'#eef3f2':'#8a6a45',q.x*.13);
  facet(q.x+2.8*k,q.y-6*k,1.3*k,1.1*k,snowCap?'#eef3f2':'#7a5c3d',q.y*.19);
 }else{
  const base=season.key==='automne'?'#8a5a2e':season.key==='printemps'?'#2f6b3e':'#214b34';
  const mid=season.key==='automne'?'#c07a35':season.key==='printemps'?'#4d9455':'#356b40';
  const light=season.key==='automne'?'#e0a34e':season.key==='printemps'?'#79b96a':'#4f854b';
  facet(q.x,q.y-2.7*k,5.4*k,5*k,snowCap?'#5d7a68':base,q.x*.17+q.y*.11);
  facet(q.x-1.7*k,q.y-4.2*k,3.8*k,3.5*k,snowCap?'#8aa695':mid,q.x*.13);
  facet(q.x+2*k,q.y-3.3*k,3.5*k,3.2*k,snowCap?'#cfe0da':light,q.y*.19);
  facet(q.x-1.5*k,q.y-5.2*k,1.8*k,1.6*k,snowCap?'#ffffff':season.key==='printemps'?'#f2c6d8':'#86a95e',q.x*.23);
 }
}
const treeSpriteCache=new Map();
function treeSprite(q,type='broadleaved'){
 const ws=currentWeather();const key=(/needle|conifer|evergreen/i.test(type)?'conifer':'broadleaved')+':'+(ws.season?.key||'ete')+':'+(ws.snowCover>.35?'snow':'');
 let sprite=treeSpriteCache.get(key);
 if(!sprite){
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=104;
  const spriteCtx=canvas.getContext('2d');spriteCtx.scale(2,2);
  drawTreeSprite({x:24,y:25},key,spriteCtx,1);
  sprite=canvas;treeSpriteCache.set(key,sprite);
 }
 const scale=clamp(z,.45,2.2);
 ctx.drawImage(sprite,q.x-24*scale,q.y-25*scale,48*scale,52*scale);
}
function building(m,poly,h=8,tile=null,tags=null){
  if(poly.length<3)return;
  const key=poly.map(p=>Math.round(p.x)+','+Math.round(p.y)).join(';');
  if(m.buildingKeys.has(key))return;
  // Même bâtiment vu par deux sources (IGN + OSM, empreintes légèrement
  // différentes) : centroïdes quasi confondus = doublon, on garde le premier.
  let cx=0,cy=0;for(const p of poly){cx+=p.x;cy+=p.y}cx/=poly.length;cy/=poly.length;
  const cell=m.grid?.get(Math.floor(cx/64)+','+Math.floor(cy/64))||[];
  if(cell.some(b=>Math.hypot((b.minX+b.maxX)/2-cx,(b.minY+b.maxY)/2-cy)<4))return;
  m.buildingKeys.add(key);
  const height=clamp(h||7,3,64);
  const bb=bbox(poly);
  let signedArea=0;for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length];signedArea+=p.x*q.y-q.x*p.y}
  const bw=Math.max(1,bb.maxX-bb.minX),bd=Math.max(1,bb.maxY-bb.minY);
  const style=World.buildingStyle(tags||{},key,{countryCode:territoryConfig?.countryCode,latitude:territoryConfig?.center?.latitude,longitude:territoryConfig?.center?.longitude,area:Math.abs(signedArea/2),aspect:Math.max(bw,bd)/Math.min(bw,bd),height,source:tags?.['source:building']==='IGN BD TOPO'?'IGN':'OSM'});
  const levels=style.levels||clamp(Math.round(height/3),1,20);
  const plan=World.roofPlan(poly,style.roofShape);
  // Hauteur de toit proportionnée à la largeur (~32° de pente, cartoon
  // lisible) plutôt qu'un forfait : la pente doit se voir.
  // Toit BD TOPO mesuré (égout→faîtage) : hauteur respectée telle quelle,
  // bornée seulement contre l'aberration. Faîtage inconnu côté IGN : le
  // toit généré tient DANS la hauteur d'égout (concept Isard), les murs
  // descendent d'autant au lieu d'empiler un toit inventé sur la mesure.
  const ignSource=tags?.['source:building']==='IGN BD TOPO';
  const roofMeasured=!!style.roofMeasured&&style.roofHeight>=.5;
  const generatedRoofH=clamp(style.roofLevels?style.roofLevels*2.6:Math.max(1.7,(plan.across||3)*.62),1.4,6.5);
  const roofH=plan.kind==='flat'?0:roofMeasured?clamp(style.roofHeight,.5,12):generatedRoofH;
  const wallH=ignSource&&!roofMeasured&&plan.kind!=='flat'?Math.max(2.4,height-Math.min(roofH,height/2)):height;
  const footprintArea=Math.abs(signedArea/2);let b={poly,h:height,wallH,roofMeasured,levels,roofH,tile,area:footprintArea,floorArea:footprintArea*levels,...bb,style,color:style.facadeColor,roof:style.roofColor,plan,source:tags?.['source:building']||'OpenStreetMap',ignId:tags?.['ign:cleabs']||null};
  m.buildings.push(b);
}
function index(m){m.bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};m.grid=new Map();m.edgeGrid=new Map();m.nodeMap=new Map();m.edgeKeys=new Set(m.edges.map(e=>(e.a<e.b?e.a+':'+e.b:e.b+':'+e.a)+':'+(e.level||0)+(e.bridge?'b':e.tunnel?'t':'')));m.nodes.forEach((n,i)=>{const k=nodeKey(n.x,n.y,n.level||0);if(!m.nodeMap.has(k))m.nodeMap.set(k,i)});for(const n of m.nodes){n.links=[];n.pedEdges=[]}for(const e of m.edges){if(e.oneway>=0)m.nodes[e.a].links.push({to:e.b,e});if(e.oneway<=0)m.nodes[e.b].links.push({to:e.a,e});m.nodes[e.a].pedEdges.push(e);m.nodes[e.b].pedEdges.push(e)}connectLevelNodes(m);m._densityCache=new Map();m._densityVersion=(m._densityVersion||0)+1;let B=m.bounds;for(let n of m.nodes){B.minX=Math.min(B.minX,n.x);B.maxX=Math.max(B.maxX,n.x);B.minY=Math.min(B.minY,n.y);B.maxY=Math.max(B.maxY,n.y)}const add=(grid,obj,b)=>{for(let x=Math.floor(b.minX/64);x<=Math.floor(b.maxX/64);x++)for(let y=Math.floor(b.minY/64);y<=Math.floor(b.maxY/64);y++){let k=x+','+y;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(obj)}};for(let b of m.buildings)add(m.grid,b,b);for(let e of m.edges)add(m.edgeGrid,e,{minX:Math.min(e.A.x,e.B.x)-15,maxX:Math.max(e.A.x,e.B.x)+15,minY:Math.min(e.A.y,e.B.y)-15,maxY:Math.max(e.A.y,e.B.y)+15});if(!m.edges.length)throw Error('Aucune route exploitable.');return m}
function rect(x,y,w,h){return[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}]}
function demo(){seed=12;let m=graph('Pau • quartier fictif','demo'),n=13,s=91,grid=[];for(let j=0;j<n;j++){grid[j]=[];for(let i=0;i<n;i++){let x=(i-6)*s+Math.sin(j*.72+i*.32)*15,y=(j-6)*s+Math.sin(i*.65+j*.17)*17;grid[j][i]=node(m,x,y)}}for(let j=0;j<n;j++)for(let i=0;i<n;i++){if(i<n-1)edge(m,grid[j][i],grid[j][i+1],j===6?15:10,j===6?'Avenue des Horizons':'');if(j<n-1)edge(m,grid[j][i],grid[j+1][i],i===6?15:10,i===6?'Boulevard des Cimes':'')}for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){let A=m.nodes[grid[j][i]],B=m.nodes[grid[j+1][i+1]],x=A.x+14,y=A.y+15,w=B.x-A.x-27,h=B.y-A.y-29;if(w<25||h<25)continue;if(rand()<.15){m.parks.push(rect(x,y,w,h));continue}for(let a=0;a<2;a++)for(let b=0;b<2;b++){let bw=w/2-5,bh=h/2-6;if(rand()>.08)building(m,rect(x+a*w/2,y+b*h/2,bw,bh),5+rand()*19)}}m.water.push(rect(-760,620,1520,120));return index(m)}
const vehRoad=/^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|road)(_|$)/;
// Clauses Overpass « vie des rues » : POI, passages piétons, landuse et
// cheminements piétons. Même réponse OSM que les routes, aucun appel en plus.
function osmLifeClauses(box){
  return 'node[amenity]('+box+');node[shop]('+box+');node[tourism]('+box+');node[leisure]('+box+');'+
    'node[public_transport]('+box+');node[highway=bus_stop]('+box+');node[highway=crossing]('+box+');'+
    'way[landuse~"^(residential|commercial|retail|industrial)$"]('+box+');'+
    'way[highway~"^(footway|path|pedestrian|steps)$"]('+box+');';
}
function parseOSM(data,name,bounds=null,options={}){
  if(!data||!Array.isArray(data.elements))throw Error('Format attendu : JSON Overpass avec géométries.');
  const incremental=!!options.into;
  const tile=options.tileKey||null;
  const ways=data.elements.filter(w=>w.type==='way'&&Array.isArray(w.geometry)&&w.geometry.length>1);
  const roads=ways.filter(w=>vehRoad.test(w.tags?.highway||''));
  if(!roads.length&&!incremental){
    throw Error('Le fichier ne contient pas de routes automobiles.');
  }
  // Tuile/couche sans route mais avec POI/passages : on fusionne quand même.
  // Origine géographique stable : centre du territoire si fourni, sinon
  // premier point (compatibilité anciens imports). Indispensable pour que
  // les tuiles streamées se raccordent sans décalage.
  const origin=options.origin||(incremental?options.into.geoOrigin:null);
  const p0=roads[0].geometry[0];
  const lat0=origin?Number(origin.lat):Number(p0.lat);
  const lon0=origin?Number(origin.lon):Number(p0.lon);
  const cos=origin?.cos||Math.cos(lat0*Math.PI/180);
  const project=p=>({x:World.lonDelta(p.lon,lon0)*111320*cos,y:(lat0-p.lat)*111320});
  const m=incremental?options.into:graph(name,'osm');
  m.pois=m.pois||[];m.crossings=m.crossings||[];m.landuse=m.landuse||[];m.pedPaths=m.pedPaths||[];
  m.poiKeys=m.poiKeys||new Set();m.crossingKeys=m.crossingKeys||new Set();
  m.geoOrigin={lat:lat0,lon:lon0,cos};
  m.streaming=true;
  const box=bounds||null;
  // Marge ~160 m : les segments et polygones qui traversent le bord de la
  // zone/tuile sont conservés, la déduplication évite les doublons.
  const marginLat=160/111320,marginLon=marginLat/Math.max(.2,Math.abs(cos));
  const inside=p=>{if(!box)return true;const lon=lon0+World.lonDelta(p.lon,lon0);return p.lat>=box[0]-marginLat&&p.lat<=box[2]+marginLat&&lon>=box[1]-marginLon&&lon<=box[3]+marginLon};
  const centroidInside=geometry=>{
    if(!box)return true;
    let lat=0,lon=0;for(const p of geometry){lat+=p.lat;lon+=lon0+World.lonDelta(p.lon,lon0)}
    return inside({lat:lat/geometry.length,lon:World.normalizeLon(lon/geometry.length)});
  };
  const polyKey=(kind,poly)=>kind+':'+poly.map(p=>Math.round(p.x)+','+Math.round(p.y)).join(';');
  const pushPoly=(list,kind,poly)=>{
    const key=polyKey(kind,poly);
    if(m.polyKeys.has(key))return;
    m.polyKeys.add(key);poly.tile=tile;list.push(poly);
  };
  for(const w of roads){
    const points=w.geometry.map(project);
    const width=/primary|trunk|motorway/.test(w.tags.highway)?15:/secondary|tertiary/.test(w.tags.highway)?12:8;
    for(let i=1;i<points.length;i++){
      if(!inside(w.geometry[i-1])&&!inside(w.geometry[i]))continue;
      const a=points[i-1],b=points[i];
      // bridge/tunnel/covered/layer/maxheight : déjà présents dans les
      // tags Overpass `out geom` (et donc dans les tuiles en cache).
      const structure=World.structureFromTags(w.tags);
      edge(m,node(m,a.x,a.y,structure.level),node(m,b.x,b.y,structure.level),width,w.tags.name||'',{
        ref:w.tags.ref||'',highway:w.tags.highway||'',
        oneway:World.parseOneway(w.tags),
        maxspeed:Number.parseInt(w.tags.maxspeed,10)||null,
        tile,
        bridge:structure.bridge,tunnel:structure.tunnel,covered:structure.covered,
        layer:structure.layer,level:structure.level,
        bridgeType:structure.bridgeType,tunnelType:structure.tunnelType,
        maxheight:structure.maxheight
      });
    }
  }
  // POI et passages piétons ponctuels (nœuds OSM) : densité et traversées.
  for(const el of data.elements){
    if(el.type!=='node'||!Number.isFinite(el.lat)||!Number.isFinite(el.lon)||!el.tags)continue;
    if(box&&!inside(el))continue;
    const p=project(el);
    if(el.tags.highway==='crossing'||el.tags.crossing){
      const key='x:'+Math.round(p.x)+','+Math.round(p.y);
      if(!m.crossingKeys.has(key)){m.crossingKeys.add(key);m.crossings.push({x:p.x,y:p.y,tile,level:World.structureFromTags(el.tags).level})}
      continue;
    }
    const weight=World.poiWeight(el.tags);
    if(weight>0){
      const key='p:'+Math.round(p.x)+','+Math.round(p.y)+':'+World.poiKind(el.tags);
      if(!m.poiKeys.has(key)){m.poiKeys.add(key);m.pois.push({x:p.x,y:p.y,weight,kind:World.poiKind(el.tags),name:el.tags.name||'',tile})}
    }
  }
  for(const w of ways){
    if(box&&!centroidInside(w.geometry))continue;
    // POI en polygone (commerce, école, gare…) : centroïde pondéré.
    const wayWeight=World.poiWeight(w.tags);
    if(wayWeight>0&&(w.tags?.amenity||w.tags?.shop||w.tags?.tourism||w.tags?.office||(w.tags?.leisure&&!/^(park|garden)$/.test(w.tags.leisure)))){
      let cx=0,cy=0;for(const g of w.geometry){const p=project(g);cx+=p.x;cy+=p.y}
      cx/=w.geometry.length;cy/=w.geometry.length;
      const key='p:'+Math.round(cx)+','+Math.round(cy)+':'+World.poiKind(w.tags);
      if(!m.poiKeys.has(key)){m.poiKeys.add(key);m.pois.push({x:cx,y:cy,weight:wayWeight,kind:World.poiKind(w.tags),name:w.tags.name||'',tile})}
    }
    if(/^(residential|commercial|retail|industrial)$/.test(w.tags?.landuse||'')&&w.geometry.length>=4){
      const poly=w.geometry.map(project);
      if(dist(poly[0],poly.at(-1))<.5)poly.pop();
      if(poly.length>=3){
        const key=polyKey('lu',poly);
        if(!m.polyKeys.has(key)){m.polyKeys.add(key);let a2=0;for(let i=0;i<poly.length;i++){const q=poly[(i+1)%poly.length];a2+=poly[i].x*q.y-q.x*poly[i].y}m.landuse.push({type:w.tags.landuse,poly,area:Math.abs(a2/2),tile,...bbox(poly)})}
      }
      continue;
    }
    if(/^(footway|path|pedestrian|steps)$/.test(w.tags?.highway||'')){
      const poly=w.geometry.map(project);
      const key=polyKey('fp',poly);
      if(!m.polyKeys.has(key)){m.polyKeys.add(key);m.pedPaths.push({poly,tile,crossing:w.tags.footway==='crossing'||!!w.tags.crossing,...bbox(poly)})}
      continue;
    }
    if(w.tags?.building&&w.geometry.length>=4&&!options.skipBuildings){
      const poly=w.geometry.map(project);
      if(dist(poly[0],poly.at(-1))<.5)poly.pop();
      building(m,poly,Number(w.tags.height)||Number(w.tags['building:levels'])*3||7,tile,w.tags);
    }else if(/park|garden/.test(w.tags?.leisure||'')){
      pushPoly(m.parks,'park',w.geometry.map(project));
    }else if(w.tags?.natural==='water'){
      pushPoly(m.water,'water',w.geometry.map(project));
    }else if(w.geometry.length>=2&&(/^(forest|grass|meadow|orchard|vineyard|allotments)$/.test(w.tags?.landuse||'')||/^(wood|scrub|heath|grassland)$/.test(w.tags?.natural||''))){
      const poly=w.geometry.map(project);
      const key=polyKey('veg',poly);
      if(!m.polyKeys.has(key)){m.polyKeys.add(key);m.vegetation.push({kind:'area',type:w.tags.natural||w.tags.landuse,poly,tile,...bbox(poly)})}
    }else if(w.geometry.length>=2&&(w.tags?.natural==='tree_row'||w.tags?.barrier==='hedge')){
      const poly=w.geometry.map(project);
      const key=polyKey('hedge',poly);
      if(!m.polyKeys.has(key)){m.polyKeys.add(key);m.vegetation.push({kind:'line',type:'hedge',poly,tile,...bbox(poly)})}
    }
  }
  if(incremental)return m; // pas d'élagage : fusion progressive de tuiles
  if(m.edges.length<2)throw Error('Réseau routier insuffisant.');
  // Élagage initial : plus grande composante connexe (non orientée,
  // les sens uniques ne doivent pas amputer le réseau). Les raccords
  // de niveau sont posés avant : un pont n'est pas une île.
  connectLevelNodes(m);
  const adjacency=m.nodes.map(()=>[]);
  for(const e of m.edges){adjacency[e.a].push(e.b);adjacency[e.b].push(e.a)}m.nodes.forEach((n,i)=>{for(const l of n.links)if(l.connector)adjacency[i].push(l.to)});
  const seen=new Set();let largest=[];
  for(let i=0;i<m.nodes.length;i++){
    if(seen.has(i))continue;
    const q=[i];seen.add(i);
    for(let j=0;j<q.length;j++)for(const to of adjacency[q[j]])if(!seen.has(to)){seen.add(to);q.push(to)}
    if(q.length>largest.length)largest=q;
  }
  if(largest.length<3)throw Error('Réseau routier non connecté.');
  const keep=new Set(largest),ids=new Map(largest.map((old,i)=>[old,i]));
  m.nodes=largest.map(old=>m.nodes[old]);
  m.edges=m.edges.filter(e=>keep.has(e.a)&&keep.has(e.b));
  for(const e of m.edges){e.a=ids.get(e.a);e.b=ids.get(e.b)}
  for(const n of m.nodes)n.links=n.links.filter(l=>keep.has(l.to)).map(l=>({to:ids.get(l.to),e:l.e,connector:l.connector}));
  return index(m);
}
function nearNode(p,level){let best=0,d=Infinity;for(let i=0;i<map.nodes.length;i++){let dd=dist(map.nodes[i],p)+(Number.isFinite(level)?Math.abs((map.nodes[i].junctionLevel??map.nodes[i].level??0)-level)*12:0);if(dd<d){best=i;d=dd}}return best}
function pointSeg(p,a,b){let dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)}
function pointSegT(p,a,b){let dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return{t,dist:Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy),x:a.x+t*dx,y:a.y+t*dy}}
function nearby(grid,p){return grid.get(Math.floor(p.x/64)+','+Math.floor(p.y/64))||[]}
// Route courante avec conscience du niveau : à un croisement dénivelé,
// la continuité verticale du véhicule (opts.level) et son cap départagent
// le pont de la route du dessous, pas la seule distance en plan.
// opts : {level, heading, speed, edge}. Sans level, plus proche en plan.
function roadInfoAt(p,opts={}){
  const candidates=[];
  for(const e of nearby(map.edgeGrid,p)){
    const hit=pointSegT(p,e.A,e.B);
    if(hit.dist<e.width*.75+2)candidates.push({edge:e,dist:hit.dist,t:hit.t,x:hit.x,y:hit.y,surfaceLevel:World.edgeSurfaceLevel(e,hit.t)});
  }
  return World.pickRoad(candidates,opts);
}
function roadAt(p,opts){return roadInfoAt(p,opts)?.edge||null}
// Altitude de surface sur un segment : terrain + niveau. Sur un pont,
// le tablier est calé sur ses extrémités (il enjambe le creux) ; en
// tunnel et sur rampe, il suit le terrain local moins/plus le niveau.
function surfaceElevationAt(edge,point,t){
  const surface=World.edgeSurfaceLevel(edge,t)*World.LEVEL_HEIGHT;
  if(edge.bridge){
    const ea=terrainElevationAt(edge.A),eb=terrainElevationAt(edge.B);
    if(ea!=null&&eb!=null)return lerp(ea,eb,t)+surface;
    return surface;
  }
  const elev=terrainElevationAt(point);
  return (elev==null?0:elev)+surface;
}
function surfaceGrade(roadInfo,heading){
  if(!roadInfo)return World.slopeAlong(terrainGradientAt(player),heading);
  const e=roadInfo.edge,delta=Math.min(.5,6/Math.max(1,e.l));
  const t0=clamp(roadInfo.t-delta,0,1),t1=clamp(roadInfo.t+delta,0,1);
  if(t1-t0<.001)return 0;
  const p0={x:lerp(e.A.x,e.B.x,t0),y:lerp(e.A.y,e.B.y,t0)};
  const p1={x:lerp(e.A.x,e.B.x,t1),y:lerp(e.A.y,e.B.y,t1)};
  const along=(surfaceElevationAt(e,p1,t1)-surfaceElevationAt(e,p0,t0))/((t1-t0)*e.l);
  return along*Math.cos(heading-angle(e.A,e.B));
}
// Parapet de pont / mur de tunnel : sur la structure, la voiture reste
// sur la chaussée (pas de chute sur la route du dessous, pas de sortie
// à travers le mur). Au sol sous le pont, aucune contrainte : on passe
// dessous librement. Retourne la position corrigée ou null.
function constrainToStructure(next,roadInfo){
  if(!roadInfo)return null;
  const e=roadInfo.edge,surface=roadInfo.surfaceLevel;
  const onDeck=e.bridge&&surface>.55;
  const inTunnel=(e.tunnel||e.covered)&&surface<-.45;
  if(!onDeck&&!inTunnel)return null;
  const hit=pointSegT(next,e.A,e.B);
  if(hit.t<=0||hit.t>=1)return null; // extrémités : la rampe reprend
  const limit=Math.max(1.6,e.width/2-1.3);
  if(hit.dist<=limit)return null;
  const dx=next.x-hit.x,dy=next.y-hit.y,l=Math.hypot(dx,dy)||1;
  return{position:{x:hit.x+dx/l*limit,y:hit.y+dy/l*limit},nx:dx/l,ny:dy/l,kind:onDeck?'parapet':'tunnel'};
}
// Niveau de surface du joueur : suit la route choisie en douceur
// (rampe d'approche, descente en tunnel), retombe vers le sol hors route.
function updatePlayerLevel(roadInfo,dt){
  const target=roadInfo?roadInfo.surfaceLevel:0;
  const rate=roadInfo?2.6:1.4;
  player.level=(player.level||0)+(target-(player.level||0))*(1-Math.exp(-rate*dt));
  if(Math.abs(player.level-target)<.01)player.level=target;
  player.road=roadInfo?.edge||null;
  player.roadT=roadInfo?.t;
  return player.level;
}
function inPoly(p,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside}return inside}
function collides(p,level){
  let B=map.bounds;
  if(!map.streaming&&(p.x<B.minX-38||p.x>B.maxX+38||p.y<B.minY-38||p.y>B.maxY+38))return true;
  const lvl=Number.isFinite(level)?level:(player?.level||0);
  // Sur un tablier ou en tunnel, les bâtiments du sol ne bloquent que
  // s'ils dépassent franchement la surface du joueur ; l'eau ne bloque
  // ni depuis un pont, ni dans un tunnel qui passe dessous.
  const buildingHit=nearby(map.grid,p).some(b=>{
    if(lvl<=-.8)return false;
    if(lvl>=.8&&b.h<lvl*World.LEVEL_HEIGHT+2)return false;
    return p.x>=b.minX-1&&p.x<=b.maxX+1&&p.y>=b.minY-1&&p.y<=b.maxY+1&&(inPoly(p,b.poly)||b.poly.some((v,i)=>pointSeg(p,v,b.poly[(i+1)%b.poly.length])<1.6));
  });
  if(buildingHit)return true;
  if(Math.abs(lvl)>=.5)return false;
  const road=roadAt(p,{level:lvl});
  return !road?.bridge&&!road?.tunnel&&map.water.some(poly=>inPoly(p,poly));
}
function resolveBuildingImpact(from,to){
 const lvl=player?.level||0;
 if(lvl<=-.8)return null; // en tunnel, les bâtiments sont au-dessus
 const candidates=nearby(map.grid,to).filter(b=>!(lvl>=.8&&b.h<lvl*World.LEVEL_HEIGHT+2)&&to.x>=b.minX-3&&to.x<=b.maxX+3&&to.y>=b.minY-3&&to.y<=b.maxY+3);
 for(const b of candidates){
  let nearest=null,best=Infinity,inside=inPoly(to,b.poly);
  for(let i=0;i<b.poly.length;i++){
   const a=b.poly[i],c=b.poly[(i+1)%b.poly.length],dx=c.x-a.x,dy=c.y-a.y,t=clamp(((to.x-a.x)*dx+(to.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1),q={x:a.x+dx*t,y:a.y+dy*t},d=dist(to,q);
   if(d<best){best=d;nearest=q}
  }
  if(!inside&&best>2.4)continue;
  const center=b.poly.reduce((p,v)=>({x:p.x+v.x/b.poly.length,y:p.y+v.y/b.poly.length}),{x:0,y:0});
  let nx=nearest.x-center.x,ny=nearest.y-center.y,len=Math.hypot(nx,ny)||1;nx/=len;ny/=len;
  let push={x:nearest.x+nx*4.2,y:nearest.y+ny*4.2};
  if(collides(push)){nx=-nx;ny=-ny;push={x:nearest.x+nx*4.2,y:nearest.y+ny*4.2}}
  if(collides(push)){push={...from};}
  return {position:push,nx,ny};
 }
 return null;
}

// ---- Vie des rues : densité réelle, piétons, trafic proportionné --------
// Densité = proxy mesuré dans un rayon de 300 m depuis les données déjà
// streamées (empreintes/étages IGN ou OSM, POI, landuse, classes de
// route), cachée par cellule de 200 m et invalidée à chaque indexation
// (streaming/éviction). Ce n'est pas un recensement : voir world.js.
const DENSITY_RADIUS=300;
function densityAt(p){
  if(!map||!p)return{ped:.15,traffic:.15,label:'quartier habité'};
  if(!map._densityCache)map._densityCache=new Map();
  const key=Math.floor(p.x/200)+','+Math.floor(p.y/200);
  const cached=map._densityCache.get(key);
  if(cached)return cached;
  const R=DENSITY_RADIUS,stats={areaM2:Math.PI*R*R,buildingArea:0,floorArea:0,poiScore:0,
    roadLength:0,roadClassScore:0,parkArea:0,residentialArea:0,commercialArea:0,industrialArea:0};
  const seenB=new Set(),seenE=new Set();
  const c0x=Math.floor((p.x-R)/64),c1x=Math.floor((p.x+R)/64),c0y=Math.floor((p.y-R)/64),c1y=Math.floor((p.y+R)/64);
  for(let gx=c0x;gx<=c1x;gx++)for(let gy=c0y;gy<=c1y;gy++){
    for(const b of map.grid.get(gx+','+gy)||[]){
      if(seenB.has(b))continue;seenB.add(b);
      const cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2;
      if(Math.hypot(cx-p.x,cy-p.y)>R)continue;
      const area=b.area||Math.max(0,(b.maxX-b.minX)*(b.maxY-b.minY)*.7);
      stats.buildingArea+=area;
      stats.floorArea+=b.floorArea||area*(b.levels||Math.max(1,Math.round((b.h||7)/3)));
      const ground=b.style?.groundUse;
      if(ground==='shop'||ground==='commercial'||ground==='amenity')stats.poiScore+=1.6;
    }
    for(const e of map.edgeGrid.get(gx+','+gy)||[]){
      if(seenE.has(e))continue;seenE.add(e);
      const mx=(e.A.x+e.B.x)/2,my=(e.A.y+e.B.y)/2;
      if(Math.hypot(mx-p.x,my-p.y)>R+e.l/2)continue;
      const w={motorway:1,motorway_link:.8,trunk:.85,trunk_link:.7,primary:.7,primary_link:.55,
        secondary:.55,secondary_link:.45,tertiary:.45,tertiary_link:.38,unclassified:.35,
        residential:.3,living_street:.22,service:.18,road:.35}[e.highway]||.3;
      stats.roadLength+=e.l;stats.roadClassScore+=e.l*w;
    }
  }
  if(stats.roadLength>0)stats.roadClassScore/=stats.roadLength;
  for(const poi of map.pois||[]){
    const d=Math.hypot(poi.x-p.x,poi.y-p.y);
    if(d<=R)stats.poiScore+=poi.weight*(1-.45*d/R);
  }
  const polyArea=poly=>{let a=0;for(let i=0;i<poly.length;i++){const q=poly[(i+1)%poly.length];a+=poly[i].x*q.y-q.x*poly[i].y}return Math.abs(a/2)};
  for(const lu of map.landuse||[]){
    // Recouvrement approché : les grands polygones landuse ont leur
    // centroïde hors rayon alors qu'ils couvrent le quartier.
    const bboxDx=Math.max(lu.minX-p.x,0,p.x-lu.maxX),bboxDy=Math.max(lu.minY-p.y,0,p.y-lu.maxY);
    const bboxDist=Math.hypot(bboxDx,bboxDy);
    if(bboxDist>R)continue;
    const overlap=Math.max(.15,1-bboxDist/(R+Math.max(lu.maxX-lu.minX,lu.maxY-lu.minY)/2));
    const area=Math.min(lu.area||polyArea(lu.poly),stats.areaM2)*overlap;
    if(lu.type==='residential')stats.residentialArea+=area;
    else if(lu.type==='industrial')stats.industrialArea+=area;
    else stats.commercialArea+=area;
  }
  for(const park of map.parks||[]){
    if(!park.length)continue;
    let cx=0,cy=0;for(const q of park){cx+=q.x;cy+=q.y}cx/=park.length;cy/=park.length;
    if(Math.hypot(cx-p.x,cy-p.y)<=R)stats.parkArea+=Math.min(polyArea(park),stats.areaM2);
  }
  const result=World.densityScore(stats);
  if(map._densityCache.size>500)map._densityCache.clear();
  map._densityCache.set(key,result);
  return result;
}
function streetLifeActivity(){
  let weekend=false;
  try{
    const tz=territoryConfig?.timezone;
    const day=new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:tz||undefined}).format(new Date());
    weekend=day==='Sat'||day==='Sun';
  }catch{const d=new Date().getDay();weekend=d===0||d===6}
  const ws=currentWeather();return World.activityFactor(clock,densityAt(player),{rain:ws.wetness>.3&&ws.kind!=='snow',snow:ws.kind==='snow'||ws.snowCover>.5,fog:ws.kind==='fog',cold:ws.temp!=null&&ws.temp<2,wind:ws.gustKmh>45,weekend});
}
function streetLifeTargetsNow(){
  return World.streetLifeTargets(densityAt(player),streetLifeActivity(),save.streetLife,adaptiveScale);
}
// --- Piétons ---------------------------------------------------------------
const PED_COATS=['#e4572e','#2e86ab','#f2c14e','#7fb069','#9b5de5','#ef476f','#118ab2','#f4f1de','#e07a5f','#3d405b','#81b29a','#f2cc8f'];
const PED_SKIN=['#f2c9a0','#e0ac82','#c68863','#9c6644','#7f5539','#ffdbb4'];
const PED_HAIR=['#2b2118','#4a3220','#7a4a21','#b08968','#d9c6a5','#8d8d8d','#20242a'];
function pedEdgeSuitable(e){
  return e&&e.l>9&&!/^(motorway|motorway_link|trunk|trunk_link)$/.test(e.highway||'')&&!e.tunnel;
}
function sidewalkPoint(e,t,side){
  const dx=e.B.x-e.A.x,dy=e.B.y-e.A.y,l=e.l||Math.hypot(dx,dy)||1;
  const off=(e.width/2+1.35)*side;
  return{x:lerp(e.A.x,e.B.x,t)-dy/l*off,y:lerp(e.A.y,e.B.y,t)+dx/l*off};
}
function makePedestrian(e,t,dir,side,groupSpeed){
  const pos=sidewalkPoint(e,t,side);
  const seed=rand();
  return{x:pos.x,y:pos.y,a:Math.atan2((e.B.y-e.A.y)*dir,(e.B.x-e.A.x)*dir),
    edge:e,t,dir,side,level:World.edgeSurfaceLevel(e,t),
    speed:groupSpeed||(1.05+rand()*.65),state:rand()<.1?'idle':'walk',
    idleTimer:4+rand()*14,waitTimer:0,waitTotal:0,dodgeTimer:0,dodgeX:0,dodgeY:0,
    fallenTimer:0,walkPhase:rand()*TAU,seed,scale:.92+rand()*.16,
    coat:PED_COATS[Math.floor(rand()*PED_COATS.length)],
    pants:PED_COATS[Math.floor(rand()*PED_COATS.length)],
    skin:PED_SKIN[Math.floor(rand()*PED_SKIN.length)],
    hair:PED_HAIR[Math.floor(rand()*PED_HAIR.length)],
    cross:null,contactCooldown:0};
}
function spawnPedestrian(){
  // Segment proche, hors champ immédiat, pondéré par la densité piétonne.
  const pool=[];
  for(const e of map.edges){
    if(!pedEdgeSuitable(e))continue;
    const mx=(e.A.x+e.B.x)/2,my=(e.A.y+e.B.y)/2,d=Math.hypot(mx-player.x,my-player.y);
    if(d<55||d>245)continue;
    pool.push(e);
  }
  if(!pool.length)return 0;
  const sample=pool.length>360?pool.filter((_,i)=>i%Math.ceil(pool.length/360)===0):pool;
  let total=0;const weights=sample.map(e=>{
    const mid={x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2};
    const pref=/^(living_street|residential|tertiary)$/.test(e.highway||'')?1.25:
      /^(secondary|primary)$/.test(e.highway||'')?1:.7;
    const w=(.03+Math.pow(densityAt(mid).ped,2))*pref*Math.min(2.2,e.l/45);
    total+=w;return w;
  });
  let roll=rand()*total,e=sample[sample.length-1];
  for(let i=0;i<sample.length;i++){roll-=weights[i];if(roll<=0){e=sample[i];break}}
  const dir=rand()<.5?1:-1,side=rand()<.5?1:-1,t=.12+rand()*.76;
  const groupSpeed=1.05+rand()*.6;
  const group=rand()<.26?(rand()<.4?3:2):1;
  let added=0;
  for(let i=0;i<group;i++){
    const tt=clamp(t-dir*i*2.1/Math.max(12,e.l),.03,.97);
    const ped=makePedestrian(e,tt,dir,side,groupSpeed);
    ped.x+=(rand()-.5)*1.1;ped.y+=(rand()-.5)*1.1;
    if(dist(ped,player)<38)continue;
    pedestrians.push(ped);added++;
  }
  return added;
}
function pedChooseNext(ped,nodeId){
  const node=map.nodes[nodeId];
  if(!node){ped.dir*=-1;return}
  // Connecteur de niveau (rampe de pont) : suivre vers l'autre niveau.
  const connector=(node.links||[]).find(l=>l.connector);
  let candidates=(node.pedEdges||[]).filter(e=>pedEdgeSuitable(e)&&e!==ped.edge);
  if(connector&&map.nodes[connector.to]?.pedEdges?.length&&rand()<.6){
    candidates=[...candidates,...map.nodes[connector.to].pedEdges.filter(e=>pedEdgeSuitable(e)&&e!==ped.edge)];
  }
  if(!candidates.length){ped.dir*=-1;ped.t=clamp(ped.t,.02,.98);return}
  let total=0;const weights=candidates.map(e=>{
    const pref=/^(living_street|residential|tertiary)$/.test(e.highway||'')?1.3:
      /^(secondary|primary)$/.test(e.highway||'')?.95:.6;
    const w=pref*Math.min(2,e.l/50)*(.35+densityAt({x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2}).ped);
    total+=w;return w;
  });
  let roll=rand()*total,next=candidates[candidates.length-1];
  for(let i=0;i<candidates.length;i++){roll-=weights[i];if(roll<=0){next=candidates[i];break}}
  const atA=Math.hypot(node.x-next.A.x,node.y-next.A.y)<Math.hypot(node.x-next.B.x,node.y-next.B.y);
  // Garder le même côté physique du trottoir quand c'est possible.
  const oldNormal={x:-(ped.edge.B.y-ped.edge.A.y)/(ped.edge.l||1)*ped.side,
    y:(ped.edge.B.x-ped.edge.A.x)/(ped.edge.l||1)*ped.side};
  const newNormal={x:-(next.B.y-next.A.y)/(next.l||1),y:(next.B.x-next.A.x)/(next.l||1)};
  ped.side=(oldNormal.x*newNormal.x+oldNormal.y*newNormal.y)>=0?1:-1;
  ped.edge=next;ped.dir=atA?1:-1;ped.t=atA?.015:.985;
  ped.level=World.edgeSurfaceLevel(next,ped.t);
}
function pedStartCrossing(ped){
  const e=ped.edge;
  const center={x:lerp(e.A.x,e.B.x,ped.t),y:lerp(e.A.y,e.B.y,ped.t)};
  const target=sidewalkPoint(e,ped.t,-ped.side);
  ped.cross={center,target};
  ped.state='wait';ped.waitTimer=0;ped.waitTotal=0;
}
function pedVehicles(){
  const list=[...traffic,...police];
  list.push({x:player.x,y:player.y,vx:player.vx||0,vy:player.vy||0,
    speed:Math.hypot(player.vx||0,player.vy||0),level:player.level||0,a:player.a});
  return list;
}
function updatePedestrians(dt){
  if(!pedestrians.length||World.streetLifeSetting(save.streetLife)==='off')return;
  pedContactCooldown=Math.max(0,pedContactCooldown-dt);
  const vehicles=pedVehicles();
  for(let i=pedestrians.length-1;i>=0;i--){
    const ped=pedestrians[i];
    ped.contactCooldown=Math.max(0,(ped.contactCooldown||0)-dt);
    if(dist(ped,player)>345){pedestrians.splice(i,1);continue}
    // Menace du joueur : sursaut et esquive latérale, jamais de gore.
    const threat=ped.state!=='fallen'?World.pedestrianThreat(player,ped):null;
    if(threat&&ped.state!=='dodge'&&(threat.contact||threat.distance<13)){
      ped.state='dodge';ped.dodgeTimer=.75;
      ped.dodgeX=threat.dodgeX||(-Math.sin(player.a));ped.dodgeY=threat.dodgeY||Math.cos(player.a);
      ped.cross=null;
      if(threat.contact&&threat.speed>8&&elapsed-lastPedNotify>9){
        lastPedNotify=elapsed;notify('Ouf ! Piéton esquivé de justesse');
      }
    }
    if(ped.state==='fallen'){
      ped.fallenTimer-=dt;
      if(ped.fallenTimer<=0){ped.state='walk';ped.contactCooldown=2.5}
      continue;
    }
    if(ped.state==='dodge'){
      ped.dodgeTimer-=dt;
      ped.x+=ped.dodgeX*4.6*dt;ped.y+=ped.dodgeY*4.6*dt;
      ped.a=Math.atan2(ped.dodgeY,ped.dodgeX);ped.walkPhase+=dt*13;
      if(ped.dodgeTimer<=0){
        // Reprendre le trottoir le plus proche du segment courant.
        const hit=pointSegT(ped,ped.edge.A,ped.edge.B);
        ped.t=clamp(hit.t,.02,.98);
        const dx=ped.edge.B.x-ped.edge.A.x,dy=ped.edge.B.y-ped.edge.A.y;
        ped.side=((ped.x-hit.x)*(-dy)+(ped.y-hit.y)*dx)>=0?1:-1;
        ped.state='walk';
      }
      continue;
    }
    if(ped.state==='idle'){
      ped.idleTimer-=dt;ped.a+=Math.sin(elapsed*.6+ped.seed*9)*dt*.35;
      if(ped.idleTimer<=0)ped.state='walk';
      continue;
    }
    if(ped.state==='wait'&&ped.cross){
      ped.waitTimer-=dt;ped.waitTotal+=dt;
      ped.a=Math.atan2(ped.cross.target.y-ped.y,ped.cross.target.x-ped.x);
      if(ped.waitTimer<=0){
        ped.waitTimer=.28;
        if(World.crossingClear(vehicles,ped.cross.center,ped.level))ped.state='cross';
        else if(ped.waitTotal>7){ped.cross=null;ped.state='walk'}
      }
      continue;
    }
    if(ped.state==='cross'&&ped.cross){
      const target=ped.cross.target;
      const dx=target.x-ped.x,dy=target.y-ped.y,d=Math.hypot(dx,dy)||1;
      // Un véhicule approche pendant la traversée : on presse le pas.
      const hurry=World.crossingClear(vehicles,ped.cross.center,ped.level)?1:1.65;
      const step=Math.min(d,ped.speed*hurry*dt);
      ped.x+=dx/d*step;ped.y+=dy/d*step;ped.a=Math.atan2(dy,dx);
      ped.walkPhase+=dt*ped.speed*hurry*4.4;
      if(d<.45){ped.side*=-1;ped.cross=null;ped.state='walk'}
      continue;
    }
    // Marche sur le trottoir, le long du segment.
    const e=ped.edge;
    if(!e||!map.nodes[e.a]||!map.nodes[e.b]){pedestrians.splice(i,1);continue}
    ped.t+=ped.dir*ped.speed*dt/Math.max(8,e.l);
    ped.walkPhase+=dt*ped.speed*4.4;
    if(ped.t>=.995||ped.t<=.005){
      const nodeId=ped.t>=.995?e.b:e.a;
      ped.t=clamp(ped.t,.005,.995);
      const pos=sidewalkPoint(e,ped.t,ped.side);ped.x=pos.x;ped.y=pos.y;
      const density=densityAt(ped).ped;
      const crossingNear=(map.crossings||[]).some(c=>Math.hypot(c.x-ped.x,c.y-ped.y)<30);
      if(rand()<.1+.3*density+(crossingNear?.25:0))pedStartCrossing(ped);
      else pedChooseNext(ped,nodeId);
      continue;
    }
    const pos=sidewalkPoint(e,ped.t,ped.side);
    // Léger flottement latéral, déterministe par piéton.
    const sway=Math.sin(elapsed*.9+ped.seed*20)*.22;
    const nx=-(e.B.y-e.A.y)/(e.l||1),ny=(e.B.x-e.A.x)/(e.l||1);
    ped.x=pos.x+nx*sway;ped.y=pos.y+ny*sway;
    ped.a=Math.atan2((e.B.y-e.A.y)*ped.dir,(e.B.x-e.A.x)*ped.dir);
    ped.level=World.edgeSurfaceLevel(e,ped.t);
    // Passage piéton tagué à proximité : traversée possible en pleine rue.
    if(rand()<dt*.012&&(map.crossings||[]).some(c=>Math.hypot(c.x-ped.x,c.y-ped.y)<16&&Math.abs((c.level||0)-ped.level)<.6)){
      pedStartCrossing(ped);
    }
    // Contact à basse vitesse : chute cartoon, petit malus, relevé rapide.
    if(ped.contactCooldown<=0&&pedContactCooldown<=0&&
       Math.abs((player.level||0)-ped.level)<.6&&dist(ped,player)<1.7&&
       Math.hypot(player.vx||0,player.vy||0)<=8){
      ped.state='fallen';ped.fallenTimer=1.7;ped.cross=null;
      pedContactCooldown=1.2;
      player.vx*=.45;player.vy*=.45;player.v*=.45;
      save.cash=Math.max(0,save.cash-5);persist();
      if(elapsed-lastPedNotify>5){lastPedNotify=elapsed;notify('Attention aux piétons ! −5 €')}
    }
  }
}
// Effectifs : convergence douce vers la cible densité x heure x réglage.
function manageStreetLife(){
  if(!player||!map)return;
  if(World.streetLifeSetting(save.streetLife)==='off'){
    if(pedestrians.length)pedestrians=[];
  }
  const targets=streetLifeTargetsNow();
  let guard=0;
  while(pedestrians.length<targets.pedestrians&&guard++<7){
    if(!spawnPedestrian())break;
  }
  if(pedestrians.length>targets.pedestrians){
    pedestrians.sort((a,b)=>dist(b,player)-dist(a,player));
    pedestrians.length=Math.max(targets.pedestrians,pedestrians.length-4);
  }
  guard=0;
  while(traffic.length<targets.traffic&&guard++<3){
    const npc=makeNPC('car',trafficEdgesNear(120,470));
    if(dist(npc,player)>35)traffic.push(npc);else break;
  }
  if(traffic.length>targets.traffic){
    const far=[...traffic].sort((a,b)=>dist(b,player)-dist(a,player));
    for(const npc of far){
      if(traffic.length<=targets.traffic)break;
      if(dist(npc,player)>170)traffic.splice(traffic.indexOf(npc),1);
    }
  }
}
function drawPedestrian(ped){
  const d=dist(ped,player);
  const baseAbs=Math.abs(ped.level||0)>.02?terrainHeightAt(ped)+(ped.level||0)*World.LEVEL_HEIGHT:null;
  const feet=project(ped,0,baseAbs);
  if(feet.x<-30||feet.x>W+30||feet.y<-40||feet.y>H+30)return;
  const s=z*ped.scale;
  ctx.fillStyle='rgba(16,30,28,.32)';
  ctx.beginPath();ctx.ellipse(feet.x+1.2*s,feet.y+.25*s,1.05*s,.42*s,0,0,TAU);ctx.fill();
  const fallen=ped.state==='fallen';
  const bob=fallen?0:Math.abs(Math.sin(ped.walkPhase))*.14*s;
  const hipY=feet.y-1.55*s+bob*.4,shoulderY=feet.y-2.55*s-bob;
  const swing=fallen?0:Math.sin(ped.walkPhase)*.62*s;
  const dirX=Math.cos(ped.a),sideX=clamp(dirX,-1,1);
  ctx.lineCap='round';
  if(fallen){
    // Chute cartoon : allongé, étoiles qui tournent, aucun gore.
    ctx.strokeStyle=ped.pants;ctx.lineWidth=Math.max(1.4,.52*s);
    ctx.beginPath();ctx.moveTo(feet.x-1.5*s,feet.y-.35*s);ctx.lineTo(feet.x+.2*s,feet.y-.5*s);ctx.stroke();
    ctx.strokeStyle=ped.coat;ctx.lineWidth=Math.max(1.8,.85*s);
    ctx.beginPath();ctx.moveTo(feet.x+.2*s,feet.y-.5*s);ctx.lineTo(feet.x+1.45*s,feet.y-.72*s);ctx.stroke();
    ctx.fillStyle=ped.skin;ctx.beginPath();ctx.arc(feet.x+1.95*s,feet.y-.8*s,.52*s,0,TAU);ctx.fill();
    ctx.fillStyle='#ffd166';ctx.font='bold '+Math.max(8,1.15*s)+'px system-ui';
    ctx.fillText('✦',feet.x+1.55*s+Math.sin(elapsed*7+ped.seed*8)*.5*s,feet.y-1.85*s);
    ctx.fillText('✦',feet.x+2.35*s+Math.cos(elapsed*7+ped.seed*8)*.5*s,feet.y-2.25*s);
    return;
  }
  // Jambes animées, bras balancés (levés en esquive), manteau, tête.
  ctx.strokeStyle=ped.pants;ctx.lineWidth=Math.max(1.2,.46*s);
  ctx.beginPath();
  ctx.moveTo(feet.x,hipY);ctx.lineTo(feet.x+swing,feet.y);
  ctx.moveTo(feet.x,hipY);ctx.lineTo(feet.x-swing,feet.y);
  ctx.stroke();
  ctx.strokeStyle=ped.coat;ctx.lineWidth=Math.max(1.8,.95*s);
  ctx.beginPath();ctx.moveTo(feet.x,hipY);ctx.lineTo(feet.x+sideX*.12*s,shoulderY);ctx.stroke();
  const armsUp=ped.state==='dodge';
  ctx.lineWidth=Math.max(1,.38*s);
  ctx.beginPath();
  if(armsUp){
    ctx.moveTo(feet.x,shoulderY+.25*s);ctx.lineTo(feet.x-.85*s,shoulderY-1.05*s);
    ctx.moveTo(feet.x,shoulderY+.25*s);ctx.lineTo(feet.x+.85*s,shoulderY-1.05*s);
  }else if(d<150){
    ctx.moveTo(feet.x,shoulderY+.25*s);ctx.lineTo(feet.x-swing*.8,hipY+.25*s);
    ctx.moveTo(feet.x,shoulderY+.25*s);ctx.lineTo(feet.x+swing*.8,hipY+.25*s);
  }
  ctx.stroke();
  const headY=shoulderY-.72*s;
  ctx.fillStyle=ped.skin;ctx.beginPath();ctx.arc(feet.x+sideX*.16*s,headY,.54*s,0,TAU);ctx.fill();
  ctx.fillStyle=ped.hair;ctx.beginPath();
  ctx.arc(feet.x+sideX*.16*s,headY-.14*s,.55*s,Math.PI*1.02,Math.PI*1.98);ctx.fill();
  if(d<95){
    ctx.fillStyle='#20242a';
    ctx.beginPath();ctx.arc(feet.x+sideX*.38*s,headY+.05*s,Math.max(.7,.09*s),0,TAU);ctx.fill();
  }
  const ws=currentWeather();
  if(ws.wetness>.3&&ws.kind!=='snow'&&ped.seed>.32){
    // Parapluie cartoon sous la pluie.
    const ux=feet.x+sideX*.3*s,uy=headY-1.05*s;
    ctx.strokeStyle='#263238';ctx.lineWidth=Math.max(1,.16*s);
    ctx.beginPath();ctx.moveTo(ux,uy);ctx.lineTo(ux-sideX*.25*s,shoulderY+.5*s);ctx.stroke();
    ctx.fillStyle=ped.coat;ctx.beginPath();
    ctx.arc(ux,uy,1.55*s,Math.PI,0);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(16,30,28,.55)';ctx.lineWidth=Math.max(.7,.1*s);ctx.stroke();
  }
}

function trafficEdgesNear(minRadius=90,maxRadius=430){const pool=map.edges.filter(e=>{const mid={x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2},d=dist(mid,player);return d>=minRadius&&d<=maxRadius&&e.l>12&&e.width>=5&&!e.tunnel});return pool.length?pool:map.edges.filter(e=>e.l>12)}
function makeNPC(type,edgePool=null){
  const pool=edgePool||map.edges;
  // Choix pondéré : les axes et les quartiers denses portent le trafic,
  // les ruelles rurales restent rares. Échantillon borné pour le coût.
  const sample=pool.length>320?pool.filter((_,i)=>i%Math.ceil(pool.length/320)===0):pool;
  let total=0;const weights=sample.map(e=>{
    const classW={motorway:3.2,motorway_link:1.6,trunk:2.6,trunk_link:1.4,primary:2.2,primary_link:1.2,
      secondary:1.7,secondary_link:1,tertiary:1.3,tertiary_link:.9,unclassified:.8,residential:.65,
      living_street:.3,service:.35,road:.8}[e.highway]||.8;
    const mid={x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2};
    const w=classW*(.25+densityAt(mid).traffic)*Math.min(2.4,e.l/55);
    total+=w;return w;
  });
  let roll=rand()*total,e=sample[sample.length-1];
  for(let i=0;i<sample.length;i++){roll-=weights[i];if(roll<=0){e=sample[i];break}}
  let t=rand();const dirs=World.allowedDirections(e);
  let [from,to]=dirs[Math.floor(rand()*dirs.length)]||[e.a,e.b];
  if(from===e.b)t=1-t;
  let a=map.nodes[from],b=map.nodes[to];
  const x=lerp(a.x,b.x,t),y=lerp(a.y,b.y,t);
  const baseSpeed=World.trafficSpeedForEdge(e,densityAt({x,y}),currentWeather().grip)*(.85+rand()*.3);
  return{type,from,to,t,edge:e,level:World.edgeSurfaceLevel(e,from===e.a?t:1-t),x,y,a:angle(a,b),
    speed:baseSpeed*.7,baseSpeed,targetSpeed:type==='cop'?27:baseSpeed,
    color:type==='cop'?'#dce8f1':pick(['#b3ccd1','#dad4ba','#c46f55','#789cba','#ede4d9','#8f9b9d']),
    route:[],routeTime:0};
}
function path(start,goal){if(start===goal)return[];let q=[start],seen=new Map([[start,-1]]);for(let i=0;i<q.length&&i<18000;i++){let id=q[i];for(let l of map.nodes[id].links){if(seen.has(l.to))continue;seen.set(l.to,id);if(l.to===goal){let out=[],cur=goal;while(cur!==start){out.push(cur);cur=seen.get(cur)}return out.reverse()}q.push(l.to)}}return[]}
function chooseTarget(from,minimum=180){const reachFrom=directed=>{let reach=[from],seen=new Set([from]);for(let i=0;i<reach.length;i++){const id=reach[i];const next=directed?map.nodes[id].links.map(l=>l.to):[...map.nodes[id].links.map(l=>l.to),...map.edges.filter(e=>e.a===id||e.b===id).map(e=>e.a===id?e.b:e.a)];for(let to of next)if(!seen.has(to)){seen.add(to);reach.push(to)}}return reach};let reach=reachFrom(true),options=reach.filter(id=>id!==from&&dist(map.nodes[from],map.nodes[id])>minimum);if(!options.length){reach=reachFrom(false);options=reach.filter(id=>id!==from&&dist(map.nodes[from],map.nodes[id])>minimum)}return pick(options.length?options:reach.filter(id=>id!==from).length?reach.filter(id=>id!==from):reach)}
function homeRoadPoint(){if(!map?.geoOrigin||!map.edges?.length)return null;const spawn=territoryConfig?.spawn||territoryConfig?.center;if(!spawn)return null;let g=map.geoOrigin,p={x:World.lonDelta(spawn.longitude,g.lon)*111320*g.cos,y:(g.lat-spawn.latitude)*111320},B=map.bounds;if(!B||p.x<B.minX-350||p.x>B.maxX+350||p.y<B.minY-350||p.y>B.maxY+350)return null;let best=null,bd=Infinity;for(let e of map.edges){let dx=e.B.x-e.A.x,dy=e.B.y-e.A.y,t=clamp(((p.x-e.A.x)*dx+(p.y-e.A.y)*dy)/(dx*dx+dy*dy||1),0,1),q={x:e.A.x+t*dx,y:e.A.y+t*dy},dd=dist(p,q);if(dd<bd){bd=dd;best=q}}if(best)best.distance=bd;return bd<=1200?best:null}
function spawn(){ended=false;let B=map.bounds,center={x:(B.minX+B.maxX)/2,y:(B.minY+B.maxY)/2},home=homeRoadPoint(),origin=startPoint||home||center;let valid=map.edges.filter(e=>e.l>25&&!e.tunnel&&[.16,.25,.35,.45,.55,.65,.75,.84].every(t=>!collides({x:lerp(e.A.x,e.B.x,t),y:lerp(e.A.y,e.B.y,t)})));if(!valid.length)valid=map.edges.filter(e=>e.l>7&&!collides({x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2}));let best=null,bd=Infinity;for(let e of(valid.length?valid:map.edges)){let dx=e.B.x-e.A.x,dy=e.B.y-e.A.y,t=clamp(((origin.x-e.A.x)*dx+(origin.y-e.A.y)*dy)/(dx*dx+dy*dy||1),.08,.92),q={x:lerp(e.A.x,e.B.x,t),y:lerp(e.A.y,e.B.y,t)},dd=dist(origin,q);if(dd<bd){bd=dd;best={e,q}}}let e=best.e;let heading=angle(e.A,e.B);if(e.oneway===-1)heading=wrap(heading+Math.PI);else if(!e.oneway&&Math.cos(heading)>0)heading=wrap(heading+Math.PI);player={x:best.q.x,y:best.q.y,a:heading,level:World.edgeSurfaceLevel(e,clamp(((best.q.x-e.A.x)*(e.B.x-e.A.x)+(best.q.y-e.A.y)*(e.B.y-e.A.y))/(e.l*e.l||1),0,1)),road:e,v:0,vx:0,vy:0,slip:0,drifting:false,boosting:false,assistDrift:false,assistSign:0,assistTimer:0,driftTime:0,driftGain:0,hp:100,hpRegenDelay:0,boost:100,impact:0,roll:null,rollCooldown:0,airH:0,airV:0,groundElev:null,groundVel:0};skidMarks=[];driveParticles=[];boostFx=0;lastSkidPoint=null;const fx=-Math.sin(heading),fy=Math.cos(heading),hx=Math.cos(heading),hy=Math.sin(heading);fallbackDinos=['trex','triceratops','utahraptor','carnotaurus','spinosaurus','ankylosaurus','parasaurolophus','stego','brachio'].map((type,i)=>{const angle=i*2.399963229728653,radius=62+i*10;return{x:player.x+Math.cos(angle)*radius,y:player.y+Math.sin(angle)*radius,type,seed:(i+1)/11}});cam.x=player.x;cam.y=player.y;cam.rot=0;pedestrians=[];streetLifeTimer=0;traffic=Array.from({length:Math.max(4,streetLifeTargetsNow().traffic)},()=>makeNPC('car',trafficEdgesNear())).filter(n=>dist(n,player)>25);manageStreetLife();police=[];heat=0;heatTimer=0;elapsed=0;sessionStartKm=save.km;sessionTopKmh=0;clock=territoryLocalHour==null?18.5:territoryLocalHour;currentWeather();setMission(mode)}
function setMission(m){let n=nearNode(player,player.level);mission=m==='courier'?{type:m,phase:0,target:chooseTarget(n,140),time:140,total:0}:m==='trial'?{type:m,target:chooseTarget(n,170),time:105,done:0}:m==='pursuit'?{type:m,time:60,best:0}:null;if(m==='pursuit'){heat=2;heatTimer=999;syncPolice()}}
function syncPolice(){let want=heat?Math.min(heat+1,6):0;while(police.length<want){let p=makeNPC('cop');let candidates=map.edges.filter(e=>dist(e.A,player)>90&&dist(e.A,player)<350);if(candidates.length){let e=pick(candidates);const [from,to]=World.allowedDirections(e)[0]||[e.a,e.b];let a=map.nodes[from],b=map.nodes[to];Object.assign(p,{from,to,t:0,edge:e,level:World.edgeSurfaceLevel(e,from===e.a?0:1),x:a.x,y:a.y,a:angle(a,b)})}police.push(p)}while(police.length>want)police.pop()}
function notify(s){$('toast').textContent=s;$('toast').style.display='block';toastTime=2.8}
function reward(n,s){save.cash+=n;save.completed++;persist();notify(s+'  +'+n+' €');sfx(650,.13)}
function complete(s,n){if(ended)return;ended=true;running=false;reward(n,s);renderMenu('result',s)}
function fail(s){if(ended)return;ended=true;running=false;notify(s);renderMenu('result',s)}
let audio,osc,volume,sfxBus,sirenOsc,sirenGain,boostOsc,boostGainNode,skidNoise,skidFilter,skidGain,skidScreechFilter,skidScreechGain,launchSqueal=0,launchCooldown=0;let menuMusicEnabled=save.music!==false,menuMusicTimer=0,menuMusicStep=0,menuMusicNext=0,menuMusicBus=null;const funkTempo=104,funkBeat=60/funkTempo,funkBass=[36,36,43,38,36,36,31,34,36,36,43,38,41,38,34,31],funkChords=[[48,55,60,64],[43,50,55,59],[45,52,57,60],[41,48,53,57]];function updateTireSound(intensity){if(!audio||!skidGain||!skidFilter||!skidScreechGain)return;const level=save.sound&&running?clamp(intensity,0,1):0;const wobble=Math.sin(elapsed*23)*180+Math.sin(elapsed*41)*75+Math.sin(elapsed*67)*28;const chatter=.78+.22*Math.sin(elapsed*53)*Math.sin(elapsed*17);skidFilter.frequency.setTargetAtTime(1250+level*1050+wobble,audio.currentTime,.035);skidFilter.Q.setTargetAtTime(3.2+level*1.8,audio.currentTime,.045);skidGain.gain.setTargetAtTime(Math.pow(level,1.35)*.026*chatter,audio.currentTime,.055);skidScreechFilter.frequency.setTargetAtTime(2350+level*1250+wobble*.72+Math.sin(elapsed*13)*160,audio.currentTime,.045);skidScreechFilter.Q.setTargetAtTime(5.5+level*2.5,audio.currentTime,.055);skidScreechGain.gain.setTargetAtTime(Math.pow(level,1.25)*.012*chatter,audio.currentTime,.06)}function updateBoostSound(active,speed){if(!audio||!boostOsc||!boostGainNode)return;const on=active&&save.sound&&running;boostOsc.frequency.setTargetAtTime(150+speed*7+Math.sin(elapsed*31)*22,audio.currentTime,.045);boostGainNode.gain.setTargetAtTime(on?.028:0,audio.currentTime,.06)}
function updateSiren(){if(!audio||!sirenOsc||!sirenGain)return;const active=save.sound&&running&&police.length>0;const pitch=690+(Math.sin(elapsed*5.2)>0?330:0);sirenOsc.frequency.setTargetAtTime(pitch,audio.currentTime,.055);sirenGain.gain.setTargetAtTime(active?.032:0,audio.currentTime,.12)}function stopSiren(){if(audio&&boostGainNode)boostGainNode.gain.setTargetAtTime(0,audio.currentTime,.05);if(audio&&sirenGain)sirenGain.gain.setTargetAtTime(0,audio.currentTime,.06);if(audio&&skidGain)skidGain.gain.setTargetAtTime(0,audio.currentTime,.06);if(audio&&skidScreechGain)skidScreechGain.gain.setTargetAtTime(0,audio.currentTime,.06)}function startAudio(){if(!save.sound)return;try{if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();sfxBus=audio.createGain();sfxBus.gain.value=save.sfxVol??1;sfxBus.connect(audio.destination);osc=audio.createOscillator();volume=audio.createGain();osc.type='triangle';osc.frequency.value=45;volume.gain.value=0;osc.connect(volume);volume.connect(sfxBus);osc.start();sirenOsc=audio.createOscillator();sirenGain=audio.createGain();sirenOsc.type='sawtooth';sirenOsc.frequency.value=720;sirenGain.gain.value=0;sirenOsc.connect(sirenGain);sirenGain.connect(sfxBus);sirenOsc.start();boostOsc=audio.createOscillator();boostGainNode=audio.createGain();boostOsc.type='sawtooth';boostOsc.frequency.value=160;boostGainNode.gain.value=0;const boostFilter=audio.createBiquadFilter();boostFilter.type='bandpass';boostFilter.frequency.value=900;boostFilter.Q.value=1.4;boostOsc.connect(boostFilter);boostFilter.connect(boostGainNode);boostGainNode.connect(sfxBus);boostOsc.start();const noiseBuffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),noiseData=noiseBuffer.getChannelData(0);for(let i=0;i<noiseData.length;i++)noiseData[i]=Math.random()*2-1;skidNoise=audio.createBufferSource();skidNoise.buffer=noiseBuffer;skidNoise.loop=true;skidFilter=audio.createBiquadFilter();skidFilter.type='bandpass';skidFilter.frequency.value=1500;skidFilter.Q.value=2;skidGain=audio.createGain();skidGain.gain.value=0;skidNoise.connect(skidFilter);skidFilter.connect(skidGain);skidGain.connect(sfxBus);skidScreechFilter=audio.createBiquadFilter();skidScreechFilter.type='bandpass';skidScreechFilter.frequency.value=2600;skidScreechFilter.Q.value=6;skidScreechGain=audio.createGain();skidScreechGain.gain.value=0;skidNoise.connect(skidScreechFilter);skidScreechFilter.connect(skidScreechGain);skidScreechGain.connect(sfxBus);skidNoise.start()}audio.resume()}catch{}}
function musicNote(freq,type,gain,duration,when,filter=0){if(!audio||!menuMusicBus)return;const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,when);g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(gain,when+.012);g.gain.exponentialRampToValueAtTime(.0001,when+duration);if(filter){const f=audio.createBiquadFilter();f.type='lowpass';f.frequency.value=filter;o.connect(f);f.connect(g)}else o.connect(g);g.connect(menuMusicBus);o.start(when);o.stop(when+duration+.025)}
function musicNoise(when,duration,gain,highpass){if(!audio||!menuMusicBus)return;const n=audio.createBufferSource(),b=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;n.buffer=b;const f=audio.createBiquadFilter(),g=audio.createGain();f.type='highpass';f.frequency.value=highpass;g.gain.setValueAtTime(gain,when);g.gain.exponentialRampToValueAtTime(.0001,when+duration);n.connect(f);f.connect(g);g.connect(menuMusicBus);n.start(when);n.stop(when+duration)}
function scheduleFunkStep(step,when){const beat=step%16,bar=Math.floor(step/16)%4,root=funkBass[beat];if(beat%4===0){const kick=audio.createOscillator(),kg=audio.createGain();kick.type='sine';kick.frequency.setValueAtTime(115,when);kick.frequency.exponentialRampToValueAtTime(43,when+.13);kg.gain.setValueAtTime(.24,when);kg.gain.exponentialRampToValueAtTime(.001,when+.19);kick.connect(kg);kg.connect(menuMusicBus);kick.start(when);kick.stop(when+.2)}if(beat===4||beat===12){musicNoise(when,.16,.12,900)}if(beat%2===0)musicNoise(when,.045,.025,6500);if([2,6,10,14].includes(beat)){const bassFreq=440*Math.pow(2,(root-69)/12);musicNote(bassFreq,'sawtooth',.105,.19,when,420);musicNote(bassFreq*2,'triangle',.035,.13,when+.018,900)}if([3,7,11,15].includes(beat)){const chord=funkChords[bar];for(const note of chord)musicNote(440*Math.pow(2,(note-69)/12),'sawtooth',.022,.105,when,1700)}if(beat===0||beat===8){const chord=funkChords[bar];for(const note of chord)musicNote(440*Math.pow(2,(note-69)/12),'triangle',.018,.22,when+.02,1250)}}
function syncMusicButton(){const b=$('menu-music');if(b)b.textContent=menuMusicEnabled?'♫ Musique : activée':'♫ Activer la musique'}
function startMenuMusic(){if(!menuMusicEnabled||!save.sound)return;try{startAudio();if(!audio)return;if(audio.state==='suspended')audio.resume();if(!menuMusicBus){menuMusicBus=audio.createGain();menuMusicBus.gain.value=0;menuMusicBus.connect(audio.destination)}menuMusicBus.gain.cancelScheduledValues(audio.currentTime);menuMusicBus.gain.setTargetAtTime((running?.42:.72)*(save.musicVol??1),audio.currentTime,.25);if(menuMusicTimer)return;menuMusicStep=0;menuMusicNext=audio.currentTime+.08;menuMusicTimer=setInterval(()=>{if(!menuMusicEnabled||!save.sound||!audio)return;const stepTime=funkBeat/4;if(menuMusicNext<audio.currentTime-.25)menuMusicNext=audio.currentTime+.05;while(menuMusicNext<audio.currentTime+.12){scheduleFunkStep(menuMusicStep,menuMusicNext);menuMusicNext+=stepTime;menuMusicStep=(menuMusicStep+1)%64}},25)}catch(e){console.warn('Musique indisponible',e)}}
function ensureMusicFromGesture(){if(menuMusicEnabled&&save.sound)startMenuMusic()}
addEventListener('pointerdown',ensureMusicFromGesture,{passive:true});addEventListener('touchstart',ensureMusicFromGesture,{passive:true});addEventListener('keydown',ensureMusicFromGesture);
function stopMenuMusic(){if(menuMusicTimer){clearInterval(menuMusicTimer);menuMusicTimer=0}if(audio&&menuMusicBus){menuMusicBus.gain.cancelScheduledValues(audio.currentTime);menuMusicBus.gain.setTargetAtTime(0,audio.currentTime,.12)}}
function toggleMenuMusic(){menuMusicEnabled=!menuMusicEnabled;save.music=menuMusicEnabled;if(menuMusicEnabled){save.sound=true;startMenuMusic()}else stopMenuMusic();persist();syncMusicButton()}
function sfx(f,t){if(!audio||!save.sound)return;let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(.065,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+t);o.connect(g);g.connect(sfxBus||audio.destination);o.start();o.stop(audio.currentTime+t)}function dinosaurGrowl(){if(!save.sound)return;try{if(!audio)startAudio();if(!audio)return;if(audio.state==='suspended'){audio.resume().then(()=>dinosaurGrowl()).catch(()=>{});return}const now=audio.currentTime,duration=.52,source=audio.createBufferSource(),buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++){const t=i/data.length;data[i]=(Math.random()*2-1)*(1-t)*(.72+.28*Math.sin(t*18));}source.buffer=buffer;const low=audio.createBiquadFilter(),mid=audio.createBiquadFilter(),gain=audio.createGain(),tone=audio.createOscillator(),toneGain=audio.createGain();low.type='lowpass';low.frequency.setValueAtTime(560,now);low.frequency.exponentialRampToValueAtTime(145,now+duration);mid.type='peaking';mid.frequency.value=210;mid.Q.value=.8;mid.gain.value=9;gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.14,now+.06);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);source.connect(low);low.connect(mid);mid.connect(gain);gain.connect(sfxBus||audio.destination);tone.type='sawtooth';tone.frequency.setValueAtTime(88,now);tone.frequency.exponentialRampToValueAtTime(42,now+duration);toneGain.gain.setValueAtTime(.0001,now);toneGain.gain.exponentialRampToValueAtTime(.045,now+.045);toneGain.gain.exponentialRampToValueAtTime(.0001,now+duration);tone.connect(toneGain);toneGain.connect(sfxBus||audio.destination);source.start(now);source.stop(now+duration);tone.start(now);tone.stop(now+duration)}catch(error){console.warn('Grognement du dinosaure indisponible',error)}}
function impact(amount){if(player.impact>0||player.roll)return;const impactSpeed=Math.abs(player.v);player.hp=Math.max(0,player.hp-amount);player.hpRegenDelay=5;player.impact=.72;if(impactSpeed>=17&&player.rollCooldown<=0){const side=Math.sign(Math.sin(player.a)*.7+Math.cos(player.a)*.3)||1;player.roll={elapsed:0,duration:1.18,spin:side*TAU*(impactSpeed>=31?1.5:1),lift:9};player.rollCooldown=2.1;player.v=Math.max(8,impactSpeed*.58);sfx(72,.24);setTimeout(()=>sfx(118,.18),90)}else player.v*=-.22;player.vx=Math.cos(player.a)*player.v;player.vy=Math.sin(player.a)*player.v;player.slip=0;player.drifting=false;player.boosting=false;sfx(95,.15);if(mode==='free'&&amount>3){heat=clamp(heat+1,0,5);heatTimer=25;syncPolice()}}
function driveNPC(n,dt){
  let a=map.nodes[n.from],b=map.nodes[n.to],l=dist(a,b)||1;
  let npcTarget=n.type==='cop'?n.targetSpeed:(n.baseSpeed||n.targetSpeed||8);
  {const ea=terrainElevationAt(a),eb=terrainElevationAt(b);
   if(ea!=null&&eb!=null){const g=((eb+(b.junctionLevel||0)*World.LEVEL_HEIGHT)-(ea+(a.junctionLevel||0)*World.LEVEL_HEIGHT))/l;npcTarget*=clamp(1-g*1.15,.55,1.3)}}
  // Congestion douce : on ne traverse pas le véhicule de devant.
  if(n.type!=='cop'){
    for(const other of traffic){
      if(other===n||Math.abs((other.level||0)-(n.level||0))>.6)continue;
      const dx=other.x-n.x,dy=other.y-n.y,d=Math.hypot(dx,dy);
      if(d>2&&d<11&&(Math.cos(n.a)*dx+Math.sin(n.a)*dy)/d>.82){
        npcTarget=Math.min(npcTarget,Math.max(1.6,other.speed*.92));
      }
    }
    // Piéton en traversée juste devant : freinage courtois.
    for(const ped of pedestrians){
      if(ped.state!=='cross'||Math.abs((ped.level||0)-(n.level||0))>.6)continue;
      const dx=ped.x-n.x,dy=ped.y-n.y,d=Math.hypot(dx,dy);
      if(d>2&&d<17&&(Math.cos(n.a)*dx+Math.sin(n.a)*dy)/d>.75)npcTarget=Math.min(npcTarget,2.2);
    }
  }
  n.speed=lerp(n.speed,npcTarget,Math.min(1,dt*2));
  n.t+=n.speed*dt/l;
  // Transitions de nœud, connecteurs de niveau inclus : un connecteur
  // est un point (même position, autre niveau), on le traverse dans le
  // même pas sans changer de cap. Aucun lien n'existe entre le pont et
  // la route du dessous à un croisement dénivelé : pas de virage fantôme.
  for(let guard=0;n.t>=1&&guard<5;guard++){
    let old=n.from;n.from=n.to;n.t=0;
    const node=map.nodes[n.from];
    let options=node.links.filter(v=>v.to!==old);
    let chosen=null;
    if(n.type==='cop'){
      let goal=nearNode(player,player.level);
      n.route=path(n.from,goal);
      const nextId=n.route[0];
      chosen=node.links.find(v=>v.to===nextId)||pick(options.length?options:node.links);
      n.targetSpeed=23+heat*3;
    }else chosen=pick(options.length?options:node.links);
    if(!chosen){n.to=old;n.edge=null;break}
    n.to=chosen.to;n.edge=chosen.connector?null:chosen.e;
    if(n.edge&&n.type!=='cop')n.baseSpeed=World.trafficSpeedForEdge(n.edge,densityAt(map.nodes[n.from]),currentWeather().grip)*(.85+rand()*.3);
    a=map.nodes[n.from];b=map.nodes[n.to];l=dist(a,b)||1;
    if(l>1)break;
    n.t=1; // connecteur : enchaîner immédiatement sur le segment suivant
  }
  a=map.nodes[n.from];b=map.nodes[n.to];
  if(n.edge)n.level=World.edgeSurfaceLevel(n.edge,n.from===n.edge.a?n.t:1-n.t);
  else if(n.level==null)n.level=b.junctionLevel||0;
  let a0=l>1?angle(a,b):n.a;
  n.a+=wrap(a0-n.a)*Math.min(1,dt*8);
  let off=(n.type==='cop'?.8:2)*World.trafficOffsetSign(territoryConfig?.countryCode);
  n.x=lerp(a.x,b.x,n.t)-Math.sin(a0)*off;
  n.y=lerp(a.y,b.y,n.t)+Math.cos(a0)*off;
}
function step(dt){elapsed+=dt;streamTimer-=dt;if(streamTimer<=0){streamTimer=.8;updateStreaming();updateTerrain();manageStreetLife();refreshRealWeather()}clock=(clock+dt*.017)%24;player.impact=Math.max(0,player.impact-dt);if(player.hp<100){if(player.hpRegenDelay>0)player.hpRegenDelay=Math.max(0,player.hpRegenDelay-dt);else player.hp=Math.min(100,player.hp+1.5*dt)}player.rollCooldown=Math.max(0,(player.rollCooldown||0)-dt);if(player.roll){player.roll.elapsed+=dt;if(player.roll.elapsed>=player.roll.duration)player.roll=null}let c=cars[save.car],previousSpeed=Math.abs(player.v);
let pad=navigator.getGamepads?.()[0];
let gas=!player.roll&&(keys.up||touchThrottle>.08||pad?.buttons[7]?.pressed),brake=!player.roll&&(keys.down||touchThrottle<-.08||pad?.buttons[6]?.pressed),steer=player.roll?0:(keys.right?1:0)-(keys.left?1:0);
if(!player.roll&&Math.abs(touchSteer)>.035)steer=touchSteer;
if(!player.roll&&pad&&Math.abs(pad.axes[0])>.15)steer=pad.axes[0];
let handInput=!player.roll&&(keys.hand||pad?.buttons[1]?.pressed||pad?.buttons[5]?.pressed);
if(touchBoostLatch&&(player.boost<=0||brake))touchBoostLatch=false;
let boostInput=!player.roll&&(keys.boost||touchBoostLatch||pad?.buttons[0]?.pressed);
// Dérive assistée : seulement quand la direction vient du joystick tactile,
// pour ne pas changer la conduite clavier/manette. 2 pouces suffisent.
let assistDriftInput=!player.roll&&save.driftAssist!==false&&Math.abs(touchSteer)>.035&&steer===touchSteer&&!(pad&&Math.abs(pad.axes[0])>.15);
if(player.vx==null){player.vx=Math.cos(player.a)*player.v;player.vy=Math.sin(player.a)*player.v}
const wasBoosting=!!player.boosting,wasDrifting=!!player.drifting;
const travelHeading=Math.hypot(player.vx||0,player.vy||0)>2?Math.atan2(player.vy,player.vx):player.a;
// Route courante par continuité verticale : sous le pont on reste sur
// la route du dessous, sur le tablier on y reste, en tunnel on y entre.
const roadInfo=roadInfoAt(player,{level:player.level||0,heading:travelHeading,speed:previousSpeed,edge:player.road});
const road=roadInfo?.edge||null;
updatePlayerLevel(roadInfo,dt);
let grade=surfaceGrade(roadInfo,travelHeading);
player.grade=grade;
const drive=World.driveStep(player,{steer,gas,brake,hand:handInput,boost:boostInput,assistDrift:assistDriftInput},c,{road:!!road,rain:currentWeather().wetness>.3,grip:currentWeather().grip,roll:!!player.roll,grade},dt);
player.a=drive.a;player.vx=drive.vx;player.vy=drive.vy;player.v=drive.v;player.slip=drive.slip;player.drifting=drive.drifting;player.boosting=drive.boosting;player.boost=drive.boost;player.assistDrift=drive.assistDrift;player.assistSign=drive.assistSign;player.assistTimer=drive.assistTimer;
boostFx=clamp(boostFx+((drive.boosting?1:0)-boostFx)*Math.min(1,dt*7),0,1);
if(drive.boosting&&!wasBoosting)sfx(520,.16);
if(drive.drifting){player.driftTime=(player.driftTime||0)+dt;player.driftGain=(player.driftGain||0)+(drive.boostGain||0)}
else if(wasDrifting){if(player.driftTime>1.1&&player.driftGain>7)notify('Dérive propre ! +'+Math.round(player.driftGain)+' boost');player.driftTime=0;player.driftGain=0}
if((gas||drive.boosting)&&previousSpeed<2.5&&drive.speed>=2.5&&launchCooldown<=0){launchSqueal=.34;launchCooldown=.8}
launchSqueal=Math.max(0,launchSqueal-dt);launchCooldown=Math.max(0,launchCooldown-dt);
const slipIntensity=clamp((Math.abs(drive.slip)-.07)/.5,0,1)*clamp((drive.speed-6)/16,0,1);
updateTireSound(Math.max(slipIntensity,launchSqueal/.34*.82));
updateBoostSound(drive.boosting,drive.speed);
// Traces de pneus, fumée cartoon et étincelles de boost (plafonds stricts).
for(let i=skidMarks.length-1;i>=0;i--){skidMarks[i].life-=dt;if(skidMarks[i].life<=0)skidMarks.splice(i,1)}
for(let i=driveParticles.length-1;i>=0;i--){const q=driveParticles[i];q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=q.grow*dt;if(q.life<=0)driveParticles.splice(i,1)}
const rearX=player.x-Math.cos(player.a)*1.7,rearY=player.y-Math.sin(player.a)*1.7;
if(drive.speed>9&&Math.abs(drive.slip)>.17&&!player.roll){
  const sideX=-Math.sin(player.a)*.85,sideY=Math.cos(player.a)*.85;
  const left={x:rearX+sideX,y:rearY+sideY},right={x:rearX-sideX,y:rearY-sideY};
  if(lastSkidPoint&&dist(lastSkidPoint.left,left)>.65){
    skidMarks.push({x1:lastSkidPoint.left.x,y1:lastSkidPoint.left.y,x2:left.x,y2:left.y,life:14,level:player.level||0});
    skidMarks.push({x1:lastSkidPoint.right.x,y1:lastSkidPoint.right.y,x2:right.x,y2:right.y,life:14,level:player.level||0});
    if(skidMarks.length>440)skidMarks.splice(0,skidMarks.length-440);
    lastSkidPoint={left,right};
  }else if(!lastSkidPoint)lastSkidPoint={left,right};
  if(driveParticles.length<150&&Math.random()<.75)driveParticles.push({x:rearX+(Math.random()-.5)*1.6,y:rearY+(Math.random()-.5)*1.6,vx:-drive.vx*.08+(Math.random()-.5)*2,vy:-drive.vy*.08+(Math.random()-.5)*2,life:.55+Math.random()*.5,max:1.05,r:.7,grow:2.6,kind:'smoke',level:player.level||0});
const wsStep=currentWeather();
if(wsStep.wetness>.3&&drive.speed>9&&driveParticles.length<170){
  // Gerbes d'eau / neige derrière les roues, plafonnées.
  for(let i=0;i<2;i++)driveParticles.push({x:rearX+(Math.random()-.5)*1.7,y:rearY+(Math.random()-.5)*1.7,
    vx:-drive.vx*.22+(Math.random()-.5)*3,vy:-drive.vy*.22+(Math.random()-.5)*3,
    life:.32+Math.random()*.3,max:.62,r:.55,grow:2.2,kind:wsStep.kind==='snow'?'snowspray':'spray',level:player.level||0});
}
}else lastSkidPoint=null;
if(drive.boosting&&driveParticles.length<170){
  for(let i=0;i<2;i++)driveParticles.push({x:rearX-Math.cos(player.a)*.8+(Math.random()-.5)*.7,y:rearY-Math.sin(player.a)*.8+(Math.random()-.5)*.7,vx:-Math.cos(player.a)*(9+Math.random()*7),vy:-Math.sin(player.a)*(9+Math.random()*7),life:.22+Math.random()*.2,max:.42,r:.32,grow:-.4,kind:'spark',level:player.level||0});
}
let next={x:player.x+drive.dx,y:player.y+drive.dy};
const structureWall=constrainToStructure(next,roadInfo);
if(structureWall){
  next=structureWall.position;
  const lateral=player.vx*structureWall.nx+player.vy*structureWall.ny;
  if(lateral>0){player.vx-=lateral*structureWall.nx;player.vy-=lateral*structureWall.ny;
    player.v=Math.hypot(player.vx,player.vy)*(Math.cos(player.a)*player.vx+Math.sin(player.a)*player.vy<0?-1:1);
    if(lateral>7&&!player.roll)impact(clamp(lateral*.5,1,12));else if(lateral>3)sfx(95,.12);}
}
let wall=resolveBuildingImpact(player,next);
if(wall){player.x=wall.position.x;player.y=wall.position.y;const dot=player.vx*wall.nx+player.vy*wall.ny,rx=(player.vx-2*dot*wall.nx)*.42,ry=(player.vy-2*dot*wall.ny)*.42;player.a=Math.atan2(ry,rx);player.v=Math.max(3,Math.hypot(rx,ry));player.vx=Math.cos(player.a)*player.v;player.vy=Math.sin(player.a)*player.v;player.slip=0;player.drifting=false;if(!player.roll)impact(clamp(player.v*.55,1,25));else sfx(95,.15)}
else if(collides(next)){if(!player.roll){impact(clamp(Math.abs(player.v)*.55,1,25));player.v*=.5;player.vx*=.5;player.vy*=.5}else{player.v*=.35;player.vx*=.35;player.vy*=.35}}
else{player.x=next.x;player.y=next.y;save.km+=drive.speed*dt/1000}
{ // Dos-d'âne : si le sol retombe vite sous la voiture à vitesse élevée,
  // elle décolle légèrement puis retombe (gravité arcade, ombre au sol).
  const elev=roadInfo?surfaceElevationAt(road,player,roadInfo.t):terrainElevationAt(player);
  if(elev!=null&&!road?.tunnel){
    if(player.groundElev!=null&&dt>0){
      const groundVel=(elev-player.groundElev)/dt;
      if(!(player.airH>0)&&drive.speed>15&&player.groundVel>2.2&&groundVel<player.groundVel-2.4)
        player.airV=Math.min(4.6,player.groundVel*.52);
      player.groundVel=lerp(player.groundVel||0,groundVel,.35);
    }
    player.groundElev=elev;
  }
  if(player.airH>0||player.airV>0){
    player.airV-=17*dt;player.airH+=player.airV*dt;
    if(player.airH<=0){player.airH=0;player.airV=0}
  }
}
checkDinosaurRewards();updatePedestrians(dt);for(let n of [...traffic,...police]){driveNPC(n,dt);if(!player.roll&&Math.abs((n.level||0)-(player.level||0))<.6&&dist(n,player)<3.8){if(n.type==='cop'){impact(7);heatTimer=20}else if(Math.abs(player.v)>7)impact(5+Math.abs(player.v)*.28)}}for(let i=0;i<traffic.length;i++)if(dist(traffic[i],player)>600)traffic[i]=makeNPC('car',trafficEdgesNear(150,460));if(road&&Math.abs(player.v)>43&&mode==='free'&&heat===0){heat=1;heatTimer=25;syncPolice();notify('Défi arcade : patrouilles virtuelles actives')}if(mode==='free'&&heat){let close=police.some(n=>Math.abs((n.level||0)-(player.level||0))<.8&&dist(n,player)<50);if(!close)heatTimer-=dt;else heatTimer=Math.max(heatTimer,5);if(heatTimer<=0){heat=0;syncPolice();reward(60,'Poursuite terminée')}}if(mode==='pursuit'&&mission){mission.time-=dt;if(elapsed>15&&heat<5&&Math.floor(elapsed/15)+2>heat){heat=Math.floor(elapsed/15)+2;syncPolice()}if(mission.time<=0)complete('Défi survie réussi',250)}else if(mission){mission.time-=dt;let target=map.nodes[mission.target];if(dist(player,target)<11&&Math.abs((target.junctionLevel??target.level??0)-(player.level||0))<.75){let n=nearNode(player,player.level);if(mission.type==='courier'){if(mission.phase===0){mission.phase=1;mission.target=chooseTarget(n,250);mission.time+=30;notify('Colis chargé !')}else complete('Livraison réussie',180)}else{mission.done++;if(mission.done>=3)complete('Chrono terminé',220);else{mission.target=chooseTarget(n,210);mission.time+=25;notify('Point de contrôle '+mission.done+'/3')}}}if(mission.time<=0&&running)fail('Temps écoulé')}if(player.hp<=0&&running)fail('Véhicule hors service');if(audio&&volume){osc.frequency.setTargetAtTime(38+Math.abs(player.v)*3+(player.boosting?55:0),audio.currentTime,.1);volume.gain.setTargetAtTime(save.sound?.023+Math.abs(player.v)*.0004+(player.boosting?.012:0):0,audio.currentTime,.1)}updateSiren()}
function poly(points,fill,stroke,width=1){if(!points.length)return;ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(let p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
let z=1,tilt=.72,cr=1,sr=0;
// Projection 2,5D + relief : par défaut le point est posé sur le terrain
// réel (altitude relative à la caméra, exagération réglable). baseAbs
// permet de caler un objet sur une altitude visuelle imposée (bâtiment
// sur pente, tablier de pont, surface d'eau) au lieu du sol local.
function project(p,h=0,baseAbs=null){let a=p.x-cam.x,b=p.y-cam.y;const ground=baseAbs==null?terrainHeightAt(p):baseAbs;return{x:W/2+(a*cr-b*sr)*z,y:H*.53+(a*sr+b*cr)*z*tilt-(ground+h)*z*(1-tilt*.38)}}
function line(a,b,color,width,dash=[]){let A=project(a),B=project(b);ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}function lineAt(a,b,h,color,width,dash=[]){
  // Subdivisée pour que la route épouse les crêtes et les creux du relief.
  const len=dist(a,b),steps=Math.max(1,Math.min(28,Math.ceil(len/26)));
  ctx.beginPath();
  for(let i=0;i<=steps;i++){const q=project({x:lerp(a.x,b.x,i/steps),y:lerp(a.y,b.y,i/steps)},h);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y)}
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
}
// Segment à altitude visuelle imposée aux deux extrémités (tablier de pont :
// il enjambe le creux au lieu de descendre dedans).
function lineDeck(a,b,hA,hB,color,width,dash=[]){
  const len=dist(a,b),steps=Math.max(1,Math.min(28,Math.ceil(len/26)));
  ctx.beginPath();
  for(let i=0;i<=steps;i++){const t=i/steps,q=project({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)},0,lerp(hA,hB,t));if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y)}
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
}
// Hauteur visuelle de surface d'un segment à t (relative caméra) :
// tablier calé sur ses extrémités, rampe/tunnel suivant le terrain.
function edgeSurfaceAbs(e,t){
  const offset=World.edgeSurfaceLevel(e,t)*World.LEVEL_HEIGHT;
  if(e.bridge)return lerp(terrainHeightAt(e.A),terrainHeightAt(e.B),t)+offset;
  return terrainHeightAt({x:lerp(e.A.x,e.B.x,t),y:lerp(e.A.y,e.B.y,t)})+offset;
}
// Segment dessiné en suivant son profil de surface (rampe, tablier,
// tunnel). clipRadius > 0 : découpe autour du joueur, pour ne pas le
// perdre de vue quand le tablier/toit passe au-dessus de lui.
function lineSurface(e,color,width,dash=[],clipRadius=0,offsetSide=0){
  const len=e.l||dist(e.A,e.B),steps=Math.max(1,Math.min(40,Math.ceil(len/13)));
  const dx=e.B.x-e.A.x,dy=e.B.y-e.A.y,nx=-dy/(len||1)*offsetSide,ny=dx/(len||1)*offsetSide;
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);
  let pen=false;
  ctx.beginPath();
  for(let i=0;i<=steps;i++){
    const t=i/steps,p={x:lerp(e.A.x,e.B.x,t)+nx,y:lerp(e.A.y,e.B.y,t)+ny};
    if(clipRadius&&i<steps){
      const tm=(i+.5)/steps,mid={x:lerp(e.A.x,e.B.x,tm)+nx,y:lerp(e.A.y,e.B.y,tm)+ny};
      if(dist(mid,player)<clipRadius){pen=false;continue}
    }
    const q=project(p,0,edgeSurfaceAbs(e,t));
    if(pen)ctx.lineTo(q.x,q.y);else{ctx.moveTo(q.x,q.y);pen=true}
  }
  ctx.stroke();ctx.setLineDash([]);
}
function drawPortal(e,atStart){
  // Portail de tunnel : arche cartoon à l'extrémité au sol.
  const p=atStart?e.A:e.B,other=atStart?e.B:e.A;
  const dx=other.x-p.x,dy=other.y-p.y,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
  const half=e.width*.62;
  const left=project({x:p.x+nx*half,y:p.y+ny*half});
  const right=project({x:p.x-nx*half,y:p.y-ny*half});
  const top=project(p,World.LEVEL_HEIGHT*.95);
  ctx.strokeStyle='#2c3436';ctx.lineWidth=Math.max(2.4,z*.8);ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(left.x,left.y);ctx.quadraticCurveTo(top.x,top.y,right.x,right.y);ctx.stroke();
  ctx.strokeStyle='#e8dcc0';ctx.lineWidth=Math.max(1,z*.3);
  ctx.beginPath();ctx.moveTo(left.x,left.y);ctx.quadraticCurveTo(top.x,top.y-2*z,right.x,right.y);ctx.stroke();
}
function screenVisible(p,r){let q=project(p);return q.x>-r&&q.x<W+r&&q.y>-r&&q.y<H+r}
function roadSegmentVisible(e,margin=160){const a=project(e.A),b=project(e.B),r=margin+Math.max(1,e.width*z*.6);return Math.max(a.x,b.x)>=-r&&Math.min(a.x,b.x)<=W+r&&Math.max(a.y,b.y)>=-r&&Math.min(a.y,b.y)<=H+r}
// ---- Bâtiments réalistes : textures procédurales, soleil, LOD ------------
// Patterns canvas partagés et bornés (matériau + couleur), aucun asset externe.
const buildingPatterns = new Map();
function materialPattern(material, color) {
  const key = material + ':' + color;
  let pattern = buildingPatterns.get(key);
  if (pattern) return pattern;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 56;
  const g = tile.getContext('2d');
  const dark = World.shadeHex(color, .6), light = World.shadeHex(color, 1.24), mid = World.shadeHex(color, .86); // motifs cartoon contrastés
  g.fillStyle = color; g.fillRect(0, 0, 56, 56);
  g.strokeStyle = dark; g.fillStyle = dark; g.lineWidth = 1.4;
  if (material === 'tiles' || material === 'slate') {
    const rowH = material === 'tiles' ? 11 : 13, colW = material === 'tiles' ? 14 : 18;
    for (let y = 0, row = 0; y < 56; y += rowH, row++) {
      g.fillStyle = row % 2 ? mid : color; g.fillRect(0, y, 56, rowH);
      g.beginPath(); g.moveTo(0, y + rowH); g.lineTo(56, y + rowH); g.stroke();
      for (let x = (row % 2) * colW / 2 - colW; x < 56; x += colW) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + rowH); g.stroke();
        if (material === 'tiles') { g.beginPath(); g.arc(x + colW / 2, y + rowH, colW / 2.4, Math.PI, 0); g.stroke(); }
      }
    }
  } else if (material === 'brick' || material === 'stone') {
    const rowH = material === 'brick' ? 8 : 14, colW = material === 'brick' ? 18 : 26;
    g.strokeStyle = light;
    for (let y = 0, row = 0; y < 56; y += rowH, row++) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(56, y); g.stroke();
      for (let x = (row % 2) * colW / 2 - colW; x < 56; x += colW) {
        g.fillStyle = (row + Math.round(x / colW)) % 3 ? color : mid;
        g.fillRect(x + 1, y + 1, colW - 2, rowH - 2);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + rowH); g.stroke();
      }
    }
  } else if (material === 'glass') {
    const grad = g.createLinearGradient(0, 0, 56, 56);
    grad.addColorStop(0, light); grad.addColorStop(.45, color); grad.addColorStop(.55, dark); grad.addColorStop(1, mid);
    g.fillStyle = grad; g.fillRect(0, 0, 56, 56);
    g.strokeStyle = '#e8f2f455';
    for (let x = 0; x <= 56; x += 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 56); g.stroke(); }
    for (let y = 0; y <= 56; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(56, y); g.stroke(); }
  } else if (material === 'metal' || material === 'wood') {
    for (let x = 0; x < 56; x += material === 'metal' ? 9 : 12) {
      g.fillStyle = (x / 9) % 2 ? mid : color; g.fillRect(x, 0, material === 'metal' ? 9 : 12, 56);
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 56); g.stroke();
    }
  } else { // crépi, béton, gravier, végétal : grain déterministe
    const grain = material === 'gravel' ? 260 : material === 'vegetal' ? 150 : 90;
    for (let i = 0; i < grain; i++) {
      const x = World.hash01(key + ':x' + i) * 56, y = World.hash01(key + ':y' + i) * 56;
      g.fillStyle = i % 3 ? dark : light;
      g.globalAlpha = material === 'vegetal' ? .5 : .28;
      g.beginPath(); g.arc(x, y, material === 'vegetal' ? 2.6 : 1.3, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  pattern = ctx.createPattern(tile, 'repeat');
  if (buildingPatterns.size > 64) buildingPatterns.delete(buildingPatterns.keys().next().value);
  buildingPatterns.set(key, pattern);
  return pattern;
}
let buildingSunCache = { key: '', sun: null };
// Pseudo-aléatoire entier rapide et stable (évite les hash de chaînes par fenêtre).
function seeded01(seed, n) { let h = (seed ^ Math.imul(n + 1, 2654435761)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
function currentSun() {
  const ll = weatherLatLon();
  const lat = ll?.lat ?? territoryConfig?.center?.latitude ?? 43;
  const doy = weatherMonthDay().doy;
  const solarOffset = ll ? ll.lon / 15 - (weatherUtcOffset ?? Math.round(ll.lon / 15)) : 0;
  const key = Math.round(clock * 4) + ':' + Math.round(lat) + ':' + doy + ':' + solarOffset.toFixed(2);
  if (buildingSunCache.key !== key) buildingSunCache = { key, sun: World.sunVector(clock, lat, doy, solarOffset) };
  return buildingSunCache.sun;
}
function mixHex(a,b,t){
  const pa=parseInt(String(a).slice(1),16),pb=parseInt(String(b).slice(1),16);
  const ch=sh=>Math.round(((pa>>sh)&255)*(1-t)+((pb>>sh)&255)*t);
  return '#'+[ch(16),ch(8),ch(0)].map(v=>v.toString(16).padStart(2,'0')).join('');
}
function seasonGround(ws){
  const season=ws.season||World.seasonFor(43,6);
  const snow=clamp(ws.snowCover||0,0,1);
  const gs=World.groundSurfaceStyle(ws);
  return {
    grass:World.shadeHex(mixHex(season.grass,'#eef3f2',snow*.82),gs.groundShade),
    park:World.shadeHex(mixHex(season.park,'#eef3f2',snow*.82),gs.parkShade),
    forest:World.shadeHex(mixHex(season.forest,'#dfe9e4',snow*.45),gs.parkShade),
    tree:season.tree,season,snow,style:gs
  };
}
function drawSky(ws,sun){
  const elev=sun.elevation;
  const top=elev<-.12?'#0a1730':elev<.08?'#4a4a72':ws.cloudCover>.75?'#7d8b96':'#79b5d6';
  const horizon=elev<-.12?'#16283f':elev<.08?'#e8906a':ws.cloudCover>.75?'#a8b2b2':'#cfe8dd';
  const grad=ctx.createLinearGradient(0,0,0,H*.55);
  grad.addColorStop(0,top);grad.addColorStop(1,horizon);
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  if(elev<-.05&&ws.cloudCover<.75){
    ctx.fillStyle='#ffffffcc';
    const stars=Math.round(70*(1-ws.cloudCover)*adaptiveScale);
    for(let i=0;i<stars;i++){
      const x=(i*137.5)%W,y=(i*71.3)%(H*.42);
      ctx.globalAlpha=.35+((i*37)%10)/16;ctx.fillRect(x,y,1.6,1.6);
    }
    ctx.globalAlpha=1;
    ctx.fillStyle='#f4ecd2';ctx.beginPath();ctx.arc(W*.82,H*.13,17,0,TAU);ctx.fill();
    ctx.fillStyle=top;ctx.beginPath();ctx.arc(W*.82+8,H*.13-5,14,0,TAU);ctx.fill();
  }
  if(ws.cloudCover>.18){
    const clouds=Math.round((3+ws.cloudCover*7)*adaptiveScale);
    const drift=(elapsed*(2+ws.gustKmh*.12))%(W+260);
    ctx.fillStyle=elev<0?'rgba(40,52,74,.55)':'rgba(255,255,255,.5)';
    for(let i=0;i<clouds;i++){
      const cx=((i*263.7+drift)%(W+260))-130,cy=24+((i*53)%90);
      const r=26+((i*29)%34);
      ctx.beginPath();
      ctx.ellipse(cx,cy,r*1.7,r*.48,0,0,TAU);
      ctx.ellipse(cx-r*.7,cy+5,r,r*.4,0,0,TAU);
      ctx.ellipse(cx+r*.75,cy+4,r*1.05,r*.42,0,0,TAU);
      ctx.fill();
    }
  }
}
function drawWeatherOverlay(ws){
  const sun=currentSun();
  const night=sun.elevation<-.06||ws.forcedNight;
  ctx.fillStyle=night?'rgba(8,21,45,.34)':sun.elevation<.14?'rgba(251,178,115,.10)':'rgba(255,255,255,.02)';
  ctx.fillRect(0,0,W,H);
  if(ws.cloudCover>.55){ctx.fillStyle='rgba(70,84,96,'+(.10*ws.cloudCover)+')';ctx.fillRect(0,0,W,H)}
  const budget=World.weatherParticleBudget(ws.kind,ws.intensity,adaptiveScale);
  if(budget>0&&(ws.kind==='rain'||ws.kind==='drizzle'||ws.kind==='thunder'||ws.kind==='hail')){
    ctx.fillStyle='rgba(24,63,98,.14)';ctx.fillRect(0,0,W,H);
    const slant=clamp((ws.windKmh||0)/90,0,.55)*(ws.windDir>180?-1:1);
    ctx.strokeStyle=ws.kind==='hail'?'rgba(240,248,255,.85)':'rgba(185,222,243,.55)';
    ctx.lineWidth=ws.kind==='hail'?2:1;ctx.beginPath();
    for(let i=0;i<budget;i++){
      const x=(i*137.1+elapsed*(60+ws.gustKmh*2))%(W+40)-20;
      const y=(i*71.3+elapsed*(430+ws.intensity*260))%(H+30)-15;
      const len=ws.kind==='hail'?5:11+ws.intensity*9;
      ctx.moveTo(x,y);ctx.lineTo(x-slant*len,y+len);
    }
    ctx.stroke();
    // Éclaboussures au sol, bornées.
    ctx.strokeStyle='rgba(200,230,245,.4)';ctx.lineWidth=1;ctx.beginPath();
    const splashes=Math.round(budget*.35);
    for(let i=0;i<splashes;i++){
      const x=(i*173.7+Math.floor(elapsed*7)*61)%W,y=(i*97.3)%H;
      ctx.moveTo(x-3,y);ctx.lineTo(x,y-2.5);ctx.lineTo(x+3,y);
    }
    ctx.stroke();
  }
  if(budget>0&&ws.kind==='snow'){
    ctx.fillStyle='rgba(240,246,250,.16)';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(255,255,255,.88)';
    for(let i=0;i<budget;i++){
      const sway=Math.sin(elapsed*1.4+i*1.7)*14;
      const x=(i*149.3+elapsed*(14+ws.windKmh)+sway)%(W+30)-15;
      const y=(i*83.7+elapsed*(52+ws.intensity*55))%(H+24)-12;
      const r=1.1+((i*29)%10)/6;
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
    }
  }
  if(ws.kind==='fog'){
    const alpha=clamp(.16+ws.intensity*.34,0,.5);
    const grad=ctx.createLinearGradient(0,0,0,H);
    grad.addColorStop(0,'rgba(205,216,216,'+(alpha+.14)+')');
    grad.addColorStop(.55,'rgba(205,216,216,'+alpha+')');
    grad.addColorStop(1,'rgba(205,216,216,'+(alpha*.45)+')');
    ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    // Nappes qui dérivent, le centre reste lisible.
    ctx.fillStyle='rgba(225,235,235,.16)';
    for(let i=0;i<Math.round(7*adaptiveScale);i++){
      const cx=((i*311.7+elapsed*9)%(W+360))-180,cy=H*(.18+((i*37)%60)/100);
      ctx.beginPath();ctx.ellipse(cx,cy,190,34,0,0,TAU);ctx.fill();
    }
  }
  if(ws.kind==='thunder'){
    // Éclair bref et doux, jamais plein écran agressif.
    const phase=elapsed%7.3;
    if(phase<.09||(phase>.16&&phase<.22)){
      ctx.fillStyle='rgba(230,238,255,.20)';ctx.fillRect(0,0,W,H);
      ctx.strokeStyle='rgba(255,244,180,.9)';ctx.lineWidth=2.4;ctx.beginPath();
      let lx=W*.72,ly=0;ctx.moveTo(lx,ly);
      for(let i=0;i<6;i++){lx+=((i*47)%31)-15;ly+=H*.055;ctx.lineTo(lx,ly)}
      ctx.stroke();
    }
  }
  if(ws.iceRisk>.5){
    ctx.fillStyle='rgba(190,225,245,.08)';ctx.fillRect(0,0,W,H);
  }
}
// Ombrage cel cartoon/manga : paliers nets, pas de dégradé photoréaliste.
function celShade(shade) { return shade < .72 ? .62 : shade < .9 ? .8 : shade < 1.04 ? 1 : 1.15; }
function shadeOverlay(points, shade) {
  const cel = celShade(shade);
  if (cel < 1) poly(points, 'rgba(26,38,66,' + Math.min(.46, (1 - cel) * .95).toFixed(3) + ')');
  else if (cel > 1) poly(points, 'rgba(255,240,196,' + Math.min(.34, (cel - 1) * 1.5).toFixed(3) + ')');
}
function polyBatch(list, fill, stroke) {
  if (!list.length) return;
  ctx.beginPath();
  for (const points of list) { ctx.moveTo(points[0].x, points[0].y); for (let k = 1; k < points.length; k++) ctx.lineTo(points[k].x, points[k].y); ctx.closePath(); }
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = .6; ctx.stroke(); }
}
function facadeQuad(a, b, t0, t1, h0, h1, baseAbs = null) {
  const at = (t, h) => project({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }, h, baseAbs);
  return [at(t0, h0), at(t1, h0), at(t1, h1), at(t0, h1)];
}
function pickStableColor(seed) {
  const colors = ['#5d7a6a', '#7a4a3a', '#4a6378', '#8a6d3b', '#6a5a7a', '#94524a'];
  return colors[Math.abs(Math.round(seed)) % colors.length];
}
function nightGlass(sun) { return sun.isDay && !sun.dusk ? '#4d6d7a' : '#ffd98a'; }
/*
 * Rendu simplifié (retour terrain iPhone) : le bâtiment est lu comme
 * 1 à 3 volumes globaux rectangulaires alignés sur les murs
 * dominants (World.buildingVolumes), chacun avec ses murs verticaux
 * et UN toit propre 2 ou 4 pans. On ne suit plus chaque polygone
 * cadastral : lisibilité cartoon d'abord, collisions inchangées.
 */
function drawBuilding(b) {
  if (!b.style) { const bw = Math.max(1, b.maxX - b.minX), bd = Math.max(1, b.maxY - b.minY); let sa = 0; for (let i = 0; i < b.poly.length; i++) { const p = b.poly[i], q = b.poly[(i + 1) % b.poly.length]; sa += p.x * q.y - q.x * p.y; } b.style = World.buildingStyle({}, b.poly.map(p => Math.round(p.x) + ',' + Math.round(p.y)).join(';'), { countryCode: territoryConfig?.countryCode, latitude: territoryConfig?.center?.latitude, longitude: territoryConfig?.center?.longitude, area: Math.abs(sa / 2), aspect: Math.max(bw, bd) / Math.min(bw, bd), height: b.h }); b.levels = b.levels || clamp(Math.round(b.h / 3), 1, 20); }
  const st = b.style, sun = currentSun();
  const cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
  let lod = World.buildingLOD(player ? Math.hypot(cx - player.x, cy - player.y) : 999);
  if (adaptiveScale < .72 && lod > 0) lod--;
  if (!b._volumes) {
    const result = World.buildingVolumes(b.poly, st.roofShape);
    b._volumes = result.volumes.length ? result.volumes : [{
      corners: b.poly, center: { x: cx, y: cy }, axis: { x: 1, y: 0 },
      along: (b.maxX - b.minX) / 2, across: (b.maxY - b.minY) / 2, kind: 'flat', area: 1,
      ridge: [{ x: cx, y: cy }, { x: cx, y: cy }]
    }];
    for (const vol of b._volumes) {
      // Mesuré BD TOPO : même faîtage pour chaque volume, sans plancher.
      // Généré IGN sans faîtage : contenu dans la hauteur d'égout.
      vol.roofH = vol.kind === 'flat' ? 0
        : b.roofMeasured ? clamp(st.roofHeight, .5, 12)
        : clamp(st.roofLevels ? st.roofLevels * 2.6 : Math.max(1.7, vol.across * .62), 1.4, 6.5);
      if (!b.roofMeasured && b.source === 'IGN BD TOPO' && b.wallH && b.wallH < b.h && vol.kind !== 'flat')
        vol.roofH = Math.min(vol.roofH, Math.max(.8, b.h - (b.wallH || b.h)));
    }
  }
  // Ombre portée directionnelle sur l'empreinte réelle + contact au sol.
  if (sun.isDay && sun.z > .08) {
    const len = Math.min(52, b.h * .62 / Math.max(.3, sun.z));
    const ox = -sun.x * len, oy = -sun.y * len;
    poly(b.poly.map(p => project({ x: p.x + ox, y: p.y + oy })), 'rgba(24,38,72,.30)');
  }
  poly(b.poly.map(p => project(p)), 'rgba(7,23,20,.20)');
  const night = !sun.isDay || sun.dusk;
  // Pose sur pente : base prolongée en aval, sol de référence médian.
  const samples = b.poly.map(p => terrainElevationAt(p)).filter(v => v != null);
  const poseRaw = World.buildingBaseElevation(samples.length ? samples : [camElev || 0]);
  const toVisual = elev => camElev == null ? 0 : (elev - camElev) * terrainExagg() * terrainBlend;
  const pose = { base: toVisual(poseRaw.base), floor: toVisual(poseRaw.floor), drop: poseRaw.drop };
  const volumes = [...b._volumes].sort((a, c) => project(a.center).y - project(c.center).y);
  volumes.forEach((vol, index) => drawVolume(b, vol, st, sun, lod, night, index === volumes.length - 1, pose));
}
function drawVolume(b, vol, st, sun, lod, night, isMain, pose) {
  const wallH = b.wallH || b.h;
  const polyPts = vol.corners;
  const ground = polyPts.map(p => project(p, 0, pose.base));
  const eave = polyPts.map(p => project(p, wallH, pose.floor));
  const centScreen = project(vol.center);
  let doorEdge = -1;
  if (isMain) {
    let bestLen = -1;
    for (let i = 0; i < polyPts.length; i++) { const l = dist(polyPts[i], polyPts[(i + 1) % polyPts.length]); if (l > bestLen) { bestLen = l; doorEdge = i; } }
  }
  for (let i = 0; i < polyPts.length; i++) {
    const a = polyPts[i], c = polyPts[(i + 1) % polyPts.length], j = (i + 1) % polyPts.length;
    const dx = c.x - a.x, dy = c.y - a.y, len = Math.hypot(dx, dy) || 1;
    let nx = dy / len, ny = -dx / len;
    if (nx * ((a.x + c.x) / 2 - vol.center.x) + ny * ((a.y + c.y) / 2 - vol.center.y) < 0) { nx = -nx; ny = -ny; }
    const shade = World.faceShade(nx, ny, sun);
    const face = [ground[i], ground[j], eave[j], eave[i]];
    poly(face, lod >= 1 ? (b._facadePattern || (b._facadePattern = materialPattern(st.facadeMaterial, st.facadeColor))) : World.shadeHex(st.facadeColor, shade), 'rgba(22,34,40,.9)', Math.max(.9, z * .28));
    if (lod >= 1) shadeOverlay(face, shade);
    const midScreen = { x: (ground[i].x + ground[j].x) / 2, y: (ground[i].y + ground[j].y) / 2 };
    if (midScreen.y < centScreen.y - 3 || lod === 0) continue;
    poly(facadeQuad(a, c, 0, 1, 0, Math.min(1.2, wallH * .16), pose.floor), 'rgba(10,18,16,.20)');
    const floors = Math.min(b.levels, 11);
    const glassColor = World.shadeHex('#39545e', .75 + shade * .35);
    const shutterColor = pickStableColor(st.seed);
    const floorH = wallH / Math.max(1, b.levels);
    let cols = clamp(Math.floor(len / 4.1), 1, 12);
    const cap = lod === 2 ? 48 : 22;
    if (cols * floors > cap) cols = Math.max(1, Math.floor(cap / floors));
    const litWins = [], darkWins = [], sills = [], shutters = [];
    for (let floor = 0; floor < floors; floor++) {
      if (floor === 0 && (st.groundUse === 'shop' || st.groundUse === 'amenity' || st.groundUse === 'commercial')) continue;
      const y0 = floor * floorH + floorH * .34, y1 = floor * floorH + floorH * .78;
      for (let col = 0; col < cols; col++) {
        const t = (col + .5) / cols, half = .17 / cols;
        if (floor === 0 && i === doorEdge && Math.abs(t - .5) < .6 / cols && (st.houseLike || st.groundUse === 'residential')) continue;
        const lit = night && seeded01(st.seed, i * 4096 + floor * 64 + col) < st.litRatio;
        const win = facadeQuad(a, c, t - half, t + half, y0, y1, pose.floor);
        (lit ? litWins : darkWins).push(win);
        if (lod === 2) {
          sills.push(facadeQuad(a, c, t - half * 1.15, t + half * 1.15, y0 - .14, y0, pose.floor));
          if (st.houseLike) {
            shutters.push(facadeQuad(a, c, t - half * 1.9, t - half * 1.05, y0, y1, pose.floor));
            shutters.push(facadeQuad(a, c, t + half * 1.05, t + half * 1.9, y0, y1, pose.floor));
          }
          if (st.apartmentLike && floor >= 1 && col % 2 === 0) {
            const out = .85;
            const slab = [project({ x: lerp(a.x, c.x, t - half * 1.7) + nx * out, y: lerp(a.y, c.y, t - half * 1.7) + ny * out }, y0 - .18, pose.floor),
              project({ x: lerp(a.x, c.x, t + half * 1.7) + nx * out, y: lerp(a.y, c.y, t + half * 1.7) + ny * out }, y0 - .18, pose.floor),
              project({ x: lerp(a.x, c.x, t + half * 1.7), y: lerp(a.y, c.y, t + half * 1.7) }, y0 - .18, pose.floor),
              project({ x: lerp(a.x, c.x, t - half * 1.7), y: lerp(a.y, c.y, t - half * 1.7) }, y0 - .18, pose.floor)];
            poly(slab, 'rgba(52,64,66,.9)');
            poly(facadeQuad(a, c, t - half * 1.7, t + half * 1.7, y0 - .18, y0 + .55, pose.floor), 'rgba(30,42,46,.35)');
          }
        }
      }
    }
    polyBatch(darkWins, glassColor, 'rgba(18,30,38,.95)');
    polyBatch(litWins, '#ffcf5e', 'rgba(90,58,16,.9)');
    polyBatch(sills, 'rgba(240,236,224,.75)');
    polyBatch(shutters, shutterColor);
    if (lod === 2 && i === doorEdge) {
      if (st.groundUse === 'shop' || st.groundUse === 'amenity' || st.groundUse === 'commercial') {
        poly(facadeQuad(a, c, .08, .92, .25, Math.min(2.7, wallH * .8), pose.floor), night ? '#ffe3a1' : '#7fa8b5', 'rgba(24,38,42,.8)', 1);
        for (let k = 1; k < 5; k++) poly(facadeQuad(a, c, .08 + k * .168, .085 + k * .168, .25, Math.min(2.7, wallH * .8), pose.floor), 'rgba(24,38,42,.7)');
        const awnH = Math.min(3.05, wallH * .88);
        poly(facadeQuad(a, c, .05, .95, awnH, awnH + .42, pose.floor), pickStableColor(st.seed + 7));
      } else {
        poly(facadeQuad(a, c, .455, .545, 0, Math.min(2.25, wallH * .72), pose.floor), '#4a3a2c', 'rgba(20,16,12,.8)', .8);
        if (st.houseLike && len > 10) {
          poly(facadeQuad(a, c, .68, .94, 0, Math.min(2.35, wallH * .75), pose.floor), '#8d9296', 'rgba(40,48,52,.8)', .8);
          for (let k = 1; k < 4; k++) poly(facadeQuad(a, c, .68, .94, k * .55, k * .55 + .06, pose.floor), 'rgba(40,48,52,.55)');
        }
      }
    }
  }
  drawVolumeRoof(b, vol, st, sun, lod, isMain, pose);
}
/*
 * Toit simple d'un volume rectangulaire : 2 pans (pignons verticaux),
 * 4 pans (croupes) ou plat à acrotère. Encrage uniquement faîtage,
 * arêtiers, égouts et pignons — aucun trait de triangulation.
 */
function drawVolumeRoof(b, vol, st, sun, lod, isMain, pose) {
  const wallH = b.wallH || b.h;
  const roofFill = currentWeather().snowCover > .35 ? '#eef3f2' : lod >= 1 ? (b._roofPattern || (b._roofPattern = materialPattern(st.roofMaterial, st.roofColor))) : st.roofColor;
  const upShade = sun.isDay ? .82 + Math.max(0, sun.z) * .38 : .72;
  const axis = vol.axis, perp = { x: -axis.y, y: axis.x };
  const over = .35;
  const corner = (alongSign, acrossSign, lift) => {
    const p = {
      x: vol.center.x + axis.x * (vol.along + over) * alongSign + perp.x * (vol.across + over) * acrossSign,
      y: vol.center.y + axis.y * (vol.along + over) * alongSign + perp.y * (vol.across + over) * acrossSign
    };
    return project(p, wallH + (lift || 0), pose.floor);
  };
  const ink = (a, c, width) => {
    ctx.strokeStyle = 'rgba(18,28,34,.92)'; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
  };
  if (vol.kind === 'flat' || !(vol.roofH > 0)) {
    const eave = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    poly(eave, roofFill, 'rgba(22,34,40,.95)', Math.max(1.2, z * .42));
    if (lod >= 1) shadeOverlay(eave, upShade);
    const inner = [[-.92, -.92], [.92, -.92], [.92, .92], [-.92, .92]].map(([sa, sc]) => {
      const p = { x: vol.center.x + axis.x * vol.along * sa + perp.x * vol.across * sc, y: vol.center.y + axis.y * vol.along * sa + perp.y * vol.across * sc };
      return project(p, wallH + .28, pose.floor);
    });
    ctx.beginPath(); inner.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
    ctx.strokeStyle = 'rgba(235,228,210,.55)'; ctx.lineWidth = Math.max(1, z * .35); ctx.stroke();
    if (lod === 2 && isMain) drawFlatRoofDetails(b, st, vol, pose);
    return;
  }
  const roofH = vol.roofH;
  const ridgeHalf = vol.kind === 'hipped' ? Math.max(0, vol.along - vol.across) : vol.along + over;
  const ridgePt = sign => project({
    x: vol.center.x + axis.x * ridgeHalf * sign,
    y: vol.center.y + axis.y * ridgeHalf * sign
  }, wallH + roofH, pose.floor);
  const ridge = [ridgePt(-1), ridgePt(1)];
  const eaves = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  // Faces : deux grands pans + pignons (2 pans) ou croupes (4 pans),
  // triées de loin en près pour la projection 2,5D.
  const faces = [];
  const addFace = (pts, normal, fill) => {
    faces.push({ pts, normal, fill: fill || roofFill, depth: pts.reduce((s, p) => s + p.y, 0) / pts.length });
  };
  addFace([eaves[0], eaves[1], ridge[1], ridge[0]], { x: -perp.x, y: -perp.y });
  addFace([eaves[2], eaves[3], ridge[0], ridge[1]], { x: perp.x, y: perp.y });
  if (vol.kind === 'hipped') {
    addFace([eaves[1], eaves[2], ridge[1]], { x: axis.x, y: axis.y });
    addFace([eaves[3], eaves[0], ridge[0]], { x: -axis.x, y: -axis.y });
  } else {
    // Pignons verticaux couleur façade, sous le débord.
    const gable = sign => {
      const base0 = corner(sign, -1), base1 = corner(sign, 1);
      const wall0 = project({ x: vol.center.x + axis.x * vol.along * sign - perp.x * vol.across, y: vol.center.y + axis.y * vol.along * sign - perp.y * vol.across }, wallH, pose.floor);
      const wall1 = project({ x: vol.center.x + axis.x * vol.along * sign + perp.x * vol.across, y: vol.center.y + axis.y * vol.along * sign + perp.y * vol.across }, wallH, pose.floor);
      const apex = project({ x: vol.center.x + axis.x * vol.along * sign, y: vol.center.y + axis.y * vol.along * sign }, wallH + roofH, pose.floor);
      addFace([wall0, wall1, apex], { x: axis.x * sign, y: axis.y * sign }, st.facadeColor);
      return { base0, base1, apex };
    };
    vol._gables = [gable(-1), gable(1)];
  }
  faces.sort((a, c) => a.depth - c.depth);
  for (const face of faces) {
    poly(face.pts, face.fill);
    if (lod >= 1) shadeOverlay(face.pts, World.faceShade(face.normal.x, face.normal.y, sun) * (0.72 + upShade * .34));
  }
  // Encrage net : égouts, faîtage, arêtiers ou rampants de pignon.
  for (let i = 0; i < 4; i++) ink(eaves[i], eaves[(i + 1) % 4], Math.max(1.3, z * .5));
  ink(ridge[0], ridge[1], Math.max(1.2, z * .46));
  if (vol.kind === 'hipped') {
    ink(eaves[1], ridge[1], Math.max(1, z * .38)); ink(eaves[2], ridge[1], Math.max(1, z * .38));
    ink(eaves[3], ridge[0], Math.max(1, z * .38)); ink(eaves[0], ridge[0], Math.max(1, z * .38));
  } else if (vol._gables) {
    for (const g of vol._gables) { ink(g.base0, g.apex, Math.max(1, z * .38)); ink(g.base1, g.apex, Math.max(1, z * .38)); }
  }
  if (lod === 2 && isMain) drawPitchedRoofDetails(b, st, sun, vol, pose);
}
function drawFlatRoofDetails(b, st, vol, pose) {
  const wallH = b.wallH || b.h;
  const seed = st.seed, cx = vol.center.x, cy = vol.center.y;
  const boxAt = (x, y, w, d, h, color) => {
    const pts = [{ x: x - w / 2, y: y - d / 2 }, { x: x + w / 2, y: y - d / 2 }, { x: x + w / 2, y: y + d / 2 }, { x: x - w / 2, y: y + d / 2 }];
    const ground = pts.map(p => project(p, wallH, pose.floor)), top = pts.map(p => project(p, wallH + h, pose.floor));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; poly([ground[i], ground[j], top[j], top[i]], World.shadeHex(color, i % 2 ? .78 : .95)); }
    poly(top, World.shadeHex(color, 1.12), 'rgba(30,38,40,.5)', .7);
  };
  if (seeded01(seed, 1000) < .8) boxAt(cx + (seeded01(seed, 1017) - .5) * vol.along, cy + (seeded01(seed, 1034) - .5) * vol.across, 2.4, 1.8, 1.1, '#9aa0a2');
  if (seeded01(seed, 1051) < .5) {
    const w = Math.min(7, vol.along * .9), d = Math.min(4, vol.across * .8);
    const pts = [{ x: cx - w / 2, y: cy + d / 2 }, { x: cx + w / 2, y: cy + d / 2 }, { x: cx + w / 2, y: cy - d / 2 }, { x: cx - w / 2, y: cy - d / 2 }]
      .map(p => project(p, wallH + .45, pose.floor));
    poly(pts, '#274b6e', 'rgba(180,215,240,.7)', 1);
  }
  if (st.houseLike || seeded01(seed, 1068) < .4) boxAt(cx + vol.along * .45, cy - vol.across * .4, .8, .8, 1.5, '#96604c');
}
function drawPitchedRoofDetails(b, st, sun, vol, pose) {
  const seed = st.seed;
  const axis = vol.axis, perp = { x: -axis.y, y: axis.x };
  const ridgeHalf = vol.kind === 'hipped' ? Math.max(0, vol.along - vol.across) : vol.along * .8;
  const ridgeAt = t => ({ x: vol.center.x + axis.x * ridgeHalf * (t * 2 - 1), y: vol.center.y + axis.y * ridgeHalf * (t * 2 - 1) });
  if (st.houseLike || seeded01(seed, 1068) < .55) {
    const c = ridgeAt(.72), base = (b.wallH || b.h) + vol.roofH;
    const pts = [{ x: c.x - .4, y: c.y - .4 }, { x: c.x + .4, y: c.y - .4 }, { x: c.x + .4, y: c.y + .4 }, { x: c.x - .4, y: c.y + .4 }];
    const ground = pts.map(p => project(p, base - .5, pose.floor)), top = pts.map(p => project(p, base + 1.15, pose.floor));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; poly([ground[i], ground[j], top[j], top[i]], World.shadeHex('#96604c', i % 2 ? .75 : .95)); }
    poly(top, '#5c4a40', 'rgba(30,24,20,.6)', .7);
  }
  const slopeQuad = (side, t0, t1, f0, f1, lift) => {
    const at = (t, f) => {
      const r = ridgeAt(t);
      return project({ x: r.x + perp.x * side * vol.across * f, y: r.y + perp.y * side * vol.across * f }, (b.wallH || b.h) + vol.roofH * (1 - f) + lift, pose.floor);
    };
    return [at(t0, f0), at(t1, f0), at(t1, f1), at(t0, f1)];
  };
  const sunSide = (perp.x * sun.x + perp.y * sun.y) >= 0 ? 1 : -1;
  if (seeded01(seed, 1102) < .65) poly(slopeQuad(sunSide, .42, .58, .3, .62, .06), nightGlass(sun), 'rgba(220,232,238,.65)', .8);
  if (seeded01(seed, 1051) < .42) {
    const panel = slopeQuad(sunSide, .14, .4, .22, .72, .09);
    poly(panel, '#274b6e', 'rgba(180,215,240,.7)', 1);
    ctx.strokeStyle = 'rgba(160,200,235,.55)'; ctx.lineWidth = .8;
    for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(lerp(panel[0].x, panel[1].x, k / 3), lerp(panel[0].y, panel[1].y, k / 3)); ctx.lineTo(lerp(panel[3].x, panel[2].x, k / 3), lerp(panel[3].y, panel[2].y, k / 3)); ctx.stroke(); }
  }
}
function carDraw(p,isPlayer=false){const tunnelAlpha=!isPlayer&&(p.level||0)<-.45;if(tunnelAlpha)ctx.globalAlpha=.62;let a=p.a,ax=Math.cos(a),ay=Math.sin(a),bx=-ay,by=ax,
level=isPlayer?(p.level||0):(p.level||0),surfaceEdge=isPlayer?p.road:p.edge,
deckAbs=surfaceEdge?.bridge?edgeSurfaceAbs(surfaceEdge,pointSegT(p,surfaceEdge.A,surfaceEdge.B).t)
  :(Math.abs(level)>.02?terrainHeightAt(p)+level*World.LEVEL_HEIGHT:null),
airLift=isPlayer?(p.airH||0)*terrainExagg()*terrainBlend:0,roll=isPlayer?p.roll:null,rollT=roll?clamp(roll.elapsed/roll.duration,0,1):0,rollLift=roll?Math.sin(rollT*Math.PI)*roll.lift:0,rollAngle=roll?roll.spin*(rollT*rollT*(3-2*rollT)):0,carProject=(q,h=0)=>{let point=project(q,h+rollLift+airLift,deckAbs);if(!roll)return point;const center=project(p,rollLift+airLift,deckAbs),dx=point.x-center.x,dy=point.y-center.y,c=Math.cos(rollAngle),sn=Math.sin(rollAngle);return{x:center.x+dx*c-dy*sn,y:center.y+dx*sn+dy*c}},spec=isPlayer?cars[save.car]:null,kind=spec?.kind;let pts=(len,w,h,dx=0)=>[[-len+dx,-w],[len+dx,-w],[len+dx,w],[-len+dx,w]].map(([l,s])=>carProject({x:p.x+ax*l+bx*s,y:p.y+ay*l+by*s},h)),shadowPts=(len,w,dx=0)=>[[-len+dx,-w],[len+dx,-w],[len+dx,w],[-len+dx,w]].map(([l,s])=>project({x:p.x+ax*l+bx*s,y:p.y+ay*l+by*s},0,deckAbs));let color=isPlayer?spec.color:p.color,truck=kind==='fire';
if(isPlayer&&p.boosting&&!roll){for(let side of[-1,1]){const flick=1+Math.sin(elapsed*47+side*2)*.28,len=(truck?2.2:2.7)*flick,ex=p.x-ax*(truck?3.0:2.45)+bx*side*.72,ey=p.y-ay*(truck?3.0:2.45)+by*side*.72,tip=carProject({x:ex-ax*len,y:ey-ay*len},.62),base1=carProject({x:ex+bx*.34,y:ey+by*.34},.62),base2=carProject({x:ex-bx*.34,y:ey-by*.34},.62),mid=carProject({x:ex-ax*len*.55,y:ey-ay*len*.55},.68);poly([base1,tip,base2],'#ff8a3c');poly([base1,mid,base2],'#ffd166');const core=carProject({x:ex-ax*.7,y:ey-ay*.7},.66);ctx.fillStyle='#fff3b0';ctx.beginPath();ctx.arc(core.x,core.y,Math.max(1.5,z*.42),0,TAU);ctx.fill()}}
ctx.shadowBlur=2*z;ctx.shadowColor='#0008';poly(shadowPts(truck?3.15:2.6,truck?1.38:1.3),'#0007');ctx.shadowBlur=0;poly(pts(truck?3.0:2.45,truck?1.28:1.15,.65),color,'#102123',Math.max(.7,z*.25));if(truck){poly(pts(1.05,1.0,1.55,1.45),'#f4f0e5','#28383a',.8);poly(pts(2.05,1.22,1.48,-.55),'#d94335','#792d2a',.7);poly(pts(2.0,1.235,.92,-.55),'#f0c64a',null);poly(pts(.78,.86,1.68,1.55),'#8fb8c0','#243d43',.7)}else{poly(pts(1.05,.86,1.35,-.3),'#335059','#152a30',.7);poly(pts(.55,.82,1.45,-.48),'#adc8c8');if(kind==='police'){poly(pts(2.1,1.17,.82,0),'#f7f8f8',null);poly(pts(1.55,1.19,.9,0),'#2459a8',null);poly(pts(.82,.88,1.4,-.25),'#243e58','#152a30',.7)}}for(let side of [-1,1]){let q=carProject({x:p.x+ax*(truck?2.65:2.15)+bx*side*(truck?1.02:.78),y:p.y+ay*(truck?2.65:2.15)+by*side*(truck?1.02:.78)},.85);ctx.fillStyle='#fffbcc';ctx.fillRect(q.x-z*.26,q.y-z*.25,z*.55,z*.55);let t=carProject({x:p.x-ax*(truck?2.65:2.15)+bx*side*(truck?1.02:.78),y:p.y-ay*(truck?2.65:2.15)+by*side*(truck?1.02:.78)},.75);ctx.fillStyle='#ff4f47';ctx.fillRect(t.x-z*.25,t.y-z*.25,z*.52,z*.52)}if(p.type==='cop'||kind==='police'||kind==='fire'){let q=carProject(p,truck?1.8:1.62);ctx.fillStyle=Math.floor(elapsed*8)%2?'#ef4a42':'#438cff';ctx.shadowBlur=9;ctx.shadowColor=ctx.fillStyle;ctx.fillRect(q.x-z*.95,q.y-z*.55,z*1.9,z*1.1);ctx.shadowBlur=0}if(isPlayer){let q=carProject(p,2);ctx.strokeStyle='#71f3d9';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(q.x,q.y,8*z,0,TAU);ctx.stroke()}if(tunnelAlpha)ctx.globalAlpha=1;}
function marker(p){let q=project(p,(p.junctionLevel??p.level??0)*World.LEVEL_HEIGHT);if(q.x<25||q.x>W-25||q.y<85||q.y>H-25){q={x:clamp(q.x,32,W-32),y:clamp(q.y,95,H-35)}}ctx.strokeStyle='#7bf4d5';ctx.fillStyle='#7bf4d51b';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(q.x,q.y,14*z,9*z,0,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle='#7bf4d5';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('◆ '+Math.round(dist(player,p))+' m',q.x,q.y-15*z)}
function render(){ctx.setTransform(dpr,0,0,dpr,0,0);let isTop=save.camera==='top',isClose=save.camera==='close',isFirst=save.camera==='first',isRear=save.camera==='rear',isRally=save.camera==='oblique',targetZoom=(isTop?2.0:isClose?8.0:isFirst?7.2:isRally?12.5:6.4)*(1-.08*boostFx);let scale=isRally?.82:clamp(Math.min(W,H)/680,.62,1.28);z=targetZoom*scale;tilt=isTop?1:isRally?.58:isFirst?.66:.72;let camAngle=player.a-(player.slip||0)*.45,forwardX=Math.cos(camAngle),forwardY=Math.sin(camAngle),cameraX=(isFirst||isRally)?player.x+forwardX*(isRally?9.5:5):isRear?player.x-forwardX*9.5:player.x,cameraY=(isFirst||isRally)?player.y+forwardY*(isRally?9.5:5):isRear?player.y-forwardY*9.5:player.y;cam.x=lerp(cam.x,cameraX,isRally?.12:.18);cam.y=lerp(cam.y,cameraY,isRally?.12:.18);
{const targetElev=terrainElevationAt(cam)??terrainElevationAt(player);
 if(targetElev!=null){camElev=camElev==null?targetElev:lerp(camElev,targetElev,.07);terrainBlend=Math.min(1,terrainBlend+.025)}
 else terrainBlend=Math.max(0,terrainBlend-.05);}cr=(isFirst||isRally||isRear)?-Math.sin(camAngle):1;sr=(isFirst||isRally||isRear)?-Math.cos(camAngle):0;const ws=currentWeather(),groundPalette=seasonGround(ws);drawSky(ws,currentSun());const bound=map.bounds;let grass=project({x:bound.minX-40,y:bound.minY-40});let end=project({x:bound.maxX+40,y:bound.maxY+40});ctx.fillStyle=groundPalette.grass;ctx.fillRect(grass.x,grass.y,end.x-grass.x,end.y-grass.y);
drawTerrain();
// Satellite-cartoon ground: subtle, deterministic terrain mottling in world space (no raster imagery).
{const step=adaptiveScale<.7?45:adaptiveScale<.85?38:30,x0=Math.floor((cam.x-W/(2*z))/step)*step,x1=cam.x+W/(2*z),y0=Math.floor((cam.y-H/(2*z*tilt))/step)*step,y1=cam.y+H/(2*z*tilt);for(let gx=x0;gx<=x1;gx+=step)for(let gy=y0;gy<=y1;gy++){const h=Math.abs(Math.sin(gx*12.9898+gy*78.233)*43758.5453)%1;if(h>.48){const q=project({x:gx+step*.5,y:gy+step*.5});ctx.fillStyle=ws.wetness>.3?(h>.82?'#2e4d332e':h>.65?'#1f3d2a33':'#4a5a3a26'):(h>.82?'#9aa47a24':h>.65?'#3e684327':'#c0b88918');ctx.beginPath();ctx.ellipse(q.x,q.y,(1.8+h*2.8)*z,(1.2+h*1.7)*z,h*2,0,TAU);ctx.fill()}}}
if(ws.wetness>.35&&adaptiveScale>=.6){
  // Flaques cartoon déterministes, reflets clairs.
  const step=34,x0=Math.floor((cam.x-W/(2*z))/step)*step,x1=cam.x+W/(2*z),y0=Math.floor((cam.y-H/(2*z*tilt))/step)*step,y1=cam.y+H/(2*z*tilt);
  for(let gx=x0;gx<=x1;gx+=step)for(let gy=y0;gy<=y1;gy+=step){
    const h=Math.abs(Math.sin(gx*17.13+gy*29.71)*24634.63)%1;
    if(h>.62)continue;
    const q=project({x:gx+h*step,y:gy+((h*7)%1)*step});
    const pa=groundPalette.style.puddleAlpha;
    ctx.fillStyle='rgba(140,190,220,'+pa+')';
    ctx.beginPath();ctx.ellipse(q.x,q.y,(2.4+h*3.8)*z,(1.1+h*1.7)*z,h*2,0,TAU);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,'+(.18+.3*ws.wetness)+')';
    ctx.beginPath();ctx.ellipse(q.x-z,q.y-.4*z,(1+h*1.6)*z,.45*z,h*2,0,TAU);ctx.fill();
    if(groundPalette.style.rippleAlpha>0){
      const phase=(elapsed*.9+h*3)%1;
      ctx.strokeStyle='rgba(230,245,255,'+(groundPalette.style.rippleAlpha*(1-phase))+')';
      ctx.lineWidth=Math.max(.7,z*.16);
      ctx.beginPath();ctx.ellipse(q.x,q.y,(.6+phase*2.6)*z,(.3+phase*1.2)*z,h*2,0,TAU);ctx.stroke();
    }
  }
}
for(let p of map.water){
  const elevs=p.map(x=>terrainElevationAt(x)).filter(v=>v!=null);
  const surface=elevs.length&&camElev!=null?(Math.min(...elevs)-camElev)*terrainExagg()*terrainBlend:null;
  poly(p.map(x=>project(x,0,surface)),'#326c80','#75a0a4',2);
}for(let v of map.vegetation||[]){if(v.kind==='area'&&v.poly&&screenVisible({x:(v.minX+v.maxX)/2,y:(v.minY+v.maxY)/2},Math.max(v.maxX-v.minX,v.maxY-v.minY)*z+40)){const fill=v.type==='forest'||v.type==='wood'?groundPalette.forest:v.type==='scrub'||v.type==='heath'?mixHex(groundPalette.forest,groundPalette.grass,.45):groundPalette.park;poly(v.poly.map(p=>project(p)),fill,'#a0b98766',.8);if(/^(forest|wood|orchard)$/.test(v.type||'')){const trees=forestTreePoints(v),stride=adaptiveScale<.7?3:adaptiveScale<.85?2:1;for(let i=0;i<trees.length;i+=stride){const tree=trees[i];if(screenVisible(tree,16)){const tq=project(tree);treeSprite(tq,tree.type)}}}if(/^(grass|meadow|grassland)$/.test(v.type||'')){for(const dino of meadowDinoPoints(v)){const pose=meadowDinoPose(dino,v.poly);if(screenVisible(pose,22)){const dq=project(pose);dinosaurSprite(dq,dino.type,dino.seed,pose.walk,pose.dir)}}}}else if(v.kind==='line'&&v.poly&&screenVisible({x:(v.minX+v.maxX)/2,y:(v.minY+v.maxY)/2},Math.max(v.maxX-v.minX,v.maxY-v.minY)*z+20)){ctx.beginPath();for(let i=0;i<v.poly.length;i++){const q=project(v.poly[i]);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y)}ctx.strokeStyle=groundPalette.forest;ctx.lineWidth=Math.max(2,z*2.5);ctx.lineCap='round';ctx.stroke()}else if(v.kind==='tree'&&screenVisible(v,18)){const q=project(v);treeSprite(q,v.type)}}for(let p of map.parks){poly(p.map(x=>project(x)),groundPalette.park,'#a9b982',Math.max(.7,z*.28));for(const dino of parkDinoPoints(p)){const pose=meadowDinoPose(dino,p);if(screenVisible(pose,24)){const dq=project(pose);dinosaurSprite(dq,dino.type,dino.seed,pose.walk,pose.dir)}}const trees=parkTreePoints(p),stride=adaptiveScale<.7?3:adaptiveScale<.85?2:1;for(let i=0;i<trees.length;i+=stride){const tree=trees[i];if(screenVisible(tree,28)){const q=project(tree,2.5);if(tree.seed>.22)treeSprite(q,tree.type);else{ctx.fillStyle='#b4bd7b55';ctx.beginPath();ctx.ellipse(q.x,q.y,2.5*z,1.2*z,tree.seed*3,0,TAU);ctx.fill()}}}}
ctx.lineCap='round';ctx.lineJoin='round';let visible=map.edges.filter(e=>roadSegmentVisible(e,160));
// Painter par niveau relatif au joueur : ce qui est au-dessus de lui
// (tablier quand il passe dessous, route/toit quand il est en tunnel)
// est dessiné après les véhicules, avec une découpe autour de lui pour
// ne jamais le perdre de vue. Le reste est dessiné avant, comme avant.
const playerLevel=player.level||0;
const edgeMidLevel=e=>World.edgeSurfaceLevel(e,.5);
const isOverhead=e=>edgeMidLevel(e)>playerLevel+.5&&dist({x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2},player)<120;
const underRoads=visible.filter(e=>!isOverhead(e));
const overRoads=visible.filter(isOverhead);
// Ombre du tablier au sol, avant la voiture qui passe dessous.
for(const e of overRoads)if(e.bridge){
  ctx.save();ctx.translate(3*z,4*z);
  lineAt(e.A,e.B,0,'rgba(16,30,28,.35)',z*e.width*1.15);
  ctx.restore();
  // Piles hors chaussée du dessous, visibles aussi en passant dessous.
  if(e.l>26&&adaptiveScale>=.7){
    for(const t of [.25,.5,.75]){
      const px=lerp(e.A.x,e.B.x,t),py=lerp(e.A.y,e.B.y,t);
      const deck=edgeSurfaceAbs(e,t),ground=terrainHeightAt({x:px,y:py});
      if(deck-ground<=3.2)continue;
      const below=roadInfoAt({x:px,y:py},{level:0});
      if(below&&below.dist<below.edge.width/2+1.5&&Math.abs(below.surfaceLevel)<.5)continue;
      const top=project({x:px,y:py},0,deck),bot=project({x:px,y:py});
      ctx.strokeStyle='rgba(70,72,66,.9)';ctx.lineWidth=Math.max(2,z*1.1);
      ctx.beginPath();ctx.moveTo(bot.x,bot.y);ctx.lineTo(top.x,top.y);ctx.stroke();
    }
  }
}
// Ombre au sol des rampes d'approche qui montent vers un tablier.
for(const e of underRoads)if(!e.bridge&&Math.max(e.hA??0,e.hB??0)>.5&&dist({x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2},player)<160){
  ctx.save();ctx.translate(2.5*z,3.5*z);
  lineAt(e.A,e.B,0,'rgba(16,30,28,.22)',z*e.width*1.05);
  ctx.restore();
}
function drawRoadGroup(edges,clipRadius){
  const gs=groundPalette.style;
  for(const e of edges){
    if(e.tunnel||e.covered){
      const inside=playerLevel<-.45&&edgeMidLevel(e)<-.45;
      if(inside){
        // Intérieur de tunnel lisible : chaussée sombre, murs, ligne centrale.
        lineSurface(e,'#232d30',z*e.width*1.02,[],clipRadius);
        lineSurface(e,'#3d4a4c',z*e.width*.8,[],clipRadius);
        lineSurface(e,'#c9d4c2',Math.max(.8,z*.32),[6*z,7*z],clipRadius);
        lineSurface(e,'#141c1e',Math.max(1.4,z*.6),[],clipRadius,e.width*.5);
        lineSurface(e,'#141c1e',Math.max(1.4,z*.6),[],clipRadius,-e.width*.5);
      }else{
        // Vu de l'extérieur : tracé en creux pointillé + portails.
        lineSurface(e,'#172329',z*(e.width*1.02),[4*z,5*z],clipRadius);
        lineSurface(e,'#8e9990',Math.max(1,z*.55),[3*z,5*z],clipRadius);
      }
      continue;
    }
    lineSurface(e,gs.shoulder,z*e.width*1.1,[],clipRadius);
    // Trottoirs clairs sur les rues urbaines proches : c'est là que
    // marchent les piétons. Borné en distance pour le coût iPhone.
    if(!clipRadius&&adaptiveScale>=.7&&World.streetLifeSetting(save.streetLife)!=='off'&&
       pedEdgeSuitable(e)&&e.width>=7&&dist({x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2},player)<240){
      lineSurface(e,gs.sidewalk,Math.max(1,z*1.15),[],0,e.width/2+1.35);
      lineSurface(e,gs.sidewalk,Math.max(1,z*1.15),[],0,-(e.width/2+1.35));
    }
  }
  for(const e of edges){
    if(e.tunnel||e.covered)continue;
    lineSurface(e,e.bridge&&gs.snow<=.55?'#3a464a':gs.road,z*e.width*.83,[],clipRadius);
  }
  for(const e of edges){
    if(e.width<10||e.tunnel||e.covered)continue;
    lineSurface(e,'rgba(198,198,171,'+gs.markingAlpha+')',Math.max(.8,z*.37),[7*z,8*z],clipRadius);
  }
  // Wet/wear (lot A) : reflets cartoon sur les trajectoires de roues
  // et usure déterministe (raccords, fissures, rustines claires),
  // bornés près du joueur pour le coût iPhone. Aucun asset externe.
  if(adaptiveScale>=.55){
    if(gs.sheenAlpha>.02)for(const e of edges){
      if(e.tunnel||e.covered||e.bridge||e.width<6)continue;
      const sheen='rgba(185,225,248,'+gs.sheenAlpha+')';
      lineSurface(e,sheen,Math.max(.8,z*e.width*.15),[11*z,13*z],clipRadius,e.width*.22);
      lineSurface(e,sheen,Math.max(.8,z*e.width*.15),[11*z,13*z],clipRadius,-e.width*.22);
      if(gs.wet>.6)lineSurface(e,'rgba(255,255,255,'+(gs.sheenAlpha*.55)+')',Math.max(.6,z*e.width*.07),[6*z,17*z],clipRadius,0);
    }
    if(adaptiveScale>=.6)for(const e of edges){
      if(e.tunnel||e.covered||e.bridge||e.l<16)continue;
      const mid={x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2};
      if(dist(mid,player)>300)continue;
      const seedBase=Math.abs(Math.sin(e.A.x*12.9898+e.A.y*78.233+e.B.x*37.719)*43758.5453)%1;
      const dx=e.B.x-e.A.x,dy=e.B.y-e.A.y,len=e.l||1,ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
      for(let k=0;k<2;k++){
        const h=(seedBase+k*.381966)%1;
        if(h<.28)continue;
        const t=.14+.72*h,off=(h-.5)*e.width*.55;
        const cx=lerp(e.A.x,e.B.x,t)+nx*off,cy=lerp(e.A.y,e.B.y,t)+ny*off;
        if(clipRadius&&dist({x:cx,y:cy},player)<clipRadius+4)continue;
        const segLen=2.2+h*3.4;
        const p1=project({x:cx-ux*segLen/2,y:cy-uy*segLen/2},0,edgeSurfaceAbs(e,t));
        const p2=project({x:cx+ux*segLen/2,y:cy+uy*segLen/2},0,edgeSurfaceAbs(e,t));
        // Rustine claire effacée puis fissure sombre par-dessus.
        ctx.strokeStyle='rgba(205,200,180,'+gs.patchAlpha+')';
        ctx.lineWidth=Math.max(1.2,z*1.15);ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.stroke();
        ctx.strokeStyle='rgba(8,14,17,'+gs.wearAlpha+')';
        ctx.lineWidth=Math.max(.7,z*.3);
        ctx.beginPath();ctx.moveTo(p1.x,p1.y);
        ctx.lineTo((p1.x+p2.x)/2+nx*z*.5,(p1.y+p2.y)/2+ny*z*.5);
        ctx.lineTo(p2.x,p2.y);ctx.stroke();
      }
    }
  }
  for(const e of edges){
    if(e.bridge){
      // Tablier, parapets encrés des deux côtés.
      lineSurface(e,'#172a2b99',z*(e.width*1.32),[],clipRadius);
      lineSurface(e,'#b7a98b',z*(e.width*.9),[],clipRadius);
      lineSurface(e,'#e0d2b0',Math.max(1,z*.42),[],clipRadius);
      lineSurface(e,'#e5d7b4',Math.max(.9,z*.6),[],clipRadius,e.width*.46);
      lineSurface(e,'#e5d7b4',Math.max(.9,z*.6),[],clipRadius,-e.width*.46);
      lineSurface(e,'#5a4f3a',Math.max(.7,z*.28),[],clipRadius,e.width*.52);
      lineSurface(e,'#5a4f3a',Math.max(.7,z*.28),[],clipRadius,-e.width*.52);
      // Piles seulement hors chaussée du dessous : jamais un mur (même
      // visuel) en travers de la route inférieure, aucune collision.
      if(e.l>26&&adaptiveScale>=.7&&!clipRadius){
        for(const t of [.25,.5,.75]){
          const px=lerp(e.A.x,e.B.x,t),py=lerp(e.A.y,e.B.y,t);
          const deck=edgeSurfaceAbs(e,t),ground=terrainHeightAt({x:px,y:py});
          if(deck-ground<=3.2)continue;
          const below=roadInfoAt({x:px,y:py},{level:0});
          if(below&&below.dist<below.edge.width/2+1.5&&Math.abs(below.surfaceLevel)<.5)continue;
          const top=project({x:px,y:py},0,deck),bot=project({x:px,y:py});
          ctx.strokeStyle='rgba(70,72,66,.9)';ctx.lineWidth=Math.max(2,z*1.1);
          ctx.beginPath();ctx.moveTo(bot.x,bot.y);ctx.lineTo(top.x,top.y);ctx.stroke();
        }
      }
    }else if((e.tunnel||e.covered)&&playerLevel>=-.45){
      if((e.hA??0)>-.45)drawPortal(e,true);
      if((e.hB??0)>-.45)drawPortal(e,false);
    }
  }
}
drawRoadGroup(underRoads,0);
// Passages piétons tagués OSM : zébras cartoon au sol.
if(World.streetLifeSetting(save.streetLife)!=='off'&&adaptiveScale>=.6){
  for(const c of map.crossings||[]){
    if(Math.hypot(c.x-player.x,c.y-player.y)>175)continue;
    if(!c._edge)c._edge=roadAt(c,{level:c.level||0});
    const e=c._edge;if(!e)continue;
    const dx=e.B.x-e.A.x,dy=e.B.y-e.A.y,l=e.l||1,ux=dx/l,uy=dy/l,nx=-uy,ny=ux;
    const hit=pointSegT(c,e.A,e.B);
    ctx.strokeStyle='rgba(244,241,222,.85)';ctx.lineCap='round';
    ctx.lineWidth=Math.max(1.2,z*.85);
    for(let k=-2;k<=2;k++){
      const cx=hit.x+ux*k*1.7,cy=hit.y+uy*k*1.7,half=e.width*.42;
      const p1=project({x:cx+nx*half,y:cy+ny*half},0,edgeSurfaceAbs(e,hit.t));
      const p2=project({x:cx-nx*half,y:cy-ny*half},0,edgeSurfaceAbs(e,hit.t));
      ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.stroke();
    }
  }
}
for(const cable of map.powerLines||[]){if(cable.points.length<2)continue;const height=cable.underground?0:(cable.source==='ENEDIS'?10:10),projected=cable.points.map(p=>project(p,height));let cableVisible=false;for(let i=0;i<projected.length-1;i++){const a=cable.points[i],b=cable.points[i+1],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(screenVisible(a,100)||screenVisible(b,100)||screenVisible(mid,100)){cableVisible=true;break}}if(!cableVisible)continue;if(cable.source==='ENEDIS'&&!cable.underground){
 // Three fine, closely spaced conductors: a playful silhouette inspired by the birds-on-a-wire look.
 const drawStrand=(offset,color,width)=>{ctx.beginPath();for(let i=0;i<projected.length;i++){const a=projected[Math.max(0,i-1)],b=projected[Math.min(projected.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,q=projected[i];const x=q.x+nx*offset*z,y=q.y+ny*offset*z;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)}ctx.strokeStyle=color;ctx.lineWidth=Math.max(.7,width*z);ctx.lineCap='round';ctx.stroke()};
 // Soft ground shadow follows the real cable route, below the elevated conductors.
 ctx.beginPath();for(let i=0;i<cable.points.length;i++){const q=project(cable.points[i],0);if(i)ctx.lineTo(q.x+4*z,q.y+6*z);else ctx.moveTo(q.x+4*z,q.y+6*z)}ctx.strokeStyle='#17231f75';ctx.lineWidth=Math.max(1.2,z*1.35);ctx.stroke();
 drawStrand(-2.2,'#b85c27',.8);drawStrand(0,'#ffb05e',.95);drawStrand(2.2,'#d87532',.8);
 }else{
 ctx.beginPath();for(let i=0;i<projected.length;i++){const q=projected[i];if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y)}
 ctx.strokeStyle=cable.underground?'#b4a477aa':cable.source==='IGN'?'#f0d56a':cable.type==='line'?'#f0d56a':'#e7e0b5';
 ctx.lineWidth=cable.underground?Math.max(.7,z*.45):Math.max(2,z*(cable.source==='IGN'?1.25:cable.type==='line'?1.15:.95));ctx.setLineDash(cable.underground?[4*z,5*z]:[]);ctx.stroke();ctx.setLineDash([]);
 if(!cable.underground){ctx.strokeStyle=cable.source==='IGN'?'#fff0a8':'#fff4c477';ctx.lineWidth=Math.max(.7,z*.3);ctx.stroke()}
 }}
for(const pole of map.powerPoles||[]){if(!screenVisible(pole,40))continue;const q=project(pole,0),h=pole.height|| (pole.type==='tower'?13:pole.type==='portal'?9:5),top=project(pole,h);if(pole.source==='ENEDIS'){ctx.fillStyle='#17231f70';ctx.beginPath();ctx.ellipse(q.x+4*z,q.y+6*z,4.2*z,1.8*z,-.15,0,TAU);ctx.fill()}ctx.strokeStyle=pole.source==='ENEDIS'?'#594a36':pole.source==='IGN'?'#f4d36a':'#28342e';ctx.lineWidth=Math.max(1.5,z*(pole.source==='IGN'?1.8:pole.type==='tower'?1.5:1.15));ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(top.x,top.y);ctx.moveTo(top.x-3.5*z,top.y+1.5*z);ctx.lineTo(top.x+3.5*z,top.y+1.5*z);ctx.stroke();ctx.fillStyle=pole.source==='ENEDIS'?'#d8b98a':'#d8d1b5';ctx.beginPath();ctx.arc(q.x,q.y,1.4*z,0,TAU);ctx.fill()}
drawRoadLabels(visible);
for(const mark of skidMarks){const a1=project({x:mark.x1,y:mark.y1},(mark.level||0)*World.LEVEL_HEIGHT),a2=project({x:mark.x2,y:mark.y2},(mark.level||0)*World.LEVEL_HEIGHT);if(a1.x<-40||a1.x>W+40||a1.y<-40||a1.y>H+40)continue;ctx.strokeStyle='rgba(18,22,24,'+(.5*Math.min(1,mark.life/5))+')';ctx.lineWidth=Math.max(1.4,z*.34);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a1.x,a1.y);ctx.lineTo(a2.x,a2.y);ctx.stroke()}
let draw=[],buildingCandidates=new Set(),cellRadius=Math.min(20,Math.ceil((Math.max(W,H)/(Math.max(z,.5)*.65)+100)/64)),cellX=Math.floor(player.x/64),cellY=Math.floor(player.y/64);for(let gx=cellX-cellRadius;gx<=cellX+cellRadius;gx++)for(let gy=cellY-cellRadius;gy<=cellY+cellRadius;gy++){let cell=map.grid.get(gx+','+gy);if(cell)for(let b of cell)buildingCandidates.add(b)}let buildingDrawCount=0;for(let b of buildingCandidates){if(screenVisible({x:(b.minX+b.maxX)/2,y:(b.minY+b.maxY)/2},Math.max(b.maxX-b.minX,b.maxY-b.minY)*z+60)){draw.push({y:project({x:b.maxX,y:b.maxY}).y,fn:()=>drawBuilding(b)});buildingDrawCount++}}if(window.__pauBuildingDiag){window.__pauBuildingDiag.candidates=buildingCandidates.size;window.__pauBuildingDiag.visible=buildingDrawCount;if(frame%20===0)showPauBuildingDiag()}const aboveVehicles=[];const abovePedestrians=[];
for(const ped of pedestrians){
  if(!screenVisible(ped,26))continue;
  if((ped.level||0)>playerLevel+.5)abovePedestrians.push(ped);
  else draw.push({y:project(ped,(ped.level||0)*World.LEVEL_HEIGHT).y,fn:()=>drawPedestrian(ped)});
}
for(let n of [...traffic,...police,player]){
  if(!screenVisible(n,30))continue;
  const lvl=n===player?playerLevel:(n.level||0);
  // Véhicules au-dessus du joueur (sur le tablier pendant qu'il passe
  // dessous) : dessinés après le tablier. En tunnel, tout le monde
  // reste visible, joueur compris.
  if(n!==player&&lvl>playerLevel+.5)aboveVehicles.push(n);
  else draw.push({y:project(n,lvl*World.LEVEL_HEIGHT).y,fn:()=>carDraw(n,n===player)});
}
draw.sort((a,b)=>a.y-b.y);for(let o of draw)o.fn();
// Structures au-dessus du joueur, découpées autour de lui.
if(overRoads.length)drawRoadGroup(overRoads,15);
if(playerLevel<-.45){
  // Toit du tunnel : voile sombre translucide découpé autour du joueur,
  // portails aux extrémités au sol. La voiture reste toujours lisible.
  for(const e of visible){
    if(!(e.tunnel||e.covered)||edgeMidLevel(e)>-.45)continue;
    if(dist({x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2},player)>140)continue;
    lineSurface(e,'rgba(18,26,30,.52)',z*e.width*1.18,[],16);
    lineSurface(e,'rgba(232,220,192,.5)',Math.max(1,z*.35),[],16,e.width*.56);
    lineSurface(e,'rgba(232,220,192,.5)',Math.max(1,z*.35),[],16,-e.width*.56);
    if((e.hA??0)>-.45)drawPortal(e,true);
    if((e.hB??0)>-.45)drawPortal(e,false);
  }
  // Assombrissement d'intérieur, sans masquer la voiture (déjà dessinée,
  // le voile est léger et la découpe garde son entourage clair).
  ctx.fillStyle='rgba(8,14,20,.16)';ctx.fillRect(0,0,W,H);
}
for(const ped of abovePedestrians)drawPedestrian(ped);
for(const n of aboveVehicles)carDraw(n,false);
for(const q of driveParticles){const pos=project(q,(q.kind==='spark'?.6:.35)+(q.level||0)*World.LEVEL_HEIGHT);if(pos.x<-30||pos.x>W+30||pos.y<-30||pos.y>H+30)continue;const fade=clamp(q.life/q.max,0,1);if(q.kind==='smoke'||q.kind==='spray'||q.kind==='snowspray'){ctx.fillStyle=q.kind==='spray'?'rgba(170,215,240,'+(.5*fade)+')':'rgba(238,242,240,'+(.4*fade)+')';ctx.beginPath();ctx.arc(pos.x,pos.y,Math.max(1,q.r*z),0,TAU);ctx.fill()}else{ctx.fillStyle='rgba(255,'+Math.round(150+90*fade)+',60,'+(.9*fade)+')';ctx.beginPath();ctx.arc(pos.x,pos.y,Math.max(1,q.r*z),0,TAU);ctx.fill()}}
drawStreetSigns();
// Les conducteurs HTA sont en hauteur : on les redessine après les véhicules
// pour éviter que la voiture semble passer au-dessus des fils.
for(const cable of map.powerLines||[]){
 if(cable.source!=='ENEDIS'||cable.underground||cable.points.length<2)continue;
 const projected=cable.points.map(p=>project(p,10));
 let visibleCable=false;
 for(let i=0;i<projected.length-1;i++){
  const a=cable.points[i],b=cable.points[i+1],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  if(screenVisible(a,100)||screenVisible(b,100)||screenVisible(mid,100)){visibleCable=true;break}
 }
 if(!visibleCable)continue;
 const drawStrand=(offset,color,width)=>{
  ctx.beginPath();
  for(let i=0;i<projected.length;i++){
   const a=projected[Math.max(0,i-1)],b=projected[Math.min(projected.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,q=projected[i];
   const x=q.x+nx*offset*z,y=q.y+ny*offset*z;
   if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
  }
  ctx.strokeStyle=color;ctx.lineWidth=Math.max(.7,width*z);ctx.lineCap='round';ctx.stroke();
 };
 drawStrand(-2.2,'#b85c27',.8);
 drawStrand(0,'#ffb05e',.95);
 drawStrand(2.2,'#d87532',.8);
}
// Dinosaurs are redrawn in the foreground after roads, buildings and vehicles:
// their feet stay anchored to the meadow while their faceted bodies remain clearly visible.
for(const v of map.vegetation||[]){
 if(v.kind!=='area'||!v.poly||!/^(grass|meadow|grassland)$/.test(v.type||''))continue;
 for(const dino of meadowDinoPoints(v)){
  const pose=meadowDinoPose(dino,v.poly);if(screenVisible(pose,34))dinosaurSprite(project(pose),dino.type,dino.seed,pose.walk,pose.dir);
 }
}
for(const p of map.parks||[]){
 for(const dino of parkDinoPoints(p)){
  const pose=meadowDinoPose(dino,p);if(screenVisible(pose,36))dinosaurSprite(project(pose),dino.type,dino.seed,pose.walk,pose.dir);
 }
}
for(const d of fallbackDinos){const t=elapsed*.24+d.seed*TAU,pose={x:d.x+Math.sin(t)*3.2,y:d.y+Math.cos(t*1.3)*1.8,walk:t*5,dir:Math.cos(t)>=0?1:-1};if(screenVisible(pose,42))dinosaurSprite(project(pose),d.type,d.seed,pose.walk,pose.dir)}
if(mission?.target!=null)marker(map.nodes[mission.target]);
if(boostFx>.08){ctx.strokeStyle='rgba(190,245,255,'+(.34*boostFx)+')';ctx.lineWidth=2;ctx.lineCap='round';for(let i=0;i<26;i++){const ang=(i/26)*TAU+Math.sin(elapsed*9+i)*.05,rad=Math.max(W,H)*(.34+((i*37)%10)/38),len=(46+((i*53)%70))*boostFx,cx=W/2+Math.cos(ang)*rad,cy=H*.53+Math.sin(ang)*rad*.72;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(ang)*len,cy+Math.sin(ang)*len*.72);ctx.stroke()}}
drawWeatherOverlay(ws);/* Aucun capot dessiné en surimpression : les vues cockpit et oblique restent dégagées. *//* Les dinosaures sont uniquement rendus dans leurs prairies/parcs : aucun sprite attaché au joueur. */if(player.impact>0){ctx.strokeStyle='#ffb45a75';ctx.lineWidth=6;ctx.strokeRect(4,4,W-8,H-8)}if(player.roll){ctx.save();ctx.textAlign='center';ctx.font='900 '+Math.max(22,Math.min(42,W*.055))+'px system-ui';ctx.lineWidth=5;ctx.strokeStyle='#10231dcc';ctx.fillStyle='#ffe08a';ctx.strokeText('TONNEAU !',W/2,H*.25);ctx.fillText('TONNEAU !',W/2,H*.25);ctx.restore()}}

// ---- Noms de rues : étiquettes au sol, panneaux d'intersection, minimap ----
function drawRoadLabels(visible){
  // Étiquettes le long des grands axes nommés, anti-collision écran simple.
  const placed=[];
  const candidates=visible
    .filter(e=>e.l>42&&e.width>=10&&World.streetLabel(e))
    .sort((a,b)=>dist(player,{x:(a.A.x+a.B.x)/2,y:(a.A.y+a.B.y)/2})-dist(player,{x:(b.A.x+b.B.x)/2,y:(b.A.y+b.B.y)/2}))
    .slice(0,40);
  ctx.font='600 10px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const e of candidates){
    if(placed.length>=8)break;
    const mid={x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2};
    if(dist(player,mid)>520)continue;
    const q=project(mid,World.edgeSurfaceLevel(e,.5)*World.LEVEL_HEIGHT);
    if(q.x<40||q.x>W-40||q.y<40||q.y>H-40)continue;
    const label=World.truncateLabel(World.streetLabel(e),34);
    const w=(ctx.measureText(label)?.width||label.length*6)+10,h=14;
    const rect={x:q.x-w/2,y:q.y-h/2-10,width:w,height:h};
    if(placed.some(o=>rect.x<o.x+o.width+8&&rect.x+rect.width+8>o.x&&rect.y<o.y+o.height+8&&rect.y+rect.height+8>o.y))continue;
    placed.push(rect);
    ctx.fillStyle='#07131899';ctx.beginPath();ctx.roundRect(rect.x,rect.y,rect.width,rect.height,4);ctx.fill();
    ctx.fillStyle='#d9f4ec';ctx.fillText(label,q.x,rect.y+rect.height/2+.5);
  }
  ctx.textBaseline='alphabetic';
}
function drawStreetSigns(){
  if(!player||!map?.nodes?.length)return;
  // Intersections proches portant au moins un nom de rue distinct.
  const candidates=[];
  const cellX=Math.floor(player.x/64),cellY=Math.floor(player.y/64);
  const seenNodes=new Set();
  for(let gx=cellX-5;gx<=cellX+5;gx++)for(let gy=cellY-5;gy<=cellY+5;gy++){
    for(const e of map.edgeGrid.get(gx+','+gy)||[]){
      for(const id of [e.a,e.b]){
        if(seenNodes.has(id))continue;seenNodes.add(id);
        const node=map.nodes[id];if(!node)continue;
        const d=dist(player,node);if(d<26||d>330)continue;
        const labels=[];
        for(const link of node.links){
          const label=World.streetLabel(link.e);
          if(label&&!labels.includes(label))labels.push(label);
          if(labels.length>=2)break;
        }
        if(!labels.length)continue;
        // Un vrai carrefour, ou un changement de nom de rue.
        if(node.links.length<3&&labels.length<2)continue;
        const q=project(node,(node.junctionLevel??node.level??0)*World.LEVEL_HEIGHT);
        if(q.x<30||q.x>W-30||q.y<70||q.y>H-30)continue;
        candidates.push({x:q.x,y:q.y-26*z*.55,labels,distance:d,node:id,base:q});
      }
    }
  }
  const signs=World.selectStreetSigns(candidates,{maxSigns:6});
  const byNode=new Map(candidates.map(c=>[c.node,c]));
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const sign of signs){
    const candidate=byNode.get(sign.node);if(!candidate)continue;
    const base=candidate.base;
    // Poteau
    ctx.strokeStyle='#9fb8b2';ctx.lineWidth=Math.max(1.4,z*.32);
    ctx.beginPath();ctx.moveTo(base.x,base.y);ctx.lineTo(base.x,sign.y+sign.height);ctx.stroke();
    // Plaque
    ctx.fillStyle='#0d3b34e8';ctx.strokeStyle='#6cf2d5';ctx.lineWidth=1.2;
    ctx.beginPath();ctx.roundRect(sign.x,sign.y,sign.width,sign.height,4);ctx.fill();ctx.stroke();
    ctx.fillStyle='#eafff8';ctx.font='700 10.5px system-ui';
    sign.labels.forEach((label,i)=>{
      ctx.fillText(label,sign.x+sign.width/2,sign.y+8+(i+.5)*15-2);
    });
  }
  ctx.textBaseline='alphabetic';
}
function drawMinimapLabels(pos,scale){
  // Quelques noms d'axes sur la minimap, sans surcharge.
  if(!map?.edges?.length)return;
  const byName=new Map();
  for(const e of map.edges){
    const label=World.streetLabel(e);
    if(!label||e.width<10)continue;
    const current=byName.get(label);
    if(!current||e.l>current.l)byName.set(label,e);
  }
  const placed=[];
  mx.font='600 7.5px system-ui';mx.textAlign='center';mx.textBaseline='middle';
  for(const [label,e] of [...byName.entries()].sort((a,b)=>b[1].l-a[1].l)){
    if(placed.length>=5)break;
    const mid={x:(e.A.x+e.B.x)/2,y:(e.A.y+e.B.y)/2};
    const [x,y]=pos(mid);
    if(x<14||x>mini.width-14||y<8||y>mini.height-8)continue;
    const text=World.truncateLabel(label,18);
    const w=(mx.measureText(text)?.width||text.length*4)+4,h=9;
    const rect={x:x-w/2,y:y-h/2,width:w,height:h};
    if(placed.some(o=>rect.x<o.x+o.width+4&&rect.x+rect.width+4>o.x&&rect.y<o.y+o.height+4&&rect.y+rect.height+4>o.y))continue;
    placed.push(rect);
    mx.fillStyle='#112626cc';mx.fillRect(rect.x,rect.y,rect.width,rect.height);
    mx.fillStyle='#bfe9dd';mx.fillText(text,x,y+.5);
  }
  mx.textBaseline='alphabetic';
}

// Pays du territoire : via la recherche d'adresse, sinon géocodage inverse
// best-effort (détermine le côté de conduite du trafic).
async function resolveCountryCode(latitude,longitude){
  if(territoryConfig?.countryCode)return territoryConfig.countryCode;
  try{
    const url='https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=3&lat='+encodeURIComponent(latitude)+'&lon='+encodeURIComponent(longitude);
    const response=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{Accept:'application/json'}});
    if(!response.ok)return '';
    const data=await response.json();
    const code=(data.address?.country_code||'').toUpperCase();
    if(code&&territoryConfig){territoryConfig.countryCode=code;pendingCountryCode=code;
      if(World.drivingSideForCountry(code)==='left')notify('Conduite à gauche dans ce pays');}
    return code;
  }catch{return ''}
}

// ---- Streaming de tuiles ---------------------------------------------------
// Charge progressivement les tuiles OSM de 1 km autour du joueur (priorité
// à la direction de déplacement) et les fusionne dans la carte courante.
// Borné : une requête à la fois, plafond d'objets par tuile, éviction des
// tuiles lointaines au-delà des plafonds mémoire. Les tuiles streamées sont
// persistées dans IndexedDB (14 jours, plafonds entrées/octets) en plus du
// cache HTTP du service worker.
const STREAM_MAX_EDGES=70000,STREAM_MAX_BUILDINGS=45000,STREAM_MAX_ELEMENTS=26000;
let streamTiles=new Map(); // key -> {state:'loaded'|'loading'|'failed',retryAt}
let streamLoading=false,streamTimer=0,streamNextFetchAt=0,streamAnnounced=false,streamServerIndex=0;
function resetStreaming(assumeComplete){
  resetTerrain();
  streamTiles=new Map();streamLoading=false;streamNextFetchAt=0;streamAnnounced=false;
  if(!map?.geoOrigin||!map.streaming)return;
  if(assumeComplete){
    // Territoire importé en bloc via Overpass : son emprise est complète.
    for(const key of World.tilesIntersecting(map.bounds))streamTiles.set(key,{state:'loaded'});
  }
}
function updateStreaming(){
  if(!running||!player||!map?.streaming||!map.geoOrigin||streamLoading)return;
  if(Date.now()<streamNextFetchAt)return;
  const wanted=World.desiredTiles(player,player.a,player.v);
  const now=Date.now();
  const next=wanted.find(t=>{
    const known=streamTiles.get(t.key);
    return !known||(known.state==='failed'&&now>=(known.retryAt||0));
  });
  if(next)fetchStreamTile(next);
}
async function fetchStreamTile(tile){
  streamLoading=true;
  streamTiles.set(tile.key,{state:'loading'});
  const geoBounds=World.tileGeoBounds(map.geoOrigin,tile.tx,tile.ty);
  const cachedTile=await restoreStreamTile(geoBounds);
  if(cachedTile){
    try{
      parseOSM({elements:cachedTile.elements},map.name,geoBounds,{into:map,origin:map.geoOrigin,tileKey:tile.key});
      index(map);streamTiles.set(tile.key,{state:'loaded',cached:true});evictStreamTiles();hud();minimap();
    }catch(error){streamTiles.set(tile.key,{state:'failed',retryAt:Date.now()+60000});console.warn('OVERDRIVE tuile cache',tile.key,error)}
    streamLoading=false;streamNextFetchAt=Date.now()+150;return;
  }
  const france=isFranceTerritory();
  const boxes=World.splitBoundsForOverpass(geoBounds);
  const clauses=boxes.map(b=>{const box=b.join(',');return 'way[highway~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|road)$"]('+box+');'+(france?'':'way[building]('+box+');')+'way[leisure=park]('+box+');way[natural=water]('+box+');'+osmLifeClauses(box);}).join('');
  const query='[out:json][timeout:60];('+clauses+');out geom;';
  const servers=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
  let payload=null,lastError=null;
  for(let attempt=0;attempt<servers.length&&!payload;attempt++){
    const server=servers[(streamServerIndex+attempt)%servers.length];
    try{
      const response=await fetch(server+'?data='+encodeURIComponent(query),{signal:AbortSignal.timeout(70000),headers:{Accept:'application/json'}});
      if(!response.ok)throw Error('HTTP '+response.status);
      const json=await response.json();
      if(!Array.isArray(json.elements))throw Error('Réponse OSM invalide');
      payload=json;streamServerIndex=(streamServerIndex+attempt+1)%servers.length;
    }catch(error){lastError=error}
  }
  try{
    if(!payload)throw lastError||Error('Serveurs Overpass indisponibles');
    let elements=payload.elements,degraded=false;
    if(elements.length>STREAM_MAX_ELEMENTS){
      // Zone très dense : on garde routes/parcs/eau, les bâtiments
      // attendront un éventuel chargement dédié.
      elements=elements.filter(e=>!e.tags?.building&&!/^(footway|path|steps)$/.test(e.tags?.highway||''));
      degraded=true;
    }
    if(france){
      try{
        const {features}=await fetchIgnBuildings(geoBounds,{maxFeatures:12000,timeout:25000});
        const ignElements=World.ignBuildingsToElements(features);
        if(ignElements.length)elements=World.mergeIgnBuildings(elements,ignElements);
        else throw Error('Aucun bâtiment IGN sur la tuile');
        map.buildingSource='IGN BD TOPO';
      }catch(ignError){
        // Repli transparent : bâtiments OSM de la tuile via Overpass.
        console.warn('Tuile IGN indisponible, repli OSM',tile.key,ignError);
        try{
          const bq='[out:json][timeout:60];('+boxes.map(b=>'way[building]('+b.join(',')+');').join('')+');out geom;';
          const br=await fetch(servers[streamServerIndex%servers.length]+'?data='+encodeURIComponent(bq),{signal:AbortSignal.timeout(70000),headers:{Accept:'application/json'}});
          if(br.ok){const bj=await br.json();if(Array.isArray(bj.elements))elements=[...elements,...bj.elements.filter(e=>e.tags?.building)]}
        }catch{}
      }
    }
    const edgesBefore=map.edges.length;
    parseOSM({elements},map.name,geoBounds,{into:map,origin:map.geoOrigin,tileKey:tile.key});persistStreamTile(geoBounds,elements);
    index(map);
    streamTiles.set(tile.key,{state:'loaded',degraded});
    evictStreamTiles();
    if(!streamAnnounced&&map.edges.length>edgesBefore){
      streamAnnounced=true;
      notify('Streaming actif : la carte se charge autour de toi');
    }
    hud();minimap();
  }catch(error){
    streamTiles.set(tile.key,{state:'failed',retryAt:Date.now()+60000});
    console.warn('OVERDRIVE tuile',tile.key,'indisponible',error);
  }finally{
    streamLoading=false;
    streamNextFetchAt=Date.now()+1500; // politesse envers Overpass
  }
}
function evictStreamTiles(){
  if(map.edges.length<=STREAM_MAX_EDGES&&map.buildings.length<=STREAM_MAX_BUILDINGS)return;
  const loadedKeys=[...streamTiles.entries()].filter(([,v])=>v.state==='loaded').map(([k])=>k);
  const candidates=World.evictionCandidates(loadedKeys,player,3400);
  const evict=new Set();
  for(const candidate of candidates){
    if(map.edges.length<=STREAM_MAX_EDGES&&map.buildings.length<=STREAM_MAX_BUILDINGS)break;
    evict.add(candidate.key);
    map.edges=map.edges.filter(e=>e.tile!==candidate.key);
    map.buildings=map.buildings.filter(b=>b.tile!==candidate.key);
  }
  if(!evict.size)return;
  map.parks=map.parks.filter(p=>!evict.has(p.tile));
  map.water=map.water.filter(p=>!evict.has(p.tile));
  map.vegetation=map.vegetation.filter(v=>!evict.has(v.tile));
  if(map.pois)map.pois=map.pois.filter(p=>!evict.has(p.tile));
  if(map.crossings)map.crossings=map.crossings.filter(p=>!evict.has(p.tile));
  if(map.landuse)map.landuse=map.landuse.filter(p=>!evict.has(p.tile));
  if(map.pedPaths)map.pedPaths=map.pedPaths.filter(p=>!evict.has(p.tile));
  // Reconstruire les liens orientés depuis les segments restants.
  for(const n of map.nodes)n.links=[];
  for(const e of map.edges){
    if(e.oneway>=0)map.nodes[e.a].links.push({to:e.b,e});
    if(e.oneway<=0)map.nodes[e.b].links.push({to:e.a,e});
  }
  for(const key of evict)streamTiles.delete(key);
  index(map);
}

// ---- Terrain et relief réels ---------------------------------------------
// Grille d'élévation 17x17 par tuile de streaming (1 km), chargée en
// arrière-plan autour du joueur, une tuile à la fois, sans bloquer le
// démarrage. France : IGN RGE ALTI via l'API altimétrique Géoplateforme
// (Licence Ouverte, attribution © IGN). Monde (et repli France) : tuiles
// Terrarium AWS Open Data / Tilezen. Échec ou hors ligne : sol plat
// propre, le jeu continue. Cache IndexedDB 30 jours.
const TERRAIN_TTL=30*24*60*60*1000;
let terrainTiles=new Map(); // key -> {state,grid,source,retryAt}
let terrainLoading=false,terrainNextFetchAt=0,terrainBlend=0,camElev=null;
let terrainImageCache=new Map(); // tuiles Terrarium décodées, borné
function terrainExagg(){return save.terrain==='plat'?0:save.terrain==='reel'?1:1.35}
function resetTerrain(){terrainTiles=new Map();terrainLoading=false;terrainNextFetchAt=0;terrainBlend=0;camElev=null;terrainImageCache=new Map()}
function terrainGridAt(x,y){
  const tx=Math.floor(x/1000),ty=Math.floor(y/1000);
  const direct=terrainTiles.get(tx+','+ty);
  if(direct?.grid)return direct.grid;
  // Voisine chargée la plus proche : son bord se prolonge (clamp) plutôt
  // qu'une falaise vers le plat en attendant la tuile manquante.
  let best=null,bestD=Infinity;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    const entry=terrainTiles.get((tx+dx)+','+(ty+dy));
    if(!entry?.grid)continue;
    const d=dx*dx+dy*dy;
    if(d<bestD){bestD=d;best=entry.grid}
  }
  return best;
}
function terrainElevationAt(p){
  if(!p||save.terrain==='plat')return null;
  const grid=terrainGridAt(p.x,p.y);
  return grid?World.sampleTerrainGrid(grid,p.x,p.y):null;
}
// Altitude visuelle relative à la caméra, exagération et fondu d'arrivée
// appliqués : c'est elle que project() ajoute à la hauteur des objets.
function terrainHeightAt(p){
  if(terrainBlend<=0||camElev==null)return 0;
  const elev=terrainElevationAt(p);
  return elev==null?0:(elev-camElev)*terrainExagg()*terrainBlend;
}
function terrainGradientAt(p){
  if(save.terrain==='plat')return{gx:0,gy:0,grade:0};
  const grid=terrainGridAt(p.x,p.y);
  return grid?World.terrainGradient(grid,p.x,p.y):{gx:0,gy:0,grade:0};
}
function terrainSourceLabel(){
  let ign=false,terrarium=false;
  for(const entry of terrainTiles.values()){
    if(entry.source==='IGN RGE ALTI')ign=true;
    if(entry.source==='Terrarium')terrarium=true;
  }
  return ign?' · © IGN RGE ALTI':terrarium?' · RELIEF TILEZEN/AWS':'';
}
function updateTerrain(){
  if(!player||!map?.geoOrigin||map.source==='demo'||terrainLoading||save.terrain==='plat')return;
  if(Date.now()<terrainNextFetchAt)return;
  const wanted=World.desiredTiles(player,player.a,player.v);
  const now=Date.now();
  const next=wanted.find(t=>{
    const known=terrainTiles.get(t.key);
    return !known||(known.state==='failed'&&now>=(known.retryAt||0));
  });
  if(next)fetchTerrainTile(next);
}
async function restoreTerrainTile(cacheKey){
  try{
    const db=await openMapDB();
    try{
      const entry=await new Promise((resolve,reject)=>{
        const tx=db.transaction('terrain','readonly'),q=tx.objectStore('terrain').get(cacheKey);
        q.onsuccess=()=>resolve(q.result||null);q.onerror=()=>reject(q.error);
      });
      if(entry&&Date.now()-(entry.cachedAt||0)<=TERRAIN_TTL&&Array.isArray(entry.values))return entry;
      return null;
    }finally{db.close()}
  }catch{return null}
}
async function persistTerrainTile(cacheKey,values,source){
  try{
    const db=await openMapDB();
    try{
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('terrain','readwrite'),store=tx.objectStore('terrain');
        store.put({values:values.map(v=>Math.round(v*10)/10),source,cachedAt:Date.now()},cacheKey);
        tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
      });
      // Plafond simple : 240 tuiles de relief (~1 Mo), plus anciennes dehors.
      const snapshot=await new Promise((resolve,reject)=>{
        const tx=db.transaction('terrain','readonly'),store=tx.objectStore('terrain');
        const keys=store.getAllKeys(),vals=store.getAll();
        tx.oncomplete=()=>resolve({keys:keys.result||[],vals:vals.result||[]});
        tx.onerror=()=>reject(tx.error);
      });
      if(snapshot.keys.length>240){
        const entries=snapshot.keys.map((key,i)=>({key,at:snapshot.vals[i]?.cachedAt||0}))
          .sort((a,b)=>a.at-b.at).slice(0,snapshot.keys.length-240);
        await new Promise((resolve,reject)=>{
          const tx=db.transaction('terrain','readwrite'),store=tx.objectStore('terrain');
          entries.forEach(e=>store.delete(e.key));
          tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
        });
      }
    }finally{db.close()}
  }catch{}
}
// Points de grille d'une tuile, en lat/lon (ligne par ligne, nord -> sud).
function terrainGridPoints(tile){
  const n=World.TERRAIN_N,points=[];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=tile.tx*1000+(i/(n-1))*1000,y=tile.ty*1000+(j/(n-1))*1000;
    points.push(World.worldToLatLon(map.geoOrigin,x,y));
  }
  return points;
}
async function fetchIgnTerrain(tile){
  const points=terrainGridPoints(tile);
  const lon=points.map(p=>p.lon.toFixed(6)).join('|');
  const lat=points.map(p=>p.lat.toFixed(6)).join('|');
  const url='https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json?lon='+
    encodeURIComponent(lon)+'&lat='+encodeURIComponent(lat)+
    '&resource=ign_rge_alti_wld&delimiter=%7C&indent=false';
  const response=await fetch(url,{signal:AbortSignal.timeout(20000),headers:{Accept:'application/json'}});
  if(!response.ok)throw Error('IGN RGE ALTI HTTP '+response.status);
  const json=await response.json();
  const elevations=json?.elevations;
  if(!Array.isArray(elevations)||elevations.length!==points.length)throw Error('Réponse IGN altimétrie incomplète');
  return elevations.map(e=>Number(e.z));
}
async function terrariumImage(z,x,y){
  const key=z+'/'+x+'/'+y;
  if(terrainImageCache.has(key))return terrainImageCache.get(key);
  const url='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+key+'.png';
  const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error('Terrarium HTTP '+response.status);
  const blob=await response.blob();
  let bitmap;
  if(window.createImageBitmap)bitmap=await createImageBitmap(blob);
  else{
    bitmap=await new Promise((resolve,reject)=>{
      const img=new Image(),objectUrl=URL.createObjectURL(blob);
      img.onload=()=>{URL.revokeObjectURL(objectUrl);resolve(img)};
      img.onerror=reject;img.src=objectUrl;
    });
  }
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  g.drawImage(bitmap,0,0);
  const data=g.getImageData(0,0,256,256).data;
  if(terrainImageCache.size>24)terrainImageCache.delete(terrainImageCache.keys().next().value);
  terrainImageCache.set(key,data);
  return data;
}
async function fetchTerrariumTerrain(tile){
  const zoom=14,points=terrainGridPoints(tile),values=[];
  // Regroupe les points par tuile slippy (1 à 4 images pour 1 km).
  const pixels=points.map(p=>World.mercatorPixel(p.lat,p.lon,zoom));
  const needed=new Map();
  for(const px of pixels){
    const tx=Math.floor(px.x/256),ty=Math.floor(px.y/256);
    needed.set(tx+','+ty,{tx,ty});
  }
  const images=new Map();
  for(const {tx,ty} of needed.values())images.set(tx+','+ty,await terrariumImage(zoom,tx,ty));
  const heightAt=(px,py)=>{
    const tx=Math.floor(px/256),ty=Math.floor(py/256);
    const data=images.get(tx+','+ty);
    if(!data)return 0;
    const ix=Math.max(0,Math.min(255,Math.floor(px-tx*256)));
    const iy=Math.max(0,Math.min(255,Math.floor(py-ty*256)));
    const o=(iy*256+ix)*4;
    return World.terrariumHeight(data[o],data[o+1],data[o+2]);
  };
  for(const px of pixels){
    // Moyenne 2x2 pixels : lisse le bruit du modèle numérique mondial.
    values.push((heightAt(px.x,px.y)+heightAt(px.x+2,px.y)+
      heightAt(px.x,px.y+2)+heightAt(px.x+2,px.y+2))/4);
  }
  return values;
}
async function fetchTerrainTile(tile){
  terrainLoading=true;
  terrainTiles.set(tile.key,{state:'loading'});
  const france=isFranceTerritory();
  const cacheKey=World.terrainTileCacheKey(map.geoOrigin,tile.tx,tile.ty,france?'ign':'terrarium');
  try{
    let values=null,source='';
    const cached=await restoreTerrainTile(cacheKey);
    if(cached){values=cached.values;source=cached.source||(france?'IGN RGE ALTI':'Terrarium')}
    if(!values&&france){
      try{values=await fetchIgnTerrain(tile);source='IGN RGE ALTI'}
      catch(ignError){
        console.warn('Relief IGN indisponible, repli Terrarium',tile.key,ignError);
        values=await fetchTerrariumTerrain(tile);source='Terrarium';
      }
    }
    if(!values){values=await fetchTerrariumTerrain(tile);source='Terrarium'}
    const grid=World.makeTerrainGrid(tile.tx,tile.ty,values,{source});
    if(!grid)throw Error('Grille de relief invalide');
    terrainTiles.set(tile.key,{state:'loaded',grid,source});
    if(!cached)persistTerrainTile(cacheKey,grid.values,source);
    // Éviction mémoire : au-delà de 49 tuiles, les plus lointaines partent.
    if(terrainTiles.size>49&&player){
      const loaded=[...terrainTiles.entries()].filter(([,v])=>v.state==='loaded').map(([k])=>k);
      for(const candidate of World.evictionCandidates(loaded,player,3400)){
        if(terrainTiles.size<=49)break;
        terrainTiles.delete(candidate.key);
      }
    }
    hud();
  }catch(error){
    terrainTiles.set(tile.key,{state:'failed',retryAt:Date.now()+120000});
    console.warn('OVERDRIVE relief indisponible, sol plat conservé',tile.key,error);
  }
  terrainLoading=false;
  terrainNextFetchAt=Date.now()+250;
}
// Maillage cartoon du sol : cellules colorées en paliers selon altitude
// relative et pente, encrage léger aux changements de palier. Dessiné
// avant eau, végétation et routes ; trié de loin en près.
function drawTerrain(){
  if(terrainBlend<=0||camElev==null||save.terrain==='plat')return;
  const step=adaptiveScale<.7||save.camera==='top'?50:25;
  const radius=Math.hypot(W,H)/(2*Math.max(z,.5))*.72+step*2;
  const x0=Math.floor((cam.x-radius)/step)*step,x1=cam.x+radius;
  const y0=Math.floor((cam.y-radius)/step)*step,y1=cam.y+radius;
  const cells=[];
  for(let gx=x0;gx<x1;gx+=step)for(let gy=y0;gy<y1;gy+=step){
    const corners=[{x:gx,y:gy},{x:gx+step,y:gy},{x:gx+step,y:gy+step},{x:gx,y:gy+step}];
    const elevs=corners.map(p=>terrainElevationAt(p));
    if(elevs.some(v=>v==null))continue;
    const center={x:gx+step/2,y:gy+step/2};
    const q=project(center);
    if(q.x<-step*z||q.x>W+step*z||q.y<-step*z||q.y>H+step*z)continue;
    const mean=elevs.reduce((a,b)=>a+b,0)/4;
    const slope=Math.max(...elevs)-Math.min(...elevs);
    cells.push({corners,elevs,mean,slope,depth:q.y});
  }
  cells.sort((a,b)=>a.depth-b.depth);
  for(const cell of cells){
    const rel=cell.mean-camElev;
    let fill;
    if(cell.mean>2400)fill='#e8ece7';
    else if(cell.mean>1650)fill=cell.slope>9?'#9a958a':'#a8ad93';
    else if(cell.slope>11)fill='#8d8574';
    else if(rel>28)fill='#8a9a68';
    else if(rel>10)fill='#7d9068';
    else if(rel>-8)fill='#71836a';
    else if(rel>-24)fill='#64806a';
    else fill='#57755f';
    const wsT=currentWeather();
    if(wsT.snowCover>0)fill=mixHex(fill,'#eef3f2',wsT.snowCover*(cell.mean>1200?.95:.8));
    else if(wsT.wetness>.3)fill=World.shadeHex(fill,.86);
    poly(cell.corners.map(p=>project(p)),fill,'rgba(24,44,36,.16)',1);
    // Courbe de niveau encrée quand la cellule franchit un palier de 10 m.
    const band=Math.floor(Math.min(...cell.elevs)/10),bandTop=Math.floor(Math.max(...cell.elevs)/10);
    if(bandTop>band&&adaptiveScale>=.7){
      const pts=cell.corners.map(p=>project(p));
      ctx.strokeStyle='rgba(38,62,48,.35)';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(pts[3].x,pts[3].y);ctx.lineTo(pts[2].x,pts[2].y);ctx.stroke();
    }
  }
}
function minimap(){let B=map.bounds;const spanX=B.maxX-B.minX,spanY=B.maxY-B.minY;if(Math.max(spanX,spanY)>2600&&player)B={minX:player.x-1300,maxX:player.x+1300,minY:player.y-1300,maxY:player.y+1300};let w=mini.width,h=mini.height,s=Math.min((w-10)/(B.maxX-B.minX||1),(h-10)/(B.maxY-B.minY||1)),ox=(w-(B.maxX-B.minX)*s)/2,oy=(h-(B.maxY-B.minY)*s)/2;let pos=p=>[ox+(p.x-B.minX)*s,oy+(p.y-B.minY)*s];mx.fillStyle='#112626';mx.fillRect(0,0,w,h);for(const pass of[-1,0,1]){mx.strokeStyle=pass<0?'#3d4a52':pass>0?'#c9b98a':'#66817e';mx.lineWidth=pass===0?1:1.6;mx.setLineDash(pass<0?[3,3]:[]);mx.beginPath();for(let e of map.edges){const lvl=Math.sign(World.edgeLevel(e));if(lvl!==pass)continue;const mxp=(e.A.x+e.B.x)/2,myp=(e.A.y+e.B.y)/2;if(mxp<B.minX-80||mxp>B.maxX+80||myp<B.minY-80||myp>B.maxY+80)continue;mx.moveTo(...pos(e.A));mx.lineTo(...pos(e.B))}mx.stroke()}mx.setLineDash([]);drawMinimapLabels(pos,s);for(let p of police){mx.fillStyle='#fc5f5f';mx.beginPath();mx.arc(...pos(p),2.6,0,TAU);mx.fill()}if(mission?.target!=null){mx.fillStyle='#ffd176';mx.beginPath();mx.arc(...pos(map.nodes[mission.target]),4,0,TAU);mx.fill()}mx.fillStyle='#7bf4d5';mx.beginPath();mx.arc(...pos(player),4.4,0,TAU);mx.fill();if(Math.abs(player.level||0)>.45){mx.fillStyle='#eafff8';mx.font='bold 9px system-ui';mx.textAlign='center';mx.fillText((player.level||0)>0?'▲ pont':'▼ tunnel',pos(player)[0],pos(player)[1]-8)}}
function hud(){sessionTopKmh=Math.max(sessionTopKmh,Math.abs(player.v)*3.6);$('cash').textContent=save.cash;$('heat').textContent='★'.repeat(heat)+'☆'.repeat(5-heat);$('speed').textContent=Math.round(Math.abs(player.v)*3.6);$('carname').textContent=cars[save.car].name;$('hp').style.width=player.hp+'%';$('hp').style.background=player.hp<30?'#fb795a':'#6cf2d5';$('damage').textContent=Math.round(player.hp)+'%';$('nitro').style.width=player.boost+'%';$('nitro').style.background=player.boosting?'#fff3b0':player.drifting?'#ffb45a':'#ffc66e';const boostLabel=$('boostlabel');if(boostLabel)boostLabel.textContent=player.boosting?'BOOST ⚡⚡':player.drifting?(player.assistDrift?'DÉRIVE ASSISTÉE +BOOST':'DÉRIVE +BOOST'):(touchBoostLatch?'BOOST VERROUILLÉ ⚡':'BOOST ⚡');document.querySelectorAll('[data-key]').forEach(b=>b.classList.toggle('active',!!keys[b.dataset.key]||(b.dataset.key==='boost'&&(!!player.boosting||touchBoostLatch))||(b.dataset.key==='hand'&&!!player.drifting)));$('clock').textContent=String(Math.floor(clock)).padStart(2,'0')+':'+String(Math.floor(clock%1*60)).padStart(2,'0');{const ws=currentWeather(),forced=World.weatherSetting(save.weather)!=='real';$('weatherstatus').textContent=ws.icon+' '+(ws.temp==null?ws.label:Math.round(ws.temp)+'°C · '+ws.label)+(forced?' (forcée)':'')+(ws.season?' · '+ws.season.label:'')+' · '+World.groundSurfaceStyle(ws).label;}let road=roadAt(player,{level:player.level||0,heading:player.a,speed:Math.abs(player.v),edge:player.road});const streetEl=$('streetlabel');if(streetEl){const elev=terrainElevationAt(player);const gradePct=Math.round((player.grade||0)*100);
streetEl.textContent=(World.streetLabel(road)?'📍 '+World.streetLabel(road):'')+(road?.bridge&&(player.level||0)>.45?' · pont':(road?.tunnel||road?.covered)&&(player.level||0)<-.45?' · tunnel':'')+
(elev!=null?' · ⛰ '+Math.round(elev+(player.level||0)*World.LEVEL_HEIGHT)+' m'+(Math.abs(gradePct)>=2?' · '+(gradePct>0?'↗ ':'↘ ')+Math.abs(gradePct)+' %':''):'')+
(World.drivingSideForCountry(territoryConfig?.countryCode)==='left'?' · conduite à gauche':'')+(World.streetLifeSetting(save.streetLife)!=='off'?' · 🚶 '+densityAt(player).label:'');}$('citylabel').textContent=map.name.toUpperCase()+(road?.name?' · '+road.name:'')+(map.buildings.length?' · '+map.buildings.length.toLocaleString('fr-FR')+' BÂT.':'');$('mapcredit').textContent=map.source==='osm'?((map.buildingSource==='IGN BD TOPO'?'© OPENSTREETMAP · BÂTIMENTS © IGN – BD TOPO®, LICENCE OUVERTE ETALAB 2.0, EXTRACTION DU '+new Date().toLocaleDateString('fr-FR'):'© OPENSTREETMAP CONTRIBUTORS')+terrainSourceLabel()+' · MÉTÉO OPEN-METEO CC BY 4.0'):'CARTE FICTIVE';const missionEl=$('mission');if(mission){missionEl.textContent=objectiveText();missionEl.style.display='block'}else{missionEl.textContent='';missionEl.style.display='none'}}
let gamepadStartWasDown=false;function pollGamepadMenu(){const pads=navigator.getGamepads?.()||[];let startDown=false;for(const pad of pads){if(!pad?.connected)continue;const startButton=pad.buttons?.[9];if(startButton&&(startButton.pressed||startButton.value>.5)){startDown=true;break}}if(startDown&&!gamepadStartWasDown){if(running)openPause();else if(document.body.classList.contains('pause-open'))hide()}gamepadStartWasDown=startDown}function loop(t){pollGamepadMenu();let dt=Math.min(.20,(t-last)/1000||0);last=t;if(document.hidden){fpsWindowStart=0;fpsFrames=0}else{if(!fpsWindowStart)fpsWindowStart=t;fpsFrames++;const windowMs=t-fpsWindowStart;if(windowMs>=500){const measured=fpsFrames*1000/windowMs;fpsValue=fpsValue?lerp(fpsValue,measured,.35):measured;fpsFrames=0;fpsWindowStart=t;const label=$('fps');if(label)label.textContent='FPS '+Math.round(fpsValue)+' · '+Math.round(adaptiveScale*100)+'%';}if(save.quality!=='auto'){if(t-adaptiveTimer>=2000){adaptiveTimer=t;applyQuality()}}else if(t-adaptiveTimer>=2000&&fpsValue){adaptiveTimer=t;let next=adaptiveScale;if(fpsValue<48)next=Math.max(.55,adaptiveScale-.12);else if(fpsValue>57)next=Math.min(1,adaptiveScale+.06);if(next!==adaptiveScale){adaptiveScale=next;applyRenderResolution();}}}if(running){for(let remaining=dt;remaining>0&&running;remaining-=.025)step(Math.min(.025,remaining));if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').style.display='none'}}else if(volume&&audio)volume.gain.setTargetAtTime(0,audio.currentTime,.1);render();if(!document.body.classList.contains('pause-open'))postProcess(t);if(frame%45===0)updateTerrain();if(frame++%8===0){hud();minimap()}requestAnimationFrame(loop)}let last=0,frame=0;
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))} const modes=[['free','Conduite libre','Explorez à votre rythme'],['courier','Livraison','Récupérez et transportez un colis'],['trial','Chrono','3 points de contrôle'],['pursuit','Survie arcade','60 secondes de poursuite fictive']];
function show(){running=false;$('overlay').hidden=false;keys={};resetTouch();persist()}
function hide(){if(ended){start(mode);return}document.body.classList.remove('pause-open');$('overlay').classList.remove('pause-mode');$('dialog').classList.remove('pause-dialog');menuReturn='home';$('overlay').hidden=true;running=true;startAudio();startMenuMusic()}
function openPause(tab){if(!player||ended){renderMenu();return}renderMenu('pause',tab||pauseTab)}
function backToMenu(){if(menuReturn==='pause'&&player&&!ended)openPause();else renderMenu()}
function start(m){mode=m;spawn();refreshRealWeather();currentWeather();hide();notify(modes.find(x=>x[0]===m)[1])}
/* Menu pause plein écran (inspiration d'ergonomie : onglets + actions
   permanentes en bas ; code et visuels originaux, style cartoon/manga).
   La scène reste figée derrière : running=false, elapsed ne bouge plus,
   et le post-traitement est suspendu pendant la pause. */
function objectiveText(){
  if(mission){
    const base=mission.type==='courier'?(mission.phase===0?'Récupérer le colis':'Livrer le colis'):mission.type==='trial'?'Chrono · point de contrôle '+mission.done+'/3':'Survivre à la poursuite virtuelle';
    return base+' · '+Math.max(0,Math.ceil(mission.time))+' s'+(mission.target!=null&&player?' · objectif à '+Math.round(dist(player,map.nodes[mission.target]))+' m':'');
  }
  if(mode==='free')return heat>0?'Échapper aux patrouilles virtuelles · alerte '+'★'.repeat(heat)+'☆'.repeat(5-heat):'Conduite libre — explore à ton rythme';
  const m=modes.find(x=>x[0]===mode);return m?m[1]+' — '+m[2]:'Conduite libre';
}
function fmtDuration(s){s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),ss=String(s%60).padStart(2,'0');return h?h+' h '+String(m).padStart(2,'0')+' min':m+' min '+ss+' s'}
function sessionKm(){return Math.max(0,save.km-(sessionStartKm==null?save.km:sessionStartKm))}
function applyHanded(){document.body.classList.toggle('left-handed',!!save.leftHanded)}
function applyMusicVolume(){if(audio&&menuMusicBus&&menuMusicEnabled&&save.sound)menuMusicBus.gain.setTargetAtTime((running?.42:.72)*(save.musicVol??1),audio.currentTime,.08)}
function applySfxVolume(){if(audio&&sfxBus)sfxBus.gain.setTargetAtTime(save.sfxVol??1,audio.currentTime,.05)}
/* Lie les contrôles de réglage présents dans la page, préfixés p- (pause)
   ou s- (réglages accueil). Chaque contrôle est optionnel. */
function bindSettingControls(p){
  const el=id=>$(p+id);
  if(el('music')){el('music').value=menuMusicEnabled?'on':'off';el('music').onchange=()=>{menuMusicEnabled=el('music').value==='on';save.music=menuMusicEnabled;if(menuMusicEnabled){save.sound=true;if(el('sound'))el('sound').value='on';startMenuMusic()}else stopMenuMusic();persist();syncMusicButton()}}
  if(el('music-vol')){el('music-vol').value=Math.round((save.musicVol??1)*100);const lab=el('music-vol-val');if(lab)lab.textContent=el('music-vol').value+' %';el('music-vol').oninput=()=>{save.musicVol=clamp(el('music-vol').value/100,0,1);if(lab)lab.textContent=el('music-vol').value+' %';applyMusicVolume();persist()}}
  if(el('sound')){el('sound').value=save.sound?'on':'off';el('sound').onchange=()=>{save.sound=el('sound').value==='on';if(save.sound)startMenuMusic();else stopMenuMusic();persist()}}
  if(el('sfx-vol')){el('sfx-vol').value=Math.round((save.sfxVol??1)*100);const lab=el('sfx-vol-val');if(lab)lab.textContent=el('sfx-vol').value+' %';el('sfx-vol').oninput=()=>{save.sfxVol=clamp(el('sfx-vol').value/100,0,1);if(lab)lab.textContent=el('sfx-vol').value+' %';applySfxVolume();persist()}}
  if(el('quality')){el('quality').value=save.quality||'auto';el('quality').onchange=()=>{save.quality=el('quality').value;persist();applyQuality();notify('Qualité : '+el('quality').selectedOptions[0].textContent)}}
  if(el('handed')){el('handed').value=save.leftHanded?'left':'right';el('handed').onchange=()=>{save.leftHanded=el('handed').value==='left';persist();applyHanded();if(p==='p-')renderPause('controles')}}
  if(el('camera')){el('camera').value=save.camera;el('camera').onchange=()=>{save.camera=el('camera').value;persist()}}
  if(el('drift')){el('drift').value=save.driftAssist===false?'off':'on';el('drift').onchange=()=>{save.driftAssist=el('drift').value==='on';persist()}}
  if(el('weather')){el('weather').value=World.weatherSetting(save.weather);el('weather').onchange=()=>{save.weather=World.weatherSetting(el('weather').value);refreshRealWeather(true);currentWeather();persist()}}
  if(el('streetlife')){el('streetlife').value=World.streetLifeSetting(save.streetLife);el('streetlife').onchange=()=>{save.streetLife=el('streetlife').value;persist();if(save.streetLife==='off')pedestrians=[];else manageStreetLife()}}
  if(el('terrain')){el('terrain').value=['accentue','reel','plat'].includes(save.terrain)?save.terrain:'accentue';el('terrain').onchange=()=>{save.terrain=el('terrain').value;persist();if(save.terrain!=='plat')updateTerrain()}}
}
function drawPauseMap(canvas){
  if(!canvas||!map||!player)return;
  const dprMap=Math.min(devicePixelRatio||1,2),w=canvas.clientWidth||320,h=canvas.clientHeight||240;
  canvas.width=Math.round(w*dprMap);canvas.height=Math.round(h*dprMap);
  const c=canvas.getContext('2d');c.setTransform(dprMap,0,0,dprMap,0,0);
  c.fillStyle='#0d2422';c.fillRect(0,0,w,h);
  const span=Math.max(900,Math.min(2600,Math.max(map.bounds.maxX-map.bounds.minX,map.bounds.maxY-map.bounds.minY)));
  const B={minX:player.x-span/2,maxX:player.x+span/2,minY:player.y-span*h/w/2,maxY:player.y+span*h/w/2};
  const s=w/(B.maxX-B.minX),pos=p=>[(p.x-B.minX)*s,(p.y-B.minY)*s];
  for(const pass of[-1,0,1]){
    c.strokeStyle=pass<0?'#33505c':pass>0?'#d8c48d':'#7fa8a0';c.lineWidth=pass===0?2.2:1.4;c.setLineDash(pass<0?[5,5]:[]);c.beginPath();
    for(let e of map.edges){
      if(Math.sign(World.edgeLevel(e))!==pass)continue;
      const mxp=(e.A.x+e.B.x)/2,myp=(e.A.y+e.B.y)/2;
      if(mxp<B.minX-60||mxp>B.maxX+60||myp<B.minY-60||myp>B.maxY+60)continue;
      c.moveTo(...pos(e.A));c.lineTo(...pos(e.B));
    }
    c.stroke();
  }
  c.setLineDash([]);
  for(let p of police){c.fillStyle='#fc5f5f';c.beginPath();c.arc(...pos(p),4,0,TAU);c.fill();c.strokeStyle='#071318';c.lineWidth=1.5;c.stroke()}
  if(mission?.target!=null){
    const q=pos(map.nodes[mission.target]);
    c.strokeStyle='#ffd176';c.lineWidth=3;c.beginPath();c.arc(q[0],q[1],11,0,TAU);c.stroke();
    c.fillStyle='#ffd176';c.beginPath();c.arc(q[0],q[1],4.5,0,TAU);c.fill();
    c.font='900 11px system-ui';c.textAlign='center';c.fillStyle='#ffe9b0';c.fillText('OBJECTIF',q[0],q[1]-17);
  }
  const q=pos(player),fx=-Math.sin(player.a),fy=Math.cos(player.a),rx=Math.cos(player.a),ry=Math.sin(player.a);
  c.beginPath();c.moveTo(q[0]+fx*15,q[1]+fy*15);c.lineTo(q[0]-fx*10+rx*8,q[1]-fy*10+ry*8);c.lineTo(q[0]-fx*5,q[1]-fy*5);c.lineTo(q[0]-fx*10-rx*8,q[1]-fy*10-ry*8);c.closePath();
  c.fillStyle='#6cf2d5';c.fill();c.strokeStyle='#071318';c.lineWidth=2.5;c.stroke();
  c.fillStyle='#eafff8';c.font='900 13px system-ui';c.textAlign='right';c.fillText('N ↑',w-10,20);
  const bar=500*s;c.strokeStyle='#eafff8';c.lineWidth=3;c.beginPath();c.moveTo(12,h-14);c.lineTo(12+bar,h-14);c.stroke();
  c.textAlign='left';c.font='700 11px system-ui';c.fillText('500 m',12,h-22);
}
function pauseSelect(id,label,options){
  return '<label class="pause-field"><span>'+label+'</span><select id="'+id+'">'+options.map(o=>'<option value="'+o[0]+'">'+o[1]+'</option>').join('')+'</select></label>';
}
function pauseRange(id,label){
  return '<label class="pause-field"><span>'+label+' <b id="'+id+'-val"></b></span><input type="range" id="'+id+'" min="0" max="100" step="5" aria-label="'+label+'"></label>';
}
function renderPause(tab){
  const tabs=[['carte','🗺 Carte'],['controles','🎮 Contrôles'],['reglages','⚙ Réglages'],['sortie','⏏ Sortie']];
  if(!tabs.some(t=>t[0]===tab))tab='carte';
  pauseTab=tab;menuReturn='pause';
  const d=$('dialog'),place=territoryConfig?.displayName||map.name;
  const speedNow=Math.round(Math.abs(player?.v||0)*3.6),modeLabel=(modes.find(x=>x[0]===mode)||modes[0])[1];
  let content='';
  if(tab==='carte'){
    content='<canvas id="pause-map" aria-label="Carte des environs, position et objectif"></canvas>'
    +'<div class="pause-legend"><span><i class="dot me"></i>Toi</span><span><i class="dot goal"></i>Objectif</span><span><i class="dot cop"></i>Patrouille</span><span>— pont · - - tunnel</span></div>'
    +'<div class="pause-card"><strong>🎯 '+escapeHTML(objectiveText())+'</strong><span>📍 '+escapeHTML(place)+(($('streetlabel')?.textContent)?' · '+escapeHTML($('streetlabel').textContent.replace(/^📍 /,'')):'')+'</span></div>'
    +'<div class="pause-actions-grid"><button class="big" id="p-address">🔎 Changer d’adresse<span>N’importe où dans le monde</span></button><button class="big" id="p-garage">🚗 Garage<span>'+escapeHTML(cars[save.car].name)+' · '+save.cash+' €</span></button></div>';
  }else if(tab==='controles'){
    const left=save.leftHanded
      ?'<div class="thumb"><b>GAZ / FREIN</b><span>Joystick droit — enfin, à gauche pour toi<br>Double-appui haut = boost verrouillé</span></div><div class="thumb"><b>DIRECTION</b><span>Joystick de direction<br>Direction franche tenue = dérive assistée</span></div>'
      :'<div class="thumb"><b>DIRECTION</b><span>Joystick gauche<br>Direction franche tenue = dérive assistée</span></div><div class="thumb"><b>GAZ / FREIN</b><span>Joystick droit<br>Double-appui haut = boost verrouillé</span></div>';
    content='<div class="thumbs" aria-label="Commandes tactiles à deux pouces">'+left+'</div>'
    +'<div class="pause-card"><strong>Deux pouces, jamais trois.</strong><span>Boutons BOOST ⚡ et DÉRIVE ◉ toujours disponibles au-dessus du joystick gaz ; dériver recharge le boost. Bouton Ⅱ en haut de l’écran = cette pause.</span></div>'
    +'<div class="settings pause-settings">'
    +pauseSelect('p-handed','Commandes tactiles',[['right','Standard (direction à gauche)'],['left','Gaucher (direction à droite)']])
    +pauseSelect('p-drift','Dérive assistée tactile',[['on','Activée (2 pouces)'],['off','Désactivée (bouton)']])
    +pauseSelect('p-camera','Caméra',[['oblique','Oblique 2,5D'],['top','Vue aérienne'],['close','Zoom rapproché'],['rear','Vue arrière'],['first','Vue cockpit']])
    +'</div>'
    +'<div class="pause-card"><strong>Clavier</strong><span>Flèches / ZQSD / WASD · espace + direction : dérive · Maj : boost autonome · C : caméra · Échap : pause / reprendre</span></div>'
    +'<div class="pause-card"><strong>Manette</strong><span>Gâchettes gaz/frein · stick direction · A boost · B ou RB dérive · Start pause / reprendre</span></div>';
  }else if(tab==='reglages'){
    content='<div class="settings pause-settings">'
    +pauseSelect('p-music','Musique',[['on','Activée'],['off','Désactivée']])
    +pauseRange('p-music-vol','Volume musique')
    +pauseSelect('p-sound','Effets sonores',[['on','Activés'],['off','Désactivés']])
    +pauseRange('p-sfx-vol','Volume effets')
    +pauseSelect('p-quality','Qualité graphique',[['auto','Auto (fluide d’abord)'],['high','Haute (nette, plus gourmande)'],['eco','Éco (batterie / fluidité)']])
    +pauseSelect('p-weather','Météo',[['real','Réelle du lieu'],['soleil','Soleil (forcée)'],['pluie','Pluie (forcée)'],['neige','Neige (forcée)'],['brouillard','Brouillard (forcé)'],['nuit','Nuit (forcée)']])
    +pauseSelect('p-streetlife','Vie des rues',[['calme','Calme'],['normale','Normale'],['animee','Animée'],['off','Désactivée']])
    +pauseSelect('p-terrain','Relief réel',[['accentue','Accentué (lisible)'],['reel','Réel (échelle 1)'],['plat','Plat (désactivé)']])
    +'</div>'
    +'<div class="pause-card"><strong>Qualité Auto</strong><span>La résolution s’ajuste toute seule pour garder le jeu fluide sur ton téléphone. Haute la fige au maximum, Éco la baisse pour la batterie. Réglages sauvegardés sur l’appareil.</span></div>';
  }else{
    content='<div class="pause-card"><strong>Session en cours — '+escapeHTML(modeLabel)+'</strong><span>Crédits '+save.cash+' € · distance totale '+save.km.toFixed(1)+' km · sauvegarde locale automatique, rien à enregistrer avant de partir.</span></div>'
    +'<p class="pause-subtitle">Recommencer dans un autre mode</p>'
    +'<div class="cards pause-modes">'+modes.map(m=>'<button class="choice'+(m[0]===mode?' active':'')+'" data-pause-mode="'+m[0]+'"><strong>'+m[1]+'</strong><span>'+m[2]+'</span></button>').join('')+'</div>'
    +'<div class="pause-actions-grid"><button class="big" id="p-home">🏠 Menu principal<span>Lieu, modes, garage — ta partie reste reprenable</span></button><button class="big" id="p-address2">🔎 Changer de lieu<span>Adresse, favoris, Pau</span></button></div>'
    +'<div class="pause-card pause-support"><strong>❤️ Le jeu te plaît ?</strong><span>Un petit coup de pouce aide à continuer les évolutions, en mobilité comme sur grand écran.</span><a class="support-btn" href="https://www.paypal.com/qrcodes/managed/1e6bf19e-b7ea-45c5-89d6-62e0c1f92a93?utm_source=consweb_more" target="_blank" rel="noopener noreferrer">❤️ Soutenir via PayPal</a><span class="support-note">Facultatif. Le jeu reste gratuit.</span></div>';
  }
  d.innerHTML='<header class="pause-head">'
    +'<div class="pause-title"><span class="pause-badge">NOUVEAU · SOUTIEN PAYPAL ❤️</span><h2>PAUSE</h2><p>'+escapeHTML(place)+' · '+escapeHTML(modeLabel)+' · scène figée derrière</p></div>'
    +'<div class="pause-summary" aria-label="Résumé de la session">'
    +'<div class="chip"><small>VITESSE</small><b>'+speedNow+' km/h</b><span>max '+Math.round(sessionTopKmh)+' km/h</span></div>'
    +'<div class="chip"><small>DISTANCE SESSION</small><b>'+sessionKm().toFixed(2)+' km</b><span>total '+save.km.toFixed(1)+' km</span></div>'
    +'<div class="chip"><small>TEMPS</small><b>'+fmtDuration(elapsed)+'</b><span>'+save.cash+' € · intégrité '+Math.round(player?.hp??100)+' %</span></div>'
    +'<div class="chip wide"><small>OBJECTIF</small><b>'+escapeHTML(objectiveText())+'</b></div>'
    +'</div></header>'
    +'<nav class="pause-tabs" role="tablist" aria-label="Sections de la pause">'+tabs.map(t=>'<button role="tab" aria-selected="'+(t[0]===tab)+'" class="pause-tab'+(t[0]===tab?' active':'')+'" data-pause-tab="'+t[0]+'">'+t[1]+'</button>').join('')+'</nav>'
    +'<section class="pause-content" role="tabpanel">'+content+'</section>'
    +'<footer class="pause-bar"><button class="primary pause-resume" id="p-resume">▶ REPRENDRE</button><button id="p-restart">↻ Recommencer</button><button id="p-menu">Menu</button></footer>';
  d.querySelectorAll('[data-pause-tab]').forEach(b=>b.onclick=()=>renderPause(b.dataset.pauseTab));
  $('p-resume').onclick=()=>hide();
  $('p-menu').onclick=()=>renderMenu();
  let restartArmed=false;
  $('p-restart').onclick=()=>{if(!restartArmed){restartArmed=true;$('p-restart').textContent='Confirmer ?';$('p-restart').classList.add('danger');setTimeout(()=>{const b=$('p-restart');if(b&&restartArmed){restartArmed=false;b.textContent='↻ Recommencer';b.classList.remove('danger')}},3500);return}start(mode)};
  if(tab==='carte'){
    requestAnimationFrame(()=>drawPauseMap($('pause-map')));
    $('p-address').onclick=()=>renderMenu('map');
    $('p-garage').onclick=()=>renderMenu('garage');
  }
  if(tab==='sortie'){
    d.querySelectorAll('[data-pause-mode]').forEach(b=>b.onclick=()=>start(b.dataset.pauseMode));
    $('p-home').onclick=()=>renderMenu();
    $('p-address2').onclick=()=>renderMenu('map');
  }
  bindSettingControls('p-');
  if(menuMusicEnabled)startMenuMusic();
}
function renderMenu(page='home',msg=''){stopSiren();show();let d=$('dialog');const isPause=page==='pause';document.body.classList.toggle('pause-open',isPause);$('overlay').classList.toggle('pause-mode',isPause);d.classList.toggle('pause-dialog',isPause);if(isPause){renderPause(msg||pauseTab);return}if(page==='home'||page==='result')menuReturn='home';if(page==='garage'){d.innerHTML='<h2>Garage</h2><p>Crédits : <b>'+save.cash+' €</b> • '+save.completed+' défis réussis</p><section class="showroom"><canvas id="garage-preview" width="720" height="340" aria-label="Aperçu 3D rotatif du véhicule sélectionné"></canvas><div class="showroom-caption"><strong id="preview-name"></strong><span>Fais glisser pour tourner le véhicule</span></div></section><div class="cards">'+cars.map((c,i)=>'<button class="choice '+(save.car===i?'active':'')+'" data-car="'+i+'"><div style="background:'+c.color+';width:65px;height:20px;border-radius:8px;margin-bottom:10px;border:2px solid #fff4"></div><strong>'+c.name+'</strong><span>'+Math.round(c.max*3.6)+' km/h · '+(save.unlocked.includes(i)?'Disponible':c.price+' €')+'</span></button>').join('')+'</div><button id="back">Retour</button>';const preview=$('garage-preview'),pctx=preview.getContext('2d');let yaw=-.55,drag=false,lastX=0;const spec=cars[save.car];$('preview-name').textContent=spec.name+(spec.kind==='police'?' · Gyrophares bleus':spec.kind==='fire'?' · Camion de secours':'');function drawPreview(){if($('garage-preview')!==preview)return;const w=preview.width,h=preview.height;pctx.clearRect(0,0,w,h);pctx.fillStyle='#0b1c22';pctx.fillRect(0,0,w,h);pctx.fillStyle='#17363a';pctx.beginPath();pctx.ellipse(w/2,h*.78,205,36,0,0,Math.PI*2);pctx.fill();const truck=spec.kind==='fire',L=truck?3.2:2.45,Wd=truck?1.3:1.15;const project3=(x,y,z)=>{const xx=x*Math.cos(yaw)+z*Math.sin(yaw),zz=-x*Math.sin(yaw)+z*Math.cos(yaw);return{x:w/2+xx*48,y:h*.68-y*43+zz*13}};const face=(pts,fill,stroke='#071318')=>{pctx.beginPath();pts.forEach((v,i)=>{const q=project3(...v);if(!i)pctx.moveTo(q.x,q.y);else pctx.lineTo(q.x,q.y)});pctx.closePath();pctx.fillStyle=fill;pctx.fill();pctx.strokeStyle=stroke;pctx.lineWidth=3;pctx.stroke()};const box=(x0,x1,y0,y1,z0,z1,fill)=>{face([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],fill);face([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],shade(fill,.78));face([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],shade(fill,1.12))};const shade=(hex,k)=>{let n=parseInt(hex.slice(1),16),r=Math.min(255,((n>>16)&255)*k),g=Math.min(255,((n>>8)&255)*k),b=Math.min(255,(n&255)*k);return 'rgb('+r+','+g+','+b+')'};box(-Wd, Wd,.35,.95,-L,L,spec.color);if(truck){box(-.98,.98,.85,1.9,-2.55,-.15,'#d94335');box(-.78,.78,.95,1.62,1.25,2.7,'#f1eee3');box(-.82,.82,1.05,1.42,2.71,2.73,'#83b9c3')}else{box(-.82,.82,.9,1.65,.15,1.65,spec.kind==='police'?'#f0f4f7':'#45636a');if(spec.kind==='police'){box(-1.17,1.17,.75,.9,-1.7,1.7,'#2057a5');box(-.78,.78,1.67,1.76,-.25,.25,'#253f63')}}for(const x of [-1,1])for(const z of [-L*.62,L*.62]){const q=project3(x*Wd,.38,z);pctx.fillStyle='#11191d';pctx.beginPath();pctx.ellipse(q.x,q.y,18,27,.12,0,Math.PI*2);pctx.fill();pctx.strokeStyle='#9eafb1';pctx.lineWidth=5;pctx.stroke()}if(spec.kind==='police'||spec.kind==='fire'){const q=project3(0,2.0,0);pctx.fillStyle=Math.floor(performance.now()/220)%2?'#f04c48':'#428cff';pctx.shadowBlur=22;pctx.shadowColor=pctx.fillStyle;pctx.fillRect(q.x-30,q.y-7,60,14);pctx.shadowBlur=0}if(spec.kind==='fire'){const q=project3(0,1.5,-1.1);pctx.fillStyle='#f0c64a';pctx.fillRect(q.x-55,q.y-4,110,8)}if(!drag)yaw+=.004;requestAnimationFrame(drawPreview)}preview.onpointerdown=e=>{drag=true;lastX=e.clientX;preview.setPointerCapture(e.pointerId)};preview.onpointermove=e=>{if(drag){yaw+=(e.clientX-lastX)*.012;lastX=e.clientX}};preview.onpointerup=preview.onpointercancel=()=>{drag=false};drawPreview();d.querySelectorAll('[data-car]').forEach(b=>b.onclick=()=>{let i=+b.dataset.car;if(!save.unlocked.includes(i)){if(save.cash<cars[i].price){notify('Crédits insuffisants');return}save.cash-=cars[i].price;save.unlocked.push(i)}save.car=i;persist();renderMenu('garage')});$('back').onclick=backToMenu;return}
if(page==='map'){
d.innerHTML='<h2>Où veux-tu jouer ?</h2>'
+'<div class="place-current">📍 Lieu actuel : <b>'+escapeHTML(territoryConfig?.displayName||map.name)+'</b></div>'
+'<div class="place-actions"><button class="big primary" id="play-pau">▶ Jouer à Pau<span>Le territoire par défaut, prêt tout de suite</span></button><button class="big" id="play-current">▶ Continuer ici<span>'+escapeHTML(territoryConfig?.displayName||map.name)+'</span></button></div>'
+'<p><strong>Ou tape une adresse, n’importe où dans le monde :</strong></p>'
+'<div class="search-row"><input id="place" placeholder="Adresse, ville ou lieu — ex. Tokyo, rue de la Paix…" aria-label="Adresse" enterkeyhint="search" autocomplete="off"><button class="primary" id="search">Chercher</button></div>'
+'<div id="place-results" style="margin:10px 0"></div>'
+'<div id="loading-box" hidden><div class="load-progress"><i id="load-bar"></i></div><div class="row"><span id="loading-label" class="label">Chargement…</span><button id="cancel-load">Annuler</button></div></div>'
+'<p id="mapstatus" role="status" class="label">Touche un résultat ou un lieu ci-dessous : la partie démarre directement.</p>'
+'<div id="place-lists"></div>'
+'<details class="advanced" id="advanced"><summary>⚙️ Options avancées</summary>'
+'<p class="small">Taille de la zone, ajustement sur la carte, coordonnées, import/export : seulement si tu veux régler finement.</p>'
+'<div class="row" style="margin-top:10px"><label class="label">Zone initiale <select id="zone-size" aria-label="Taille de la zone en kilomètres"><option value="2">2 × 2 km</option><option value="3" selected>3 × 3 km</option><option value="4">4 × 4 km</option><option value="6">6 × 6 km</option></select></label><input id="lat" value="" aria-label="Latitude" placeholder="Latitude"><input id="lon" value="" aria-label="Longitude" placeholder="Longitude"><button id="load">Charger cette zone</button></div>'
+'<p class="small">Déplace les quatre poignées pour ajuster la zone, clique sur la carte pour la recentrer. Le départ se fera sur la route la plus proche de l’adresse.</p>'
+'<div id="territory-map" role="application" aria-label="Carte interactive de sélection du quartier"></div>'
+'<div class="row"><button id="load-buildings">Charger / actualiser les bâtiments OSM</button></div>'
+'<p><strong>Point de départ</strong> — par défaut sur la route la plus proche de l’adresse choisie, ou clique sur une route de l’aperçu pour le déplacer.</p>'
+'<canvas id="startmap" width="720" height="360" style="width:100%;height:auto;max-height:42vh;background:#102626;border:1px solid #496069;border-radius:9px;touch-action:pan-y"></canvas>'
+'<div class="row"><button id="auto-start">Départ automatique</button><button id="start-here" class="primary" disabled>Démarrer depuis ce point</button><span id="startstatus" class="label">Départ automatique</span></div>'
+'<div class="row"><button id="import">Importer JSON Overpass</button><input id="file" type="file" accept=".json,application/json" hidden><button id="export" '+(loadedMap?'':'disabled')+'>Exporter la carte</button><button id="demo">Quartier fictif</button>'+(HAS_LOCAL_TERRITORY?'<button id="real-pau">Pau réel (carte locale)</button>':'')+'</div>'
+'</details>'
+'<p class="footer">Données de carte : <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors (ODbL)</a>, recherche Nominatim.</p><button id="back">← Retour</button>';
const stat=s=>{const el=$('mapstatus');if(el)el.textContent=s;const l=$('loading-label');if(l&&!$('loading-box')?.hidden)l.textContent=s};
let loadAbort=null;
function setProgress(pct,label){const box=$('loading-box'),bar=$('load-bar');if(!box)return;box.hidden=pct==null;if(bar)bar.style.width=(pct||0)+'%';if(label)stat(label)}
async function fetchCancellable(url,ms,options={}){loadAbort=new AbortController();const timer=setTimeout(()=>loadAbort.abort(),ms);try{return await fetch(url,{...options,signal:loadAbort.signal})}finally{clearTimeout(timer)}}
$('cancel-load').onclick=()=>{if(loadAbort)loadAbort.abort();setProgress(null);stat('Chargement annulé. La carte actuelle est conservée.')};
$('advanced').addEventListener('toggle',e=>{if(e.target.open){if(!territoryLeaflet)initTerritoryPicker();else setTimeout(()=>territoryLeaflet.invalidateSize(),60)}});
let territoryLeaflet=null,territoryRect=null,territoryHandles=[],territorySelection=null,addressMarker=null;
let places={recent:[],favorites:[]};
const zoneKm=()=>Number($('zone-size')?.value)||3;
function zoneLabel(bounds){const size=World.boundsSizeKm(bounds);return size.widthKm.toFixed(1)+' km × '+size.heightKm.toFixed(1)+' km'+(World.crossesAntimeridian(bounds)?' · traverse l’antiméridien':'')}
function setTerritorySelection(bounds){
 const b=bounds.map(Number);if(b.length!==4||!b.every(Number.isFinite)||b[0]>=b[2]||b[1]>=b[3])return;
 territorySelection=b;
 if(!territoryLeaflet)return;
 const clampLon=v=>Math.max(-180,Math.min(180,v));
 const display=[[b[0],clampLon(b[1])],[b[2],clampLon(b[3])]];
 if(!territoryRect)territoryRect=L.rectangle(display,{color:'#6cf2d5',weight:2,fillColor:'#6cf2d5',fillOpacity:.12}).addTo(territoryLeaflet);
 else territoryRect.setBounds(display);
 territoryHandles.forEach(h=>h.remove());territoryHandles=[];
 const icon=L.divIcon({className:'od-territory-handle',iconSize:[18,18],iconAnchor:[9,9]});
 const corners=[[b[0],b[1]],[b[0],b[3]],[b[2],b[3]],[b[2],b[1]]];
 corners.forEach((point,index)=>{
  const marker=L.marker([point[0],World.normalizeLon(point[1])],{draggable:true,icon}).addTo(territoryLeaflet);
  marker.on('dragend',event=>{
   const moved=event.target.getLatLng(),fixed=corners[(index+2)%4];
   const movedLon=fixed[1]+World.lonDelta(moved.lng,fixed[1]);
   const next=[Math.min(moved.lat,fixed[0]),Math.min(movedLon,fixed[1]),Math.max(moved.lat,fixed[0]),Math.max(movedLon,fixed[1])];
   const size=World.boundsSizeKm(next);
   if(size.widthKm<.5||size.heightKm<.5){stat('Zone trop petite : minimum environ 0,5 km de côté.');setTerritorySelection(b);return}
   if(size.widthKm>6.5||size.heightKm>6.5){stat('Zone trop grande : maximum environ 6,5 km de côté, le streaming prendra le relais en roulant.');setTerritorySelection(b);return}
   setTerritorySelection(next);
   $('lat').value=((next[0]+next[2])/2).toFixed(6);$('lon').value=World.normalizeLon((next[1]+next[3])/2).toFixed(6);
   stat('Quartier sélectionné · '+zoneLabel(next));
  });territoryHandles.push(marker);
 });
}
function setTerritorySelectionAround(lat,lon,sizeKm){
 const b=World.boundsAroundKm(lat,lon,sizeKm||zoneKm());
 setTerritorySelection(b);
 if(territoryLeaflet){
  territoryLeaflet.setView([lat,World.normalizeLon(lon)],14);
  if(addressMarker)addressMarker.setLatLng([lat,World.normalizeLon(lon)]);
  else addressMarker=L.marker([lat,World.normalizeLon(lon)]).addTo(territoryLeaflet);
 }
 return b;
}
function initTerritoryPicker(){
 const el=$('territory-map');if(!el||!window.L)return;
 if(territoryLeaflet){territoryLeaflet.remove();territoryLeaflet=null;territoryRect=null;territoryHandles=[];addressMarker=null}
 const lat=Number($('lat').value)||pendingPlace?.lat||territoryConfig?.center?.latitude||43.33;
 const lon=Number($('lon').value)||pendingPlace?.lon||territoryConfig?.center?.longitude||-.327;
 territoryLeaflet=L.map(el,{scrollWheelZoom:false}).setView([lat,World.normalizeLon(lon)],14);
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(territoryLeaflet);
 territoryLeaflet.on('click',event=>{
  const size=territorySelection?World.boundsSizeKm(territorySelection):{widthKm:zoneKm(),heightKm:zoneKm()};
  setTerritorySelection(World.boundsAroundKm(event.latlng.lat,event.latlng.lng,size.widthKm,size.heightKm));
  $('lat').value=event.latlng.lat.toFixed(6);$('lon').value=event.latlng.lng.toFixed(6);
  stat('Zone repositionnée · '+zoneLabel(territorySelection)+' · ajuste les poignées si nécessaire.');
 });
 const b=territoryConfig?.id==='pau'&&!pendingPlace?territoryBounds():World.boundsAroundKm(lat,lon,zoneKm());
 setTerritorySelection(b);
 territoryLeaflet.fitBounds([[b[0],Math.max(-180,b[1])],[b[2],Math.min(180,b[3])]],{padding:[18,18]});
 setTimeout(()=>territoryLeaflet.invalidateSize(),80);
}
function selectPlace(place){
 pendingPlace=place;pendingCountryCode=place.countryCode||'';
 $('place').value=place.label;$('lat').value=String(place.lat);$('lon').value=String(place.lon);
 const b=setTerritorySelectionAround(place.lat,place.lon,zoneKm());
 stat('📍 '+place.label+' — chargement et départ sur la route la plus proche…');
 renderPlaces();
}
function placeButtons(list,kind){
 return list.map((place,i)=>'<div class="row" style="margin:4px 0;flex-wrap:nowrap"><button class="result" style="flex:1" data-place-'+kind+'="'+i+'">▶ '+escapeHTML(World.truncateLabel(place.label,64))+'<span>'+escapeHTML(place.detail||'')+'</span></button><button data-fav-'+kind+'="'+i+'" aria-label="Basculer en favori" style="min-width:52px;font-size:20px">'+(places.favorites.some(p=>World.placeKey(p)===World.placeKey(place))?'★':'☆')+'</button></div>').join('');
}
function renderPlaces(){
 const host=$('place-lists');if(!host)return;
 let html='';
 if(places.favorites.length)html+='<p><strong>⭐ Mes favoris</strong> <span class="label">— touche pour jouer</span></p>'+placeButtons(places.favorites,'favorites');
 if(places.recent.length)html+='<p><strong>🕘 Récents</strong> <span class="label">— touche pour rejouer</span></p>'+placeButtons(places.recent,'recent');
 host.innerHTML=html;
 for(const kind of ['favorites','recent']){
  host.querySelectorAll('[data-place-'+kind+']').forEach(btn=>btn.onclick=()=>playPlace(places[kind][Number(btn.dataset['place'+kind[0].toUpperCase()+kind.slice(1)])]));
  host.querySelectorAll('[data-fav-'+kind+']').forEach(btn=>btn.onclick=async()=>{
   const place=places[kind][Number(btn.dataset['fav'+kind[0].toUpperCase()+kind.slice(1)])];
   places.favorites=World.toggleFavoritePlace(places.favorites,place);
   await savePlaces(places);renderPlaces();
  });
 }
}
loadPlaces().then(loaded=>{places=loaded;renderPlaces()});
$('zone-size').onchange=()=>{
 const lat=Number($('lat').value),lon=Number($('lon').value);
 if(Number.isFinite(lat)&&Number.isFinite(lon)&&(lat||lon)){
  const b=setTerritorySelectionAround(lat,lon,zoneKm());
  stat('Zone initiale : '+zoneLabel(b));
 }
};
const picker=$('startmap'),pc=picker.getContext('2d');
const drawPicker=()=>{
 let B=map.bounds,w=picker.width,h=picker.height,pad=12;
 const sc=Math.min((w-pad*2)/(B.maxX-B.minX||1),(h-pad*2)/(B.maxY-B.minY||1));
 const ox=(w-(B.maxX-B.minX)*sc)/2,oy=(h-(B.maxY-B.minY)*sc)/2;
 pc.fillStyle='#102626';pc.fillRect(0,0,w,h);pc.strokeStyle='#78918a';pc.lineWidth=1.2;pc.beginPath();
 for(let e of map.edges){pc.moveTo(ox+(e.A.x-B.minX)*sc,oy+(e.A.y-B.minY)*sc);pc.lineTo(ox+(e.B.x-B.minX)*sc,oy+(e.B.y-B.minY)*sc)}
 pc.stroke();
 let hp=homeRoadPoint();
 if(hp){
  let hx=ox+(hp.x-B.minX)*sc,hy=oy+(hp.y-B.minY)*sc;
  pc.fillStyle='#ffc45c';pc.strokeStyle='#071318';pc.lineWidth=2;pc.beginPath();pc.arc(hx,hy,6,0,TAU);pc.fill();pc.stroke();
  pc.fillStyle='#ffe0a0';pc.font='bold 11px system-ui';
  pc.fillText(territoryConfig?.id==='pau'?'TOUYAS':'DÉPART',hx+9,hy-8);
 }
 if(startPoint){pc.fillStyle='#6cf2d5';pc.strokeStyle='#071318';pc.lineWidth=3;pc.beginPath();pc.arc(ox+(startPoint.x-B.minX)*sc,oy+(startPoint.y-B.minY)*sc,7,0,TAU);pc.fill();pc.stroke()}
 picker._view={B,sc,ox,oy};
};
picker.addEventListener('pointerdown',e=>{
 e.preventDefault();let r=picker.getBoundingClientRect(),v=picker._view;if(!v)return;
 let x=(e.clientX-r.left)*picker.width/r.width,y=(e.clientY-r.top)*picker.height/r.height;
 let p={x:v.B.minX+(x-v.ox)/v.sc,y:v.B.minY+(y-v.oy)/v.sc},best=null,bd=Infinity;
 for(let edge of map.edges){
  let dx=edge.B.x-edge.A.x,dy=edge.B.y-edge.A.y;
  let t=clamp(((p.x-edge.A.x)*dx+(p.y-edge.A.y)*dy)/(dx*dx+dy*dy||1),0,1);
  let q={x:edge.A.x+t*dx,y:edge.A.y+t*dy},dd=dist(p,q);
  if(dd<bd){bd=dd;best=q}
 }
 if(best){startPoint=best;$('startstatus').textContent='Départ sélectionné · prêt à démarrer';$('start-here').disabled=false;drawPicker()}
});
$('auto-start').onclick=()=>{startPoint=null;$('startstatus').textContent=pendingPlace?'Départ automatique : adresse choisie':'Départ automatique : centre de la carte';$('start-here').disabled=true;drawPicker()};
$('start-here').onclick=()=>{if(startPoint)start('free')};
const choose=(raw,name,bbox=null,place=null)=>{
 const countryCode=place?.countryCode||pendingCountryCode||'';
 const france=String(countryCode).toUpperCase()==='FR'&&Array.isArray(bbox)&&bbox.length===4;
 let next=parseOSM(raw,name,bbox,{...(Array.isArray(bbox)&&bbox.length===4?{origin:{lat:(bbox[0]+bbox[2])/2,lon:(bbox[1]+bbox[3])/2}}:{}),skipBuildings:france});
 map=next;startPoint=null;pauRoadData=raw;buildingsLoaded=false;resetStreaming(Array.isArray(bbox)&&bbox.length===4);
 if(Array.isArray(bbox)&&bbox.length===4){
  const center={latitude:(bbox[0]+bbox[2])/2,longitude:World.normalizeLon((bbox[1]+bbox[3])/2)};
  const slug='custom-'+Math.round(center.latitude*1000)+'-'+Math.round(center.longitude*1000);
  const spawnPoint=place?{latitude:place.lat,longitude:place.lon}:center;
  territoryConfig={schemaVersion:1,id:slug,displayName:name,locale:'fr-FR',countryCode:place?.countryCode||pendingCountryCode||'',timezone:World.approxTimezoneForLon(center.longitude),bounds:{south:bbox[0],west:bbox[1],north:bbox[2],east:bbox[3]},center,spawn:spawnPoint,sources:{roads:'OpenStreetMap'},data:{roads:'',buildings:''},layers:{buildings:france,osmGreenAreas:false,ignVegetation:false,powerNetwork:false,enedisHta:false},attribution:france?'© OpenStreetMap contributors · © IGN BD TOPO':'© OpenStreetMap contributors'};
  territoryLocalHour=null;clockTerritoryId='';
  const label=$('citylabel');if(label)label.textContent=name.toLocaleUpperCase('fr-FR');
  if(!territoryConfig.countryCode)resolveCountryCode(center.latitude,center.longitude);
  refreshRealWeather(); // fuseau réel (timezone=auto) + horloge locale, repli approximatif sinon
  if(place){
   places.recent=World.upsertRecentPlace(places.recent,place);
   savePlaces(places).then(renderPlaces);
  }
 }
 loadedMap={territoryId:territoryConfig?.id,name,data:raw,bbox,place};
 cacheMap(loadedMap).catch(()=>{try{let packed=JSON.stringify(loadedMap);if(packed.length<2500000)localStorage.setItem('pau-overdrive-map',packed)}catch{}});
 spawn();
 const home=homeRoadPoint();
 let note='';
 if(place&&home&&home.distance>250)note=' Aucune route à moins de 250 m de l’adresse : départ recalé à '+Math.round(home.distance)+' m.';
 else if(place&&!home)note=' Aucune route proche de l’adresse dans la zone : départ au centre, essaie une zone plus grande.';
 stat('Carte chargée : '+map.edges.length.toLocaleString('fr-FR')+' segments, '+map.buildings.length.toLocaleString('fr-FR')+' bâtiments.'+note);
 $('export').disabled=false;
 $('startstatus').textContent=place?'Départ automatique : adresse choisie':'Départ automatique : centre de la carte';
 drawPicker();
 if(france){
  // Bâtiments mesurés IGN en arrière-plan, repli OSM automatique intégré.
  loadTerritoryBuildings(true).then(ok=>{if(ok){hud();minimap();drawPicker()}}).catch(()=>{});
 }
};
drawPicker();
if(pendingPlace)selectPlace(pendingPlace);
$('load-buildings').onclick=async()=>{
 let b=$('load-buildings');b.disabled=true;stat('Chargement des bâtiments OpenStreetMap…');
 try{
  let ok=await loadTerritoryBuildings(true);
  stat(ok?'Bâtiments chargés : '+map.buildings.length+' empreintes.':'Bâtiments indisponibles. Le réseau routier reste utilisable.');
  drawPicker();
 }finally{b.disabled=false}
};
$('place').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('search').click()}});
$('search').onclick=async()=>{
 const query=$('place').value.trim();
 if(!query){stat('Saisis une adresse, une ville ou un lieu.');return}
 if(query.toLowerCase()==='pau'||query.toLowerCase()==='pau, france'){
  const c=territoryConfig?.id==='pau'?territoryConfig.center:{latitude:43.33028,longitude:-0.32726};
  playPau();return;
 }
 let b=$('search');b.disabled=true;setProgress(15,'🔎 Recherche de l’adresse…');
 try{
  const u='https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&q='+encodeURIComponent(query);
  const r=await fetchCancellable(u,15000,{headers:{Accept:'application/json'}});
  if(!r.ok)throw Error('Service indisponible');
  const results=(await r.json()).map(World.parsePlaceResult).filter(Boolean);
  if(!results.length)throw Error('Adresse introuvable');
  const host=$('place-results');
  setProgress(null);
  host.innerHTML='<p><strong>Touche le bon lieu pour jouer directement :</strong></p>'+results.map((place,i)=>'<button class="result" data-result="'+i+'">▶ '+escapeHTML(World.truncateLabel(place.label,72))+'<span>'+escapeHTML(place.detail||place.country||'')+(World.drivingSideForCountry(place.countryCode)==='left'?' · conduite à gauche':'')+'</span></button>').join('');
  host.querySelectorAll('[data-result]').forEach(btn=>btn.onclick=()=>playPlace(results[Number(btn.dataset.result)]));
  stat(results.length===1?'Un seul résultat : touche-le pour jouer.':results.length+' résultats : touche le bon lieu.');
 }catch(e){
  setProgress(null);stat(e.name==='AbortError'?'Recherche annulée.':'😕 Adresse introuvable ou service indisponible. Vérifie l’orthographe, ajoute la ville ou le pays, puis réessaie.');
 }finally{b.disabled=false}
};
async function restoreCachedMapNear(lat,lon){
 try{
  const db=await openMapDB();
  try{
   const values=await new Promise((resolve,reject)=>{
    const tx=db.transaction('maps','readonly'),q=tx.objectStore('maps').getAll();
    tx.oncomplete=()=>resolve(q.result||[]);tx.onerror=()=>reject(tx.error);
   });
   const now=Date.now();
   return values.filter(v=>v?.data&&Array.isArray(v.bbox)&&now-(v.cachedAt||0)<30*24*60*60*1000)
    .filter(v=>lat>=v.bbox[0]-.02&&lat<=v.bbox[2]+.02&&lon+360*Math.round(((v.bbox[1]+v.bbox[3])/2-lon)/360)>=v.bbox[1]-.02&&lon+360*Math.round(((v.bbox[1]+v.bbox[3])/2-lon)/360)<=v.bbox[3]+.02)
    .sort((a,b)=>(b.cachedAt||0)-(a.cachedAt||0))[0]||null;
  }finally{db.close()}
 }catch{return null}
}
async function playPlace(place){
 selectPlace(place);
 $('place-results').innerHTML='';
 const ok=await loadTerritory(true);
 if(!ok){
  const host=$('place-results');
  host.innerHTML='<button class="result" id="retry-place">↻ Réessayer de jouer ici<span>'+escapeHTML(World.truncateLabel(place.label,64))+'</span></button><button class="result" id="fallback-pau">▶ Jouer à Pau à la place<span>Territoire par défaut, prêt tout de suite</span></button>';
  $('retry-place').onclick=()=>playPlace(place);
  $('fallback-pau').onclick=()=>playPau();
 }
}
async function playPau(){
 pendingPlace=null;
 if(territoryConfig?.id==='pau'&&map.source!=='demo'){start('free');return}
 setProgress(30,'Chargement de Pau…');
 try{
  if(territoryConfig?.id!=='pau')await loadTerritoryConfig();
  const ok=await loadDefaultTerritory();
  setProgress(null);
  if(ok)start('free');else stat('😕 Pau n’a pas pu être chargé. Vérifie ta connexion puis réessaie.');
 }catch(e){setProgress(null);stat('😕 Pau n’a pas pu être chargé ('+e.message+'). Réessaie dans un instant.')}
}
$('play-pau').onclick=()=>playPau();
$('play-current').onclick=()=>start('free');
async function loadTerritory(autoStart=false){
 let lat=Number($('lat').value),lon=Number($('lon').value);
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>85||Math.abs(lon)>180){stat('Coordonnées invalides : vérifie latitude et longitude dans les options avancées.');return false}
 let bounds=territorySelection||World.boundsAroundKm(lat,lon,zoneKm());
 const size=World.boundsSizeKm(bounds);
 if(size.widthKm>6.5||size.heightKm>6.5){stat('Zone trop grande ('+zoneLabel(bounds)+') : limite à environ 6,5 km de côté, le streaming prendra le relais.');return false}
 let b=$('load');b.disabled=true;
 const place=(pendingPlace&&Math.abs(pendingPlace.lat-lat)<1e-6&&Math.abs(World.lonDelta(pendingPlace.lon,lon))<1e-6)?pendingPlace:null;
 const placeName=place?World.truncateLabel(place.label,48):($('place').value.trim()||'Zone sélectionnée');
 const centerLat=(bounds[0]+bounds[2])/2,centerLon=World.normalizeLon((bounds[1]+bounds[3])/2);
 const cacheTerritoryId='custom-'+Math.round(centerLat*1000)+'-'+Math.round(centerLon*1000);
 const cacheKey=mapCacheKey({territoryId:cacheTerritoryId,bbox:bounds});
 try{
  setProgress(10,'Préparation de la carte…');
  const cached=await restoreMapCache(cacheKey);
  if(cached?.data){
   choose(cached.data,cached.name||placeName,bounds,place||cached.place||null);
   setProgress(null);stat('✅ Prêt ! Carte restaurée depuis le cache.');if(autoStart)start('free');return true;
  }
  setProgress(20,'Téléchargement de la carte autour de l’adresse…');
  const [south,west,north,east]=bounds,midLat=(south+north)/2,midLon=(west+east)/2;
  const sectors=[[south,west,midLat,midLon],[south,midLon,midLat,east],[midLat,west,north,midLon],[midLat,midLon,north,east]];
  const servers=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
  const collected=new Map();
  for(let index=0;index<sectors.length;index++){
   const clauses=World.splitBoundsForOverpass(sectors[index]).map(box=>{
    const q=box.join(',');
    return 'way[highway~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|road)$"]('+q+');way[building]('+q+');way[leisure=park]('+q+');way[natural=water]('+q+');'+osmLifeClauses(q);
   }).join('');
   const query='[out:json][timeout:75];('+clauses+');out geom;';
   let payload=null,lastError=null;
   for(let attempt=0;attempt<servers.length;attempt++){
    const server=servers[(index+attempt)%servers.length];
    try{
     const response=await fetchCancellable(server+'?data='+encodeURIComponent(query),90000,{headers:{Accept:'application/json'}});
     if(!response.ok)throw Error('HTTP '+response.status);
     const json=await response.json();
     if(!Array.isArray(json.elements))throw Error('Réponse OSM invalide');
     payload=json;break;
    }catch(error){lastError=error;if(attempt<servers.length-1)await new Promise(resolve=>setTimeout(resolve,700*(attempt+1)))}
   }
   if(!payload)throw Error('Secteur '+(index+1)+'/4 indisponible : '+(lastError?.message||'serveurs Overpass indisponibles'));
   for(const element of payload.elements)collected.set(element.type+':'+element.id,element);
   setProgress(20+Math.round((index+1)/sectors.length*70),'Téléchargement de la carte… '+(index+1)+'/'+sectors.length);
  }
  let elements=[...collected.values()];
  if(!elements.length)throw Error('Aucune donnée cartographique retournée');
  let degraded=false;
  if(elements.length>70000){
   elements=elements.filter(e=>!e.tags?.building&&!/^(footway|path|steps)$/.test(e.tags?.highway||''));
   degraded=true;
  }
  if(!elements.some(e=>e.tags?.highway))throw Error('Aucune route dans cette zone : choisis une adresse proche d’une route ou agrandis la zone.');
  choose({elements},placeName,bounds,place);
  setProgress(null);if(degraded)stat('✅ Prêt ! Zone très dense : bâtiments différés pour garder le jeu fluide, le streaming complétera en roulant.');else stat('✅ Prêt ! Bonne route.');if(autoStart)start('free');return true;
 }catch(e){
  const fallback=await restoreCachedMapNear(lat,lon);
  if(fallback){
   choose(fallback.data,fallback.name||placeName,fallback.bbox,place||fallback.place||null);
   setProgress(null);stat('✅ Prêt ! Réseau indisponible, carte restaurée depuis le cache local.');if(autoStart)start('free');return true;
  }else{
   setProgress(null);stat(e.name==='AbortError'?'Chargement annulé. La carte actuelle est conservée.':'😕 Impossible de charger cette adresse ('+e.message+'). La carte actuelle est conservée : réessaie, ou joue à Pau.');return false;
  }
 }finally{b.disabled=false}
}
$('load').onclick=()=>loadTerritory(false);
$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{
 try{
  let f=$('file').files[0];if(!f)return;
  if(f.size>35e6)throw Error('Fichier trop volumineux (35 Mo max)');
  let raw=JSON.parse(await f.text());
  choose(raw.data||raw,raw.name||f.name.replace(/\.json$/i,''),raw.bbox||null,raw.place||null);
 }catch(e){stat('Import refusé : '+e.message)}
};
$('export').onclick=()=>{
 let a=document.createElement('a');
 let u=URL.createObjectURL(new Blob([JSON.stringify(loadedMap)],{type:'application/json'}));
 a.href=u;a.download='overdrive-carte.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
};
$('demo').onclick=()=>{
 map=demo();resetStreaming(false);loadedMap=null;startPoint=null;pendingPlace=null;
 clearMapCache();try{localStorage.removeItem('pau-overdrive-map')}catch{}
 spawn();stat('Quartier fictif chargé.');$('export').disabled=true;drawPicker();
};
if($('real-pau')){
 const realPauButton=$('real-pau');
 realPauButton.textContent='Charger Pau réel · secteur Touyas';
 realPauButton.onclick=async()=>{
  stat('Chargement du réseau routier réel autour des Touyas…');
  realPauButton.disabled=true;
  try{pendingPlace=null;if(territoryConfig?.id!=='pau')await loadTerritoryConfig();await loadDefaultTerritory()}finally{if(realPauButton.isConnected)realPauButton.disabled=false}
 };
}
$('back').onclick=backToMenu;
if(autoPlayPlace){const pl=autoPlayPlace;autoPlayPlace=null;playPlace(pl)}
else if(autoPlayPau){autoPlayPau=false;playPau()}
return}
if(page==='settings'){d.innerHTML='<h2>Réglages</h2><div class="settings"><label>Météo<select id="weather"><option value="real">Réelle du lieu</option><option value="soleil">Soleil (forcée)</option><option value="pluie">Pluie (forcée)</option><option value="neige">Neige (forcée)</option><option value="brouillard">Brouillard (forcé)</option><option value="nuit">Nuit (forcée)</option></select></label><label>Caméra<select id="camera"><option value="oblique">Oblique 2,5D</option><option value="top">Vue aérienne</option><option value="close">Zoom rapproché</option><option value="rear">Vue arrière</option><option value="first">Vue cockpit</option></select></label><label>Dérive assistée tactile<select id="driftassist"><option value="on">Activée (2 pouces)</option><option value="off">Désactivée (bouton)</option></select></label><label>Vie des rues<select id="streetlife"><option value="calme">Calme</option><option value="normale">Normale</option><option value="animee">Animée</option><option value="off">Désactivée</option></select></label><label>Relief réel<select id="terrain"><option value="accentue">Accentué (lisible)</option><option value="reel">Réel (échelle 1)</option><option value="plat">Plat (désactivé)</option></select></label><label>Son<select id="sound"><option value="on">Activé</option><option value="off">Désactivé</option></select></label>'+pauseRange('s-music-vol','Volume musique')+pauseRange('s-sfx-vol','Volume effets')+pauseSelect('s-quality','Qualité graphique',[['auto','Auto (fluide d’abord)'],['high','Haute (nette, plus gourmande)'],['eco','Éco (batterie / fluidité)']])+pauseSelect('s-handed','Commandes tactiles',[['right','Standard (direction à gauche)'],['left','Gaucher (direction à droite)']])+'</div><p>En partie, le bouton Ⅱ (ou Échap, ou Start à la manette) ouvre le menu pause plein écran : carte, contrôles, réglages et sortie, avec le résumé de la session.</p><p>Clavier : flèches / ZQSD / WASD • espace + direction : dérive • Maj : boost (autonome, sans gaz) • C : caméra • Échap : pause. Tactile à 2 pouces : gaz à droite + direction poussée franchement à gauche (tenue un instant, à vitesse suffisante) = dérive assistée sans bouton ; recentrer ou contre-braquer pour sortir. Double-appui rapide en haut du joystick gaz = boost verrouillé (re-double-appui pour couper). Boutons BOOST / DÉRIVE toujours disponibles ; dériver recharge le boost. Relief réel : collines et pentes du lieu (IGN RGE ALTI en France, Terrarium/Tilezen ailleurs) influencent la conduite ; réglable ci-dessus. Vie des rues : piétons et trafic proportionnés à la densité mesurée du lieu (bâtiments, commerces, transports), à l’heure locale et à la météo ; les piétons traversent aux passages, esquivent, et un contact à basse vitesse coûte 5 €. Météo réelle du lieu (Open-Meteo, CC BY 4.0) : ciel, soleil selon date et latitude, pluie/neige/brouillard, saisons des deux hémisphères et adhérence adaptées ; les modes forcés servent à tester ou jouer comme on veut et sont signalés dans le HUD. Manette : gâchettes gaz/frein, A boost, B ou RB dérive, Start menu.</p><div class="row"><button id="clear-cache">Vider le cache des données</button><button id="back">Retour</button></div>';for(let k of ['weather','camera']){$(k).value=k==='weather'?World.weatherSetting(save.weather):save[k];$(k).onchange=()=>{save[k]=$(k).value;if(k==='weather'){save.weather=World.weatherSetting(save.weather);refreshRealWeather(true);currentWeather()}persist()}}$('driftassist').value=save.driftAssist===false?'off':'on';$('driftassist').onchange=()=>{save.driftAssist=$('driftassist').value==='on';persist()};
$('streetlife').value=World.streetLifeSetting(save.streetLife);
$('streetlife').onchange=()=>{save.streetLife=$('streetlife').value;persist();if(save.streetLife==='off')pedestrians=[];else manageStreetLife()};
$('terrain').value=['accentue','reel','plat'].includes(save.terrain)?save.terrain:'accentue';
$('terrain').onchange=()=>{save.terrain=$('terrain').value;persist();if(save.terrain!=='plat')updateTerrain()};$('sound').value=save.sound?'on':'off';$('sound').onchange=()=>{save.sound=$('sound').value==='on';if(save.sound)startMenuMusic();else stopMenuMusic();persist()};bindSettingControls('s-');$('clear-cache').onclick=async()=>{const b=$('clear-cache');b.disabled=true;b.textContent='Vidage…';await clearPersistentCache();b.textContent='Cache vidé';setTimeout(()=>{if($('clear-cache')){$('clear-cache').disabled=false;$('clear-cache').textContent='Vider le cache des données'}},1800)};$('back').onclick=backToMenu;return}
if(page==='result'){d.innerHTML='<div class="small">RÉSULTAT</div><h2 style="font-size:35px">'+msg+'</h2><p>Crédits : '+save.cash+' € · distance cumulée : '+save.km.toFixed(1)+' km</p><div class="row"><button class="primary" id="retry">Rejouer</button><button id="back">Menu</button></div>';$('retry').onclick=()=>start(mode);$('back').onclick=backToMenu;return}
const currentPlace=territoryConfig?.displayName||map.name;
d.innerHTML='<div class="small">URBAN DRIVING / V1.1</div><h1>WORLD <em>OVERDRIVE</em></h1><p><strong>Roule chez toi. Roule partout.</strong></p>'
+'<div class="place-current">📍 Tu joues à : <b>'+escapeHTML(currentPlace)+'</b></div>'
+'<div class="place-actions"><button class="big primary" id="home-pau">▶ Jouer à Pau<span>Prêt tout de suite</span></button><button class="big" id="home-address">🔎 Choisir une adresse<span>N’importe où dans le monde</span></button><button class="big" id="home-places">⭐ Mes lieux<span>Favoris et récents, en un tap</span></button></div>'
+'<div id="home-place-list"></div>'
+'<div class="row"><button class="primary" id="resume">'+(elapsed>0&&!ended?'Reprendre la partie':'Démarrer ici · conduite libre')+'</button><button id="garage">Garage</button><button id="settings">Réglages</button><button id="menu-music">'+(menuMusicEnabled?'♫ Musique : activée':'♫ Activer la musique')+'</button></div>'
+'<p><strong>Modes de jeu</strong> <span class="label">— sur le lieu actuel</span></p>'
+'<div class="cards">'+modes.map(m=>'<button class="choice" data-mode="'+m[0]+'"><strong>'+m[1]+'</strong><span>'+m[2]+'</span></button>').join('')+'</div>'
+'<div class="footer"><span id="map-load-status">'+(map.source==='demo'?'Carte fictive active · chargement de Pau en cours…':'Carte réelle : © OpenStreetMap contributors · ODbL')+'</span><br>Clavier, tactile ou manette • sauvegarde locale • '+save.cash+' € disponibles</div>';
$('resume').onclick=()=>elapsed>0&&!ended?hide():start('free');
$('garage').onclick=()=>renderMenu('garage');
$('settings').onclick=()=>renderMenu('settings');
$('menu-music').onclick=toggleMenuMusic;
$('home-address').onclick=()=>{renderMenu('map');setTimeout(()=>$('place')?.focus(),80)};
$('home-places').onclick=()=>{renderMenu('map');setTimeout(()=>$('place-lists')?.scrollIntoView({behavior:'smooth',block:'start'}),80)};
$('home-pau').onclick=async()=>{
 if(territoryConfig?.id==='pau'&&map.source!=='demo'){start('free');return}
 autoPlayPau=true;renderMenu('map');
};
loadPlaces().then(loaded=>{
 const host=$('home-place-list');if(!host)return;
 const seen=new Set(),list=[];
 for(const pl of [...loaded.favorites,...loaded.recent]){const k=World.placeKey(pl);if(seen.has(k))continue;seen.add(k);list.push(pl);if(list.length>=4)break}
 if(!list.length)return;
 host.innerHTML='<p class="label">Rejouer en un tap :</p>'+list.map((pl,i)=>'<button class="result" data-home-place="'+i+'">▶ '+escapeHTML(World.truncateLabel(pl.label,64))+'<span>'+escapeHTML(pl.detail||'')+'</span></button>').join('');
 host.querySelectorAll('[data-home-place]').forEach(btn=>btn.onclick=()=>{autoPlayPlace=list[Number(btn.dataset.homePlace)];renderMenu('map')});
});
d.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>start(b.dataset.mode));
if(menuMusicEnabled)startMenuMusic()}
const keyMap={ArrowUp:'up',z:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',q:'left',a:'left',ArrowRight:'right',d:'right',' ':'hand',Shift:'boost'};addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;let k=keyMap[e.key]||keyMap[e.key.toLowerCase()];if(k){e.preventDefault();keys[k]=true}if(!e.repeat&&e.key==='Escape'){running?openPause():hide()}if(!e.repeat&&e.key.toLowerCase()==='c'){save.camera=({oblique:'top',top:'close',close:'first',first:'rear',rear:'oblique'})[save.camera]||'oblique';persist()}});addEventListener('keyup',e=>{let k=keyMap[e.key]||keyMap[e.key.toLowerCase()];if(k)keys[k]=false});const resetTouch=()=>{touchSteer=0;touchThrottle=0;touchBoostLatch=false;keys.boost=false;keys.hand=false;document.querySelectorAll('[data-key]').forEach(b=>b.classList.remove('active'));let knob=$('stick-knob'),throttle=$('throttle-knob');if(knob)knob.style.transform='translate(-50%,-50%)';if(throttle)throttle.style.transform='translate(-50%,-50%)'};addEventListener('blur',()=>{keys={};resetTouch()});document.addEventListener('visibilitychange',()=>{keys={};resetTouch();if(document.hidden&&running)openPause()});document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key;const pointers=new Set();b.addEventListener('pointerdown',e=>{e.preventDefault();pointers.add(e.pointerId);try{b.setPointerCapture(e.pointerId)}catch{}keys[k]=true;b.classList.add('active')});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{pointers.delete(e.pointerId);if(!pointers.size){keys[k]=false;b.classList.remove('active')}});b.addEventListener('contextmenu',e=>e.preventDefault())});const bindVirtualStick=(id,knobId,axis)=>{const el=$(id),knob=$(knobId);if(!el||!knob)return;let pointer=null,lastTap=0;const move=e=>{const r=el.getBoundingClientRect(),nx=clamp((e.clientX-r.left-r.width/2)/(r.width*.34),-1,1),ny=clamp((r.top+r.height/2-e.clientY)/(r.height*.34),-1,1);if(axis==='x'){touchSteer=nx;knob.style.transform='translate(calc(-50% + '+(nx*31)+'px),-50%)'}else{touchThrottle=ny;knob.style.transform='translate(-50%,calc(-50% + '+(-ny*31)+'px))'}};el.addEventListener('pointerdown',e=>{e.preventDefault();pointer=e.pointerId;try{el.setPointerCapture(pointer)}catch{}move(e);if(axis==='y'&&touchThrottle>.3){const now=performance.now();if(now-lastTap<380){touchBoostLatch=!touchBoostLatch;lastTap=0;notify(touchBoostLatch?'Boost verrouillé ⚡ double-appui gaz pour couper':'Boost coupé')}else lastTap=now}});el.addEventListener('pointermove',e=>{if(e.pointerId===pointer)move(e)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,e=>{if(e.pointerId===pointer){pointer=null;if(axis==='x'){touchSteer=0;knob.style.transform='translate(-50%,-50%)'}else{touchThrottle=0;knob.style.transform='translate(-50%,-50%)'}}})};bindVirtualStick('stick','stick-knob','x');bindVirtualStick('throttle-stick','throttle-knob','y');
$('pause').onclick=()=>openPause();$('cam').onclick=()=>{save.camera=({oblique:'top',top:'close',close:'first',first:'rear',rear:'oblique'})[save.camera]||'oblique';persist()};addEventListener('pagehide',persist);setInterval(()=>{if(running)persist()},10000);applyHanded();applyQuality();
function osmXmlToJson(xml){let doc=new DOMParser().parseFromString(xml,'application/xml');if(doc.querySelector('parsererror'))throw Error('Réponse XML cartographique invalide');let root=doc.documentElement;if(root.tagName!=='osm')throw Error(root.textContent.trim().slice(0,180)||'Réponse cartographique non reconnue');let nodes=new Map([...doc.querySelectorAll('node')].map(n=>[n.getAttribute('id'),{lat:Number(n.getAttribute('lat')),lon:Number(n.getAttribute('lon'))}]));let elements=[];for(let w of doc.querySelectorAll('way')){let geometry=[...w.querySelectorAll('nd')].map(n=>nodes.get(n.getAttribute('ref'))).filter(Boolean);if(geometry.length<2)continue;let tags={};for(let t of w.querySelectorAll('tag'))tags[t.getAttribute('k')]=t.getAttribute('v');elements.push({type:'way',id:Number(w.getAttribute('id')),tags,geometry})}if(!elements.length)throw Error('Aucune voie exploitable dans les données OSM');return{elements}}
function isWideTerritoryMap(v){let b=v&&v.bbox,c=territoryConfig?.center;return Array.isArray(b)&&b.length===4&&!!c&&(b[2]-b[0])>=.06&&(b[3]-b[1])>=.09&&b[0]<=c.latitude&&b[2]>=c.latitude&&b[1]<=c.longitude&&b[3]>=c.longitude}
function lambert93ToWgs84(x,y){
 const a=6378137,e=.0818191910428158,n=.725607765053267,C=11754255.426,lon0=3*Math.PI/180,xs=700000,ys=12655612.049876;
 const dx=x-xs,dy=ys-y,R=Math.hypot(dx,dy),gamma=Math.atan2(dx,dy);
 let lat=2*Math.atan(Math.pow(C/R,1/n))-Math.PI/2;
 for(let i=0;i<5;i++)lat=2*Math.atan(Math.pow(C/R,1/n)*Math.pow((1+e*Math.sin(lat))/(1-e*Math.sin(lat)),e/2))-Math.PI/2;
 return {lon:(lon0+gamma/n)*180/Math.PI,lat:lat*180/Math.PI};
}
async function loadEnedisHta(){
 if(territoryConfig?.layers?.enedisHta===false)return {lines:0,error:'Couche désactivée pour ce territoire'};const origin=map?.geoOrigin;if(!origin)return {lines:0,error:'Origine géographique indisponible'};
 const b=territoryBounds(),box=[b[1],b[0],b[3],b[2]].join(',');
 const url='https://opendata.enedis.fr/data-fair/api/v1/datasets/reseau-hta/lines?bbox='+box+'&size=10000&format=geojson';
 try{
  const response=await fetch(url,{headers:{Accept:'application/geo+json,application/json'},signal:AbortSignal.timeout(60000),cache:'no-store'});
  if(!response.ok)throw Error('Enedis API HTTP '+response.status);
  const data=await response.json();
  const features=Array.isArray(data.features)?data.features:(Array.isArray(data.results)?data.results:[]);
  const projectCoord=coord=>{
   let lon=Number(coord[0]),lat=Number(coord[1]);
   if(Math.abs(lon)>10000||Math.abs(lat)>10000){const ll=lambert93ToWgs84(lon,lat);lon=ll.lon;lat=ll.lat;}
   return {x:(lon-origin.lon)*111320*origin.cos,y:(origin.lat-lat)*111320};
  };
  const lines=[],poles=[];
  const addGeometry=g=>{
   if(!g)return;
   if(g.type==='LineString'){const points=g.coordinates.map(projectCoord).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));if(points.length>1)lines.push({points,type:'hta_aerial',voltage:'20 kV',underground:false,source:'ENEDIS'});}
   else if(g.type==='MultiLineString')for(const c of g.coordinates)addGeometry({type:'LineString',coordinates:c});
   else if(g.type==='GeometryCollection')for(const child of g.geometries||[])addGeometry(child);
  };
  for(const feature of features){let g=feature.geometry||feature._geoshape||feature.properties?.geometry;if(typeof g==='string'){try{g=JSON.parse(g)}catch{}}if(g&&typeof g==='object'&&g.type)addGeometry(g);}
  if(!features.length)throw Error('L’API Enedis n’a renvoyé aucun segment dans l’emprise');
  if(!lines.length)throw Error('Réponse Enedis reçue, mais géométries HTA non interprétées ('+features.length+' enregistrements)');
  // Supports fictifs dérivés du tracé : aux extrémités, à chaque vrai coude et au plus tous les 50 m.
  const addPole=p=>{if(!poles.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<7))poles.push({...p,type:'hta_pole',height:10,source:'ENEDIS'});};
  for(const cable of lines){
   const pts=cable.points;let sinceLast=0;addPole(pts[0]);
   for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],length=Math.hypot(b.x-a.x,b.y-a.y);if(length<.01)continue;
    if(i<pts.length-1){
     const c=pts[i+1],u={x:a.x-b.x,y:a.y-b.y},v={x:c.x-b.x,y:c.y-b.y};
     const denom=Math.hypot(u.x,u.y)*Math.hypot(v.x,v.y)||1;
     const turn=Math.acos(Math.max(-1,Math.min(1,(u.x*v.x+u.y*v.y)/denom)));
     if(Math.abs(Math.PI-turn)>Math.PI/9){addPole(b);sinceLast=0;}
    }
    let remaining=50-sinceLast;
    while(remaining<=length){const t=remaining/length;addPole({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});remaining+=50;}
    sinceLast=(sinceLast+length)%50;
   }
   addPole(pts[pts.length-1]);
  }
  return {lines:lines.length,features:features.length,data:lines,poles};
 }catch(error){return {lines:0,error:error?.message||String(error)};}
}
async function loadOsmPower(){
 if(territoryConfig?.layers?.powerNetwork===false)return false;const box=territoryBounds(),origin=map?.geoOrigin;if(!origin)return false;
 const status=t=>{const e=$('map-load-status');if(e)e.textContent=t;};
 const query='[out:json][timeout:90];(node["power"~"^(pole|tower|portal)$"]('+box.join(',')+');way["power"~"^(line|minor_line|cable|minor_cable)$"]('+box.join(',')+'););out geom;';
 const servers=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass.nchc.org.tw/api/interpreter'];
 let lastError=null,data=null;status('Récupération du réseau électrique OpenStreetMap…');
 for(const server of servers){try{const response=await fetch(server+'?data='+encodeURIComponent(query),{headers:{Accept:'application/json'},signal:AbortSignal.timeout(90000),cache:'no-store'});if(!response.ok)throw Error('Overpass HTTP '+response.status);const json=await response.json();if(!Array.isArray(json.elements))throw Error('Réponse OSM invalide');if(!json.elements.length){lastError=new Error('Réponse vide depuis '+new URL(server).hostname);continue;}data=json;break;}catch(error){lastError=error;}}
 const project=p=>({x:(Number(p.lon)-origin.lon)*111320*origin.cos,y:(origin.lat-Number(p.lat))*111320});
 const lines=[],poles=[];let underground=0,osmFeatures=0;
 if(data){osmFeatures=data.elements.length;for(const item of data.elements){const tags=item.tags||{};if(item.type==='node'&&/^(pole|tower|portal)$/.test(tags.power||'')&&Number.isFinite(item.lat)&&Number.isFinite(item.lon)){const p=project(item);poles.push({...p,type:tags.power,height:Number(tags.height)||0,source:'OSM'});}else if(item.type==='way'&&/^(line|minor_line|cable|minor_cable)$/.test(tags.power||'')&&Array.isArray(item.geometry)&&item.geometry.length>1){const points=item.geometry.map(project).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));if(points.length>1){const isUnderground=tags.location==='underground';if(isUnderground)underground++;lines.push({points,type:tags.power,voltage:tags.voltage||'',underground:isUnderground,source:'OSM'});}}}}
 let ignLines=0,ignPylons=0,ignError='',enedisHta={lines:0,error:'non chargé'};
 async function fetchIgnLayer(layer){const url='https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3%3A'+layer+'&SRSNAME=CRS%3A84&BBOX='+box[1]+','+box[0]+','+box[3]+','+box[2]+',CRS%3A84&COUNT=5000&OUTPUTFORMAT=application%2Fjson';const response=await fetch(url,{headers:{Accept:'application/geo+json,application/json'},signal:AbortSignal.timeout(45000),cache:'force-cache'});if(!response.ok)throw Error('IGN '+layer+' HTTP '+response.status);const json=await response.json();if(!Array.isArray(json.features))throw Error('GeoJSON IGN '+layer+' invalide');return json.features;}
 try{status('Complément du réseau aérien avec la BD TOPO IGN…');const [lineFeatures,pylonFeatures]=await Promise.all([fetchIgnLayer('ligne_electrique'),fetchIgnLayer('pylone')]);const projectCoords=coords=>({x:(Number(coords[0])-origin.lon)*111320*origin.cos,y:(origin.lat-Number(coords[1]))*111320});const collectLine=geometry=>{if(!geometry)return;if(geometry.type==='LineString'){const points=geometry.coordinates.map(projectCoords);if(points.length>1){lines.push({points,type:'ign_high_voltage',voltage:'',underground:false,source:'IGN'});ignLines++;}}else if(geometry.type==='MultiLineString')for(const coords of geometry.coordinates)collectLine({type:'LineString',coordinates:coords});else if(geometry.type==='GeometryCollection')for(const g of geometry.geometries||[])collectLine(g);};for(const feature of lineFeatures)collectLine(feature.geometry);for(const feature of pylonFeatures){const g=feature.geometry;if(g?.type==='Point'){const p=projectCoords(g.coordinates);poles.push({...p,type:'tower',source:'IGN'});ignPylons++;}}}catch(error){ignError=error?.message||String(error);console.warn('IGN power layer unavailable',error);}
 enedisHta=await loadEnedisHta();if(enedisHta.data)lines.push(...enedisHta.data);if(enedisHta.poles)poles.push(...enedisHta.poles);
 map.powerLines=lines;map.powerPoles=poles;const loaded=lines.length>0||poles.length>0;
 window.__osmPowerDiag={loaded,osmFeatures,lines:lines.length,poles:poles.length,osmLines:lines.filter(x=>x.source==='OSM').length,osmPoles:poles.filter(x=>x.source==='OSM').length,ignLines,ignPylons,underground,overpassError:lastError?.message||'',ignError,enedisHtaLines:enedisHta.lines,enedisHtaFeatures:enedisHta.features||0,enedisHtaError:enedisHta.error||''};
 status(loaded?'Réseau aérien · '+lines.length+' lignes · '+poles.length+' supports (OSM + IGN)':'Réseau électrique non trouvé · OSM et IGN');
 console.info('WORLD OVERDRIVE réseau électrique',window.__osmPowerDiag);return loaded;
}
async function loadIgnVegetation(){
 if(territoryConfig?.layers?.ignVegetation===false)return false;const box=territoryBounds(),origin=map?.geoOrigin;if(!origin)return false;
 const status=t=>{const e=$('map-load-status');if(e)e.textContent=t;};
 const url='https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3%3Azone_de_vegetation&SRSNAME=CRS%3A84&BBOX='+box[1]+','+box[0]+','+box[3]+','+box[2]+',CRS%3A84&COUNT=5000&OUTPUTFORMAT=application%2Fjson';
 try{
  status('Chargement des zones boisées IGN…');
  const response=await fetch(url,{headers:{Accept:'application/geo+json,application/json'},signal:AbortSignal.timeout(45000),cache:'force-cache'});
  if(!response.ok)throw Error('IGN HTTP '+response.status);
  const data=await response.json();if(!Array.isArray(data.features))throw Error('Réponse GeoJSON IGN invalide');
  const project=([lon,lat])=>({x:(Number(lon)-origin.lon)*111320*origin.cos,y:(origin.lat-Number(lat))*111320});
  const vegetation=[];let woods=0,hedges=0;
  const addPoly=(coords,nature)=>{const poly=coords.map(project);if(poly.length<3)return;const b=bbox(poly);vegetation.push({kind:'area',type:nature,poly,...b});woods++};
  for(const feature of data.features){const nature=String(feature.properties?.nature||feature.properties?.NATURE||'').toLowerCase(),g=feature.geometry;if(!g)continue;
   if(nature.includes('haie')){const lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];for(const line of lines){const poly=line.map(project);if(poly.length>1){vegetation.push({kind:'line',type:'hedge',poly,...bbox(poly)});hedges++}}continue;}
   const wooded=nature.includes('bois')||nature.includes('forêt')||nature.includes('foret')||nature.includes('lande ligneuse')||nature.includes('bosquet');const meadow=/prairie|pelouse|gazon|herbe|terrain de sport|espace vert/i.test(nature);if(!wooded&&!meadow)continue;
   const kind=meadow?'grass':nature.includes('forêt')||nature.includes('foret')?'forest':'wood';
   if(g.type==='Polygon'){for(const ring of g.coordinates.slice(0,1))addPoly(ring,kind)}else if(g.type==='MultiPolygon'){for(const polygon of g.coordinates)if(polygon[0])addPoly(polygon[0],kind)}
  }
  if(!woods&&!hedges)throw Error('Aucune zone boisée IGN dans l’emprise');
  map.vegetation=[...(map.vegetation||[]).filter(v=>v.source!=='IGN-BDTOPO'),...vegetation.map(v=>({...v,source:'IGN-BDTOPO'}))];
  window.__ignVegetation={loaded:true,features:data.features.length,woodedAreas:woods,hedges,error:''};
  status('Végétation IGN chargée · '+woods+' zones boisées · '+hedges+' haies · © IGN BD TOPO');
  console.info('WORLD OVERDRIVE végétation IGN',window.__ignVegetation);return true;
 }catch(error){window.__ignVegetation={loaded:false,error:error.message};console.warn('Couche végétation IGN indisponible',error);status('Végétation IGN indisponible : '+error.message);return false;}
}
async function loadTerritoryGreenAreas(box=null){
  box=box||territoryBounds();if(territoryConfig?.layers?.osmGreenAreas===false||!map?.geoOrigin)return false;
  if(map._osmGreenLoaded)return true;
  const [south,west,north,east]=box;
  const area='('+[south,west,north,east].join(',')+')',query='[out:json][timeout:90];(way["landuse"~"^(forest|grass|meadow|recreation_ground|orchard|vineyard|allotments)$"]'+area+';way["natural"~"^(wood|scrub|heath|grassland)$"]'+area+';way["leisure"~"^(park|garden|common)$"]'+area+';relation["landuse"~"^(forest|grass|meadow|recreation_ground|orchard|vineyard|allotments)$"]'+area+';relation["natural"~"^(wood|scrub|heath|grassland)$"]'+area+';relation["leisure"~"^(park|garden|common)$"]'+area+';);out geom;';
  const servers=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
  let data=null,lastError=null;
  for(const server of servers){try{const response=await fetch(server+'?data='+encodeURIComponent(query),{headers:{Accept:'application/json'},signal:AbortSignal.timeout(65000)});if(!response.ok)throw Error('Overpass HTTP '+response.status);const json=await response.json();if(!Array.isArray(json.elements))throw Error('Réponse Overpass invalide');data=json;break}catch(error){lastError=error}}
  if(!data){window.__pauGreenDiag={loaded:false,error:lastError?.message||'Overpass indisponible',areas:0,parks:0};console.warn('WORLD OVERDRIVE espaces verts OSM indisponibles',window.__pauGreenDiag);return false}
  const origin=map.geoOrigin,projectPoint=p=>({x:(Number(p.lon)-origin.lon)*111320*origin.cos,y:(origin.lat-Number(p.lat))*111320});
  map.vegetation=map.vegetation||[];map.parks=map.parks||[];
  const known=new Set(map.vegetation.filter(v=>v.osmId!=null).map(v=>String(v.osmId)));
  const knownParks=new Set(map.parks.map(p=>p._osmId).filter(x=>x!=null).map(String));
  let areas=0,parks=0;
  for(const feature of data.elements){
   const tags=feature.tags||{},isPark=/^(park|garden|common)$/.test(tags.leisure||'');
   const isArea=/^(forest|grass|meadow|recreation_ground|orchard|vineyard|allotments)$/.test(tags.landuse||'')||/^(wood|scrub|heath|grassland)$/.test(tags.natural||'');
   if(!isPark&&!isArea)continue;
   const rings=feature.type==='way'?[feature.geometry]:feature.type==='relation'?(feature.members||[]).filter(m=>m.type==='way'&&(!m.role||m.role==='outer')&&Array.isArray(m.geometry)).map(m=>m.geometry):[];
   for(let ri=0;ri<rings.length;ri++){
    const ring=rings[ri];if(!Array.isArray(ring)||ring.length<4)continue;
    const id=String(feature.id)+(feature.type==='relation'?':'+ri:''),poly=ring.map(projectPoint);
    if(!poly.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))continue;
    if(isPark&&!knownParks.has(id)){poly._osmId=id;map.parks.push(poly);knownParks.add(id);parks++}
    if(isArea&&!known.has(id)){const type=/^(grass|meadow|recreation_ground)$/.test(tags.landuse||'')||tags.leisure==='common'?'grass':tags.natural||tags.landuse;map.vegetation.push({kind:'area',type,poly,...bbox(poly),source:'OSM-GREEN',osmId:id});known.add(id);areas++}
   }
  }
  map._osmGreenLoaded=true;
  window.__pauGreenDiag={loaded:true,elements:data.elements.length,areas,parks,totalMeadows:map.vegetation.filter(v=>v.kind==='area'&&/^(grass|meadow|grassland)$/.test(v.type||'')).length,totalParks:map.parks.length,error:''};
  console.info('WORLD OVERDRIVE espaces verts OSM',window.__pauGreenDiag);
  const status=$('map-load-status');if(status)status.textContent='Espaces verts OSM chargés · '+areas+' zones · '+parks+' parcs';
  return areas+parks>0;
}
let decorLoadState={started:false,ready:false,completed:0,total:5,label:'En attente'};
let decorLoadPromise=null;
function updateDecorLoading(){
 const panel=$('world-loading');if(!panel)return;
 const percent=Math.round(decorLoadState.completed/decorLoadState.total*100);
 const label=$('world-loading-label'),count=$('world-loading-count'),bar=$('world-loading-bar');
 if(label)label.textContent=decorLoadState.label;
 if(count)count.textContent=decorLoadState.completed+'/'+decorLoadState.total+' étapes';
 if(bar)bar.style.width=percent+'%';
 panel.hidden=decorLoadState.ready;
}
// POI, passages piétons et landuse du territoire par défaut (la carte
// locale Pau ne contient que les routes) : densité et traversées dès le
// spawn, sans bloquer le démarrage. Échec = densité bâtiments/routes.
async function loadTerritoryStreetLife(box){
 if(!map?.geoOrigin||!Array.isArray(box))return false;
 const query='[out:json][timeout:60];('+osmLifeClauses(box.join(','))+');out geom;';
 const servers=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
 let data=null,lastError=null;
 for(const server of servers){
  try{
   const response=await fetch(server+'?data='+encodeURIComponent(query),{headers:{Accept:'application/json'},signal:AbortSignal.timeout(70000)});
   if(!response.ok)throw Error('HTTP '+response.status);
   const json=await response.json();
   if(!Array.isArray(json.elements))throw Error('Réponse OSM invalide');
   data=json;break;
  }catch(error){lastError=error}
 }
 if(!data){console.warn('Vie des rues OSM indisponible',lastError?.message||'');return false}
 let elements=data.elements;
 if(elements.length>34000)elements=elements.filter(e=>!/^(footway|path|steps)$/.test(e.tags?.highway||''));
 parseOSM({elements},map.name,box,{into:map,origin:map.geoOrigin});
 index(map);
 if(player)manageStreetLife();
 console.info('OVERDRIVE vie des rues territoire :',(map.pois||[]).length,'POI,',(map.crossings||[]).length,'passages piétons');
 return true;
}
function beginDecorLoading(box){
 if(decorLoadState.started)return decorLoadPromise;
 decorLoadState={started:true,ready:false,completed:0,total:6,label:'Préparation du décor…'};updateDecorLoading();
 const tasks=[
  ['Espaces verts OpenStreetMap',()=>loadTerritoryGreenAreas(box)],
  ['Végétation IGN',()=>loadIgnVegetation()],
  ['Bâtiments',()=>loadTerritoryBuildings()],
  ['Réseau électrique',()=>loadOsmPower()],
  ['Vie des rues OpenStreetMap',()=>loadTerritoryStreetLife(box)]
 ];
 decorLoadPromise=Promise.all(tasks.map(async([label,load])=>{
  try{await load()}catch(error){console.warn('Couche décorative indisponible : '+label,error)}
  decorLoadState.completed++;decorLoadState.label='Décor : '+decorLoadState.completed+'/'+decorLoadState.total+' étapes terminées';updateDecorLoading();
 })).then(async()=>{
  decorLoadState.label='Préparation des détails du décor…';updateDecorLoading();
  const vegetation=map?.vegetation||[],parks=map?.parks||[];
  for(let i=0;i<vegetation.length;i++){
   const v=vegetation[i];
   if(v.kind==='area'&&v.poly){
    if(/^(forest|wood|orchard)$/.test(v.type||''))forestTreePoints(v);
    else if(/^(grass|meadow|grassland)$/.test(v.type||''))meadowDinoPoints(v);
   }
   if(i%8===7)await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
  }
  for(let i=0;i<parks.length;i++){parkTreePoints(parks[i]);parkDinoPoints(parks[i]);if(i%8===7)await new Promise(resolve=>requestAnimationFrame(()=>resolve()))}
  decorLoadState.completed=6;decorLoadState.ready=true;decorLoadState.label='Décor prêt';updateDecorLoading();hud();minimap();
  console.info('OVERDRIVE : préchargement initial du décor terminé');
 });
 return decorLoadPromise;
}
function activateDefaultTerritoryData(data,box,fromCache=false){const parsed=parseOSM(data,territoryConfig.displayName,box,{origin:{lat:territoryConfig.center.latitude,lon:territoryConfig.center.longitude}});if(parsed.edges.length<1000)throw Error('Réseau routier incomplet ('+parsed.edges.length+' segments)');pauRoadData=data;map=parsed;buildingsLoaded=false;resetStreaming(false);loadedMap={territoryId:territoryConfig.id,name:territoryConfig.displayName,source:territoryConfig.sources?.roads||'OpenStreetMap',license:'ODbL 1.0',attribution:territoryConfig.attribution||'© OpenStreetMap contributors',data,bbox:box};startPoint=null;try{localStorage.setItem('pau-overdrive-map',JSON.stringify(loadedMap))}catch{}cacheMap(loadedMap).catch(()=>{});spawn();hud();minimap();const status=t=>{let e=$('map-load-status');if(e)e.textContent=t;let m=$('mapstatus');if(m)m.textContent=t};refreshRealWeather();status((fromCache?'Carte Pau restaurée depuis le cache':'Pau réel chargé')+' · '+map.edges.length.toLocaleString('fr-FR')+' segments · bâtiments en attente');console.info('OVERDRIVE carte territoriale chargée',map.nodes.length,'nœuds',map.edges.length,'segments',fromCache?'(cache)':'(réseau)');beginDecorLoading(box);if(!$('overlay').hidden)renderMenu();return true}
async function loadDefaultTerritory(){const box=territoryBounds(),key=mapCacheKey({territoryId:territoryConfig.id,bbox:box}),status=t=>{let e=$('map-load-status');if(e)e.textContent=t;let m=$('mapstatus');if(m)m.textContent=t};let cached=null;try{cached=await restoreMapCache(key)}catch(error){console.warn('Lecture du cache cartographique impossible',error)}if(cached?.data&&Date.now()-(cached.cachedAt||0)<30*24*60*60*1000){status('Restauration de la carte depuis le cache local…');return activateDefaultTerritoryData(cached.data,box,true)}status('Chargement de la carte locale de '+territoryConfig.displayName+'…');try{const r=await fetch(territoryConfig.data.roads,{cache:'force-cache',headers:{Accept:'application/json'}});if(!r.ok)throw Error('HTTP '+r.status+' lors du chargement du fichier cartographique');const data=await r.json();return activateDefaultTerritoryData(data,box,false)}catch(networkError){console.warn('Chargement réseau de la carte territoriale impossible',networkError);try{if(!cached?.data)cached=await restoreMapCache(key);if(!cached?.data)throw Error('Aucune carte correspondante dans le cache');return activateDefaultTerritoryData(cached.data,box,true)}catch(cacheError){status('Carte indisponible : '+networkError.message+' · cache : '+cacheError.message);console.error('Carte territoriale indisponible',cacheError);return false}}}

// ---- Bâtiments mesurés IGN BD TOPO (France) -------------------------------
// WFS Géoplateforme sans clé, CORS ouvert (vérifié le 24/12/2026 sur Pau,
// Paris et une zone rurale) : BDTOPO_V3:batiment en GeoJSON, pagination
// COUNT/STARTINDEX, attributs hauteur/étages/usage/matériaux. Licence
// Ouverte Etalab 2.0, attribution © IGN affichée dans le HUD.
// En France, ces empreintes mesurées remplacent les bâtiments OSM
// (routes, noms et commerces restent OSM) ; tout échec retombe sur OSM.
const IGN_BUILDING_PROPS='cleabs,nature,usage_1,usage_2,construction_legere,nombre_de_logements,nombre_d_etages,materiaux_des_murs,materiaux_de_la_toiture,hauteur,altitude_minimale_sol,altitude_minimale_toit,altitude_maximale_toit,geometrie';
function isFranceTerritory(){return String(territoryConfig?.countryCode||'').toUpperCase()==='FR'}
async function fetchIgnBuildings(box,options={}){
 const pageSize=5000,maxFeatures=options.maxFeatures||40000;
 const features=[],seen=new Set();let start=0,total=Infinity;
 while(features.length<Math.min(total,maxFeatures)){
  const params=new URLSearchParams({SERVICE:'WFS',VERSION:'2.0.0',REQUEST:'GetFeature',TYPENAMES:'BDTOPO_V3:batiment',SRSNAME:'CRS:84',BBOX:box[1]+','+box[0]+','+box[3]+','+box[2]+',CRS:84',COUNT:String(pageSize),STARTINDEX:String(start),SORTBY:'cleabs',OUTPUTFORMAT:'application/json',PROPERTYNAME:IGN_BUILDING_PROPS});
  const response=await fetch('https://data.geopf.fr/wfs/ows?'+params.toString(),{headers:{Accept:'application/geo+json,application/json'},signal:AbortSignal.timeout(options.timeout||30000),cache:'force-cache'});
  if(!response.ok)throw Error('IGN BD TOPO HTTP '+response.status);
  const json=await response.json();
  if(!Array.isArray(json.features))throw Error('Réponse IGN BD TOPO invalide');
  total=Number(json.numberMatched)||json.features.length;
  if(total>maxFeatures&&options.strictCap)throw Error('Zone IGN trop dense ('+total.toLocaleString('fr-FR')+' bâtiments)');
  for(const feature of json.features){
   const id=feature.properties?.cleabs||feature.id;
   if(id&&seen.has(id))continue;
   if(id)seen.add(id);
   features.push(feature);
  }
  if(options.onProgress)options.onProgress(features.length,Math.min(total,maxFeatures));
  if(!json.features.length)break;
  start+=json.features.length;
 }
 return {features,total,truncated:total>features.length};
}
// Ajoute des éléments bâtiments (IGN convertis ou OSM) à la carte.
function addBuildingElements(elements,box,tile=null){
 const origin=map.geoOrigin;let added=0;
 for(const way of elements||[]){
  if(!way.tags?.building||!Array.isArray(way.geometry)||way.geometry.length<4)continue;
  const g=way.geometry;
  let lat=0,lon=0;for(const pt of g){lat+=pt.lat;lon+=pt.lon}
  lat/=g.length;lon/=g.length;
  if(box&&(lat<box[0]-.002||lat>box[2]+.002||lon<box[1]-.002||lon>box[3]+.002))continue;
  const poly=g.map(pt=>({x:World.lonDelta(pt.lon,origin.lon)*111320*origin.cos,y:(origin.lat-pt.lat)*111320}));
  if(!poly.every(pt=>Number.isFinite(pt.x)&&Number.isFinite(pt.y)))continue;
  if(dist(poly[0],poly[poly.length-1])<.5)poly.pop();
  if(poly.length<3)continue;
  const before=map.buildings.length;
  building(map,poly,Number(way.tags.height)||Number(way.tags['building:levels'])*3||7,tile,way.tags);
  if(map.buildings.length===before)continue;
  const item=map.buildings[map.buildings.length-1];
  for(let gx=Math.floor(item.minX/64);gx<=Math.floor(item.maxX/64);gx++)for(let gy=Math.floor(item.minY/64);gy<=Math.floor(item.maxY/64);gy++){
   const key=gx+','+gy;if(!map.grid.has(key))map.grid.set(key,[]);map.grid.get(key).push(item);
  }
  added++;
 }
 return added;
}
// Charge les bâtiments IGN d'une zone française ; false si repli OSM requis.
async function loadIgnBuildings(box,osmElements=[],status=()=>{}){
 const {features,total,truncated}=await fetchIgnBuildings(box,{onProgress:(done,all)=>status('Bâtiments mesurés IGN BD TOPO… '+done.toLocaleString('fr-FR')+'/'+all.toLocaleString('fr-FR'))});
 const ignElements=World.ignBuildingsToElements(features);
 if(ignElements.length<20)throw Error('Bâtiments IGN trop peu nombreux ('+ignElements.length+')');
 const merged=World.mergeIgnBuildings(osmElements,ignElements);
 const added=addBuildingElements(merged.filter(e=>e.tags?.building),box);
 if(added<20)throw Error('Bâtiments IGN non exploitables');
 map.buildingSource='IGN BD TOPO';
 window.__ignBuildings={loaded:true,features:features.length,total,added,truncated,error:''};
 status('Bâtiments mesurés IGN BD TOPO · '+added.toLocaleString('fr-FR')+' empreintes · © IGN');
 return added;
}
async function fetchTerritoryBuildingData(box){const [s,w,n,e]=box,midLat=(s+n)/2,midLon=(w+e)/2,tiles=[[s,w,midLat,midLon],[s,midLon,midLat,e],[midLat,w,n,midLon],[midLat,midLon,n,e]],servers=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];let all=new Map();for(let ti=0;ti<tiles.length;ti++){const b=tiles[ti],query='[out:json][timeout:90];way[\"building\"]('+b.join(',')+');out body geom;';let lastError=null,done=false;for(let attempt=0;attempt<servers.length&&!done;attempt++){try{const url=servers[(ti+attempt)%servers.length]+'?data='+encodeURIComponent(query);const response=await fetch(url,{headers:{Accept:'application/json'}});if(!response.ok)throw Error('HTTP '+response.status);const json=await response.json();if(!Array.isArray(json.elements))throw Error('Réponse OSM invalide');for(const way of json.elements)if((way.type==='node'&&way.tags?.natural==='tree')||(way.type==='way'&&Array.isArray(way.geometry)&&way.geometry.length>=2))all.set(way.type+way.id,way);done=true}catch(err){lastError=err}}if(!done)throw Error('Tuile '+(ti+1)+'/4 : '+(lastError?.message||'serveur indisponible'))}return{elements:[...all.values()],source:'Overpass API',license:'ODbL 1.0',attribution:'© OpenStreetMap contributors',bbox:box}}
window.__pauBuildingDiag={stage:'initialisation',downloaded:0,ways:0,projected:0,added:0,gridCells:0,candidates:0,visible:0,error:'',origin:null};
function showPauBuildingDiag(){}
async function loadTerritoryBuildings(force=false){if(territoryConfig?.layers?.buildings===false&&!isFranceTerritory())return false;const d=window.__pauBuildingDiag;if(buildingsLoading){d.stage='chargement déjà en cours';showPauBuildingDiag();return false}if(buildingsLoaded&&!force){d.stage='déjà chargé';showPauBuildingDiag();return true}if(!pauRoadData?.elements?.length||!map?.geoOrigin){d.stage='pré-requis absents';d.error='pauRoadData ou map.geoOrigin absent';showPauBuildingDiag();return false}buildingsLoading=true;const box=territoryBounds();const status=t=>{let e=$('map-load-status');if(e)e.textContent=t;let m=$('mapstatus');if(m)m.textContent=t};d.stage='lecture du fichier OSM';d.error='';d.origin={lat:map.geoOrigin.lat,lon:map.geoOrigin.lon,cos:map.geoOrigin.cos};showPauBuildingDiag();status('Chargement des bâtiments…');try{
  if(isFranceTerritory()){
   try{
    d.stage='chargement IGN BD TOPO';
    const added=await loadIgnBuildings(box,pauRoadData?.elements||[],status);
    d.downloaded=window.__ignBuildings?.features||added;d.ways=added;d.projected=added;d.added=added;d.stage='chargement IGN terminé';d.error='';
    buildingsLoaded=true;hud();minimap();
    status(map.name+' · '+map.buildings.length.toLocaleString('fr-FR')+' bâtiments mesurés IGN BD TOPO · © IGN · routes © OpenStreetMap');
    return true;
   }catch(ignError){
    window.__ignBuildings={loaded:false,error:ignError.message};
    console.warn('Bâtiments IGN indisponibles, repli OpenStreetMap',ignError);
    status('IGN indisponible, bâtiments OpenStreetMap en repli…');
   }
  }
  let extra=null;try{const r=await fetch(territoryConfig.data.buildings,{cache:'no-store',headers:{Accept:'application/json'}});if(!r.ok)throw Error('HTTP '+r.status);extra=await r.json()}catch(err){console.warn('Fichier local des bâtiments indisponible, repli Overpass',err);d.stage='repli Overpass';showPauBuildingDiag();status('Récupération des bâtiments OSM…');extra=await fetchTerritoryBuildingData(box)}const items=Array.isArray(extra.elements)?extra.elements:[];const ways=items.filter(w=>w.tags?.building&&Array.isArray(w.geometry)&&w.geometry.length>=4);d.downloaded=items.length;d.ways=ways.length;d.stage='projection des empreintes et de la végétation';map.vegetation=map.vegetation||[];const origin=map.geoOrigin,projectPoint=p=>({x:(Number(p.lon)-origin.lon)*111320*origin.cos,y:(origin.lat-Number(p.lat))*111320});for(const item of items){const tags=item.tags||{};if(item.type==='node'&&tags.natural==='tree'&&Number.isFinite(item.lat)&&Number.isFinite(item.lon)){const p=projectPoint(item);map.vegetation.push({kind:'tree',type:tags.leaf_type||'broadleaved',x:p.x,y:p.y})}else if(item.type==='way'&&Array.isArray(item.geometry)&&item.geometry.length>=2&&!tags.building){const area=/^(forest|grass|meadow|orchard|vineyard|allotments)$/.test(tags.landuse||'')||/^(wood|scrub|heath|grassland)$/.test(tags.natural||'');const lineFeature=tags.natural==='tree_row'||tags.barrier==='hedge';const parkFeature=/^(park|garden)$/.test(tags.leisure||'');const poly=item.geometry.map(projectPoint);if(poly.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))){if(parkFeature&&poly.length>=3)map.parks.push(poly);if(area||lineFeature)map.vegetation.push({kind:area?'area':'line',type:tags.natural||tags.landuse||'hedge',poly,...bbox(poly)})}}}showPauBuildingDiag();if(ways.length<100)throw Error('Données de bâtiments incomplètes ('+ways.length+')');let added=0,gridCells=0,projected=0;for(const way of ways){const g=way.geometry;let minLat=Infinity,maxLat=-Infinity,minLon=Infinity,maxLon=-Infinity;for(const p of g){minLat=Math.min(minLat,p.lat);maxLat=Math.max(maxLat,p.lat);minLon=Math.min(minLon,p.lon);maxLon=Math.max(maxLon,p.lon)}if(maxLat<box[0]||minLat>box[2]||maxLon<box[1]||minLon>box[3])continue;const poly=g.map(projectPoint);projected++;if(!poly.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))continue;if(dist(poly[0],poly[poly.length-1])<.5)poly.pop();if(poly.length<3)continue;const beforeBuildings=map.buildings.length;building(map,poly,Number(way.tags.height)||Number(way.tags['building:levels'])*3||7,null,way.tags);if(map.buildings.length===beforeBuildings)continue;const item=map.buildings[map.buildings.length-1];for(let gx=Math.floor(item.minX/64);gx<=Math.floor(item.maxX/64);gx++)for(let gy=Math.floor(item.minY/64);gy<=Math.floor(item.maxY/64);gy++){const key=gx+','+gy;if(!map.grid.has(key))map.grid.set(key,[]);map.grid.get(key).push(item);gridCells++}added++}d.projected=projected;d.added=added;d.gridCells=gridCells;d.stage='chargement terminé';if(added<100)throw Error('Seulement '+added+' empreintes ajoutées à la carte');buildingsLoaded=true;loadedMap={...loadedMap,buildingData:extra};await cacheMap(loadedMap).catch(()=>{});hud();minimap();status(map.name+' · '+map.edges.length.toLocaleString('fr-FR')+' segments · '+map.buildings.length.toLocaleString('fr-FR')+' bâtiments · © OpenStreetMap');console.info('PAU OVERDRIVE diagnostic bâtiments',JSON.stringify(d));showPauBuildingDiag();return true}catch(e){d.stage='échec';d.error=e.message||String(e);status('Rues chargées · bâtiments indisponibles : '+d.error);console.warn('Chargement des bâtiments OSM impossible',e);showPauBuildingDiag();return false}finally{buildingsLoading=false}}
(async()=>{await loadTerritoryConfig();const ok=await loadDefaultTerritory();if(!ok){const dlg=$('dialog');if(dlg)dlg.innerHTML='<h2>Carte de Pau indisponible</h2><p>Le fichier cartographique local n’a pas pu être chargé. Vérifie le déploiement GitHub Pages puis recharge la page.</p><button class="primary" onclick="location.reload()">Réessayer</button>';return}renderMenu();requestAnimationFrame(loop)})().catch(e=>{console.error('Initialisation du jeu impossible',e);const dlg=$('dialog');if(dlg)dlg.innerHTML='<h2>Erreur au démarrage</h2><p>'+escapeHTML(e.message||String(e))+'</p><button class="primary" onclick="location.reload()">Réessayer</button>'});
window.overdrive={getState:()=>({running,mode,heat,elapsed,keys:{...keys},player:player?{...player}:null,territory:{id:territoryConfig?.id||null,name:territoryConfig?.displayName||null,countryCode:territoryConfig?.countryCode||'',drivingSide:World.drivingSideForCountry(territoryConfig?.countryCode)},streaming:{enabled:!!map?.streaming,tilesLoaded:[...streamTiles.values()].filter(t=>t.state==='loaded').length,loading:streamLoading},structure:{level:player?.level||0,road:player?.road?{name:player.road.name||player.road.ref||'',bridge:!!player.road.bridge,tunnel:!!player.road.tunnel,level:player.road.level||0}:null},terrain:{tilesLoaded:[...terrainTiles.values()].filter(t=>t.state==='loaded').length,loading:terrainLoading,blend:terrainBlend,camElev,playerElev:player?terrainElevationAt(player):null,grade:player?.grade||0,source:terrainSourceLabel().trim()},map:map?{name:map.name,source:map.source,buildingSource:map.buildingSource||'OpenStreetMap',edges:map.edges.length,buildings:map.buildings.length,vegetation:map.vegetation?.length||0}:{name:territoryConfig?.displayName||'Chargement',source:'loading',edges:0,buildings:0,vegetation:0},streetLife:{setting:World.streetLifeSetting(save.streetLife),pedestrians:pedestrians.length,traffic:traffic.length,density:player?densityAt(player):null,targets:player?streetLifeTargetsNow():null},mission:mission?{...mission}:null,save:{...save}}),parseOSM:(d,n,b)=>{let m=parseOSM(d,n,b);return {nodes:m.nodes.length,edges:m.edges.length,buildings:m.buildings.length}},getSnapshot:()=>({territoryId:territoryConfig?.id||null,source:territoryConfig?.sources?.roads||'OpenStreetMap',license:'ODbL 1.0',bbox:territoryBounds()})};
