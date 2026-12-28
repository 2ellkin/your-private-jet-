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
let segment='widebody', aircraft=AIRCRAFT[0], cabinGroup=null, furnitureGroup=null, exteriorGroup=null, renderer, scene, camera, controls, renderFailed=false, selectedFurniture=null, draggingFurniture=false, dragPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0), raycaster=new THREE.Raycaster(), pointerNdc=new THREE.Vector2(), cabinLight=null, renderStyle='render', cameraView='interior', layoutMode=true, layoutFixedView='top';

function initRenderer(){
  try{
    scene=new THREE.Scene();scene.background=new THREE.Color(0x1b211e);scene.fog=new THREE.Fog(0x1b211e,18,65);
    camera=new THREE.PerspectiveCamera(43,1,0.1,180);
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    viewport.appendChild(renderer.domElement);controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=0.065;controls.rotateSpeed=0.75;controls.zoomSpeed=0.75;controls.panSpeed=0.75;controls.screenSpacePanning=true;controls.minDistance=1.6;controls.maxDistance=60;controls.maxPolarAngle=Math.PI*0.88;controls.autoRotate=true;controls.autoRotateSpeed=0.42;
    scene.add(new THREE.HemisphereLight(0xe8e5db,0x343b36,2.05));
    const key=new THREE.DirectionalLight(0xffe8c7,2.7);key.position.set(-4,12,8);key.castShadow=true;key.shadow.mapSize.set(2048,2048);scene.add(key);
    const fill=new THREE.DirectionalLight(0xc9d8ea,1.15);fill.position.set(5,5,-12);scene.add(fill);
    cabinLight=new THREE.PointLight(0xffd9a8,16,28,2);cabinLight.position.set(0,2.4,0);scene.add(cabinLight);
    resizeRenderer();window.addEventListener('resize',resizeRenderer);
    $('toggleRotate').addEventListener('click',()=>{controls.autoRotate=!controls.autoRotate;$('toggleRotate').classList.toggle('active',controls.autoRotate);});
    $('resetView').addEventListener('click',resetCamera);$('toggleView').addEventListener('click',toggleCameraView);
    animate();loading.classList.add('hidden');setupFurniturePointer();setupViewModes();setupMaterialControls();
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
  const roof=makeArch(width,wallY,height,length,ceiling);roof.name='cabin-ceiling';roof.receiveShadow=true;group.add(roof);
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
  const preservedFurniture=furnitureGroup?furnitureSnapshot():[];
  if(cabinGroup){scene.remove(cabinGroup);disposeGroup(cabinGroup);}if(furnitureGroup){scene.remove(furnitureGroup);disposeGroup(furnitureGroup);}if(exteriorGroup){scene.remove(exteriorGroup);disposeGroup(exteriorGroup);}furnitureGroup=new THREE.Group();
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
  scene.add(cabinGroup);scene.add(furnitureGroup);if(typeof restoreFurniture==='function')restoreFurniture(preservedFurniture);$('renderSize').textContent='CABIN WIDTH '+width.toFixed(2)+' M*';$('viewAircraft').textContent=aircraft.model;$('viewCabinType').textContent=modeLabel(mode);updateSeatCount();if(resetCameraAfter)resetCamera();if(typeof applyViewMode==='function')applyViewMode();
}
function modeLabel(mode){return({airline:'PASSENGER CABIN',hybrid:'HYBRID / LOUNGE + SEATS',lounge:'EXECUTIVE LOUNGE',residence:'PRIVATE RESIDENCE'})[mode]||'CABIN CONCEPT';}
function cabinDimensions(){return{width:aircraft.cabinWidth,length:Math.max(5.4,Math.min(25.5,aircraft.length*0.39)),height:Math.max(1.55,Math.min(2.65,aircraft.cabinWidth*0.43))};}
function createExterior(){
  if(exteriorGroup){scene.remove(exteriorGroup);disposeGroup(exteriorGroup);}
  const d=cabinDimensions(),L=aircraft.length,W=aircraft.wingspan;
  exteriorGroup=new THREE.Group();
  const fuselage=new THREE.Mesh(new THREE.CapsuleGeometry(Math.max(.65,d.width*.22),Math.max(3,L*.72),8,20),mat(0xbfc5c2,.3,.6));
  fuselage.rotation.x=Math.PI/2;fuselage.scale.set(1,1,1.04);exteriorGroup.add(fuselage);
  const wingShape=new THREE.Shape();wingShape.moveTo(-W*.5,-L*.04);wingShape.lineTo(W*.5,-L*.04);wingShape.lineTo(W*.29,L*.09);wingShape.lineTo(-W*.29,L*.09);wingShape.closePath();
  const wing=new THREE.Mesh(new THREE.ExtrudeGeometry(wingShape,{depth:.16,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.04,bevelThickness:.04}),mat(0x929c99,.38,.55));wing.rotation.x=Math.PI/2;wing.position.z=L*.02;exteriorGroup.add(wing);
  const tail=new THREE.Mesh(new THREE.BoxGeometry(W*.22,.13,L*.13),mat(0x8c9693,.35,.5));tail.position.set(0,1.0,-L*.42);exteriorGroup.add(tail);
  const fin=new THREE.Mesh(new THREE.BoxGeometry(.15,2.2,L*.12),mat(0x87918e,.35,.5));fin.position.set(0,1.1,-L*.43);exteriorGroup.add(fin);
  const engineMat=mat(0x65716f,.28,.68);for(const side of [-1,1]){const engine=new THREE.Mesh(new THREE.CylinderGeometry(.5,.62,Math.max(2,L*.07),20),engineMat);engine.rotation.x=Math.PI/2;engine.position.set(side*W*.19,.0,L*.08);exteriorGroup.add(engine);}
  scene.add(exteriorGroup);
}
function resetCamera(){
  if(!camera||!controls||!aircraft)return;
  const {width,length,height}=cabinDimensions();
  cabinGroup.visible=true;if(exteriorGroup)exteriorGroup.visible=false;
  camera.position.set(0.12,height*0.82,length*0.47);controls.target.set(0,height*0.48,-length*0.03);controls.minDistance=Math.max(1.3,width*0.48);controls.maxDistance=Math.max(18,length*1.85);controls.maxPolarAngle=Math.PI*0.88;controls.update();$('cameraModeLabel').textContent='INTERIOR VIEW';
}
function toggleCameraView(){cameraView=cameraView==='plan'?'interior':'plan';applyViewMode();}
function setupViewModes(){
 document.querySelectorAll('.view-btn').forEach(b=>b.addEventListener('click',()=>{cameraView=b.dataset.view;if(cameraView!=='exterior'){layoutMode=true;layoutFixedView='top';}applyViewMode();}));
 document.querySelectorAll('.style-btn').forEach(b=>b.addEventListener('click',()=>{renderStyle=b.dataset.style;applyViewMode();}));
 document.querySelectorAll('.layout-view-btn').forEach(b=>b.addEventListener('click',()=>{layoutFixedView=b.dataset.layoutView;applyLayoutCamera();}));
 $('confirmLayout').addEventListener('click',()=>{layoutMode=false;controls.enableRotate=true;controls.enabled=true;$('layoutModePanel').classList.remove('is-editing');$('cameraModeLabel').textContent='FREE ORBIT · '+cameraView.toUpperCase();document.querySelectorAll('.layout-view-btn').forEach(b=>b.classList.remove('active'));});
}
function applyLayoutCamera(){
 if(!camera||!controls||!aircraft||cameraView==='exterior')return;
 const {width,length,height}=cabinDimensions(),target=new THREE.Vector3(0,height*.48,0);
 const distance=Math.max(length,width)*1.35+5;
 const positions={
  top:new THREE.Vector3(0,distance,0.001),
  bottom:new THREE.Vector3(0,-distance,0.001),
  left:new THREE.Vector3(-distance,0,0),
  right:new THREE.Vector3(distance,0,0)
 };
 camera.position.copy(target).add(positions[layoutFixedView]||positions.top);
 camera.up.set(0,1,0);
 if(layoutFixedView==='bottom')camera.up.set(0,0,-1);
 if(layoutFixedView==='left'||layoutFixedView==='right')camera.up.set(0,1,0);
 controls.target.copy(target);controls.enableRotate=false;controls.enablePan=true;controls.enableZoom=true;controls.update();
 document.querySelectorAll('.layout-view-btn').forEach(b=>b.classList.toggle('active',b.dataset.layoutView===layoutFixedView));
 $('cameraModeLabel').textContent='FIXED '+layoutFixedView.toUpperCase()+' · DESIGN MODE';
}
function applyViewMode(){
 if(!camera||!controls||!aircraft)return;
 const {width,length,height}=cabinDimensions();
 document.querySelectorAll('.view-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===cameraView));
 document.querySelectorAll('.style-btn').forEach(b=>b.classList.toggle('active',b.dataset.style===renderStyle));
 if(cameraView==='exterior'){
   createExterior();cabinGroup.visible=false;furnitureGroup.visible=false;exteriorGroup.visible=true;layoutMode=false;controls.enableRotate=true;$('layoutModePanel').classList.remove('is-editing');
   camera.position.set(aircraft.wingspan*.9,aircraft.length*.58,aircraft.length*.75);controls.target.set(0,0,0);controls.maxPolarAngle=Math.PI*.48;
   $('cameraModeLabel').textContent='EXTERIOR VIEW';
 }else{
   if(exteriorGroup)exteriorGroup.visible=false;cabinGroup.visible=true;furnitureGroup.visible=true;
   const ceiling=cabinGroup.getObjectByName('cabin-ceiling');if(ceiling)ceiling.visible=cameraView!=='plan';
   if(cameraView==='plan'){camera.position.set(0,length*1.25,.01);controls.target.set(0,0,0);controls.maxPolarAngle=Math.PI*.49;$('cameraModeLabel').textContent='PLAN VIEW';}
   else{camera.position.set(.12,height*.82,length*.47);controls.target.set(0,height*.48,-length*.03);controls.maxPolarAngle=Math.PI*.88;$('cameraModeLabel').textContent='INTERIOR VIEW';}
 }
 controls.update();
 if(layoutMode&&cameraView!=='exterior'){ $('layoutModePanel').classList.add('is-editing');applyLayoutCamera();}else{$('layoutModePanel').classList.remove('is-editing');controls.enableRotate=true;}
 viewport.classList.toggle('blueprint-mode',renderStyle==='blueprint');
 scene.background=new THREE.Color(renderStyle==='blueprint'?0x082a43:0x1b211e);
 scene.fog.color.set(renderStyle==='blueprint'?0x082a43:0x1b211e);
 if(scene.overrideMaterial)scene.overrideMaterial.dispose();
 scene.overrideMaterial=renderStyle==='blueprint'?new THREE.MeshBasicMaterial({color:0x8bdcff,wireframe:true}):null;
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

function addFurnitureObject(type,position={x:0,y:0,z:0},rotation=0){
 if(cameraView!=='interior'){cameraView='interior';applyViewMode();}if(!layoutMode){layoutMode=true;layoutFixedView='top';applyViewMode();}
 const d=cabinDimensions(),p=PALETTES[finishSelect.value]||PALETTES.ivory,g=new THREE.Group();g.userData={furniture:true,type};
 const leather=mat(parseInt($('leatherColor').value.slice(1),16),.78),wood=mat(0x8b7254,.34,.22),metal=mat(0x77766f,.3,.72),w=Math.min(d.width*.42,1.55);
 if(type==='sofa'||type==='armchair'){
  const width=type==='sofa'?w:w*.62,depth=type==='sofa'?1.65:1.05;
  addBox(g,width,.22,depth,0,.42,0,leather);addBox(g,width,.72,.16,0,.83,depth*.42,leather);
  addBox(g,.13,.5,depth,-width*.44,.68,0,wood);addBox(g,.13,.5,depth,width*.44,.68,0,wood);
 }else if(type==='dining'){
  addBox(g,w,.09,1.05,0,.76,0,wood);addBox(g,.12,.7,.12,0,.36,0,metal);
 }else if(type==='bed'){
  const bw=Math.min(d.width*.55,2.0);addBox(g,bw,.25,2.15,0,.25,0,wood);addBox(g,bw*.94,.16,2.02,0,.46,0,leather);addBox(g,bw*.34,.13,.42,-bw*.25,.58,-.72,mat(0xe8e1d4));
 }else if(type==='console'||type==='cabinet'){
  const cw=type==='console'?1.0:.82,ch=type==='console'?.58:1.0;addBox(g,cw,ch,.52,0,ch/2,0,wood);addBox(g,cw*.82,.025,.04,0,ch*.72,.27,metal);
 }else if(type==='divider'){
  const panel=addBox(g,Math.min(d.width*.72,2.8),1.5,.07,0,.78,0,new THREE.MeshStandardMaterial({color:0xc1aa85,roughness:.35,transparent:true,opacity:.58}));panel.material.side=THREE.DoubleSide;
 }
 g.position.set(position.x??0,position.y??0,position.z??0);g.rotation.y=rotation;g.traverse(o=>{o.castShadow=true;o.receiveShadow=true;});g.userData.furniture=true;g.userData.type=type;furnitureGroup.add(g);if(!placeFurnitureSafely(g,g.position,rotation)){furnitureGroup.remove(g);disposeGroup(g);$('selectionStatus').textContent='배치 공간이 부족하거나 다른 가구와 겹칩니다.';return null;}selectFurniture(g);return g;
}
function furnitureBounds(g){
 const box=new THREE.Box3().setFromObject(g);
 return box;
}
function canPlaceFurniture(g,position,rotation=g.rotation.y){
 const oldPosition=g.position.clone(),oldRotation=g.rotation.y;
 g.position.set(position.x,position.y,position.z);g.rotation.y=rotation;
 const box=furnitureBounds(g),d=cabinDimensions(),margin=.06;
 const within=box.min.x>=-d.width/2+margin&&box.max.x<=d.width/2-margin&&box.min.z>=-d.length/2+margin&&box.max.z<=d.length/2-margin;
 let collision=null;
 if(within){
  for(const other of furnitureGroup.children){if(other===g)continue;const b=furnitureBounds(other);if(box.intersectsBox(b)){collision=other;break;}}
 }
 g.position.copy(oldPosition);g.rotation.y=oldRotation;
 return{valid:within&&!collision,within,collision};
}
function snapPosition(v,step=.1){return Math.round(v/step)*step;}
function placeFurnitureSafely(g,desired,rotation=g.rotation.y){
 const d=cabinDimensions(),step=.1;
 const base={x:THREE.MathUtils.clamp(snapPosition(desired.x),-d.width*.46,d.width*.46),y:0,z:THREE.MathUtils.clamp(snapPosition(desired.z),-d.length*.46,d.length*.46)};
 const offsets=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],[2,0],[-2,0],[0,2],[0,-2],[2,1],[-2,1],[2,-1],[-2,-1],[1,2],[-1,2],[1,-2],[-1,-2]];
 for(const [ox,oz] of offsets){
  const candidate={x:THREE.MathUtils.clamp(base.x+ox*step,-d.width*.46,d.width*.46),y:base.y,z:THREE.MathUtils.clamp(base.z+oz*step,-d.length*.46,d.length*.46)};
  if(canPlaceFurniture(g,candidate,rotation).valid){g.position.set(candidate.x,candidate.y,candidate.z);g.rotation.y=rotation;return true;}
 }
 return false;
}
function selectFurniture(g){
 if(selectedFurniture){selectedFurniture.traverse(o=>{if(o.material&&o.material.emissive)o.material.emissive.setHex(0x000000);});}
 selectedFurniture=g||null;
 if(selectedFurniture){selectedFurniture.traverse(o=>{if(o.material&&o.material.emissive)o.material.emissive.setHex(0x272016);});$('selectionStatus').textContent=(g.userData.type||'FURNITURE').toUpperCase()+' SELECTED · DRAG TO MOVE';}
 else $('selectionStatus').textContent='가구를 추가한 뒤 3D 화면에서 선택하고 끌어 이동하세요.';
}
function setupFurniturePointer(){
 const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',e=>{
  if(cameraView!=='interior'||renderStyle!=='render')return;
  const rect=canvas.getBoundingClientRect();pointerNdc.set(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointerNdc,camera);
  const hits=raycaster.intersectObjects(furnitureGroup.children,true),hit=hits[0];
  if(hit){let node=hit.object;while(node.parent&&node.parent!==furnitureGroup)node=node.parent;if(node.parent===furnitureGroup){selectFurniture(node);draggingFurniture=true;controls.enabled=false;canvas.setPointerCapture(e.pointerId);}}
 });
 canvas.addEventListener('pointermove',e=>{
  if(!draggingFurniture||!selectedFurniture)return;
  const rect=canvas.getBoundingClientRect();pointerNdc.set(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointerNdc,camera);const p=new THREE.Vector3();
  if(raycaster.ray.intersectPlane(dragPlane,p)){const desired={x:p.x,y:0,z:p.z};const ok=placeFurnitureSafely(selectedFurniture,desired);$('selectionStatus').textContent=ok?'자동 정렬됨 · 충돌 없음':'이동 불가 · 벽 또는 다른 가구와 충돌';}
 });
 const stop=()=>{draggingFurniture=false;controls.enabled=true;controls.enableRotate=!layoutMode;};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
 canvas.addEventListener('dblclick',e=>{if(cameraView!=='interior')return;const rect=canvas.getBoundingClientRect();pointerNdc.set(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointerNdc,camera);const hit=raycaster.intersectObjects(furnitureGroup.children,true)[0];if(hit){let n=hit.object;while(n.parent&&n.parent!==furnitureGroup)n=n.parent;if(n.parent===furnitureGroup)selectFurniture(n);}});
}
function setupMaterialControls(){
 const apply=()=>{const p=PALETTES[finishSelect.value];p.seat=parseInt($('leatherColor').value.slice(1),16);p.seatDark=p.seat;p.carpet=parseInt($('floorColor').value.slice(1),16);p.floor=p.carpet;p.wall=parseInt($('wallColor').value.slice(1),16);p.light=parseInt($('lightColor').value.slice(1),16);cabinLight.color.setHex(p.light);const v=Number($('lightIntensity').value);cabinLight.intensity=16*v/1.1;$('lightOutput').value=v.toFixed(1);buildCabin(false);};
 ['leatherColor','floorColor','wallColor','lightColor','lightIntensity'].forEach(id=>$(id).addEventListener('input',apply));
}
function furnitureSnapshot(){return furnitureGroup.children.map(g=>({type:g.userData.type,position:{x:g.position.x,y:g.position.y,z:g.position.z},rotation:g.rotation.y}));}
function restoreFurniture(items=[]){if(!furnitureGroup)return;furnitureGroup.children.slice().forEach(o=>{furnitureGroup.remove(o);disposeGroup(o);});selectedFurniture=null;items.forEach(x=>addFurnitureObject(x.type,x.position,x.rotation));selectFurniture(null);}
$('addFurniture').addEventListener('click',()=>addFurnitureObject($('furnitureType').value));
$('rotateFurniture').addEventListener('click',()=>{if(!selectedFurniture)return;const next=selectedFurniture.rotation.y+Math.PI/12;if(canPlaceFurniture(selectedFurniture,selectedFurniture.position,next).valid){selectedFurniture.rotation.y=next;$('selectionStatus').textContent='15° 회전 완료 · 충돌 없음';}else $('selectionStatus').textContent='회전 불가 · 주변 가구와 충돌합니다.';});
$('duplicateFurniture').addEventListener('click',()=>{if(!selectedFurniture)return;const s=selectedFurniture;const copy=addFurnitureObject(s.userData.type,{x:s.position.x+.35,y:s.position.y,z:s.position.z+.35},s.rotation.y);if(copy)$('selectionStatus').textContent='복제 완료 · 가장 가까운 빈 공간에 자동 배치';});
$('deleteFurniture').addEventListener('click',()=>{if(!selectedFurniture)return;furnitureGroup.remove(selectedFurniture);disposeGroup(selectedFurniture);selectFurniture(null);});

function getConfiguration(){
  return{schemaVersion:1,aircraft:aircraft.model,manufacturer:aircraft.manufacturer,segment:aircraft.segment,cabinConcept:zoneMode.value,seatArrangement:seatLayout.value,seatRows:Number(seatRows.value),seatingStyle:seatProduct.value,finish:finishSelect.value,modules:{galley:$('moduleGalley').checked,dining:$('moduleDining').checked,partition:$('modulePartition').checked},furniture:furnitureSnapshot(),materials:{leather:$('leatherColor').value,floor:$('floorColor').value,wall:$('wallColor').value,light:$('lightColor').value,intensity:Number($('lightIntensity').value)},cameraView,renderStyle,conceptSeatCount:zoneMode.value==='lounge'||zoneMode.value==='residence'?null:Number($('seatCount').textContent),savedAt:new Date().toISOString(),note:'3D model is a proportional concept visualization. Not an engineering, certification, or aircraft modification plan.'};
}
function setStatus(message){$('actionStatus').textContent=message;}
$('saveConfig').addEventListener('click',()=>{try{localStorage.setItem('aurelleCabinConfig',JSON.stringify(getConfiguration()));setStatus('현재 구성을 이 브라우저에 저장했습니다.');}catch(e){setStatus('브라우저 저장을 완료하지 못했습니다.');}});
$('loadConfig').addEventListener('click',()=>{
  try{
    const raw=localStorage.getItem('aurelleCabinConfig');if(!raw){setStatus('저장된 구성이 없습니다.');return;}
    const c=JSON.parse(raw),item=AIRCRAFT.find(a=>a.model===c.aircraft);if(!item){setStatus('저장된 기종을 찾을 수 없습니다.');return;}
    segment=item.segment;updateSegmentButtons();fillAircraftOptions();aircraftSelect.value=item.model;setLayoutOptions(item);
    if(c.seatArrangement)seatLayout.value=c.seatArrangement;if(c.cabinConcept)zoneMode.value=c.cabinConcept;if(c.seatRows)seatRows.value=String(Math.min(Number(seatRows.max),Math.max(Number(seatRows.min),c.seatRows)));if(c.seatingStyle)seatProduct.value=c.seatingStyle;if(c.finish)finishSelect.value=c.finish;
    if(c.modules){$('moduleGalley').checked=c.modules.galley!==false;$('moduleDining').checked=!!c.modules.dining;$('modulePartition').checked=!!c.modules.partition;}if(c.materials){$('leatherColor').value=c.materials.leather||'#cbbda9';$('floorColor').value=c.materials.floor||'#81766a';$('wallColor').value=c.materials.wall||'#d4cec2';$('lightColor').value=c.materials.light||'#ffe8c5';$('lightIntensity').value=c.materials.intensity||1.1;}if(c.furniture)restoreFurniture(c.furniture);cameraView=c.cameraView||'interior';renderStyle=c.renderStyle||'render';['leatherColor','floorColor','wallColor','lightColor','lightIntensity'].forEach(id=>$(id).dispatchEvent(new Event('input')));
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