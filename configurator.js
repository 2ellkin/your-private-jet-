import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AIRCRAFT } from './aircraft-data.js';

const $ = id => document.getElementById(id);
const viewport = $('viewport');
const aircraftSelect = $('aircraftSelect');
const segmentButtons = [...document.querySelectorAll('.segment-btn')];
const finishButtons = [...document.querySelectorAll('.finish-dot')];
const zoneMode = $('zoneMode');
const seatLayout = $('seatLayout');
const seatRows = $('seatRows');
const seatProduct = $('seatProduct');
const finishSelect = $('finishSelect');
const seatControls = $('seatControls');
const loading = $('viewportLoading');

const PALETTES = {
  ivory:{seat:0xcbbda9,seatDark:0x9f8b74,wall:0xd4cec2,panel:0x72523a,floor:0x5b5148,carpet:0x81766a,trim:0xb79e77,light:0xffe8c5},
  midnight:{seat:0x505957,seatDark:0x323b39,wall:0x656b67,panel:0x202725,floor:0x252b29,carpet:0x363c39,trim:0xa28f6c,light:0xd9e5ef},
  champagne:{seat:0xc7b69b,seatDark:0x9c8769,wall:0xe0d6c5,panel:0x9a8467,floor:0x716454,carpet:0xaaa08e,trim:0xc7a36f,light:0xffe7bf},
  ocean:{seat:0x3d5867,seatDark:0x293e4a,wall:0xc0c3bb,panel:0x59625f,floor:0x39454a,carpet:0x4b5b61,trim:0xa99a7d,light:0xd4eaff}
};
let segment='widebody', aircraft=AIRCRAFT[0], cabinGroup=null, renderer, scene, camera, controls, renderFailed=false;

function initRenderer(){
  try{
    scene=new THREE.Scene();scene.background=new THREE.Color(0x1b211e);scene.fog=new THREE.Fog(0x1b211e,18,65);
    camera=new THREE.PerspectiveCamera(43,1,0.1,180);
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    viewport.appendChild(renderer.domElement);controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=0.065;controls.screenSpacePanning=true;controls.minDistance=1.6;controls.maxDistance=60;controls.maxPolarAngle=Math.PI*0.88;controls.autoRotate=true;controls.autoRotateSpeed=0.42;
    scene.add(new THREE.HemisphereLight(0xe8e5db,0x343b36,2.05));
    const key=new THREE.DirectionalLight(0xffe8c7,2.7);key.position.set(-4,12,8);key.castShadow=true;key.shadow.mapSize.set(2048,2048);scene.add(key);
    const fill=new THREE.DirectionalLight(0xc9d8ea,1.15);fill.position.set(5,5,-12);scene.add(fill);
    const bounce=new THREE.PointLight(0xffd9a8,16,28,2);bounce.position.set(0,2.4,0);scene.add(bounce);
    resizeRenderer();window.addEventListener('resize',resizeRenderer);
    $('toggleRotate').addEventListener('click',()=>{controls.autoRotate=!controls.autoRotate;$('toggleRotate').classList.toggle('active',controls.autoRotate);});
    $('resetView').addEventListener('click',resetCamera);$('toggleView').addEventListener('click',toggleCameraView);
    animate();loading.classList.add('hidden');
  }catch(error){renderFailed=true;loading.innerHTML='<strong>3D PREVIEW UNAVAILABLE</strong><span>WebGL을 지원하는 브라우저에서 다시 시도해 주세요.</span>';console.error(error);}
}
function resizeRenderer(){if(!renderer||!camera)return;const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
function animate(){requestAnimationFrame(animate);if(controls)controls.update();if(renderer&&scene&&camera)renderer.render(scene,camera);}
function disposeGroup(group){group.traverse(obj=>{if(obj.geometry)obj.geometry.dispose();if(obj.material){const arr=Array.isArray(obj.material)?obj.material:[obj.material];arr.forEach(m=>m.dispose());}});}
function mat(color,roughness=0.72,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function addBox(parent,w,h,d,x,y,z,material){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function makeArch(width,wallY,roofY,length,material){
  const geo=new THREE.BufferGeometry(),pos=[],indices=[],across=48,along=2;
  for(let i=0;i<=across;i++){const a=-Math.PI/2+Math.PI*i/across,x=width/2*Math.sin(a),y=wallY+(roofY-wallY)*Math.cos(a);for(let j=0;j<=along;j++)pos.push(x,y,-length/2+length*j/along);}
  for(let i=0;i<across;i++)for(let j=0;j<along;j++){const a=i*(along+1)+j,b=a+along+1;indices.push(a,b,a+1,b,b+1,a+1);}
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(indices);geo.computeVertexNormals();return new THREE.Mesh(geo,material);
}
function createSeat(parent,x,z,width,depth,palette,style='standard'){
  const g=new THREE.Group();g.position.set(x,0,z);
  const sw=Math.max(0.28,width),backH=style==='suite'?1.25:style==='business'?1.08:0.91,cushionH=style==='suite'?0.62:0.53;
  const upholstery=mat(palette.seat,0.83),dark=mat(palette.seatDark,0.88),stitch=mat(palette.trim,0.42,0.48);
  addBox(g,sw,0.16,depth,0,0.43,0,upholstery);addBox(g,sw*0.94,0.15,depth*0.83,0,cushionH,0.02,upholstery);
  const back=addBox(g,sw*0.96,backH,0.17,0,0.83,depth*0.39,upholstery);back.rotation.x=-0.08;
  addBox(g,sw*0.48,0.22,0.19,0,0.83+backH*0.46,depth*0.39+0.015,dark);
  const armW=Math.min(0.105,sw*0.14);addBox(g,armW,0.12,depth*0.8,-sw/2-armW*0.15,0.63,0,dark);addBox(g,armW,0.12,depth*0.8,sw/2+armW*0.15,0.63,0,dark);
  addBox(g,sw*0.66,0.035,0.035,0,0.57,-depth*0.31,stitch);
  const leg=mat(0x77736b,0.32,0.72);addBox(g,0.055,0.34,0.06,-sw*0.31,0.21,0.02,leg);addBox(g,0.055,0.34,0.06,sw*0.31,0.21,0.02,leg);
  parent.add(g);return g;
}
function createSofa(parent,x,z,width,length,palette){
  const g=new THREE.Group();g.position.set(x,0,z);const up=mat(palette.seat,0.82),dark=mat(palette.seatDark,0.84);
  addBox(g,width,0.2,length,0,0.43,0,up);addBox(g,width,0.62,0.18,0,0.83,length/2-0.09,dark);
  addBox(g,width*0.1,0.45,length,-width/2+width*0.05,0.66,0,dark);addBox(g,width*0.1,0.45,length,width/2-width*0.05,0.66,0,dark);parent.add(g);
}
function createTable(parent,x,z,width,depth,palette){const top=mat(palette.trim,0.3,0.35),base=mat(0x55544f,0.35,0.62);addBox(parent,width,0.09,depth,x,0.72,z,top);addBox(parent,0.11,0.68,0.12,x,0.36,z,base);}
function addCabinShell(group,width,height,length,p){
  const wallY=Math.min(0.72,height*0.43),floor=mat(p.floor,0.68),carpet=mat(p.carpet,0.94),wall=mat(p.wall,0.8),panel=mat(p.panel,0.46),trim=mat(p.trim,0.34,0.52);
  const ceiling=new THREE.MeshStandardMaterial({color:p.wall,roughness:0.9,side:THREE.DoubleSide});
  addBox(group,width,0.16,length,0,-0.08,0,floor);addBox(group,width*0.56,0.025,length*0.91,0,0.012,0,carpet);
  const roof=makeArch(width,wallY,height,length,ceiling);roof.receiveShadow=true;group.add(roof);
  for(const side of [-1,1]){
    addBox(group,0.11,wallY+0.05,length,side*(width/2-0.025),wallY/2-0.04,0,wall);
    addBox(group,0.12,0.12,length,side*(width/2-0.05),wallY-0.06,0,panel);addBox(group,0.09,0.055,length,side*(width/2-0.1),wallY+0.025,0,trim);
    const count=Math.max(4,Math.floor(length/1.7));
    for(let i=0;i<count;i++){
      const z=-length*0.42+i*(length*0.84/Math.max(1,count-1));
      const frame=mat(p.trim,0.34,0.5),glass=new THREE.MeshStandardMaterial({color:0x31464d,roughness:0.2,metalness:0.25,emissive:0x14242a,emissiveIntensity:0.22});
      addBox(group,0.09,wallY*0.62,0.72,side*(width/2-0.12),wallY*0.56,z,frame);
      addBox(group,0.045,wallY*0.48,0.59,side*(width/2-0.16),wallY*0.56,z,glass);
    }
    const binW=Math.min(0.55,width*0.19);addBox(group,binW,0.33,length*0.89,side*(width/2-binW/2-0.06),height*0.68,0,panel);
    addBox(group,0.035,0.025,length*0.86,side*(width/2-binW-0.07),height*0.49,0,trim);
    const light=new THREE.MeshStandardMaterial({color:0xffffff,emissive:p.light,emissiveIntensity:1.1,roughness:0.4});addBox(group,0.035,0.035,length*0.84,side*width*0.26,height*0.97,0,light);
  }
  const front=mat(p.panel,0.55);addBox(group,width,height,0.13,0,height/2,-length/2,front);addBox(group,width,height,0.13,0,height/2,length/2,front);
  addBox(group,width*0.28,0.03,0.04,0,height*0.96,-length/2+0.08,trim);addBox(group,width*0.28,0.03,0.04,0,height*0.96,length/2-0.08,trim);
  const strip=new THREE.MeshStandardMaterial({color:0xffffff,emissive:p.light,emissiveIntensity:1.25});addBox(group,Math.min(0.2,width*0.12),0.035,length*0.78,0,height*0.985,0,strip);
}
function getGroups(){return seatLayout.value.split('-').map(Number).filter(n=>n>0);}
function addSeatRows(group,config,p,from=-0.39,to=0.39){
  const groups=getGroups(),total=groups.reduce((a,b)=>a+b,0),aisle=aircraft.segment==='widebody'?0.38:aircraft.segment==='regional'?0.29:0.25,margin=Math.max(0.11,config.width*0.055);
  const seatW=(config.width-margin*2-aisle*(groups.length-1))/total,maxDepth=config.style==='suite'?1.02:config.style==='business'?0.9:0.72;
  const depth=Math.min(maxDepth,Math.max(0.56,(config.length*(to-from))/Math.max(config.rows,1)*0.72));
  const start=config.length*from,end=config.length*to,step=config.rows===1?0:(end-start)/(config.rows-1);
  for(let row=0;row<config.rows;row++){
    let cursor=-config.width/2+margin;const z=start+row*step;
    groups.forEach((n,index)=>{for(let s=0;s<n;s++){createSeat(group,cursor+seatW/2,z,seatW*0.92,depth,p,config.style);cursor+=seatW;}if(index<groups.length-1)cursor+=aisle;});
  }
}
function addLoungeZone(group,config,p,zCenter,scale=1){
  const sideW=Math.max(0.46,Math.min(config.width*0.27,1.08))*scale,len=Math.max(1.15,Math.min(config.length*0.23,3.4))*scale,x=config.width/2-sideW/2-0.12;
  createSofa(group,-x,zCenter,sideW,len,p);createSofa(group,x,zCenter,sideW,len,p);
  createTable(group,0,zCenter,Math.max(0.35,Math.min(config.width*0.23,1.15))*scale,Math.min(0.72,len*0.38),p);
  const accent=mat(p.trim,0.35,0.35);addBox(group,Math.min(config.width*0.18,0.6),0.08,0.08,-x,0.82,zCenter-len*0.2,accent);addBox(group,Math.min(config.width*0.18,0.6),0.08,0.08,x,0.82,zCenter-len*0.2,accent);
}
function addResidenceZone(group,config,p){
  const bedW=Math.min(config.width*0.58,2.15),bedL=Math.min(config.length*0.27,3.4),base=mat(p.panel,0.8),linen=mat(p.seat,0.97),pillow=mat(p.wall,0.98),z=-config.length*0.06;
  addBox(group,bedW,0.26,bedL,0,0.24,z,base);addBox(group,bedW*0.94,0.14,bedL*0.9,0,0.43,z,linen);
  addBox(group,bedW*0.34,0.12,0.45,-bedW*0.27,0.57,z-bedL*0.27,pillow);addBox(group,bedW*0.34,0.12,0.45,bedW*0.27,0.57,z-bedL*0.27,pillow);
  addBox(group,bedW,0.16,0.14,0,0.5,z-bedL/2+0.08,base);createSofa(group,0,config.length*0.3,Math.min(config.width*0.62,2.2),Math.min(config.length*0.13,1.55),p);createTable(group,0,-config.length*0.34,Math.min(config.width*0.42,1.1),0.65,p);
}
function buildCabin(resetCameraAfter=true){
  if(renderFailed||!scene||!aircraft)return;
  if(cabinGroup){scene.remove(cabinGroup);disposeGroup(cabinGroup);}
  const p=PALETTES[finishSelect.value]||PALETTES.ivory,width=aircraft.cabinWidth;
  // Interior length and height are absent from the workbook: these are explicitly illustrative ratios.
  const length=Math.max(5.4,Math.min(25.5,aircraft.length*0.39)),height=Math.max(1.55,Math.min(2.65,width*0.43));
  const config={width,length,height,rows:Number(seatRows.value),style:seatProduct.value};
  cabinGroup=new THREE.Group();addCabinShell(cabinGroup,width,height,length,p);
  const mode=zoneMode.value;
  if(mode==='airline')addSeatRows(cabinGroup,config,p,-0.39,0.39);
  else if(mode==='hybrid'){addLoungeZone(cabinGroup,config,p,-length*0.25,0.86);addSeatRows(cabinGroup,{...config,rows:Math.max(2,Math.round(config.rows*0.64))},p,0.02,0.39);}
  else if(mode==='lounge'){addLoungeZone(cabinGroup,config,p,-length*0.22,1);addLoungeZone(cabinGroup,config,p,length*0.24,0.78);addBox(cabinGroup,width*0.5,0.05,0.06,0,0.8,0,mat(p.trim,0.42,0.3));}
  else if(mode==='residence')addResidenceZone(cabinGroup,config,p);
  const cabinet=mat(p.panel,0.48),galleyW=Math.min(width*0.48,1.8);
  if($('moduleGalley').checked){addBox(cabinGroup,galleyW,0.8,0.68,0,height*0.43,-length*0.43,cabinet);addBox(cabinGroup,galleyW*0.6,0.025,0.035,0,height*0.49,-length*0.43+0.36,mat(p.trim,0.28,0.58));}
  if($('moduleDining').checked){createTable(cabinGroup,0,length*0.12,Math.min(width*0.58,2.2),Math.min(1.05,length*0.11),p);}
  if($('modulePartition').checked){
    const partitionMat=new THREE.MeshStandardMaterial({color:p.trim,roughness:0.4,metalness:0.22,transparent:true,opacity:0.48});
    addBox(cabinGroup,width*0.74,Math.min(1.65,height*0.82),0.055,0,Math.min(0.92,height*0.48),length*0.27,partitionMat);
    addBox(cabinGroup,width*0.76,0.035,0.08,0,Math.min(1.78,height*0.9),length*0.27,mat(p.trim,0.32,0.4));
  }
  scene.add(cabinGroup);$('renderSize').textContent='CABIN WIDTH '+width.toFixed(2)+' M*';$('viewAircraft').textContent=aircraft.model;$('viewCabinType').textContent=modeLabel(mode);updateSeatCount();if(resetCameraAfter)resetCamera();
}
function modeLabel(mode){return({airline:'PASSENGER CABIN',hybrid:'HYBRID / LOUNGE + SEATS',lounge:'EXECUTIVE LOUNGE',residence:'PRIVATE RESIDENCE'})[mode]||'CABIN CONCEPT';}
function resetCamera(){
  if(!camera||!controls||!aircraft)return;
  const width=aircraft.cabinWidth,length=Math.max(5.4,Math.min(25.5,aircraft.length*0.39)),height=Math.max(1.55,Math.min(2.65,width*0.43));
  camera.position.set(0.12,height*0.82,length*0.47);controls.target.set(0,height*0.48,-length*0.03);controls.minDistance=Math.max(1.3,width*0.48);controls.maxDistance=Math.max(18,length*1.85);controls.maxPolarAngle=Math.PI*0.88;controls.update();$('cameraModeLabel').textContent='INTERIOR VIEW';
}
function toggleCameraView(){
  if(!camera||!controls||!aircraft)return;
  const width=aircraft.cabinWidth,length=Math.max(5.4,Math.min(25.5,aircraft.length*0.39)),height=Math.max(1.55,Math.min(2.65,width*0.43));
  if($('cameraModeLabel').textContent==='OVERHEAD VIEW'){resetCamera();return;}
  camera.position.set(0,height+length*0.8,0.02);controls.target.set(0,0,length*0.02);controls.maxPolarAngle=Math.PI*0.49;controls.update();$('cameraModeLabel').textContent='OVERHEAD VIEW';
}
function fillAircraftOptions(){
  const models=AIRCRAFT.filter(item=>item.segment===segment);
  aircraftSelect.innerHTML=models.map(item=>'<option value="'+item.model+'">'+item.manufacturer+' / '+item.model+(item.status?' — '+item.status:'')+'</option>').join('');
  setLayoutOptions(models[0]);aircraftSelect.value=models[0].model;setAircraft(models[0]);
}
function setLayoutOptions(item){
  let layouts;
  let preferred;
  if(item.segment==='widebody'){layouts=[['2-4-2','2 + 4 + 2'],['3-3-3','3 + 3 + 3'],['3-4-3','3 + 4 + 3']];preferred=item.model.includes('777')?'3-4-3':item.model.startsWith('A330')?'2-4-2':'3-3-3';}
  else if(item.segment==='regional'){layouts=[['2-2','2 + 2'],['1-2','1 + 2']];preferred='2-2';}
  else{layouts=[['1-1','Club 1 + 1'],['1-2','1 + 2']];preferred='1-1';}
  seatLayout.innerHTML=layouts.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('');
  seatLayout.value=preferred;
  const max=item.segment==='widebody'?18:item.segment==='regional'?14:10,def=item.segment==='widebody'?10:item.segment==='regional'?8:6;seatRows.max=String(max);seatRows.value=String(Math.min(def,max));$('layoutHint').textContent=seatLayout.options[seatLayout.selectedIndex]?.textContent||'';
}
function setAircraft(item){
  aircraft=item;$('manufacturerLabel').textContent=item.manufacturer.toUpperCase();$('modelLabel').textContent=item.model;$('statusLabel').textContent=item.status||'';$('statusLabel').style.display=item.status?'inline-block':'none';
  $('specLength').textContent=item.length.toFixed(2)+' m';$('specWidth').textContent=item.cabinWidth.toFixed(2)+' m';$('specRange').textContent=item.rangeKm.toLocaleString('en-US')+' km';$('specSeats').textContent=item.standard;
  $('previewModelName').textContent=item.manufacturer.toUpperCase()+' / '+item.model.toUpperCase();$('stripManufacturer').textContent=item.manufacturer;$('stripWingspan').textContent=item.wingspan.toFixed(2)+' m';$('stripMaxSeats').textContent=String(item.max);$('stripMach').textContent=item.mach;$('stripEngine').textContent=item.engine;$('viewAircraft').textContent=item.model;
  updateSeatCount();buildCabin();
}
function updateSeatCount(){
  const perRow=getGroups().reduce((a,b)=>a+b,0),rows=Number(seatRows.value),effective=zoneMode.value==='hybrid'?Math.max(2,Math.round(rows*0.64)):rows;
  $('seatCount').textContent=(zoneMode.value==='lounge'||zoneMode.value==='residence')?'—':String(perRow*effective);$('rowsOutput').textContent=rows+' ROWS';$('layoutHint').textContent=seatLayout.options[seatLayout.selectedIndex]?.textContent||'';
  const disabled=zoneMode.value==='lounge'||zoneMode.value==='residence';seatRows.disabled=disabled;seatLayout.disabled=disabled;
}
function updateSegmentButtons(){segmentButtons.forEach(b=>{const active=b.dataset.segment===segment;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});}
segmentButtons.forEach(b=>b.addEventListener('click',()=>{segment=b.dataset.segment;updateSegmentButtons();fillAircraftOptions();}));
aircraftSelect.addEventListener('change',()=>{const item=AIRCRAFT.find(a=>a.model===aircraftSelect.value);if(item){setLayoutOptions(item);setAircraft(item);}});
[zoneMode,seatLayout,seatRows,seatProduct,finishSelect].forEach(c=>c.addEventListener('change',()=>{seatControls.classList.toggle('muted-controls',zoneMode.value==='lounge'||zoneMode.value==='residence');updateSeatCount();buildCabin(false);}));
finishButtons.forEach(b=>b.addEventListener('click',()=>{finishSelect.value=b.dataset.finish;finishButtons.forEach(x=>{const active=x===b;x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});buildCabin(false);}));
finishSelect.addEventListener('change',()=>{finishButtons.forEach(b=>{const active=b.dataset.finish===finishSelect.value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});buildCabin(false);});
seatLayout.addEventListener('change',updateSeatCount);
seatRows.addEventListener('input',()=>{updateSeatCount();buildCabin(false);});
['moduleGalley','moduleDining','modulePartition'].forEach(id=>$(id).addEventListener('change',()=>buildCabin(false)));

function getConfiguration(){
  return{schemaVersion:1,aircraft:aircraft.model,manufacturer:aircraft.manufacturer,segment:aircraft.segment,cabinConcept:zoneMode.value,seatArrangement:seatLayout.value,seatRows:Number(seatRows.value),seatingStyle:seatProduct.value,finish:finishSelect.value,modules:{galley:$('moduleGalley').checked,dining:$('moduleDining').checked,partition:$('modulePartition').checked},conceptSeatCount:zoneMode.value==='lounge'||zoneMode.value==='residence'?null:Number($('seatCount').textContent),savedAt:new Date().toISOString(),note:'3D model is a proportional concept visualization. Not an engineering, certification, or aircraft modification plan.'};
}
function setStatus(message){$('actionStatus').textContent=message;}
$('saveConfig').addEventListener('click',()=>{try{localStorage.setItem('aurelleCabinConfig',JSON.stringify(getConfiguration()));setStatus('현재 구성을 이 브라우저에 저장했습니다.');}catch(e){setStatus('브라우저 저장을 완료하지 못했습니다.');}});
$('loadConfig').addEventListener('click',()=>{
  try{
    const raw=localStorage.getItem('aurelleCabinConfig');if(!raw){setStatus('저장된 구성이 없습니다.');return;}
    const c=JSON.parse(raw),item=AIRCRAFT.find(a=>a.model===c.aircraft);if(!item){setStatus('저장된 기종을 찾을 수 없습니다.');return;}
    segment=item.segment;updateSegmentButtons();fillAircraftOptions();aircraftSelect.value=item.model;setLayoutOptions(item);
    if(c.seatArrangement)seatLayout.value=c.seatArrangement;if(c.cabinConcept)zoneMode.value=c.cabinConcept;if(c.seatRows)seatRows.value=String(Math.min(Number(seatRows.max),Math.max(Number(seatRows.min),c.seatRows)));if(c.seatingStyle)seatProduct.value=c.seatingStyle;if(c.finish)finishSelect.value=c.finish;
    if(c.modules){$('moduleGalley').checked=c.modules.galley!==false;$('moduleDining').checked=!!c.modules.dining;$('modulePartition').checked=!!c.modules.partition;}
    finishButtons.forEach(b=>{const active=b.dataset.finish===finishSelect.value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    seatControls.classList.toggle('muted-controls',zoneMode.value==='lounge'||zoneMode.value==='residence');setAircraft(item);updateSeatCount();buildCabin();setStatus('저장된 구성을 불러왔습니다.');
  }catch(e){setStatus('저장된 구성을 읽지 못했습니다.');}
});
$('exportConfig').addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(getConfiguration(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='aurelle-'+aircraft.model.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-configuration.json';link.click();URL.revokeObjectURL(url);setStatus('구성 JSON 파일을 내보냈습니다.');
});
$('captureView').addEventListener('click',()=>{
  if(!renderer){setStatus('3D 화면을 사용할 수 없습니다.');return;}
  try{renderer.render(scene,camera);const link=document.createElement('a');link.href=renderer.domElement.toDataURL('image/png');link.download='aurelle-'+aircraft.model.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-view.png';link.click();setStatus('현재 3D 뷰를 PNG 이미지로 저장했습니다.');}catch(e){setStatus('이미지 저장에 실패했습니다.');}
});
initRenderer();fillAircraftOptions();seatControls.classList.toggle('muted-controls',zoneMode.value==='lounge'||zoneMode.value==='residence');updateSeatCount();