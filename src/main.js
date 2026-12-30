import * as THREE from 'three';
import { AssetManager } from './AssetManager.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
const canvas=document.querySelector('#world');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x03080f);
scene.fog=new THREE.FogExp2(0x08121b,.012);
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,420);
const mobileDevice=matchMedia('(max-width: 900px)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
camera.far=mobileDevice?150:260;camera.updateProjectionMatrix();
const renderer=new THREE.WebGLRenderer({canvas,antialias:!mobileDevice,powerPreference:mobileDevice?'low-power':'high-performance',stencil:false,depth:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,mobileDevice?.85:1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=!mobileDevice;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
// A compact procedural night-city environment gives PBR glass something real to reflect.
// It is generated locally (no network asset) and shared by all glass materials.
function createNightEnvironment(){
 const c=document.createElement('canvas');c.width=512;c.height=256;
 const ctx=c.getContext('2d');
 const sky=ctx.createLinearGradient(0,0,0,256);
 sky.addColorStop(0,'#07111e');sky.addColorStop(.48,'#263746');sky.addColorStop(.58,'#56606a');sky.addColorStop(1,'#111820');
 ctx.fillStyle=sky;ctx.fillRect(0,0,512,256);
 ctx.fillStyle='#0b1219';
 for(let x=0;x<512;){
  const w=12+((x*17)%31),h=28+((x*29)%76);
  ctx.fillRect(x,154-h,w,h);x+=w+4;
 }
 for(let x=6;x<512;x+=19){
  for(let y=105;y<153;y+=13){
   if(((x*3+y*7)%5)!==0){ctx.fillStyle=(x+y)%3?'#c9b68d':'#7c9aa7';ctx.fillRect(x,y,3,5);}
  }
 }
 const glow=ctx.createRadialGradient(256,158,2,256,158,100);
 glow.addColorStop(0,'rgba(255,202,132,.48)');glow.addColorStop(1,'rgba(255,202,132,0)');
 ctx.fillStyle=glow;ctx.fillRect(150,52,212,212);
 const texture=new THREE.CanvasTexture(c);
 texture.mapping=THREE.EquirectangularReflectionMapping;
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.generateMipmaps=true;
 texture.needsUpdate=true;
 return texture;
}
const nightEnvironmentMap=createNightEnvironment();
const assetManager=new AssetManager(renderer,{basePath:'./assets',onFallback:info=>console.info('[FOURTH_CLAUSE_ASSET_FALLBACK]',JSON.stringify(info))});
assetManager.loadEnvironment('night_city.hdr',nightEnvironmentMap).then(environment=>{if(environment){scene.environment=environment;scene.environmentIntensity=1.0;}});
const composer=mobileDevice?null:new EffectComposer(renderer);
if(composer){composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.48,.35,.86));}
renderer.domElement.addEventListener('webglcontextlost',event=>{
 event.preventDefault();
 renderer.setAnimationLoop(null);
 let notice=document.querySelector('#webglRecoveryNotice');
 if(!notice){
  notice=document.createElement('div');notice.id='webglRecoveryNotice';
  Object.assign(notice.style,{position:'fixed',inset:'0',zIndex:'30000',display:'grid',placeItems:'center',padding:'24px',background:'#050b12ed',color:'#f4eee2',font:'600 16px/1.5 Arial,sans-serif',textAlign:'center'});
  notice.textContent='GRAPHICS INTERRUPTED — WAITING FOR GPU RECOVERY';
  document.body.appendChild(notice);
 }
});
renderer.domElement.addEventListener('webglcontextrestored',()=>{
 const notice=document.querySelector('#webglRecoveryNotice');if(notice)notice.remove();
 renderer.setAnimationLoop(animate);
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)renderer.setAnimationLoop(null);
 else if(!renderer.domElement.getContext('webgl2')?.isContextLost())renderer.setAnimationLoop(animate);
});
scene.add(new THREE.HemisphereLight(0x52677d,0x101710,.42));
const moon=new THREE.DirectionalLight(0x9aabc0,.48);moon.position.set(-25,40,15);moon.castShadow=true;moon.shadow.bias=-0.002;moon.shadow.normalBias=0.05;scene.add(moon);
const mat=(color,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness});
const headlampMaterial=new THREE.MeshBasicMaterial({color:0xfff0c8});
const tailLampMaterial=new THREE.MeshBasicMaterial({color:0xff3024});
const vehicleLampGeometry=new THREE.BoxGeometry(.34,.15,.055);
const vehicleWheelGeometry=new THREE.CylinderGeometry(.34,.34,.22,24);
const vehicleRimGeometry=new THREE.CylinderGeometry(.205,.205,.235,24);
const vehicleTireMaterial=new THREE.MeshStandardMaterial({color:0x101316,roughness:.96});
const vehicleRimMaterial=new THREE.MeshStandardMaterial({color:0x87949a,metalness:.88,roughness:.22});
const vehicleGlassMaterial=new THREE.MeshPhysicalMaterial({color:0x263d4b,metalness:.9,roughness:.1,clearcoat:1,clearcoatRoughness:.08,envMap:nightEnvironmentMap,envMapIntensity:1.15});
const vehicleObstacles=[];
function extrudedVehicleProfile(points,width,bevel=.12){
 const shape=new THREE.Shape();
 shape.moveTo(points[0][0],points[0][1]);
 for(const p of points.slice(1))shape.lineTo(p[0],p[1]);
 shape.closePath();
 const geometry=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:12});
 geometry.rotateY(Math.PI/2);
 geometry.translate(-width/2,0,0);
 geometry.computeVertexNormals();
 return geometry;
}
const vehicleBodyGeometry=extrudedVehicleProfile([[-2.18,.34],[-2.02,.72],[-1.58,.91],[1.45,.91],[1.92,.73],[2.18,.38]],1.92,.11);
const vehicleCabinGeometry=extrudedVehicleProfile([[-1.18,.88],[-.78,1.55],[-.45,1.68],[.72,1.62],[1.18,.91]],1.52,.075);
function addVehicleWheels(group){
 for(const x of [-.99,.99])for(const z of [-1.38,1.38]){
  const tire=new THREE.Mesh(vehicleWheelGeometry,vehicleTireMaterial);tire.rotation.z=Math.PI/2;tire.position.set(x,.39,z);tire.castShadow=true;group.add(tire);
  const rim=new THREE.Mesh(vehicleRimGeometry,vehicleRimMaterial);rim.rotation.z=Math.PI/2;rim.position.set(x*1.025,.39,z);group.add(rim);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.25,16),dark);hub.rotation.z=Math.PI/2;hub.position.set(x*1.04,.39,z);group.add(hub);
  for(let spoke=0;spoke<8;spoke++){
   const bar=new THREE.Mesh(new THREE.BoxGeometry(.035,.27,.045),vehicleRimMaterial);
   bar.position.set(x*1.045,.39+Math.cos(spoke*Math.PI/4)*.12,z+Math.sin(spoke*Math.PI/4)*.12);
   bar.rotation.x=spoke*Math.PI/4;group.add(bar);
  }
  const arch=new THREE.Mesh(new THREE.TorusGeometry(.39,.055,8,24,Math.PI),vehicleRimMaterial);
  arch.rotation.set(0,Math.PI/2,Math.PI);arch.position.set(x*.96,.4,z);group.add(arch);
 }
}
function addVehicleCollision(group){
 const obstacle={group,halfX:1.35,halfZ:2.45};
 vehicleObstacles.push(obstacle);
 return obstacle;
}
function addVehicleLamps(group,withBeams=false){
 for(const x of [-.66,.66]){
  const front=new THREE.Mesh(vehicleLampGeometry,headlampMaterial);front.position.set(x,.91,-2.215);group.add(front);
  const rear=new THREE.Mesh(vehicleLampGeometry,tailLampMaterial);rear.position.set(x,.91,2.215);group.add(rear);
  if(withBeams){const beam=new THREE.SpotLight(0xffedc4,34,28,Math.PI/7,.55,1.35);beam.position.set(x,.88,-2.18);beam.target.position.set(x,.25,-15);group.add(beam,beam.target);const glow=new THREE.PointLight(0xffd99b,1.8,7,2);glow.position.set(x,.88,-2.2);group.add(glow)}
 }
}
const envMaterials={
 curb:mat(0x9b9a91,.94),metal:mat(0x303b3e,.55),wood:mat(0x594333,.86),
 grass:mat(0x39583d,.98),leaf:mat(0x536b48,.96),stone:mat(0xb7ad9a,.88),
 water:mat(0x3c6878,.28)
};
function createWetAsphaltMaps(){
 const size=128,normalData=new Uint8Array(size*size*4),roughData=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,grain=(Math.sin(x*.31+y*.17)+Math.sin(y*.73-x*.11))*.5;
  const streak=Math.max(0,Math.sin((x+y*.19)*.22))*22;
  normalData[i]=128+grain*15;normalData[i+1]=128+grain*12;normalData[i+2]=255;normalData[i+3]=255;
  const rough=THREE.MathUtils.clamp(178+grain*26-streak,105,225);
  roughData[i]=rough;roughData[i+1]=rough;roughData[i+2]=rough;roughData[i+3]=255;
 }
 const normal=new THREE.DataTexture(normalData,size,size,THREE.RGBAFormat);normal.wrapS=normal.wrapT=THREE.RepeatWrapping;normal.repeat.set(8,48);normal.needsUpdate=true;
 const roughness=new THREE.DataTexture(roughData,size,size,THREE.RGBAFormat);roughness.wrapS=roughness.wrapT=THREE.RepeatWrapping;roughness.repeat.set(8,48);roughness.needsUpdate=true;
 return {normal,roughness};
}
const wetRoadMaps=createWetAsphaltMaps();
const asphalt=new THREE.MeshStandardMaterial({color:0x141619,roughness:.34,metalness:.18,normalMap:wetRoadMaps.normal,normalScale:new THREE.Vector2(.18,.18),roughnessMap:wetRoadMaps.roughness}),concrete=mat(0x51595b),stone=mat(0x77756d),dark=mat(0x10171c),glass=new THREE.MeshPhysicalMaterial({color:0x263b48,metalness:.72,roughness:.16,clearcoat:.8,clearcoatRoughness:.12,envMap:nightEnvironmentMap,envMapIntensity:.68});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(520,520),mat(0x18251f));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const road=new THREE.Mesh(new THREE.PlaneGeometry(18,150),asphalt);road.rotation.x=-Math.PI/2;road.position.y=.025;road.receiveShadow=true;scene.add(road);
for(let z=-65;z<70;z+=9){const nearCrosswalk=[-65,-43,-21,-4,1,23,45,67].some(crossZ=>Math.abs(z-crossZ)<6);if(nearCrosswalk)continue;const line=new THREE.Mesh(new THREE.BoxGeometry(.13,.025,4.2),mat(0x777f83));line.position.set(0,.032,z);scene.add(line)}
function box(w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}

// WASHINGTON, D.C. — architectural building pass.
// Buildings now use distinct silhouettes and architectural details rather than
// repeating plain rectangular blocks. Dimensions remain stylized game scale.
function addMesh(geometry,material,x,y,z,parent=scene){
 const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function triangularPediment(width,height,depth,material,x,y,z,parent=scene){
 const shape=new THREE.Shape();shape.moveTo(-width/2,0);shape.lineTo(width/2,0);shape.lineTo(0,height);shape.closePath();
 const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.06,bevelThickness:.05});
 return addMesh(geo,material,x,y,z,parent);
}
const cityObstacles=[];
function facadeBuilding(x,z,w,d,h,style=0){
 cityObstacles.push({minX:x-w/2-1,maxX:x+w/2+1,minZ:z-d/2-1,maxZ:z+d/2+1});
 const palette=[0xaaa397,0x858b8c,0x9c9384,0x747c80,0xb1aa9c];
 const shell=mat(palette[style%palette.length],.88),trim=mat(0xc5bba9,.78),base=mat(0x625f58,.92);
 const winMat=new THREE.MeshPhysicalMaterial({color:0x263b49,metalness:.72,roughness:.18,clearcoat:.9,clearcoatRoughness:.1,envMap:nightEnvironmentMap,envMapIntensity:.72,emissive:0x101c25,emissiveIntensity:.14});
 const floors=Math.max(3,Math.floor((h-2)/2.15)),cols=Math.max(3,Math.floor(w/1.65));
 // Broad stone plinth and steps.
 addMesh(new THREE.BoxGeometry(w+.8,.75,d+.8),base,x,.38,z);
 addMesh(new THREE.BoxGeometry(w+.35,.22,d+.35),trim,x,.86,z);
 if(style===0){
  // Federal / neoclassical civic building: raised central portico and pediment.
  addMesh(new THREE.BoxGeometry(w,h-1.2,d),shell,x,(h+1.2)/2,z);
  addMesh(new THREE.BoxGeometry(w+.5,.38,d+.45),trim,x,h-.35,z);
  addMesh(new THREE.BoxGeometry(w*.52,.35,.9),trim,x,3.25,z+d/2+.25);
  triangularPediment(w*.58,2.15,.42,trim,x-w*.29,h-.15,z+d/2+.08);
  for(let i=0;i<6;i++){
   const cx=x-w*.24+i*(w*.48/5);
   addMesh(new THREE.CylinderGeometry(.16,.2,3.05,12),trim,cx,1.75,z+d/2+.45);
   addMesh(new THREE.CylinderGeometry(.25,.25,.16,12),trim,cx,3.32,z+d/2+.45);
  }
  addMesh(new THREE.BoxGeometry(w*.64,.28,.7),trim,x,3.45,z+d/2+.38);
 }else if(style===1){
  // Art-deco tower with setbacks and vertical stone fins.
  addMesh(new THREE.BoxGeometry(w,h*.72,d),shell,x,h*.36+.9,z);
  addMesh(new THREE.BoxGeometry(w*.82,h*.16,d*.86),shell,x,h*.72+h*.08,z);
  addMesh(new THREE.BoxGeometry(w*.58,h*.12,d*.66),shell,x,h*.86+h*.06,z);
  addMesh(new THREE.CylinderGeometry(w*.19,w*.19,.9,12),trim,x,h+1.25,z);
  for(let i=0;i<7;i++){
   const xx=x-w*.43+i*w*.143;
   addMesh(new THREE.BoxGeometry(.12,h*.72+.1,.16),trim,xx,h*.36+.95,z+d/2+.08);
  }
 }else if(style===2){
  // Beaux-Arts / mansard roof with dormers and a strong cornice.
  addMesh(new THREE.BoxGeometry(w,h-2,d),shell,x,h/2+1,z);
  addMesh(new THREE.BoxGeometry(w+.55,.48,d+.55),trim,x,h,z);
  addMesh(new THREE.CylinderGeometry(w*.53,w*.59,2.3,4,1),mat(0x4c5050,.72),x,h+1.25,z);
  for(let i=0;i<5;i++){
   const xx=x-w*.38+i*w*.19;
   addMesh(new THREE.BoxGeometry(.78,1.05,.12),winMat,xx,h+.35,z+d*.24);
   addMesh(new THREE.ConeGeometry(.55,.55,4),trim,xx,h+1.12,z+d*.24);
  }
 }else if(style===3){
  // Rounded institutional tower: cylindrical mass with a circular crown.
  addMesh(new THREE.CylinderGeometry(w*.48,w*.52,h,24),shell,x,h/2+.9,z);
  addMesh(new THREE.CylinderGeometry(w*.53,w*.53,.48,24),trim,x,h+.9,z);
  addMesh(new THREE.CylinderGeometry(w*.4,w*.47,1.35,24),shell,x,h+1.75,z);
  for(let row=0;row<floors;row++)for(let col=0;col<18;col++){
   const ang=col*Math.PI/9,rad=w*.485;
   const win=addMesh(new THREE.BoxGeometry(.52,.78,.08),winMat,x+Math.sin(ang)*rad,1.65+row*2.05,z+Math.cos(ang)*rad);
   win.rotation.y=ang;
  }
 }else{
  // Modern government office with curved corner drums and staggered wings.
  addMesh(new THREE.BoxGeometry(w,h,d),shell,x,h/2+.9,z);
  for(const sx of [-1,1]){
   addMesh(new THREE.CylinderGeometry(.75,.75,h,16),trim,x+sx*(w/2-.72),h/2+.9,z+d/2-.45);
  }
  addMesh(new THREE.BoxGeometry(w+.7,.32,d+.7),trim,x,h+.92,z);
 }
 // Window grids on front elevation for non-cylindrical buildings.
 if(style!==3){
  const maxFloors=style===1?Math.floor(floors*.72):floors;
  for(let row=0;row<maxFloors;row++)for(let col=0;col<cols;col++){
   const xx=x-w/2+(col+.5)*w/cols, yy=1.55+row*2.05;
   if(yy>h+.1)continue;
   // Dark recessed reveal, inset reflective pane, and projecting stone jambs.
   addMesh(new THREE.BoxGeometry(.96,1.22,.12),dark,xx,yy,z+d/2-.035);
   addMesh(new THREE.BoxGeometry(.68,.91,.045),winMat,xx,yy,z+d/2+.035);
   addMesh(new THREE.BoxGeometry(.1,1.25,.2),trim,xx-.48,yy,z+d/2+.055);
   addMesh(new THREE.BoxGeometry(.1,1.25,.2),trim,xx+.48,yy,z+d/2+.055);
   addMesh(new THREE.BoxGeometry(1.02,.1,.2),trim,xx,yy-.62,z+d/2+.055);
   addMesh(new THREE.BoxGeometry(1.02,.1,.2),trim,xx,yy+.62,z+d/2+.055);
  }
  // Side windows use the same inset reveal and projecting jamb treatment.
  const sideCols=Math.max(2,Math.floor(d/2.4));
  for(let row=0;row<maxFloors;row++)for(let col=0;col<sideCols;col++){
   const zz=z-d/2+(col+.5)*d/sideCols, yy=1.58+row*2.05;
   addMesh(new THREE.BoxGeometry(.12,1.12,.9),dark,x+w/2+.015,yy,zz);
   addMesh(new THREE.BoxGeometry(.045,.82,.62),winMat,x+w/2+.09,yy,zz);
   addMesh(new THREE.BoxGeometry(.18,1.16,.1),trim,x+w/2+.1,yy,zz-.43);
   addMesh(new THREE.BoxGeometry(.18,1.16,.1),trim,x+w/2+.1,yy,zz+.43);
  }
  for(let i=0;i<=cols;i++){
   const xx=x-w/2+i*w/cols;
   addMesh(new THREE.BoxGeometry(.09,h*.82,.12),trim,xx,h*.42+.95,z+d/2+.12);
  }
 }
 // Recessed entrance, broad stairs and doorway canopy.
 addMesh(new THREE.BoxGeometry(w*.2,2.35,.16),dark,x,2.05,z+d/2+.16);
 addMesh(new THREE.BoxGeometry(w*.3,.24,.9),trim,x,3.35,z+d/2+.48);
 for(let step=0;step<3;step++)addMesh(new THREE.BoxGeometry(w*.38,.18,.55),base,x,step*.18+.1,z+d/2+.75+step*.28);
}
const streetLampPositions=[];
const streetLampPoleGeometry=new THREE.CylinderGeometry(.07,.1,4.4,8);
const streetLampArmGeometry=new THREE.BoxGeometry(.9,.08,.08);
const streetLampBulbGeometry=new THREE.SphereGeometry(.18,10,8);
const streetLampMetal=mat(0x202a30,.5);
const streetLampGlow=new THREE.MeshStandardMaterial({color:0xd7bf88,emissive:0xb68a4d,emissiveIntensity:1.4});
function streetLamp(x,z){streetLampPositions.push({x,z});}
function buildInstancedStreetLamps(){
 const poleBatch=new THREE.InstancedMesh(streetLampPoleGeometry,streetLampMetal,streetLampPositions.length);
 const armBatch=new THREE.InstancedMesh(streetLampArmGeometry,streetLampMetal,streetLampPositions.length);
 const bulbBatch=new THREE.InstancedMesh(streetLampBulbGeometry,streetLampGlow,streetLampPositions.length);
 const transform=new THREE.Object3D();
 streetLampPositions.forEach(({x,z},i)=>{
  transform.position.set(x,2.2,z);transform.rotation.set(0,0,0);transform.scale.set(1,1,1);transform.updateMatrix();poleBatch.setMatrixAt(i,transform.matrix);
  transform.position.set(x+.38,4.25,z);transform.updateMatrix();armBatch.setMatrixAt(i,transform.matrix);
  transform.position.set(x+.75,4.18,z);transform.updateMatrix();bulbBatch.setMatrixAt(i,transform.matrix);
 });
 for(const batch of [poleBatch,armBatch,bulbBatch]){
  batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();batch.computeBoundingSphere();scene.add(batch);
 }
 // Keep real light sources only around the initial playable block; the rest
 // remain emissive fixtures, avoiding a large collection of overlapping lights.
 for(const z of [-43,-21,1,23,45])for(const side of [-1,1]){const light=new THREE.PointLight(0xffc982,1.55,15,1.65);light.position.set(side*12.8+.75,4.12,z+5);scene.add(light);const pool=new THREE.Mesh(new THREE.CircleGeometry(2.65,24),new THREE.MeshBasicMaterial({color:0xd5a96c,transparent:true,opacity:.075,depthWrite:false}));pool.rotation.x=-Math.PI/2;pool.position.set(side*12.8+.75,.095,z+5);scene.add(pool)}
}

function sidewalk(x,z,w,d){
 const slab=new THREE.Mesh(new THREE.BoxGeometry(w,.22,d),concrete);slab.position.set(x,.11,z);slab.receiveShadow=true;scene.add(slab);
}
for(let side of [-1,1]){
 sidewalk(side*12.2,0,5.8,150);
 for(let i=0;i<5;i++){
  const z=-52+i*26;
  facadeBuilding(side*(25+((i%2)*2)),z,15,18,12+(i%3)*4,(i+side+5)%4);
  facadeBuilding(side*43,z+12,13,15,18+(i%2)*5,(i+2)%5);
  facadeBuilding(side*60,z-5,17,22,24+(i%3)*6,(i+1)%5);
 }
}
for(let z=-65;z<=65;z+=22){
 const cross=new THREE.Mesh(new THREE.PlaneGeometry(120,7),asphalt);cross.rotation.x=-Math.PI/2;cross.position.set(0,.035,z);cross.receiveShadow=true;scene.add(cross);
 for(let x=-8;x<=8.001;x+=2){const stripe=new THREE.Mesh(new THREE.BoxGeometry(1.25,.035,5.5),mat(0xb9b9b2));stripe.position.set(x,.075,z);scene.add(stripe)}
 for(const side of [-1,1])streetLamp(side*12.8,z+5);
}
buildInstancedStreetLamps();

// Shared street-prop materials must exist before the first street props are created.
const urbanPropMaterials={metal:mat(0x30383a,.55),stone:mat(0x77766e,.92),wood:mat(0x594735,.88),green:mat(0x294735,.95),bin:mat(0x344b4b,.72)};

// ROCK CREEK PARKWAY — detailed playable street frontage around Cole's spawn.
const spawnConcrete=mat(0x777a76,.96),spawnCurb=mat(0xa4a49b,.9),spawnBrick=mat(0x766b5d,.94);
for(const side of [-1,1]){
 // Continuous sidewalk apron and curb, visible immediately from the starting camera.
 const sidewalk=new THREE.Mesh(new THREE.PlaneGeometry(7.2,112),spawnConcrete);
 sidewalk.rotation.x=-Math.PI/2;sidewalk.position.set(side*13.2,.075,-5);sidewalk.receiveShadow=true;scene.add(sidewalk);
 const curb=new THREE.Mesh(new THREE.BoxGeometry(.32,.24,112),spawnCurb);
 curb.position.set(side*9.35,.13,-5);curb.receiveShadow=true;scene.add(curb);
 // Close street-front buildings with readable windows, entrances and masonry bases.
 facadeBuilding(side*22,-17,10,13,15,side===-1?0:2);
 facadeBuilding(side*23,13,11,14,19,side===-1?1:3);
 facadeBuilding(side*25,-47,13,15,22,side===-1?4:1);
 // Sidewalk paving joints and tactile crossing pads.
 for(let z=-56;z<=48;z+=7){
  const joint=new THREE.Mesh(new THREE.BoxGeometry(7.05,.018,.045),spawnCurb);
  joint.position.set(side*13.2,.09,z);scene.add(joint);
 }
 const tactile=new THREE.Mesh(new THREE.BoxGeometry(2.4,.035,1.2),mat(0xb9aa8c,.95));
 tactile.position.set(side*12.8,.11,-4);scene.add(tactile);
 // Benches, litter bins and planted street trees at pedestrian scale.
 streetBenchDetailed(side*13.2,-28,side===1?Math.PI:0);
 streetBinDetailed(side*15.8,-12);
 planterDetailed(side*14.8,24,2.8,1.5);
 for(const z of [-42,39]){
  tree(side*16.1,z);
  const guard=new THREE.Mesh(new THREE.CylinderGeometry(.72,.72,.12,16,1,true),urbanPropMaterials.metal);
  guard.position.set(side*16.1,.12,z);scene.add(guard);
 }
 // Warm street-facing wall lamps and recessed entry lights.
 for(const z of [-17,13]){
  const glow=new THREE.PointLight(0xffd49a,1.05,11);glow.position.set(side*17.1,3.4,z+6);scene.add(glow);
  const fixture=new THREE.Mesh(new THREE.BoxGeometry(.24,.42,.16),mat(0x343638,.48));
  fixture.position.set(side*17.1,3.45,z+6);scene.add(fixture);
 }
}
// A marked pedestrian crossing anchors the first playable block.
for(let x=-8;x<=8.001;x+=2){
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(1.25,.045,4.4),mat(0xd0d0c5,.82));
 stripe.position.set(x,.105,-4);scene.add(stripe);
}

// PRIMARY PLAY SPACE — close street canyon, scaled for the actual player camera.
// The first block is deliberately framed with full-height façades, not distant skyline props.
for(const side of [-1,1]){
 facadeBuilding(side*18.2,-24,9.2,15,24,side<0?0:2);
 facadeBuilding(side*18.8,-51,10.4,16,29,side<0?1:4);
 facadeBuilding(side*19.4,5,9.8,14,21,side<0?3:1);
 // Ground-floor shopfront glazing, stone lintels and illuminated entry recesses.
 for(const z of [-24,-51,5]){
  const front=side*18.2;
  const storefront=new THREE.Mesh(new THREE.BoxGeometry(.08,2.45,5.8),new THREE.MeshStandardMaterial({color:0x1c3038,metalness:.35,roughness:.24,emissive:0x101c22,emissiveIntensity:.18}));
  storefront.position.set(front-side*4.66,1.65,z+7.65);scene.add(storefront);
  const lintel=new THREE.Mesh(new THREE.BoxGeometry(.22,.22,6.2),mat(0xc4b69e,.78));
  lintel.position.set(front-side*4.7,3.02,z+7.65);scene.add(lintel);
  for(const dz of [-2.8,2.8]){
   const pier=new THREE.Mesh(new THREE.BoxGeometry(.32,3.2,.28),mat(0xaaa292,.88));
   pier.position.set(front-side*4.72,1.65,z+7.65+dz);scene.add(pier);
  }
 }
}
// Pull the camera down into the street and aim along the road rather than at floating skyline labels.


// ARCHITECTURAL STREET-FRONT PASS — ground-level facades, not distant skyline blocks.
function streetFrontBuilding(x,z,side,variant=0){
 const g=new THREE.Group();g.position.set(x,0,z);
 // Rotate each frontage toward the roadway so windows and entrances face the player.
 g.rotation.y=side<0?Math.PI/2:-Math.PI/2;
 const stone=mat([0xaaa397,0x8e918e,0x9c907e,0x85898a][variant%4],.9);
 const pale=mat(0xc9c0ae,.82),darkFrame=mat(0x303a40,.55);
 const glassFront=new THREE.MeshStandardMaterial({color:0x304958,metalness:.32,roughness:.25,emissive:0x142b35,emissiveIntensity:.28});
 const bronze=mat(0x7c6847,.58),doorGlass=new THREE.MeshStandardMaterial({color:0x172c35,metalness:.42,roughness:.2});
 const width=14,depth=9,height=15+(variant%3)*3;
 const shell=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),stone);shell.position.y=height/2;g.add(shell);
 const plinth=new THREE.Mesh(new THREE.BoxGeometry(width+.35,1.05,depth+.35),dark);plinth.position.y=.53;g.add(plinth);
 const cornice=new THREE.Mesh(new THREE.BoxGeometry(width+.7,.48,depth+.7),pale);cornice.position.y=height+.12;g.add(cornice);
 // Strong vertical masonry piers and floor string-courses.
 for(const xx of [-6.65,-3.35,0,3.35,6.65]){
  const pier=new THREE.Mesh(new THREE.BoxGeometry(.28,height-.8,.25),pale);pier.position.set(xx,height/2,depth/2+.08);g.add(pier);
 }
 for(let floor=1;floor<Math.floor(height/3);floor++){
  const band=new THREE.Mesh(new THREE.BoxGeometry(width+.16,.12,.28),pale);band.position.set(0,floor*3,depth/2+.1);g.add(band);
 }
 // Ground-floor glazed storefront bays with visible frames and transoms.
 for(let bay=0;bay<4;bay++){
  const bx=-5.1+bay*3.4;
  const frame=new THREE.Mesh(new THREE.BoxGeometry(2.75,2.65,.22),darkFrame);frame.position.set(bx,2.15,depth/2+.18);g.add(frame);
  const pane=new THREE.Mesh(new THREE.BoxGeometry(2.42,2.32,.08),glassFront);pane.position.set(bx,2.15,depth/2+.31);g.add(pane);
  const mullion=new THREE.Mesh(new THREE.BoxGeometry(.07,2.3,.09),bronze);mullion.position.set(bx,2.15,depth/2+.37);g.add(mullion);
  const transom=new THREE.Mesh(new THREE.BoxGeometry(2.45,.09,.1),pale);transom.position.set(bx,3.12,depth/2+.38);g.add(transom);
 }
 const entrance=new THREE.Mesh(new THREE.BoxGeometry(1.55,3.1,.24),darkFrame);entrance.position.set(0,1.65,depth/2+.22);g.add(entrance);
 const entranceGlass=new THREE.Mesh(new THREE.BoxGeometry(1.25,2.75,.08),doorGlass);entranceGlass.position.set(0,1.65,depth/2+.37);g.add(entranceGlass);
 const canopy=new THREE.Mesh(new THREE.BoxGeometry(3.2,.18,1.05),bronze);canopy.position.set(0,3.45,depth/2+.58);g.add(canopy);
 // Repeated upper windows: deep frames, sill and lintel pieces.
 const upperRows=Math.floor((height-4)/3.15);
 for(let row=0;row<upperRows;row++)for(let col=0;col<5;col++){
  const wx=-5.2+col*2.6,wy=4.4+row*3.05;
  const frame=new THREE.Mesh(new THREE.BoxGeometry(1.38,1.72,.16),darkFrame);frame.position.set(wx,wy,depth/2+.14);g.add(frame);
  const pane=new THREE.Mesh(new THREE.BoxGeometry(1.12,1.46,.07),glassFront);pane.position.set(wx,wy,depth/2+.24);g.add(pane);
  const sill=new THREE.Mesh(new THREE.BoxGeometry(1.55,.13,.32),pale);sill.position.set(wx,wy-.91,depth/2+.2);g.add(sill);
  const lintel=new THREE.Mesh(new THREE.BoxGeometry(1.55,.12,.28),pale);lintel.position.set(wx,wy+.91,depth/2+.2);g.add(lintel);
 }
 // Roof parapet and mechanical plant visible from the raised third-person camera.
 const parapet=new THREE.Mesh(new THREE.BoxGeometry(width+.25,.9,depth+.25),pale);parapet.position.y=height+.75;g.add(parapet);
 for(let n=0;n<3;n++){
  const unit=new THREE.Mesh(new THREE.BoxGeometry(1.8,.9,1.4),darkFrame);unit.position.set(-4+n*4,height+1.2,-1);g.add(unit);
 }
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 scene.add(g);
 cityObstacles.push({minX:x-5.1,maxX:x+5.1,minZ:z-8,maxZ:z+8});
 return g;
}
streetFrontBuilding(-20,-11,-1,0);
streetFrontBuilding(20,-11,1,1);
streetFrontBuilding(-21,23,-1,2);
streetFrontBuilding(21,23,1,3);


for(let z=-62;z<=62;z+=16){streetLamp(-12.8,z);streetLamp(12.8,z)}
// EXPANDED OPEN-WORLD DISTRICTS — Washington-inspired procedural grid.
const CITY_LIMIT=220,BLOCK_SPACING=20;
// Lightweight procedural buildings for distant blocks keep mobile rendering viable.
const distantFacadeCanvas=document.createElement('canvas');distantFacadeCanvas.width=256;distantFacadeCanvas.height=256;
const distantCtx=distantFacadeCanvas.getContext('2d');distantCtx.fillStyle='#777d80';distantCtx.fillRect(0,0,256,256);
for(let yy=12;yy<250;yy+=38)for(let xx=12;xx<250;xx+=42){
 distantCtx.fillStyle='#243b49';distantCtx.fillRect(xx,yy,23,25);
 distantCtx.fillStyle='#a69e90';distantCtx.fillRect(xx-2,yy+25,27,4);
}
const distantFacadeTexture=new THREE.CanvasTexture(distantFacadeCanvas);
const distantFacadeMaterial=new THREE.MeshStandardMaterial({map:distantFacadeTexture,roughness:.8});
function districtBuilding(x,z,w,d,h,style){
 const group=new THREE.Group();group.position.set(x,0,z);
 const colors=[0xaaa397,0x858b8c,0x9c9384,0x747c80,0xb1aa9c];
 const stone=mat(colors[style%5],.86),trim=mat(0xc8bdab,.72),dark=mat(0x343b3d,.48);
 const glass=new THREE.MeshPhysicalMaterial({color:0x263b49,metalness:.7,roughness:.19,clearcoat:.85,clearcoatRoughness:.1,envMap:nightEnvironmentMap,envMapIntensity:.68,emissive:0x0c1820,emissiveIntensity:.12});
 const shell=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),stone);
 shell.position.y=h/2;shell.castShadow=true;shell.receiveShadow=true;group.add(shell);
 // Repeated recessed-looking window bays on all four elevations.
 const floors=Math.max(2,Math.floor((h-1.5)/2.7)),colsX=Math.max(2,Math.floor(w/1.65)),colsZ=Math.max(2,Math.floor(d/1.65));
 const winGeo=new THREE.BoxGeometry(Math.min(.82,w/(colsX+1)*.58),1.15,.095);
 const winCount=(colsX* floors+colsZ*floors)*2;
 const windows=new THREE.InstancedMesh(winGeo,glass,winCount);const dummy=new THREE.Object3D();let wi=0;
 for(let floor=0;floor<floors;floor++){
  const yy=1.55+floor*2.65;if(yy>h-1)continue;
  for(let c=0;c<colsX;c++){
   const xx=-w/2+(c+1)*w/(colsX+1);
   dummy.position.set(xx,yy,d/2+.055);dummy.rotation.set(0,0,0);dummy.updateMatrix();windows.setMatrixAt(wi++,dummy.matrix);
   dummy.position.set(xx,yy,-d/2-.055);dummy.rotation.set(0,Math.PI,0);dummy.updateMatrix();windows.setMatrixAt(wi++,dummy.matrix);
  }
  for(let c=0;c<colsZ;c++){
   const zz=-d/2+(c+1)*d/(colsZ+1);
   dummy.position.set(w/2+.055,yy,zz);dummy.rotation.set(0,Math.PI/2,0);dummy.updateMatrix();windows.setMatrixAt(wi++,dummy.matrix);
   dummy.position.set(-w/2-.055,yy,zz);dummy.rotation.set(0,-Math.PI/2,0);dummy.updateMatrix();windows.setMatrixAt(wi++,dummy.matrix);
  }
 }
 windows.count=wi;windows.instanceMatrix.needsUpdate=true;group.add(windows);
 // Stone floor bands, corner piers and a pronounced cornice.
 for(let floor=1;floor<floors;floor++){
  const yy=1.05+floor*2.65;
  const band=new THREE.Mesh(new THREE.BoxGeometry(w+.12,.105,d+.12),trim);band.position.y=yy;group.add(band);
 }
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const pier=new THREE.Mesh(new THREE.BoxGeometry(.22,h-.7,.22),trim);pier.position.set(sx*(w/2-.18),h/2,sz*(d/2-.18));group.add(pier);
 }
 const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.55,.48,d+.55),trim);roof.position.y=h+.18;group.add(roof);
 const parapet=new THREE.Mesh(new THREE.BoxGeometry(w+.22,.65,d+.22),stone);parapet.position.y=h+.55;group.add(parapet);
 // Rooftop mechanical units and vents break up the flat roof silhouette.
 const unitMat=mat(0x62696a,.78);
 for(let n=0;n<Math.min(3,Math.max(1,Math.floor(w/4)));n++){
  const unit=new THREE.Mesh(new THREE.BoxGeometry(1.15,.72,.9),unitMat);
  unit.position.set(-w*.28+n*w*.28,h+.92,-d*.12);group.add(unit);
  const vent=new THREE.Mesh(new THREE.BoxGeometry(.72,.12,.62),dark);vent.position.set(unit.position.x,h+1.32,unit.position.z);group.add(vent);
 }
 // A recessed entrance with a canopy and paired stone supports.
 const door=new THREE.Mesh(new THREE.BoxGeometry(1.15,2.15,.13),dark);door.position.set(0,1.18,d/2+.09);group.add(door);
 const canopy=new THREE.Mesh(new THREE.BoxGeometry(2.25,.16,.75),trim);canopy.position.set(0,2.35,d/2+.34);group.add(canopy);
 for(const side of [-1,1]){
  const post=new THREE.Mesh(new THREE.BoxGeometry(.12,2.2,.14),trim);post.position.set(side*.82,1.18,d/2+.35);group.add(post);
 }
 scene.add(group);
 cityObstacles.push({minX:x-w/2-1,maxX:x+w/2+1,minZ:z-d/2-1,maxZ:z+d/2+1,proceduralGroup:group});
}

function namedAvenue(name,x1,z1,x2,z2,width=10){
 const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx);
 const road=new THREE.Mesh(new THREE.PlaneGeometry(len,width),asphalt);
 road.rotation.x=-Math.PI/2;road.rotation.z=angle;road.position.set((x1+x2)/2,.055,(z1+z2)/2);road.receiveShadow=true;scene.add(road);
 const edgeMat=mat(0xc1b28f,.8);
 for(const side of [-1,1]){
  const edge=new THREE.Mesh(new THREE.BoxGeometry(len,.035,.16),edgeMat);
  edge.position.set((x1+x2)/2,.09,(z1+z2)/2);edge.rotation.y=angle;scene.add(edge);
 }
 const mid=new THREE.Vector3((x1+x2)/2,4.45,(z1+z2)/2);
 const signGroup=new THREE.Group();signGroup.position.set(mid.x,0,mid.z);signGroup.rotation.y=angle;scene.add(signGroup);
 const postMat=mat(0x343b3b,.52),frameMat=mat(0x263b35,.5),boltMat=mat(0xc7b98f,.42);
 // Twin galvanized posts, cross-brace and a framed reflective road panel.
 for(const px of [-2.65,2.65]){
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.075,.095,5.4,10),postMat);post.position.set(px,2.7,0);signGroup.add(post);
  const foot=new THREE.Mesh(new THREE.CylinderGeometry(.16,.19,.22,10),frameMat);foot.position.set(px,.12,0);signGroup.add(foot);
  const bolt=new THREE.Mesh(new THREE.SphereGeometry(.075,8,6),boltMat);bolt.position.set(px,4.55,.12);signGroup.add(bolt);
 }
 const board=new THREE.Mesh(new THREE.BoxGeometry(5.5,1.18,.16),frameMat);board.position.set(0,4.45,0);signGroup.add(board);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=220;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#174333';ctx.fillRect(0,0,1024,220);ctx.strokeStyle='#e5dfc8';ctx.lineWidth=13;ctx.strokeRect(8,8,1008,204);
 ctx.fillStyle='#f7f2df';ctx.font='bold 74px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
 const label=name.length>22?name.replace(' AVENUE',' AVE.'):name;ctx.fillText(label,512,112,950);
 const faceMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),side:THREE.DoubleSide});
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.28,1.08),faceMat);sign.position.set(0,4.45,.091);signGroup.add(sign);
 const lowerBrace=new THREE.Mesh(new THREE.BoxGeometry(4.8,.09,.1),postMat);lowerBrace.position.set(0,3.78,0);signGroup.add(lowerBrace);
}
function gridStreetName(name,x,z,rotation=0){
 const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=rotation;scene.add(group);
 const postMat=mat(0x333a3b,.5),frameMat=mat(0x243b35,.55),boltMat=mat(0xc8b98c,.4);
 for(const px of [-1.75,1.75]){
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.055,.075,3.8,8),postMat);post.position.set(px,1.9,0);group.add(post);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,.16,8),frameMat);base.position.set(px,.08,0);group.add(base);
 }
 const panel=new THREE.Mesh(new THREE.BoxGeometry(3.75,.82,.13),frameMat);panel.position.y=3.12;group.add(panel);
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=168;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#174c3a';ctx.fillRect(0,0,768,168);ctx.strokeStyle='#eee7d1';ctx.lineWidth=10;ctx.strokeRect(5,5,758,158);
 ctx.fillStyle='#fff';ctx.font='bold 65px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,384,86,710);
 const face=new THREE.Mesh(new THREE.PlaneGeometry(3.58,.72),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),side:THREE.DoubleSide}));
 face.position.set(0,3.12,.071);group.add(face);
 for(const px of [-1.55,1.55]){const bolt=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),boltMat);bolt.position.set(px,3.12,.15);group.add(bolt)}
}
// STREET-LEVEL ENVIRONMENT PASS: planted verges, street furniture and pedestrian details.
function streetBenchLegacy(x,z,rot=0){
 const g=new THREE.Group();
 const seat=new THREE.Mesh(new THREE.BoxGeometry(1.65,.12,.48),urbanPropMaterials.wood);seat.position.y=.58;g.add(seat);
 const back=new THREE.Mesh(new THREE.BoxGeometry(1.65,.48,.1),urbanPropMaterials.wood);back.position.set(0,.91,-.19);g.add(back);
 for(const xx of [-.62,.62]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.1,.55,.38),urbanPropMaterials.metal);leg.position.set(xx,.28,0);g.add(leg)}
 g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);
}
function streetBinLegacy(x,z){
 const body=new THREE.Mesh(new THREE.CylinderGeometry(.32,.28,.85,12),urbanPropMaterials.bin);body.position.set(x,.43,z);scene.add(body);
 const lid=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.1,12),urbanPropMaterials.metal);lid.position.set(x,.9,z);scene.add(lid);
}
function planterLegacy(x,z,w=2.2,d=1.15){
 const g=new THREE.Group(),box=new THREE.Mesh(new THREE.BoxGeometry(w,.48,d),urbanPropMaterials.stone);box.position.y=.24;g.add(box);
 const soil=new THREE.Mesh(new THREE.BoxGeometry(w-.16,.08,d-.16),mat(0x332b21));soil.position.y=.5;g.add(soil);
 for(let i=0;i<3;i++){const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.38,1),urbanPropMaterials.green);shrub.position.set(-w*.28+i*w*.28,.82,(i%2-.5)*.18);shrub.scale.set(1,.8,1);g.add(shrub)}
 g.position.set(x,0,z);scene.add(g);
}
function bollardLegacy(x,z){const b=new THREE.Mesh(new THREE.CylinderGeometry(.11,.14,.78,10),urbanPropMaterials.metal);b.position.set(x,.39,z);scene.add(b);const cap=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),mat(0x9b9b8a));cap.position.set(x,.79,z);scene.add(cap)}
for(let side of [-1,1]){
 for(let z=-100;z<=100;z+=40){
  const x=side*(10.2+(Math.floor((z+190)/38)%2)*.65);
  planterDetailed(x,z,2.5,1.25);
  streetBinDetailed(x+side*1.8,z+4);
  if(Math.abs(z)%76===0)streetBenchDetailed(x+side*1.9,z+9,side===1?Math.PI:0);
 }
 for(let z=-100;z<=100;z+=16){bollardDetailed(side*9.2,z)}
}
// Park edges receive layered shrubs and low planting rather than bare green planes.
for(let px=-90;px<=90;px+=24){
 for(const pz of [-92,-72,72,92]){
  const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.85,1),urbanPropMaterials.green);
  shrub.position.set(px,.65,pz);shrub.scale.set(1,.72,1.2);scene.add(shrub);
 }
}

function addCityRoad(x,z,w,d){
 const roadMesh=new THREE.Mesh(new THREE.PlaneGeometry(w,d),asphalt);
 roadMesh.rotation.x=-Math.PI/2;roadMesh.position.set(x,.04,z);roadMesh.receiveShadow=true;scene.add(roadMesh);
 const curbMat=mat(0x858780,.94),paint=mat(0xb9b8ad,.78);
 // Raised curb stones and broken center markings make each block legible at street level.
 for(const side of [-1,1]){
  const curb=new THREE.Mesh(new THREE.BoxGeometry(.22,.22,d),curbMat);
  curb.position.set(x+side*(w/2+.12),.11,z);curb.receiveShadow=true;scene.add(curb);
 }
 for(let mark=-d/2+7;mark<d/2-3;mark+=15){
  const dash=new THREE.Mesh(new THREE.BoxGeometry(.12,.025,5.2),paint);
  dash.position.set(x,.065,z+mark);scene.add(dash);
 }
}
for(let q=-3;q<=3;q++){
 const p=q*BLOCK_SPACING;
 addCityRoad(p,0,7.5,450);addCityRoad(0,p,450,7.5);
}
for(let gx=-3;gx<=3;gx++)for(let gz=-3;gz<=3;gz++){
 if(Math.abs(gx)<=1&&Math.abs(gz)<=1)continue;
 const cx=gx*BLOCK_SPACING,cz=gz*BLOCK_SPACING;
 if((gx*7+gz*11)%9===0){
  const lawn=new THREE.Mesh(new THREE.PlaneGeometry(25,25),mat(0x263b2e));
  lawn.rotation.x=-Math.PI/2;lawn.position.set(cx,.06,cz);scene.add(lawn);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)tree(cx+a*7,cz+b*7);
  continue;
 }
 const count=1+Math.abs((gx*3+gz*5)%2);
 for(let n=0;n<count;n++){
  const ox=((n%2)-.5)*13+(n===2?3:0),oz=(Math.floor(n/2)-.5)*14;
  const bw=8+Math.abs(gx+n*3)%5,bd=9+Math.abs(gz+n*7)%5;
  const height=10+Math.abs((gx*13+gz*17+n*11)%38);
  districtBuilding(cx+ox,cz+oz,bw,bd,height,Math.abs(gx*5+gz*3+n)%5);
 }
 if((gx+gz)%3===0){
  const alley=new THREE.Mesh(new THREE.PlaneGeometry(5,18),asphalt);
  alley.rotation.x=-Math.PI/2;alley.position.set(cx+14,.065,cz);scene.add(alley);
 }
}
for(let q=-3;q<=3;q++)for(let k=-10;k<=10;k++){
 if((q+k)%2===0)streetLamp(q*BLOCK_SPACING+8,k*BLOCK_SPACING+8);
}



/* Named DC-style diagonals break the generic square grid and orient the player. */
namedAvenue('PENNSYLVANIA AVENUE NW',-115,-72,155,55,12);
namedAvenue('MASSACHUSETTS AVENUE NW',-175,-155,165,145,10);
namedAvenue('CONSTITUTION AVENUE',-110,72,145,72,10);
namedAvenue('INDEPENDENCE AVENUE',-110,138,145,138,10);
namedAvenue('CONNECTICUT AVENUE NW',-60,-165,-8,5,9);
namedAvenue('VERMONT AVENUE NW',-105,-150,-48,12,8);
namedAvenue('NEW YORK AVENUE NW',-155,-95,100,175,9);
gridStreetName('K STREET NW',-24,-16,Math.PI/2);
gridStreetName('F STREET NW',34,-16,Math.PI/2);
gridStreetName('14TH STREET NW',-70,-34,0);
gridStreetName('17TH STREET NW',-112,-34,0);

// District identity markers and recognizable skyline landmarks.
function districtMarker(label,x,z,color=0xd0a45a){
 const c=document.createElement('canvas');c.width=512;c.height=128;
 const ctx=c.getContext('2d');ctx.fillStyle='#09131ddd';ctx.fillRect(0,0,512,128);
 ctx.strokeStyle='#c69a50';ctx.lineWidth=4;ctx.strokeRect(3,3,506,122);
 ctx.fillStyle='#f0dfbd';ctx.font='bold 34px Arial';ctx.textAlign='center';ctx.fillText(label,256,78);
 const tex=new THREE.CanvasTexture(c);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:true,depthWrite:false}));
 sprite.position.set(x,24,z);sprite.scale.set(16,4,1);scene.add(sprite);
 const beacon=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,10,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.5}));
 beacon.position.set(x,5,z);scene.add(beacon);
}
districtMarker('FEDERAL CORE / WHITE HOUSE',0,-28);
districtMarker('GEORGETOWN',-145,-92);
districtMarker('ROCK CREEK PARK',-165,-175,0x68a77c);
districtMarker('CAPITOL HILL',150,30);
districtMarker('NATIONAL MALL',25,100,0x68a77c);
districtMarker('POTOMAC RIVERFRONT',-125,165,0x6b9fba);
districtMarker('ROSSLYN / ARLINGTON',-205,35);
districtMarker('DOWNTOWN EAST',125,-95);


/* WASHINGTON CORE: recognizable real-world anchors in a simplified local projection. */
function landmarkBlock(name,x,z,w,d,h,color=0xbab2a3){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const base=new THREE.Mesh(new THREE.BoxGeometry(w+3,1.2,d+3),mat(0x77766f));base.position.y=.6;g.add(base);
 const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color,.85));body.position.y=1.2+h/2;body.castShadow=true;body.receiveShadow=true;g.add(body);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(w+1,.8,d+1),mat(0x77736a));roof.position.y=1.6+h;g.add(roof);
 const label=document.createElement('canvas');label.width=512;label.height=96;const cx=label.getContext('2d');cx.fillStyle='#101820';cx.fillRect(0,0,512,96);cx.fillStyle='#e7d3aa';cx.font='bold 30px Arial';cx.textAlign='center';cx.fillText(name,256,60);
 const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(label),transparent:true,depthTest:true,depthWrite:false}));sign.position.set(0,h+3.1,0);sign.scale.set(15,2.8,1);g.add(sign);
 cityObstacles.push({minX:x-w/2-3,maxX:x+w/2+3,minZ:z-d/2-3,maxZ:z+d/2+3});
 return g;
}
landmarkBlock('THE WHITE HOUSE',-8,-34,23,17,12,0xd4d0c5);
landmarkBlock('U.S. CAPITOL',150,42,36,24,17,0xd0c6b3);
landmarkBlock('LINCOLN MEMORIAL',-132,105,27,19,9,0xd8d0bd);
landmarkBlock('JEFFERSON MEMORIAL',-35,188,23,20,8,0xd4cbbb);
landmarkBlock('UNION STATION',170,-92,28,19,13,0xb5a68f);
landmarkBlock('TREASURY BUILDING',22,-36,26,16,10,0xc7bba6);
// National Mall and reflecting pool form the east-west civic axis.
const mallGreen=new THREE.Mesh(new THREE.PlaneGeometry(245,32),mat(0x314d3a));mallGreen.rotation.x=-Math.PI/2;mallGreen.position.set(15,.09,112);scene.add(mallGreen);
for(let x=-95;x<=125;x+=18){tree(x,96);tree(x,128)}
const reflectingPool=new THREE.Mesh(new THREE.PlaneGeometry(105,5),new THREE.MeshStandardMaterial({color:0x315d70,roughness:.18,metalness:.35}));reflectingPool.rotation.x=-Math.PI/2;reflectingPool.position.set(-32,.12,112);scene.add(reflectingPool);
// Pennsylvania Avenue-inspired diagonal connection between the White House and Capitol.
const pennAve=new THREE.Mesh(new THREE.PlaneGeometry(205,8),asphalt);pennAve.rotation.x=-Math.PI/2;pennAve.rotation.z=-Math.atan2(76,158);pennAve.position.set(70,.11,5);scene.add(pennAve);
for(let t=0;t<=1;t+=.08){const x=-8+158*t,z=-34+76*t;streetLamp(x,z-7)}
// Rock Creek parkland, Potomac edge and Rosslyn across the river.
const rockCreekGreen=new THREE.Mesh(new THREE.PlaneGeometry(65,180),mat(0x294632));rockCreekGreen.rotation.x=-Math.PI/2;rockCreekGreen.position.set(-178,.08,-68);scene.add(rockCreekGreen);
for(let x=-203;x<=-153;x+=12)for(let z=-145;z<=5;z+=18)tree(x,z);
const potomac=new THREE.Mesh(new THREE.PlaneGeometry(38,380),new THREE.MeshStandardMaterial({color:0x234b60,roughness:.2,metalness:.25}));potomac.rotation.x=-Math.PI/2;potomac.position.set(-214,.04,25);scene.add(potomac);
const rosslynGreen=new THREE.Mesh(new THREE.PlaneGeometry(45,130),mat(0x344a3c));rosslynGreen.rotation.x=-Math.PI/2;rosslynGreen.position.set(-185,.08,20);scene.add(rosslynGreen);
for(let x=-194;x<=-178;x+=8)for(let z=-35;z<=70;z+=22)districtBuilding(x,z,7,8,24+Math.abs(z)%19,2);

// A distant neoclassical civic landmark gives the skyline a recognizable D.C. character.
const civic=new THREE.Group();scene.add(civic);civic.position.set(0,0,-78);
const podium=new THREE.Mesh(new THREE.BoxGeometry(25,4,18),mat(0xaaa395));podium.position.y=2;civic.add(podium);
const hall=new THREE.Mesh(new THREE.CylinderGeometry(8,8,8,20),mat(0x9c978b));hall.position.y=8;civic.add(hall);
const dome=new THREE.Mesh(new THREE.SphereGeometry(8,20,12,0,Math.PI*2,0,Math.PI/2),mat(0x777d7b));dome.position.y=12;civic.add(dome);
for(let i=0;i<16;i++){const a=i*Math.PI/8;const col=new THREE.Mesh(new THREE.CylinderGeometry(.24,.3,6,8),mat(0xd0c8b8));col.position.set(Math.cos(a)*8.1,7,Math.sin(a)*8.1);civic.add(col)}
const spire=new THREE.Mesh(new THREE.CylinderGeometry(.18,.32,3,8),mat(0xaaa395));spire.position.y=18.5;civic.add(spire);

function tree(x,z){
 const group=new THREE.Group();group.position.set(x,0,z);
 const bark=mat(0x49382a,.96),leafMats=[mat(0x203b30,.94),mat(0x2c4a38,.94),mat(0x38553d,.96)];
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.14,.29,2.8,9),bark);trunk.position.y=1.4;trunk.castShadow=true;group.add(trunk);
 for(let branch=0;branch<4;branch++){
  const limb=new THREE.Mesh(new THREE.CylinderGeometry(.045,.085,1.15,6),bark);
  const a=branch*Math.PI/2;limb.position.set(Math.cos(a)*.35,2.35,Math.sin(a)*.35);limb.rotation.z=Math.cos(a)*-.55;limb.rotation.x=Math.sin(a)*.55;group.add(limb);
 }
 const crowns=[[0,3.45,0,1.25],[.72,3.25,.18,.86],[-.65,3.35,-.12,.9],[.1,4.15,-.18,.82],[.12,2.95,.62,.72]];
 crowns.forEach((v,i)=>{const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(v[3],2),leafMats[i%3]);crown.position.set(v[0],v[1],v[2]);crown.scale.set(1,1.12,.96);crown.castShadow=true;crown.receiveShadow=true;group.add(crown)});
 scene.add(group);
}

/* URBAN ENVIRONMENT DETAIL PASS — street furniture, curbs, planting and waterfront dressing. */
function streetBenchDetailed(x,z,rotation=0){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rotation;
 const seat=new THREE.Mesh(new THREE.BoxGeometry(2.1,.14,.52),envMaterials.wood);seat.position.y=.72;g.add(seat);
 const back=new THREE.Mesh(new THREE.BoxGeometry(2.1,.62,.12),envMaterials.wood);back.position.set(0,1.02,-.2);g.add(back);
 for(const px of [-.78,.78]){
  const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,.7,.4),envMaterials.metal);leg.position.set(px,.36,0);g.add(leg);
  const support=new THREE.Mesh(new THREE.BoxGeometry(.1,.72,.1),envMaterials.metal);support.position.set(px,.98,-.2);g.add(support);
 }
 scene.add(g);
}
function streetBinDetailed(x,z){
 const body=new THREE.Mesh(new THREE.CylinderGeometry(.34,.38,.9,12),envMaterials.metal);body.position.set(x,.52,z);scene.add(body);
 const lid=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.12,12),envMaterials.curb);lid.position.set(x,1.02,z);scene.add(lid);
}
function bollardDetailed(x,z){
 const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,.85,10),envMaterials.metal);post.position.set(x,.48,z);scene.add(post);
 const cap=new THREE.Mesh(new THREE.SphereGeometry(.105,8,6),envMaterials.curb);cap.position.set(x,.93,z);scene.add(cap);
}
function planterDetailed(x,z,scale=1){
 const box=new THREE.Mesh(new THREE.BoxGeometry(2.1*scale,.48*scale,1.15*scale),envMaterials.stone);box.position.set(x,.24*scale,z);scene.add(box);
 for(let i=0;i<3;i++){
  const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.48*scale,1),envMaterials.leaf);
  shrub.position.set(x+(i-1)*.52*scale,.72*scale,z);shrub.scale.set(1,.75,1);scene.add(shrub);
 }
}
function curbRun(x,z,length,axis='x'){
 const curb=new THREE.Mesh(new THREE.BoxGeometry(axis==='x'?length:.38,.24,axis==='x'?.38:length),envMaterials.curb);
 curb.position.set(x,.12,z);scene.add(curb);
}
function grassPatch(x,z,w,d){
 const patch=new THREE.Mesh(new THREE.PlaneGeometry(w,d),envMaterials.grass);
 patch.rotation.x=-Math.PI/2;patch.position.set(x,.105,z);scene.add(patch);
 for(let i=0;i<Math.max(4,Math.floor(w*d/85));i++){
  const px=x+(Math.random()-.5)*w*.82,pz=z+(Math.random()-.5)*d*.82;
  const tuft=new THREE.Mesh(new THREE.ConeGeometry(.08,.32,4),envMaterials.leaf);
  tuft.position.set(px,.28,pz);tuft.rotation.z=(Math.random()-.5)*.55;scene.add(tuft);
 }
}
function addStreetFurniture(){
 // Benches, bins and planters around the civic green and reflecting pool.
 for(const z of [91,133])for(const x of [-78,-42,0,42,78]){streetBenchDetailed(x,z,x%2?0:Math.PI);planterDetailed(x+5,z,1)}
 for(const x of [-105,-65,-25,15,55,95]){streetBinDetailed(x,86);streetBinDetailed(x,138)}
 // Pedestrian bollards and curb segments along the central civic approaches.
 for(const z of [-28,-12,4,20,36])for(const side of [-1,1])bollardDetailed(side*10.4,z);
 for(let x=-108;x<145;x+=18){curbRun(x,78,16,'x');curbRun(x,146,16,'x')}
 // Small landscaped pockets in the urban blocks.
 for(const [x,z] of [[-135,-105],[-95,45],[115,-105],[145,35],[65,175],[-125,155]]){
  grassPatch(x,z,10,8);planterDetailed(x+4,z+3,.8);
 }
 // Waterfront promenade: repeated lamps, benches and a stone edge.
 for(let z=-90;z<=100;z+=38){streetBenchDetailed(-190,z,Math.PI/2);streetLamp(-184,z);streetBinDetailed(-187,z+7)}
 curbRun(-193,25,320,'z');
 // Park paths and low planting around Rock Creek.
 for(let z=-90;z<=-8;z+=40){
  const path=new THREE.Mesh(new THREE.PlaneGeometry(5,18),mat(0x77796f,.96));
  path.rotation.x=-Math.PI/2;path.position.set(-176,.12,z);scene.add(path);
  for(const side of [-1,1])planterDetailed(-176+side*5,z,0.7);
 }
}
addStreetFurniture();
for(let z=-65;z<70;z+=16){for(const side of [-1,1]){const tx=side*11.8;planterDetailed(tx,z,1.15);tree(tx,z);}}
// Parked convoy vehicles: environmental landmarks, not combat targets.

// Traffic signal network at major avenue intersections.
const trafficSignals=[];
function trafficSignal(x,z,rotation=0){
 const g=new THREE.Group(),poleMat=mat(0x252c31,.55),housing=mat(0x11171c,.55);
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,5.2,8),poleMat);pole.position.y=2.6;g.add(pole);
 const arm=new THREE.Mesh(new THREE.BoxGeometry(1.2,.1,.1),poleMat);arm.position.set(.48,4.8,0);g.add(arm);
 const boxMesh=new THREE.Mesh(new THREE.BoxGeometry(.48,1.25,.38),housing);boxMesh.position.set(.48,4.05,0);g.add(boxMesh);
 const lamps=[];
 for(let i=0;i<3;i++){
  const color=[0xd84b43,0xd9b34e,0x55b978][i];
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.115,10,8),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.25}));
  lamp.position.set(.48,4.43-i*.38,.205);g.add(lamp);lamps.push(lamp);
 }
 g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);trafficSignals.push({lamps,phase:trafficSignals.length*2.7});
}
for(let q=-3;q<=3;q+=2)for(let k=-3;k<=3;k+=2){
 const x=q*BLOCK_SPACING,z=k*BLOCK_SPACING;
 if(Math.abs(x)<55&&Math.abs(z)<55)continue;
 trafficSignal(x+7,z+7,(q+k)%2?Math.PI/2:0);
}
function updateTrafficSignals(now){
 for(const sig of trafficSignals){
  const phase=((now*.001+sig.phase)%12+12)%12;
  const active=phase<5?0:phase<6?1:2;
  sig.lamps.forEach((lamp,i)=>{const on=i===active;lamp.material.emissiveIntensity=on?1.8:.12;lamp.scale.setScalar(on?1.15:1)});
 }
}

// Parked vehicles with a simple enter/exit driving system.
function createVehicle(x,z,color){
 const g=new THREE.Group(),bodyMat=mat(color,.42);
 const body=new THREE.Mesh(vehicleBodyGeometry,mat(color,.34));body.castShadow=true;body.receiveShadow=true;g.add(body);
 const cabin=new THREE.Mesh(vehicleCabinGeometry,vehicleGlassMaterial);g.add(cabin);
 addVehicleWheels(g);addVehicleLamps(g,color===0x171f28&&Math.abs(z+45)<.1);
 g.position.set(x,0,z);scene.add(g);addVehicleCollision(g);
 const modelName=color===0x171f28?'suv_armored.glb':'interceptor.glb';
 assetManager.loadModel(modelName).then(asset=>{
  if(!asset||asset.fallback)return;
  const model=cloneSkeleton(asset.scene),bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
  model.scale.setScalar(4.45/Math.max(size.x,size.z,.001));
  const fitted=new THREE.Box3().setFromObject(model);model.position.y=-fitted.min.y;
  g.clear();g.add(model);g.userData.gltfVehicle=model;
  const headlightMat=new THREE.MeshBasicMaterial({color:0xffe8bb,transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  for(const hx of [-.62,.62]){const cone=new THREE.Mesh(new THREE.ConeGeometry(1.65,13,18,1,true),headlightMat);cone.rotation.x=-Math.PI/2;cone.position.set(hx,.62,-8.1);g.add(cone);const lamp=new THREE.PointLight(0xffe4b5,1.25,7);lamp.position.set(hx,.75,-2.1);g.add(lamp)}
  g.userData.wheelNodes=[];model.traverse(node=>{if(node.isMesh&&/wheel|tire/i.test(node.name))g.userData.wheelNodes.push(node)});
 });
 return g;
}
const parkedCars=[createVehicle(-5.8,-13,0x11191e),createVehicle(5.8,-28,0x222a30),createVehicle(-5.8,-43,0x343b40)];
let driving=false,activeCar=null,carSpeed=0,carYaw=0;
function nearestCar(){
 let found=null,dist=4.2;
 for(const v of parkedCars){const d=player.position.distanceTo(v.position);if(d<dist){found=v;dist=d}}
 return found;
}
function toggleVehicle(){
 if(!started)return;
 if(driving){driving=false;player.visible=true;player.position.set(activeCar.position.x+2.4,0,activeCar.position.z);activeCar=null;carSpeed=0;notify('EXITED VEHICLE');return}
 const v=nearestCar();if(!v){notify('NO VEHICLE IN REACH');return}
 activeCar=v;driving=true;player.visible=false;carSpeed=0;carYaw=v.rotation.y;yaw=carYaw;notify('VEHICLE CONTROL — W/S DRIVE, A/D STEER');
}



// First enterable location: a small federal records annex interior.
const annexDoor=new THREE.Vector3(-25,0,-41.8);
// Exterior shell and clearly marked entrance to the records annex.
const annexExterior=new THREE.Group();scene.add(annexExterior);
const extStone=mat(0x77756d),extTrim=mat(0xb5aa98),extGlass=mat(0x263c48,.3);
function annexPart(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;annexExterior.add(o)}
annexPart(18,7,16,extStone,-25,3.5,-41.8);
annexPart(19,.5,17,extTrim,-25,7.1,-41.8);
annexPart(5,4,.4,extGlass,-25,2,-33.65);
annexPart(6,.35,.8,extTrim,-25,4.25,-33.2);
for(let x=-31;x<=-19;x+=3)annexPart(.18,4,.3,extTrim,x,2,-33.35);
annexPart(4,3,.5,mat(0x18242b),-25,1.5,-33.25);
const annexSign=addMesh(new THREE.BoxGeometry(6,.65,.16),mat(0x18252c),-25,5.35,-33.1);
const annexSignText=document.createElement('canvas');annexSignText.width=512;annexSignText.height=96;const signCtx=annexSignText.getContext('2d');signCtx.fillStyle='#18252c';signCtx.fillRect(0,0,512,96);signCtx.fillStyle='#d8c49d';signCtx.font='bold 34px Arial';signCtx.textAlign='center';signCtx.fillText('FEDERAL RECORDS',256,61);const signTex=new THREE.CanvasTexture(annexSignText);annexSign.material=new THREE.MeshBasicMaterial({map:signTex});annexSign.position.z=-33.0;
const annexInterior=new THREE.Group();annexInterior.visible=false;scene.add(annexInterior);
const roomWall=mat(0x59636a),roomFloor=mat(0x343b3d),roomTrim=mat(0x9b927f),roomGlass=mat(0x1b2d38,.35);
function roomBox(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;annexInterior.add(o);return o}
roomBox(18,.35,16,roomFloor,0,-.18,0);
roomBox(18,5,.35,roomWall,0,2.5,-8);
roomBox(7.2,5,.35,roomWall,-5.4,2.5,8);
roomBox(7.2,5,.35,roomWall,5.4,2.5,8);
roomBox(3.6,.9,.35,roomWall,0,4.55,8);
roomBox(.35,5,16,roomWall,-9,2.5,0);
roomBox(.35,5,16,roomWall,9,2.5,0);
roomBox(18,.3,16,roomTrim,0,5,0);
for(let i=0;i<4;i++){
 const desk=roomBox(3,.25,1.3,roomTrim,-5+i*3.3,1.15,-3);
 roomBox(2.7,1.5,1.1,mat(0x252d34),-5+i*3.3,2,-6.4);
}
for(let i=0;i<3;i++){
 const cabinet=roomBox(2.2,2.8,.8,mat(0x303b42),-6+i*6,1.4,6.8);
 for(let j=0;j<3;j++)roomBox(1.9,.08,.9,roomTrim,-6+i*6,.7+j*.8,6.25);
}
const annexLight=new THREE.PointLight(0xe2d4b4,38,28,2);annexLight.position.set(0,4.3,0);annexInterior.add(annexLight);
const annexMarker=new THREE.Mesh(new THREE.TorusGeometry(1.3,.07,8,32),new THREE.MeshBasicMaterial({color:0x70c7a0}));
annexMarker.rotation.x=Math.PI/2;annexMarker.position.set(-25,.12,-41.8);scene.add(annexMarker);
let insideAnnex=false,annexReturn=new THREE.Vector3(),annexDossierFound=false;
const dossierDesk=roomBox(3.4,.25,1.8,roomTrim,0,1.15,-1.8);
roomBox(2.6,.12,1.5,mat(0x1c252a),0,1.34,-1.8);
const dossier=new THREE.Mesh(new THREE.BoxGeometry(.75,.09,.95),new THREE.MeshStandardMaterial({color:0xd4c39d,emissive:0x59492b,emissiveIntensity:.25}));dossier.position.set(0,1.48,-1.8);annexInterior.add(dossier);
const dossierGlow=new THREE.PointLight(0xd8b36d,5,5);dossierGlow.position.set(0,2.1,-1.8);annexInterior.add(dossierGlow);
const accessCard=new THREE.Mesh(new THREE.BoxGeometry(.62,.07,.42),new THREE.MeshStandardMaterial({color:0x5a9ba7,metalness:.25,roughness:.35,emissive:0x17414a,emissiveIntensity:.5}));
accessCard.position.set(-5.2,1.48,1.8);annexInterior.add(accessCard);
const cardGlow=new THREE.PointLight(0x5aaec0,2.5,3);cardGlow.position.set(-5.2,2,1.8);annexInterior.add(cardGlow);
roomBox(2.2,2.5,.35,roomWall,5.8,1.25,-7.45);
roomBox(2.2,2.5,.35,roomWall,5.8,1.25,-3.95);
const archiveDoor=roomBox(.18,3.5,3.15,roomTrim,7.1,1.75,-5.7);
const archivePanel=roomBox(.12,.65,.75,mat(0x253b43),7.0,2.25,-5.7);
const archiveCabinet=roomBox(2.6,2.8,2.1,mat(0x29353a),5.7,1.4,-5.7);
const archiveFolder=roomBox(.8,.12,.95,mat(0xc5b48b),5.7,2.9,-5.7);
let annexCardFound=false,archiveCodeFound=false,archiveUnlocked=false,archiveFileFound=false;
const archiveLamp=new THREE.PointLight(0xd5a85c,1.5,4);archiveLamp.position.set(5.7,3.4,-5.7);annexInterior.add(archiveLamp);
const archiveMonitor=roomBox(2.4,1.35,.16,mat(0x10191f),5.7,4.1,-7.55);
const monitorScreen=roomBox(2.12,1.08,.05,new THREE.MeshStandardMaterial({color:0x17333b,emissive:0x1b6973,emissiveIntensity:.65}),5.7,4.1,-7.43);
for(let row=0;row<4;row++)roomBox(1.55,.055,.05,mat(0x8ba9a8),5.7,4.42-row*.22,-7.38);
for(let row=0;row<3;row++){
 roomBox(2.1,.14,1.5,roomTrim,-6.2,1.05+row*.95,-5.7);
 for(let col=0;col<3;col++)roomBox(.48,.58,.08,mat([0x9c7958,0x536c78,0x77715e][(row+col)%3]),-6.85+col*.65,1.4+row*.95,-5.62);
}
const ceilingLight=new THREE.PointLight(0xb8d2dc,2.1,17);ceilingLight.position.set(0,4.65,0);annexInterior.add(ceilingLight);
const terminalStand=roomBox(1.8,1.1,.9,roomTrim,5.7,.55,-6.9);
const caseBoard=roomBox(4.2,2.5,.18,mat(0x263b3c),-4.4,3.0,-7.55);
for(const [x,y,c] of [[-5.7,3.55,0xc66b56],[-4.4,3.0,0xd2b36c],[-3.1,2.55,0x6e9cae]]){
 const pin=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),mat(c));pin.position.set(x,y,-7.38);annexInterior.add(pin);
}
const boardLines=new THREE.Group();annexInterior.add(boardLines);
for(let i=0;i<3;i++){
 const line=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.65,6),mat(0xb99d70));
 line.position.set(-5.05+i*.65,3.05,-7.34);line.rotation.z=(i-1)*.55;boardLines.add(line);
}
let caseBoardReviewed=false;




function toggleAnnex(){
 if(!started||driving)return;
 if(insideAnnex){
  insideAnnex=false;annexInterior.visible=false;player.position.copy(annexReturn);player.visible=true;$('#objective').textContent=archiveFileFound?'Annex investigation complete. Return to the convoy extraction point.':'Records annex exited. Continue securing the roadside evidence.';notify('EXITED RECORDS ANNEX');return;
 }
 if(player.position.distanceTo(annexDoor)>5.5){notify('NO BUILDING ENTRANCE IN REACH');return}
 annexReturn.copy(player.position);insideAnnex=true;player.position.set(0,0,0);annexInterior.visible=true;player.visible=true;notify('FEDERAL RECORDS ANNEX — INTERIOR');
}

// AMBIENT CITY LIFE — lightweight traffic and pedestrians on district streets.
const traffic=[];const rainCount=700,rainPositions=new Float32Array(rainCount*3);for(let i=0;i<rainCount;i++){rainPositions[i*3]=(Math.random()-.5)*90;rainPositions[i*3+1]=Math.random()*24+1;rainPositions[i*3+2]=(Math.random()-.5)*130;}const rainGeometry=new THREE.BufferGeometry();rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));const rain=new THREE.Points(rainGeometry,new THREE.PointsMaterial({color:0x9fb8c8,size:.045,transparent:true,opacity:.5,depthWrite:false}));scene.add(rain);
function trafficVehicle(x,z,color,speed,direction=1){
 const g=new THREE.Group(),bodyMat=mat(color,.42);
 const body=new THREE.Mesh(vehicleBodyGeometry,bodyMat);body.position.y=0;body.castShadow=true;body.receiveShadow=true;g.add(body);
 const cabin=new THREE.Mesh(vehicleCabinGeometry,vehicleGlassMaterial);cabin.position.y=0;g.add(cabin);
 addVehicleWheels(g);addVehicleLamps(g);
 g.position.set(x,0,z);scene.add(g);addVehicleCollision(g);traffic.push({group:g,speed,direction});
 const modelName=color===0x171f28?'suv_armored.glb':'interceptor.glb';
 assetManager.loadModel(modelName).then(asset=>{
  if(!asset||asset.fallback)return;
  const model=cloneSkeleton(asset.scene),bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
  model.scale.setScalar(4.45/Math.max(size.x,size.z,.001));
  const fitted=new THREE.Box3().setFromObject(model);model.position.y=-fitted.min.y;
  g.clear();g.add(model);g.userData.gltfVehicle=model;
  g.userData.wheelNodes=[];model.traverse(node=>{if(node.isMesh&&/wheel|tire/i.test(node.name))g.userData.wheelNodes.push(node)});
 });
}
for(let lane=-1;lane<=1;lane++){
 const x=lane*BLOCK_SPACING+((lane%2===0)?-3:3);
 for(let n=0;n<2;n++)trafficVehicle(x,-190+n*145,(n+lane)%2===0?0x171f28:0x48535a,7+(n%2)*2,(lane%2===0)?1:-1);
}
const pedestrians=[];
function pedestrian(x,z,phase,color){
 const g=new THREE.Group(),skin=mat(0x936f58),coat=mat(color,.9),trousers=mat(0x202932);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.19,.48,3,7),coat);torso.position.y=1.05;g.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.145,10,8),skin);head.position.y=1.58;g.add(head);
 for(const dx of [-.13,.13]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.38,3,6),trousers);leg.position.set(dx,.42,0);g.add(leg)}
 g.position.set(x,0,z);scene.add(g);pedestrians.push({group:g,phase,originX:x,originZ:z});
}
for(let i=0;i<22;i++){
 const side=i%2===0?-1:1,block=Math.floor(i/2);
 const x=block%2===0?side*10.5:side*(42+10.5),z=-190+block*34;
 pedestrian(x,z,i*.7,[0x344b5b,0x5a4942,0x4a5548,0x55515f][i%4]);
}

// Jacob — the interceptor driver. Visual design follows the user's supplied
// reference: young Black man, short dense high-top curls, broad brows, warm
// dark-brown skin, rounded youthful face. This is a stylized prototype mesh;
// replace with a fully rigged scanned/artist-made model in the character pass.
function createJacob(){
 const g=new THREE.Group(),skin=mat(0x754a36,.92),jacket=mat(0x171e25,.88),hair=mat(0x171512,.98),trousers=mat(0x101820,.9),armor=mat(0x30383d,.72);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.72,5,10),jacket);torso.position.y=1.18;g.add(torso);
 const vest=new THREE.Mesh(new THREE.BoxGeometry(.66,.72,.34),armor);vest.position.set(0,1.2,.04);g.add(vest);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,.2,10),skin);neck.position.y=1.68;g.add(neck);
 const face=new THREE.Mesh(new THREE.SphereGeometry(.285,20,16),skin);face.scale.set(.94,1.08,.9);face.position.y=1.98;g.add(face);
 const curls=new THREE.Mesh(new THREE.SphereGeometry(.31,18,14),hair);curls.scale.set(1.02,.72,.98);curls.position.set(0,2.22,-.015);g.add(curls);
 for(const x of [-.105,.105]){const brow=new THREE.Mesh(new THREE.BoxGeometry(.085,.025,.035),hair);brow.position.set(x,2.055,.247);g.add(brow);const eye=new THREE.Mesh(new THREE.SphereGeometry(.026,8,8),mat(0x171312));eye.position.set(x,2.005,.265);g.add(eye)}
 const belt=new THREE.Mesh(new THREE.BoxGeometry(.76,.12,.4),mat(0x080d12,.8));belt.position.y=.76;g.add(belt);
 for(const side of [-1,1]){
  const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),armor);shoulder.position.set(side*.38,1.48,0);g.add(shoulder);
  const upperArm=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.32,4,8),jacket);upperArm.position.set(side*.42,1.28,0);upperArm.rotation.z=side*.18;g.add(upperArm);
  const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.3,4,8),jacket);forearm.position.set(side*.46,.98,.02);forearm.rotation.z=side*.12;g.add(forearm);
  const glove=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),trousers);glove.position.set(side*.47,.78,.04);g.add(glove);
  const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.34,4,8),trousers);thigh.position.set(side*.18,.55,0);g.add(thigh);
  const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.3,4,8),trousers);shin.position.set(side*.18,.26,.01);g.add(shin);
  const boot=new THREE.Mesh(new THREE.BoxGeometry(.2,.16,.36),trousers);boot.position.set(side*.18,.1,-.055);g.add(boot);
 }
 g.position.set(3.8,0,-21.4);g.rotation.y=-.35;g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(g);return g;
}
const jacob=createJacob();
assetManager.loadModel('jacob_hunter.glb').then(asset=>{
 if(!asset||asset.fallback)return;
 while(jacob.children.length)jacob.remove(jacob.children[0]);
 const model=cloneSkeleton(asset.scene);
 const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
 model.scale.setScalar(1.9/Math.max(size.y,.001));
 const fitted=new THREE.Box3().setFromObject(model);model.position.y=-fitted.min.y;
 jacob.add(model);
 const weapon=model.getObjectByName('weapon')||model.getObjectByName('Weapon')||model;
 const laser=new THREE.Mesh(new THREE.ConeGeometry(.035,13,12,1,true),new THREE.MeshBasicMaterial({color:0xff1722,transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide}));
 laser.rotation.x=-Math.PI/2;laser.position.set(0,.08,-6.5);weapon.add(laser);
 const laserGlow=new THREE.PointLight(0xff1020,1.6,8);laserGlow.position.set(0,.12,-.2);weapon.add(laserGlow);
});
const player=new THREE.Group();scene.add(player);
const playerSkin=mat(0x8b6955,.9),playerCloth=mat(0x18232b,.88),playerArmor=mat(0x27343b,.78),playerBoots=mat(0x090f14,.85);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.72,4,9),playerCloth);torso.position.y=1.2;player.add(torso);
const vest=new THREE.Mesh(new THREE.BoxGeometry(.62,.7,.34),playerArmor);vest.position.set(0,1.22,.045);player.add(vest);
const neck=new THREE.Mesh(new THREE.CylinderGeometry(.105,.12,.18,10),playerSkin);neck.position.y=1.68;player.add(neck);
const head=new THREE.Mesh(new THREE.SphereGeometry(.235,16,12),playerSkin);head.position.y=1.91;player.add(head);
const belt=new THREE.Mesh(new THREE.BoxGeometry(.7,.12,.38),playerBoots);belt.position.y=.78;player.add(belt);
for(const side of [-1,1]){const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),playerArmor);shoulder.position.set(side*.39,1.48,0);player.add(shoulder);const upperArm=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.34,4,8),playerCloth);upperArm.position.set(side*.43,1.25,0);upperArm.rotation.z=side*.12;player.add(upperArm);const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.08,.31,4,8),playerCloth);forearm.position.set(side*.46,.96,.04);forearm.rotation.z=side*.08;player.add(forearm);const glove=new THREE.Mesh(new THREE.SphereGeometry(.085,8,6),playerBoots);glove.position.set(side*.47,.76,.06);player.add(glove);const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.34,4,8),playerCloth);thigh.position.set(side*.19,.55,0);player.add(thigh);const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.31,4,8),playerCloth);shin.position.set(side*.19,.25,.01);player.add(shin);const boot=new THREE.Mesh(new THREE.BoxGeometry(.2,.16,.36),playerBoots);boot.position.set(side*.19,.1,-.055);player.add(boot)}
player.traverse(o=>{if(o.isMesh)o.castShadow=true});player.position.set(0,0,8);
let playerAnimation=null;
assetManager.loadModel('cole_mercer.glb').then(asset=>{
 if(!asset||asset.fallback)return;
 while(player.children.length)player.remove(player.children[0]);
 const model=cloneSkeleton(asset.scene);
 const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
 const scale=1.88/Math.max(size.y,.001);model.scale.setScalar(scale);
 const scaledBounds=new THREE.Box3().setFromObject(model);model.position.y=-scaledBounds.min.y;
 player.add(model);playerAnimation=assetManager.createAnimationController(model,asset.animations);
 player.userData.gltfCharacter=true;
});
const evidence=[
  {name:'ENCRYPTED PHONE',detail:'A dropped encrypted phone contains the roadside access log and a Meridian routing trace tied to the continuity office.',pos:[-5,0,-4],color:0xd2b16b,kind:'phone'},
  {name:'SEALED CONTINUITY BRIEFCASE',detail:'A hard-shell briefcase carries the sealed continuity packet recovered beside the convoy.',pos:[5,0,-19],color:0x78a9c0,kind:'briefcase'},
  {name:'SPENT SHELL CASING',detail:'A brass casing recovered from the impact zone provides a physical trace from the convoy attack.',pos:[-4,0,-35],color:0xb58ad0,kind:'casing'}
 ];
 const items=[];
 for(const e of evidence){
  const g=new THREE.Group(),metal=mat(0x333b40,.38),rubber=mat(0x101820,.78),paper=mat(0x9b8969,.72);
  if(e.kind==='phone'){const body=new THREE.Mesh(new THREE.BoxGeometry(.48,.09,.88),rubber);body.position.y=.13;g.add(body);const screen=new THREE.Mesh(new THREE.BoxGeometry(.4,.018,.7),new THREE.MeshStandardMaterial({color:0x16343a,emissive:0x1b8b83,emissiveIntensity:.55,metalness:.25,roughness:.25}));screen.position.set(0,.185,0);g.add(screen);const cameraDot=new THREE.Mesh(new THREE.SphereGeometry(.025,8,6),metal);cameraDot.position.set(0,.2,-.36);g.add(cameraDot)}
  else if(e.kind==='briefcase'){const shell=new THREE.Mesh(new THREE.BoxGeometry(1.05,.58,.72),mat(0x252d32,.42));shell.position.y=.34;g.add(shell);const band=new THREE.Mesh(new THREE.BoxGeometry(1.08,.1,.75),mat(0x8b744e,.48));band.position.set(0,.35,.01);g.add(band);const handle=new THREE.Mesh(new THREE.TorusGeometry(.19,.045,8,16,Math.PI),metal);handle.rotation.z=Math.PI;handle.position.set(0,.68,0);g.add(handle);const latch=new THREE.Mesh(new THREE.BoxGeometry(.16,.12,.06),paper);latch.position.set(0,.36,.39);g.add(latch)}
  else{const casing=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.34,12),mat(0xb78a43,.32));casing.rotation.z=Math.PI/2;casing.position.y=.12;g.add(casing);const rim=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.045,12),mat(0xd4ad65,.3));rim.rotation.z=Math.PI/2;rim.position.set(.18,.12,0);g.add(rim);const base=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.05,12),metal);base.rotation.z=Math.PI/2;base.position.set(-.18,.12,0);g.add(base)}
  const halo=new THREE.Mesh(new THREE.CircleGeometry(e.kind==='briefcase'?1.15:.82,28),new THREE.MeshBasicMaterial({color:e.color,transparent:true,opacity:.12,depthWrite:false}));halo.rotation.x=-Math.PI/2;halo.position.y=.025;g.add(halo);
  const spotlight=new THREE.SpotLight(e.color,16,8,Math.PI/5,.7,1.5);spotlight.position.set(0,4.8,0);spotlight.target.position.set(0,0,0);g.add(spotlight,spotlight.target);
  g.position.set(...e.pos);g.rotation.y=e.kind==='casing'?.65:e.kind==='phone'?.35:0;scene.add(g);items.push({group:g,data:e,found:false,spotlight});
 }
 function syncEvidenceHud(){
 const nodes=document.querySelectorAll('.evidence-node');
 nodes.forEach((node,index)=>node.classList.toggle('secured',!!items[index]?.found));
}
let yaw=0,pitch=-.12,keys={},move={forward:0,back:0,left:0,right:0},started=false,remaining=14400,last=performance.now(),toastTimer,missionState='active';
const extraction=new THREE.Group();
const extractRing=new THREE.Mesh(new THREE.TorusGeometry(1.35,.055,10,48),new THREE.MeshBasicMaterial({color:0x65c9a7}));extractRing.rotation.x=Math.PI/2;extractRing.position.y=.12;extraction.add(extractRing);
const extractBeam=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,3.4,8),new THREE.MeshBasicMaterial({color:0x65c9a7,transparent:true,opacity:.35}));extractBeam.position.y=1.7;extraction.add(extractBeam);extraction.position.set(-2,0,-8);extraction.visible=false;scene.add(extraction);

/* ACT II PLAYABLE SET — KEFLAVIK HANGAR 885 */
let inHangar=false,hangarCaseFound=false,hangarFlightLogFound=false;
const hangarOrigin=new THREE.Vector3(0,0,-300);
const hangarSet=new THREE.Group();scene.add(hangarSet);
const hangarFloor=mat(0x343a3d,.82),hangarWall=mat(0x4a5358,.9),hangarRib=mat(0x697176,.7),hazard=mat(0xb68b45,.75);
function hangarBox(w,h,d,material,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;hangarSet.add(o);return o}
hangarBox(54,.45,74,hangarFloor,0,-.25,-300);
hangarBox(54,17,.6,hangarWall,0,8.5,-337);
hangarBox(.6,17,74,hangarWall,-27,8.5,-300);hangarBox(.6,17,74,hangarWall,27,8.5,-300);
hangarBox(54,17,.6,hangarWall,0,8.5,-263);
for(let x=-24;x<=24;x+=6){hangarBox(.32,16,.38,hangarRib,x,8,-336.55);hangarBox(.32,16,.38,hangarRib,x,8,-263.45)}
for(let z=-330;z<=-270;z+=10){hangarBox(53,.18,.22,hazard,0,.02,z)}
// C-32A-inspired static aircraft silhouette; intentionally stylized game asset.
const aircraft=new THREE.Group();hangarSet.add(aircraft);aircraft.position.set(1,0,-309);
const fuselage=new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.55,22,18),mat(0xd6d8d6,.48));fuselage.rotation.x=Math.PI/2;fuselage.position.y=4.1;aircraft.add(fuselage);
const nose=new THREE.Mesh(new THREE.ConeGeometry(1.35,4,18),mat(0xd6d8d6,.48));nose.rotation.x=-Math.PI/2;nose.position.set(0,4.1,-12.5);aircraft.add(nose);
const wing=new THREE.Mesh(new THREE.BoxGeometry(38,.28,5.2),mat(0xb9c0c2,.55));wing.position.set(0,4,-1);aircraft.add(wing);
const tailWing=new THREE.Mesh(new THREE.BoxGeometry(14,.22,2.4),mat(0xb9c0c2,.55));tailWing.position.set(0,5.1,9);aircraft.add(tailWing);
const fin=new THREE.Mesh(new THREE.BoxGeometry(.35,4.4,4),mat(0x263d55,.5));fin.position.set(0,6.6,9);aircraft.add(fin);
for(const x of [-5,5]){const engine=new THREE.Mesh(new THREE.CylinderGeometry(.7,.85,4.6,12),mat(0x59646b,.5));engine.rotation.x=Math.PI/2;engine.position.set(x,3.2,-1);aircraft.add(engine)}
// Sealed continuity courier case and a separate flight-data console.
const courierCase=new THREE.Group();courierCase.position.set(-14,0,-292);hangarSet.add(courierCase);
const caseBody=new THREE.Mesh(new THREE.BoxGeometry(2.1,1.25,1.5),mat(0x555e60,.42));caseBody.position.y=.75;courierCase.add(caseBody);
const caseBand=new THREE.Mesh(new THREE.BoxGeometry(2.18,.16,1.56),hazard);caseBand.position.y=.75;courierCase.add(caseBand);
const flightConsole=hangarBox(2.4,1.3,1.2,mat(0x27343b),13,.65,-292);
const flightScreen=hangarBox(1.8,.75,.08,mat(0x174e50),13,1.55,-292.62);
const hangarLight=new THREE.PointLight(0xe0d4bd,100,80,2);hangarLight.position.set(0,14,-300);hangarSet.add(hangarLight);
const hangarDoor=hangarBox(18,12,.4,mat(0x222d33),0,6,-336.6);
const hangarLabelCanvas=document.createElement('canvas');hangarLabelCanvas.width=512;hangarLabelCanvas.height=96;const hl=hangarLabelCanvas.getContext('2d');hl.fillStyle='#18232b';hl.fillRect(0,0,512,96);hl.fillStyle='#e0c18a';hl.font='bold 34px Arial';hl.textAlign='center';hl.fillText('HANGAR 885 / KEFLAVIK',256,62);
const hangarLabel=new THREE.Mesh(new THREE.PlaneGeometry(12,2.2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(hangarLabelCanvas)}));hangarLabel.position.set(0,11,-336.25);hangarSet.add(hangarLabel);
function enterHangar(){
 $('#chapterBriefing').classList.remove('visible');inHangar=true;started=true;missionState='active';
 player.position.set(0,0,-325);player.rotation.y=0;yaw=0;pitch=-.08;player.visible=true;
 $('#objective').textContent='Inspect the diverted aircraft, recover the sealed continuity case and examine the flight-data console.';
 $('#count').textContent='0';$('#progress').style.width='0%';
 $('#intel').innerHTML='<div class="eyebrow">ICELAND FIELD INTELLIGENCE</div><p>KEFLAVIK ARRIVAL — 06:58 GMT</p><p>Air Force Two has been diverted. Identify what was brought into Hangar 885.</p>';
 remaining=3*3600+46*60;$('#clock').textContent='03:46:00';saveGame();notify('ACT II — KEFLAVIK HANGAR 885');
}

const $=s=>document.querySelector(s);
function notify(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2200)}
function updateInteractionHint(){
 const hint=$('#interactionPrompt');if(!hint)return;let label='';
 if(inHangar){const p=player.position;if(!hangarCaseFound&&p.distanceTo(courierCase.position)<4)label='E — SECURE CONTINUITY CASE';else if(hangarCaseFound&&!hangarFlightLogFound&&p.distanceTo(new THREE.Vector3(13,0,-292))<4)label='E — EXAMINE FLIGHT-DATA CONSOLE';else if(p.distanceTo(aircraft.position)<13)label='AIR FORCE TWO — INSPECT AIRCRAFT';}else if(insideAnnex){const p=player.position;
  if(!annexCardFound&&p.distanceTo(new THREE.Vector3(-5.2,0,1.8))<3.2)label='E — TAKE ACCESS CARD';
  else if(!annexDossierFound&&p.distanceTo(new THREE.Vector3(0,0,-1.8))<3.4)label='E — EXAMINE DOSSIER';
  else if(!caseBoardReviewed&&p.distanceTo(new THREE.Vector3(-4.4,0,-7.0))<3.8)label='E — REVIEW CASE BOARD';
  else if(!archiveCodeFound&&p.distanceTo(new THREE.Vector3(5.7,0,-7.1))<3.1)label='E — ACCESS TERMINAL';
  else if(!archiveUnlocked&&p.distanceTo(new THREE.Vector3(5.7,0,-5.7))<3.6)label='E — USE ARCHIVE KEYPAD';
  else if(archiveUnlocked&&!archiveFileFound&&p.distanceTo(new THREE.Vector3(5.7,0,-5.7))<3.6)label='E — TAKE ARCHIVE FILE';
  else if(p.length()<3.4)label='G — EXIT RECORDS ANNEX';
 }else if(!driving){let best=3.0;for(const it of items){if(it.found)continue;const d=player.position.distanceTo(it.group.position);if(d<best){best=d;label='E — SECURE '+it.data.name}}
  const dd=player.position.distanceTo(annexDoor);if(dd<5.5&&dd<best)label='G — ENTER FEDERAL RECORDS';
  if(extraction.visible&&player.position.distanceTo(extraction.position)<4)label='EXTRACTION POINT';
 }
 hint.textContent=label;hint.classList.toggle('visible',!!label);
}

const SAVE_KEY='fourth-clause-mission-save-v1';
let saveClock=0,hasSavedGame=false,extractionSceneActive=false;
const extractionBeats=[{speaker:'RADIO — UNKNOWN CALLSIGN',line:'Cole, this is Vance. We have your signal. Confirm the evidence is secured.'},{speaker:'COLE MERCER',line:'Three field traces and the 4.12(b) authorization. The routing was approved before the convoy was hit.'},{speaker:'RADIO — VANCE',line:'Do not transmit the file. Bring it in person. You have no idea who signed that authorization.'},{speaker:'COLE MERCER',line:'Then I will find out. Mercer out.'}];
let extractionBeat=0;
function saveGame(){
 try{
  const state={version:2,remaining,player:[player.position.x,player.position.y,player.position.z],yaw,pitch,insideAnnex,annexReturn:[annexReturn.x,annexReturn.y,annexReturn.z],evidence:items.map(it=>it.found),annexDossierFound,annexCardFound,archiveCodeFound,archiveUnlocked,archiveFileFound,caseBoardReviewed,inHangar,hangarCaseFound,hangarFlightLogFound,missionState};
  localStorage.setItem(SAVE_KEY,JSON.stringify(state));hasSavedGame=true;
 }catch(err){console.warn('Save unavailable',err)}
}
function loadGame(){
 try{
  const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
  const state=JSON.parse(raw);if(!state||![1,2].includes(state.version)||!Array.isArray(state.evidence))return false;
  remaining=Number.isFinite(state.remaining)?Math.max(0,state.remaining):14400;
  if(Array.isArray(state.player)&&state.player.length===3)player.position.set(...state.player);
  yaw=Number.isFinite(state.yaw)?state.yaw:0;pitch=Number.isFinite(state.pitch)?state.pitch:-.12;
  insideAnnex=!!state.insideAnnex;annexInterior.visible=insideAnnex;
  inHangar=state.version>=2&&!!state.inHangar;hangarSet.visible=true;
  hangarCaseFound=state.version>=2&&!!state.hangarCaseFound;hangarFlightLogFound=state.version>=2&&!!state.hangarFlightLogFound;
  courierCase.visible=!hangarCaseFound;flightScreen.material=new THREE.MeshStandardMaterial({color:hangarFlightLogFound?0x1b765b:0x17333b,emissive:hangarFlightLogFound?0x28bd83:0x1b6973,emissiveIntensity:.65});
  if(Array.isArray(state.annexReturn)&&state.annexReturn.length===3)annexReturn.set(...state.annexReturn);
  state.evidence.forEach((found,i)=>{if(items[i]){items[i].found=!!found;items[i].group.visible=!found}});
  annexDossierFound=!!state.annexDossierFound;annexCardFound=!!state.annexCardFound;archiveCodeFound=!!state.archiveCodeFound;archiveUnlocked=!!state.archiveUnlocked;archiveFileFound=!!state.archiveFileFound;caseBoardReviewed=!!state.caseBoardReviewed;
  dossier.visible=!annexDossierFound;dossierGlow.visible=!annexDossierFound;accessCard.visible=!annexCardFound;cardGlow.visible=!annexCardFound;
  archiveDoor.visible=!archiveUnlocked;archivePanel.material=mat(archiveUnlocked?0x58a9a0:0x253b43);
  archiveFolder.visible=!archiveFileFound;archiveLamp.visible=!archiveFileFound;
  monitorScreen.material=new THREE.MeshStandardMaterial({color:archiveCodeFound?0x174b3b:0x17333b,emissive:archiveCodeFound?0x2cba77:0x1b6973,emissiveIntensity:.65});
  const count=items.filter(it=>it.found).length;$('#count').textContent=count;$('#progress').style.width=(count/3*100)+'%';syncEvidenceHud();
  extraction.visible=count===3&&archiveFileFound&&caseBoardReviewed;$('#objective').textContent=archiveFileFound?'The archive file is secured. Return to the convoy extraction point.':archiveUnlocked?'Archive unlocked. Retrieve the sealed 4.12(b) file.':archiveCodeFound?'Access sequence recovered. Enter 0412 at the archive keypad.':annexCardFound?'Access card recovered. Decrypt the terminal and unlock the archive.':count===3?'Evidence secured. Continue the records annex investigation.':'Search the incident perimeter. Secure all three evidence items.';
  missionState='active';
  if(inHangar){insideAnnex=false;annexInterior.visible=false;extraction.visible=false;$('#objective').textContent=hangarFlightLogFound?'Flight record recovered. The Iceland diversion was pre-authorized. Chapter 2 investigation complete.':hangarCaseFound?'Case secured. Examine the aircraft flight-data console for the diversion record.':'Inspect the diverted aircraft, recover the sealed continuity case and examine the flight-data console.';$('#intel').innerHTML='<div class="eyebrow">ICELAND FIELD INTELLIGENCE</div><p>KEFLAVIK ARRIVAL — 06:58 GMT</p><p>Air Force Two has been diverted. Identify what was brought into Hangar 885.</p>';if(hangarCaseFound)$('#intel').innerHTML+='<p>✓ SEALED CONTINUITY CASE — Courier seal is intact.</p>';if(hangarFlightLogFound)$('#intel').innerHTML+='<p>✓ FLIGHT-DATA EXTRACT — The diversion was entered before arrival.</p>';}
  player.visible=!driving;hasSavedGame=true;return true;
 }catch(err){console.warn('Save could not be loaded',err);return false}
}

function interact(){if(!started)return;if(inHangar){const p=player.position;if(!hangarCaseFound&&p.distanceTo(courierCase.position)<3.6){hangarCaseFound=true;courierCase.visible=false;$('#intel').innerHTML+='<p>✓ SEALED CONTINUITY CASE — Courier seal is intact. The case is addressed to the Vice President’s continuity liaison.</p>';$('#objective').textContent='Case secured. Examine the aircraft flight-data console for the diversion record.';notify('CONTINUITY CASE SECURED');return}if(hangarCaseFound&&!hangarFlightLogFound&&p.distanceTo(new THREE.Vector3(13,0,-292))<3.8){hangarFlightLogFound=true;flightScreen.material=new THREE.MeshStandardMaterial({color:0x1b765b,emissive:0x28bd83,emissiveIntensity:.8});$('#intel').innerHTML+='<p>✓ FLIGHT-DATA EXTRACT — The diversion was entered as an avionics fault before the aircraft reached Iceland. The crew’s recorded fault does not match the arrival log.</p>';$('#objective').textContent='Flight record recovered. The Iceland diversion was pre-authorized. Chapter 2 investigation complete.';notify('DIVERSION RECORD RECOVERED');return}if(p.distanceTo(aircraft.position)<13){notify('AIR FORCE TWO — Inspect the aircraft and locate the sealed case.');return}notify('NO INTERACTION IN REACH');return}if(insideAnnex){const p=player.position;if(!annexCardFound&&p.distanceTo(new THREE.Vector3(-5.2,0,1.8))<2.5){annexCardFound=true;accessCard.visible=false;cardGlow.visible=false;$('#intel').innerHTML+='<p>✓ TEMPORARY ACCESS CARD — Records annex credentials recovered.</p>';$('#objective').textContent='Access card recovered. Unlock the restricted archive door.';notify('ACCESS CARD RECOVERED');return}if(!caseBoardReviewed&&p.distanceTo(new THREE.Vector3(-4.4,0,-7.0))<3.4){if(items.some(it=>!it.found)){notify('CASE BOARD INCOMPLETE — RECOVER ALL THREE FIELD EVIDENCE ITEMS');return}if(!archiveFileFound){notify('CASE BOARD INCOMPLETE — SECURE ARCHIVE FILE 4.12(b)');return}caseBoardReviewed=true;boardLines.visible=true;$('#intel').innerHTML+='<p>✓ CASE BOARD ANALYSIS — The roadside access event, Meridian routing trace and pre-incident 4.12(b) authorization form a single chain. The incident was prepared from inside the continuity system.</p>';$('#objective').textContent='Case analysis complete. Return to the convoy extraction point.';extraction.visible=true;notify('EVIDENCE CORRELATED — EXTRACTION AVAILABLE');return}if(!archiveCodeFound&&p.distanceTo(new THREE.Vector3(5.7,0,-7.1))<2.8){if(!annexCardFound){notify('TERMINAL LOCKED — ACCESS CARD REQUIRED');return}if(!annexDossierFound){notify('TERMINAL DATA CORRUPT — RECOVER THE DESK DOSSIER');return}archiveCodeFound=true;monitorScreen.material=new THREE.MeshStandardMaterial({color:0x174b3b,emissive:0x2cba77,emissiveIntensity:.8});$('#intel').innerHTML+='<p>✓ TERMINAL DECRYPTED — Archive access sequence recovered: 0412. It matches the continuity clause reference.</p>';$('#objective').textContent='Access sequence recovered. Enter 0412 at the archive keypad.';notify('ARCHIVE CODE RECOVERED: 0412');return}if(!archiveUnlocked&&p.distanceTo(new THREE.Vector3(5.7,0,-5.7))<3.3){if(!annexCardFound){notify('ARCHIVE LOCKED — ACCESS CARD REQUIRED');return}if(!archiveCodeFound){notify('KEYPAD REQUIRES THE CODE — CHECK THE TERMINAL');return}archiveUnlocked=true;archiveDoor.visible=false;archivePanel.material=mat(0x58a9a0);$('#objective').textContent='Archive unlocked. Retrieve the sealed 4.12(b) file.';$('#intel').innerHTML+='<p>✓ ARCHIVE SECURITY — Keypad accepted code 0412. Access event logged.</p>';notify('ARCHIVE ACCESS GRANTED');return}if(archiveUnlocked&&!archiveFileFound&&p.distanceTo(new THREE.Vector3(5.7,0,-5.7))<3.3){archiveFileFound=true;archiveFolder.visible=false;archiveLamp.visible=false;$('#intel').innerHTML+='<p>✓ ARCHIVE FILE 4.12(b) — A routing authorization was filed before the convoy incident.</p>';$('#objective').textContent=items.every(it=>it.found)?'Archive file secured. Review the case board in the annex.':'Archive file secured. Recover the remaining roadside evidence.';notify('ARCHIVE FILE SECURED');return}if(!annexDossierFound&&p.distanceTo(new THREE.Vector3(0,0,-1.8))<3.2){annexDossierFound=true;dossier.visible=false;dossierGlow.visible=false;$('#intel').innerHTML+='<p>✓ ANNEX DOSSIER — Section 4.12(b) continuity routing references a sealed authorization chain.</p>';$('#objective').textContent='Dossier recovered. Find the access card, then enter the archive code 0412.';notify('CLASSIFIED DOSSIER RECOVERED');return}notify('NO AVAILABLE INTERACTION — CHECK THE DESK AND ARCHIVE');return}let nearest=null,dist=2.7;for(const it of items){if(it.found)continue;let d=player.position.distanceTo(it.group.position);if(d<dist){nearest=it;dist=d}}if(!nearest){notify('NO EVIDENCE IN REACH');return}nearest.found=true;nearest.group.visible=false;let n=items.filter(x=>x.found).length;$('#count').textContent=n;$('#progress').style.width=(n/3*100)+'%';syncEvidenceHud();let p=document.createElement('p');p.textContent='✓ '+nearest.data.name+' — '+nearest.data.detail;$('#intel').append(p);notify('EVIDENCE SECURED: '+nearest.data.name);if(n===3){$('#objective').textContent=archiveFileFound?'Review the case board in the annex, then extract.':'Evidence secured. Finish the records annex investigation.';extraction.visible=archiveFileFound&&caseBoardReviewed;notify('FIELD EVIDENCE COMPLETE')}}
function beginExtractionScene(){
 if(extractionSceneActive||missionState!=='active')return;
 extractionSceneActive=true;started=false;extractionBeat=0;
 $('#extractionScene').classList.add('visible');
 $('#sceneSpeaker').textContent=extractionBeats[0].speaker;
 $('#sceneLine').textContent=extractionBeats[0].line;
 $('#sceneProgress').textContent='01 / 04';
}
function advanceExtractionScene(){
 if(!extractionSceneActive)return;
 extractionBeat++;
 if(extractionBeat>=extractionBeats.length){
  extractionSceneActive=false;$('#extractionScene').classList.remove('visible');
  finishMission(true);return;
 }
 const beat=extractionBeats[extractionBeat];
 $('#sceneSpeaker').textContent=beat.speaker;$('#sceneLine').textContent=beat.line;
 $('#sceneProgress').textContent=String(extractionBeat+1).padStart(2,'0')+' / 04';
}
function finishMission(success){if(missionState!=='active')return;missionState=success?'complete':'failed';saveGame();started=false;$('#endTitle').textContent=success?'OPERATION COMPLETE':'WINDOW EXPIRED';$('#endCopy').textContent=success?'Cole reached the extraction point. The evidence is secured, but the authorization trail points deeper inside the continuity system.':'The statutory window expired before Cole could complete the operation.';$('#end').classList.add('visible');$('#nextChapterButton').style.display=success?'inline-flex':'none';}
async function requestLandscapeMode(){
 // Mobile browsers require a user gesture before fullscreen/orientation locking.
 try{if(document.documentElement.requestFullscreen&&!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch(e){console.info('Fullscreen unavailable; continuing in browser.',e)}
 try{if(screen.orientation?.lock)await screen.orientation.lock('landscape')}catch(e){console.info('Landscape lock unavailable; rotate device manually.',e)}
}
const restored=loadGame();$('#begin').textContent=restored?'RESUME OPERATION':'ENTER OPERATION';$('#begin').addEventListener('click',async()=>{
 // Start immediately on the tap; never leave the launch card blocking the game
 // while a mobile browser decides whether to grant fullscreen/orientation lock.
 started=true;$('#start').style.display='none';
 await requestLandscapeMode();
 // Do not request Pointer Lock here: fullscreen/orientation awaits above can
 // consume the browser's user-gesture activation and reject the request.
 // Desktop pointer lock remains available from the direct canvas click handler.
 notify(restored?'SAVE RESTORED':'OPERATION STARTED')
});
$('#sceneContinue').addEventListener('click',advanceExtractionScene);
$('#nextChapterButton').addEventListener('click',()=>{$('#end').classList.remove('visible');$('#chapterBriefing').classList.add('visible')});
$('#closeBriefing').addEventListener('click',()=>$('#chapterBriefing').classList.remove('visible'));
$('#startHangar').addEventListener('click',enterHangar);
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')interact();if(e.code==='KeyF')toggleVehicle();if(e.code==='KeyG')toggleAnnex()});
document.addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('click',()=>{if(started&&!mobileDevice&&document.pointerLockElement!==canvas){try{const lock=canvas.requestPointerLock?.();if(lock&&typeof lock.catch==='function')lock.catch(e=>console.info('Pointer Lock unavailable; mouse look disabled.',e))}catch(e){console.info('Pointer Lock unavailable; mouse look disabled.',e)}}});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){yaw-=e.movementX*.002;pitch=Math.max(-.65,Math.min(.35,pitch-e.movementY*.0015))}});

let cameraTouch=null;
canvas.style.touchAction='none';
canvas.addEventListener('pointerdown',e=>{
 if(!mobileDevice||!started||e.pointerType!=='touch')return;
 cameraTouch={id:e.pointerId,x:e.clientX,y:e.clientY};
 try{canvas.setPointerCapture(e.pointerId)}catch(_){}
});
canvas.addEventListener('pointermove',e=>{
 if(!cameraTouch||cameraTouch.id!==e.pointerId)return;
 const dx=e.clientX-cameraTouch.x,dy=e.clientY-cameraTouch.y;
 cameraTouch.x=e.clientX;cameraTouch.y=e.clientY;
 yaw-=dx*.006;
 pitch=Math.max(-.65,Math.min(.35,pitch+dy*.004));
});
function releaseCameraTouch(e){if(cameraTouch&&(!e||cameraTouch.id===e.pointerId))cameraTouch=null}
canvas.addEventListener('pointerup',releaseCameraTouch);
canvas.addEventListener('pointercancel',releaseCameraTouch);
window.addEventListener('blur',()=>releaseCameraTouch());

// Mobile controls: capture each pointer so a held direction cannot be lost
// when the finger drifts outside the button or the browser attempts a gesture.
const activePointers=new Map();
document.querySelectorAll('[data-move]').forEach(b=>{
 const k=b.dataset.move;
 const release=e=>{
  if(e){e.preventDefault();activePointers.delete(e.pointerId)}
  move[k]=[...activePointers.values()].includes(k)?1:0;
 };
 b.addEventListener('pointerdown',e=>{
  e.preventDefault();
  b.setPointerCapture?.(e.pointerId);
  activePointers.set(e.pointerId,k);
  move[k]=1;
 });
 b.addEventListener('pointerup',release);
 b.addEventListener('pointercancel',release);
 b.addEventListener('lostpointercapture',release);
});
// Clear stuck movement if Android interrupts a touch stream or the app loses focus.
function clearMobilePointers(){
 activePointers.clear();
 for(const k of ['forward','back','left','right'])move[k]=0;
}
window.addEventListener('blur',clearMobilePointers);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearMobilePointers()});
document.addEventListener('contextmenu',e=>{if(e.target.closest('#game'))e.preventDefault()});
const joystick=$('#joystick'),joystickKnob=$('#joystickKnob');let joystickPointer=null;
function resetJoystick(){joystickPointer=null;move.forward=move.back=move.left=move.right=0;joystickKnob.style.transform='translate(-50%,-50%)'}
function updateJoystick(e){const r=joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,limit=r.width*.34;let dx=e.clientX-cx,dy=e.clientY-cy;const len=Math.hypot(dx,dy);if(len>limit){dx=dx/len*limit;dy=dy/len*limit}joystickKnob.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';const nx=dx/limit,ny=dy/limit;move.left=nx<-.16?Math.min(1,-nx):0;move.right=nx>.16?Math.min(1,nx):0;move.forward=ny<-.16?Math.min(1,-ny):0;move.back=ny>.16?Math.min(1,ny):0}
joystick.addEventListener('pointerdown',e=>{e.preventDefault();joystickPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);updateJoystick(e)});joystick.addEventListener('pointermove',e=>{if(e.pointerId===joystickPointer){e.preventDefault();updateJoystick(e)}});joystick.addEventListener('pointerup',e=>{if(e.pointerId===joystickPointer)resetJoystick()});joystick.addEventListener('pointercancel',resetJoystick);joystick.addEventListener('lostpointercapture',resetJoystick);
$('#touchInteract').addEventListener('pointerdown',e=>{e.preventDefault();if(driving)toggleVehicle();else if(nearestCar())toggleVehicle();else if(!insideAnnex&&player.position.distanceTo(annexDoor)<5.5)toggleAnnex();else interact()});
let perfWindowStart=performance.now(),perfFrames=0,perfLastReport=0;
function animate(now){perfFrames++;if(now-perfLastReport>=5000){const elapsed=now-perfWindowStart;const snapshot={fps:Number((perfFrames*1000/elapsed).toFixed(1)),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};window.__FOURTH_CLAUSE_PERF__=snapshot;console.info('[FOURTH_CLAUSE_PERF]',JSON.stringify(snapshot));perfWindowStart=now;perfFrames=0;perfLastReport=now;}let dt=Math.min((now-last)/1000,.05);last=now;if(playerAnimation){const moving=keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||move.forward||move.back||move.left||move.right;playerAnimation.play(keys.KeyR?'aim':keys.ShiftLeft||keys.ShiftRight?'sprint':moving?'walk':'idle');playerAnimation.update(dt)}for(let i=0;i<rainCount;i++){const y=i*3+1;rainPositions[y]-=dt*18;if(rainPositions[y]<.15){rainPositions[y]=24;rainPositions[i*3]=(Math.random()-.5)*90;rainPositions[i*3+2]=(Math.random()-.5)*130;}}rainGeometry.attributes.position.needsUpdate=true;if(started&&missionState==='active'){saveClock+=dt;if(saveClock>=3){saveClock=0;saveGame()}remaining=Math.max(0,remaining-dt);if(remaining<=0){finishMission(false)}let s=Math.floor(remaining);$('#clock').textContent=[Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(v=>String(v).padStart(2,'0')).join(':');let f=(keys.KeyW||keys.ArrowUp||move.forward?1:0)-(keys.KeyS||keys.ArrowDown||move.back?1:0),r=(keys.KeyD||keys.ArrowRight||move.right?1:0)-(keys.KeyA||keys.ArrowLeft||move.left?1:0);const beforeX=player.position.x,beforeZ=player.position.z;let dir=new THREE.Vector3(r,0,-f);if(driving&&activeCar){const throttle=f;const steer=r;carSpeed=THREE.MathUtils.clamp(carSpeed+throttle*dt*12,-9,18);carSpeed*=Math.pow(.94,dt*60);carYaw-=steer*dt*1.6*(Math.abs(carSpeed)/18);activeCar.rotation.y=carYaw;activeCar.rotation.z=-steer*.045;for(const wheel of activeCar.userData.wheelNodes||[])wheel.rotation.x+=dt*carSpeed*.65;activeCar.position.x+=Math.sin(carYaw)*carSpeed*dt;activeCar.position.z-=Math.cos(carYaw)*carSpeed*dt;player.position.copy(activeCar.position)}else if(dir.lengthSq()>0){dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);player.position.addScaledVector(dir,dt*6);player.rotation.y=Math.atan2(-dir.x,-dir.z)}const nextX=THREE.MathUtils.clamp(player.position.x,insideAnnex?-7.7:inHangar?-23:-CITY_LIMIT,insideAnnex?7.7:inHangar?23:CITY_LIMIT),nextZ=THREE.MathUtils.clamp(player.position.z,insideAnnex?-7.1:inHangar?-333:-CITY_LIMIT,insideAnnex?7.15:inHangar?-267:CITY_LIMIT);
 const blocked=!insideAnnex&&!inHangar&&(cityObstacles.some(o=>nextX>o.minX&&nextX<o.maxX&&nextZ>o.minZ&&nextZ<o.maxZ)||(!driving&&vehicleObstacles.some(o=>o.group.visible&&Math.abs(nextX-o.group.position.x)<o.halfX+.42&&Math.abs(nextZ-o.group.position.z)<o.halfZ+.42)));
 if(!blocked){player.position.x=nextX;player.position.z=nextZ;if(driving&&activeCar)activeCar.position.set(nextX,0,nextZ)}else{player.position.x=beforeX;player.position.z=beforeZ;if(driving&&activeCar){activeCar.position.set(beforeX,0,beforeZ);carSpeed=0}}
 updateTrafficSignals(now);
 traffic.forEach(v=>{v.group.position.z+=dt*v.speed*v.direction;if(v.group.position.z>235)v.group.position.z=-235;if(v.group.position.z< -235)v.group.position.z=235;for(const wheel of v.group.userData.wheelNodes||[])wheel.rotation.x+=dt*v.speed*.65;});
 pedestrians.forEach(p=>{p.group.position.z=p.originZ+Math.sin(now*.00035+p.phase)*3.5;p.group.position.x=p.originX+Math.sin(now*.00022+p.phase)*.8;});
 items.forEach(it=>{if(!it.found&&it.spotlight)it.spotlight.intensity=14+Math.sin(now*.003)*2});if(extraction.visible){extraction.rotation.y+=dt*.35;if(player.position.distanceTo(extraction.position)<2.8){beginExtractionScene()}}}let target=new THREE.Vector3(player.position.x,insideAnnex?1.5:inHangar?2:driving?2.2:1.5,player.position.z);let offset=new THREE.Vector3(0,0,insideAnnex?7.2:inHangar?12:driving?12:8.6).applyAxisAngle(new THREE.Vector3(0,1,0),yaw).applyAxisAngle(new THREE.Vector3(1,0,0),pitch);offset.y+=insideAnnex?3.8:inHangar?6.2:driving?6.2:4.4;camera.position.lerp(target.clone().add(offset),.18);const lookAhead=target.clone().add(new THREE.Vector3(0,0,insideAnnex?-1.5:inHangar?-3.5:-8).applyAxisAngle(new THREE.Vector3(0,1,0),yaw).applyAxisAngle(new THREE.Vector3(1,0,0),pitch));camera.lookAt(lookAhead);updateInteractionHint();if(composer)composer.render();else renderer.render(scene,camera)}

/* OFFICIAL DC GIS IMPORT — real road centerlines and 2023 roof footprints.
   Coordinates are transformed into the game's local Washington projection. */
const dcGISStatus=document.createElement('div');
dcGISStatus.id='dcGISStatus';dcGISStatus.textContent='DC GIS';
Object.assign(dcGISStatus.style,{position:'absolute',left:'8px',bottom:'6px',zIndex:'1',padding:'2px 4px',background:'transparent',border:'0',color:'#aebbc455',font:'7px monospace',letterSpacing:'.04em',pointerEvents:'none'});
document.querySelector('#game')?.appendChild(dcGISStatus);
const DC_ORIGIN={lon:-77.0365,lat:38.8977};
const DC_SCALE=.04;
function dcLocal(lon,lat){
 const x=(lon-DC_ORIGIN.lon)*Math.cos(DC_ORIGIN.lat*Math.PI/180)*111320*DC_SCALE;
 const z=-(lat-DC_ORIGIN.lat)*111320*DC_SCALE;
 return [x,z];
}
async function loadOfficialDcGIS(){
 try{
  const bbox='-77.08,38.85,-76.99,38.94';
  const roadUrl='https://maps2.dcgis.dc.gov/arcgis/rest/services/DCGIS_APPS/DDOT_TOPS/MapServer/5/query?where=1%3D1&geometry='+encodeURIComponent(bbox)+'&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=ROUTENAME%2CROADTYPE%2CTOTALCROSSSECTIONWIDTH%2CSIDEWALK_IB_WIDTH%2CSIDEWALK_OB_WIDTH&returnGeometry=true&outSR=4326&f=geojson&resultRecordCount=1800';
  const buildingUrl='https://maps2.dcgis.dc.gov/arcgis/rest/services/DCGIS_DATA/Planimetrics_2023/MapServer/1/query?where=1%3D1&geometry='+encodeURIComponent(bbox)+'&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=DESCRIPTION&returnGeometry=true&outSR=4326&f=geojson&resultRecordCount=900';
  const [roadsResponse,buildingsResponse]=await Promise.all([fetch(roadUrl),fetch(buildingUrl)]);
  if(!roadsResponse.ok||!buildingsResponse.ok)throw new Error('DC GIS request failed');
  const [roads,buildings]=await Promise.all([roadsResponse.json(),buildingsResponse.json()]);
  if(roads.error||buildings.error)throw new Error('DC GIS returned a service error');
  const roadPositions=[],sidewalkPositions=[],alleyPositions=[];
  for(const feature of (roads.features||[])){
   const props=feature.properties||{},roadType=String(props.ROADTYPE||'');
   const paths=feature.geometry?.coordinates||[];
   for(const path of paths)for(let i=1;i<path.length;i++){
    const a=dcLocal(path[i-1][0],path[i-1][1]),b=dcLocal(path[i][0],path[i][1]);
    if(Math.abs(a[0])>CITY_LIMIT||Math.abs(a[1])>CITY_LIMIT||Math.abs(b[0])>CITY_LIMIT||Math.abs(b[1])>CITY_LIMIT)continue;
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.025)continue;
    const nx=-dz/len,nz=dx/len;
    const crossSection=Number(props.TOTALCROSSSECTIONWIDTH)||12;
    const halfWidth=THREE.MathUtils.clamp(crossSection*.5*DC_SCALE,.12,.72);
    const target=roadType==='4'||/alley/i.test(String(props.ROUTENAME||''))?alleyPositions:roadPositions;
    target.push(a[0],.082,a[1],b[0],.082,b[1]);
    // Draw paired sidewalk edges using the roadway's reported cross-section width.
    const sidewalkOffset=halfWidth+.13;
    sidewalkPositions.push(a[0]+nx*sidewalkOffset,.087,a[1]+nz*sidewalkOffset,b[0]+nx*sidewalkOffset,.087,b[1]+nz*sidewalkOffset);
    sidewalkPositions.push(a[0]-nx*sidewalkOffset,.087,a[1]-nz*sidewalkOffset,b[0]-nx*sidewalkOffset,.087,b[1]-nz*sidewalkOffset);
   }
  }
  function addGISLineLayer(positions,color,opacity){
   if(!positions.length)return;
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
   const lines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color,transparent:true,opacity}));
   lines.renderOrder=3;scene.add(lines);
  }
  addGISLineLayer(roadPositions,0x9ba3a1,.86);
  addGISLineLayer(alleyPositions,0x777f7d,.72);
  addGISLineLayer(sidewalkPositions,0xb7b2a5,.62);
  let imported=0;
  for(const feature of (buildings.features||[])){
   if(imported>=520)break;
   const rings=feature.geometry?.coordinates;if(!rings?.length)continue;
   const ring=rings[0];if(ring.length<4)continue;
   const coords=ring.map(p=>dcLocal(p[0],p[1]));
   if(coords.some(p=>Math.abs(p[0])>CITY_LIMIT||Math.abs(p[1])>CITY_LIMIT))continue;
   const shape=new THREE.Shape();shape.moveTo(coords[0][0],-coords[0][1]);
   for(let i=1;i<coords.length;i++)shape.lineTo(coords[i][0],-coords[i][1]);
   shape.closePath();
   const area=Math.abs(coords.reduce((sum,p,i)=>{const q=coords[(i+1)%coords.length];return sum+p[0]*q[1]-q[0]*p[1]},0))/2;
   if(area<.025)continue;
   const minX=Math.min(...coords.map(p=>p[0])),maxX=Math.max(...coords.map(p=>p[0]));
   const minZ=Math.min(...coords.map(p=>p[1])),maxZ=Math.max(...coords.map(p=>p[1]));
   // Replace overlapping procedural blocks so the real roofline is the visible source of truth.
   for(let j=cityObstacles.length-1;j>=0;j--){
    const obstacle=cityObstacles[j];
    if(obstacle.proceduralGroup&&minX<obstacle.maxX&&maxX>obstacle.minX&&minZ<obstacle.maxZ&&maxZ>obstacle.minZ){
     obstacle.proceduralGroup.visible=false;cityObstacles.splice(j,1);
    }
   }
   const height=THREE.MathUtils.clamp(7+Math.sqrt(area)*1.9,7,34);
   const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:1}),mat(imported%5===0?0xaaa397:imported%5===1?0x858b8c:imported%5===2?0x9c9384:imported%5===3?0x747c80:0xb1aa9c,.9));
   mesh.rotation.x=-Math.PI/2;mesh.position.y=.12;mesh.castShadow=false;mesh.receiveShadow=true;scene.add(mesh);
   cityObstacles.push({minX,maxX,minZ,maxZ,officialFootprint:true});imported++;
  }
  dcGISStatus.textContent='WASHINGTON GIS: '+roadPositions.length/6+' ROAD SEGMENTS / '+imported+' BUILDING FOOTPRINTS';
  dcGISStatus.style.borderColor='#6ca58b';
 }catch(error){
  dcGISStatus.textContent='WASHINGTON GIS: OFFLINE — PROCEDURAL MAP ACTIVE';
  dcGISStatus.style.borderColor='#b36d5e';
  console.warn('DC GIS import unavailable; using local map.',error);
 }
}
loadOfficialDcGIS();

renderer.setAnimationLoop(animate);
window.__FOURTH_CLAUSE_READY__=true;
function updateViewport(){const w=innerWidth,h=innerHeight;camera.aspect=Math.max(w,h)/Math.min(w,h);camera.updateProjectionMatrix();renderer.setSize(w,h);if(composer)composer.setSize(w,h);renderer.setPixelRatio(Math.min(devicePixelRatio,mobileDevice?.85:1.5));}
updateViewport();addEventListener('resize',updateViewport);