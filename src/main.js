import * as THREE from 'three';

const canvas=document.querySelector('#world');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x111c25);
scene.fog=new THREE.FogExp2(0x111c25,.018);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,500);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
scene.add(new THREE.HemisphereLight(0xa9c4d8,0x27301e,2));
const moon=new THREE.DirectionalLight(0xe1e9f2,2.2);moon.position.set(-25,40,15);moon.castShadow=true;scene.add(moon);
const mat=(color,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness});
const asphalt=mat(0x202a30),concrete=mat(0x51595b),stone=mat(0x77756d),dark=mat(0x10171c),glass= new THREE.MeshStandardMaterial({color:0x263b48,metalness:.55,roughness:.25});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),mat(0x18251f));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const road=new THREE.Mesh(new THREE.PlaneGeometry(18,150),asphalt);road.rotation.x=-Math.PI/2;road.position.y=.025;road.receiveShadow=true;scene.add(road);
for(let z=-65;z<70;z+=9){const line=new THREE.Mesh(new THREE.BoxGeometry(.16,.035,4.5),mat(0xc3b98d));line.position.set(0,.06,z);scene.add(line)}
function box(w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}

// WASHINGTON, D.C. EXPANSION — procedural city district around the parkway.
// Landmark silhouettes and street proportions are interpretive game art, not a surveyed replica.
function facadeBuilding(x,z,w,d,h,style=0){
 const palette=[0x85847d,0x777b7b,0x99948a,0x666f73,0xaaa397];
 const shell=mat(palette[style%palette.length],.9),trim=mat(0xb4ad9e,.82);
 box(w,h,d,shell,x,h/2,z);
 // Raised roofline, stone belt courses and a recessed entrance.
 box(w+.35,.38,d+.35,trim,x,h+.12,z);
 box(w+.2,.18,d+.2,trim,x,h*.72,z);
 const cols=Math.max(2,Math.floor(w/1.7)),rows=Math.max(2,Math.floor((h-2)/1.65));
 const winMat=new THREE.MeshStandardMaterial({color:0x263b49,metalness:.25,roughness:.32,emissive:0x101c25});
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const wx=x-w/2+(col+.5)*w/cols, wy=1.45+row*1.55;
  if(wy>h-1)continue;
  box(.72,.92,.055,winMat,wx,wy,z+d/2+.035);
  box(.72,.055,.07,trim,wx,wy-.49,z+d/2+.07);
 }
 // Side elevation windows make the block read as a complete building.
 for(let row=0;row<rows;row++)for(let col=0;col<Math.max(2,Math.floor(d/2.2));col++){
  const wz=z-d/2+(col+.5)*d/Math.max(2,Math.floor(d/2.2));
  box(.055,.9,.72,winMat,x+w/2+.035,1.5+row*1.55,wz);
 }
 // Classical entry bay on selected civic buildings.
 if(style===0||style===2){
  box(w*.34,2.8,.18,trim,x,1.4,z+d/2+.13);
  for(let q=-1;q<=1;q++)box(.22,2.65,.28,trim,x+q*w*.12,1.33,z+d/2+.3);
  box(w*.42,.35,.5,trim,x,2.95,z+d/2+.25);
 }
}
function streetLamp(x,z){
 const pole=mat(0x202a30,.5),glow=new THREE.MeshStandardMaterial({color:0xd7bf88,emissive:0xb68a4d,emissiveIntensity:1.4});
 const p=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,4.4,8),pole);p.position.set(x,2.2,z);scene.add(p);
 const arm=new THREE.Mesh(new THREE.BoxGeometry(.9,.08,.08),pole);arm.position.set(x+.38,4.25,z);scene.add(arm);
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),glow);bulb.position.set(x+.75,4.18,z);scene.add(bulb);
 const light=new THREE.PointLight(0xd9bd89,.7,10,2);light.position.copy(bulb.position);scene.add(light);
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
 for(let x=-8;x<=8;x+=2.2){const stripe=new THREE.Mesh(new THREE.BoxGeometry(1.35,.035,5.5),mat(0xb9b9b2));stripe.position.set(x,.075,z);scene.add(stripe)}
 for(const side of [-1,1])streetLamp(side*12.8,z+5);
}
for(let z=-62;z<=62;z+=16){streetLamp(-12.8,z);streetLamp(12.8,z)}
// A distant neoclassical civic landmark gives the skyline a recognizable D.C. character.
const civic=new THREE.Group();scene.add(civic);civic.position.set(0,0,-78);
const podium=new THREE.Mesh(new THREE.BoxGeometry(25,4,18),mat(0xaaa395));podium.position.y=2;civic.add(podium);
const hall=new THREE.Mesh(new THREE.CylinderGeometry(8,8,8,20),mat(0x9c978b));hall.position.y=8;civic.add(hall);
const dome=new THREE.Mesh(new THREE.SphereGeometry(8,20,12,0,Math.PI*2,0,Math.PI/2),mat(0x777d7b));dome.position.y=12;civic.add(dome);
for(let i=0;i<16;i++){const a=i*Math.PI/8;const col=new THREE.Mesh(new THREE.CylinderGeometry(.24,.3,6,8),mat(0xd0c8b8));col.position.set(Math.cos(a)*8.1,7,Math.sin(a)*8.1);civic.add(col)}
const spire=new THREE.Mesh(new THREE.CylinderGeometry(.18,.32,3,8),mat(0xaaa395));spire.position.y=18.5;civic.add(spire);

function tree(x,z){let trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.25,2.6,7),mat(0x49382a));trunk.position.set(x,1.3,z);scene.add(trunk);let crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.6,1),mat(0x263c32));crown.position.set(x,3.5,z);crown.scale.set(1,1.25,1);crown.castShadow=true;scene.add(crown)}
for(let z=-65;z<70;z+=8){tree(-14-Math.sin(z)*2,z);tree(14+Math.cos(z)*2,z)}
// Parked convoy vehicles: environmental landmarks, not combat targets.
function car(x,z,color){const body=mat(color,.45);box(2.1,.65,4.4,body,x,.75,z);box(1.65,.65,1.9,glass,x,1.35,z-.15);for(let dx of [-.8,.8])for(let dz of [-1.35,1.35]){let w=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.18,12),dark);w.rotation.z=Math.PI/2;w.position.set(x+dx,.4,z+dz);scene.add(w)}}
car(-2,-8,0x11191e);car(2,-15,0x222a30);car(-3,-23,0x343b40);

// Jacob — the interceptor driver. Visual design follows the user's supplied
// reference: young Black man, short dense high-top curls, broad brows, warm
// dark-brown skin, rounded youthful face. This is a stylized prototype mesh;
// replace with a fully rigged scanned/artist-made model in the character pass.
function createJacob(){
 const g=new THREE.Group();
 const skin=mat(0x754a36,.92), jacket=mat(0x171e25,.88), hair=mat(0x171512,.98);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.39,.78,5,10),jacket);
 torso.position.y=1.12;g.add(torso);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,.2,10),skin);
 neck.position.y=1.68;g.add(neck);
 const face=new THREE.Mesh(new THREE.SphereGeometry(.285,20,16),skin);
 face.scale.set(.94,1.08,.9);face.position.y=1.98;g.add(face);
 const curls=new THREE.Mesh(new THREE.SphereGeometry(.31,18,14),hair);
 curls.scale.set(1.02,.72,.98);curls.position.set(0,2.22,-.015);g.add(curls);
 // Subtle brows and eyes keep the face readable at gameplay camera distance.
 for(const x of [-.105,.105]){
  const brow=new THREE.Mesh(new THREE.BoxGeometry(.085,.025,.035),hair);
  brow.position.set(x,2.055,.247);g.add(brow);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.026,8,8),mat(0x171312));
  eye.position.set(x,2.005,.265);g.add(eye);
 }
 for(const x of [-.2,.2]){
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.55,4,8),jacket);
  arm.position.set(x,1.13,0);arm.rotation.z=x<0?-.12:.12;g.add(arm);
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.62,4,8),dark);
  leg.position.set(x*.58,.43,0);g.add(leg);
 }
 g.position.set(3.8,0,-21.4);g.rotation.y=-.35;
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});
 scene.add(g);return g;
}
const jacob=createJacob();
const player=new THREE.Group();scene.add(player);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.85,4,8),mat(0x202b34));torso.position.y=1.2;player.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.25,16,12),mat(0x9b765e));head.position.y=1.95;player.add(head);
const legL=box(.2,.75,.24,mat(0x17212a),-.2,.42,0);const legR=box(.2,.75,.24,mat(0x17212a),.2,.42,0);player.add(legL,legR);player.position.set(0,0,8);
const evidence=[
 {name:'SEALED ENVELOPE',detail:'A sealed envelope recovered from the roadside. The routing mark points to an internal continuity office.',pos:[-5,0,-4],color:0xd2b16b},
 {name:'SECURITY LOG',detail:'A damaged security log records an unexplained access event before the convoy was struck.',pos:[5,0,-19],color:0x78a9c0},
 {name:'MERIDIAN TRACE',detail:'A small data device carries a Meridian routing trace. The chain of custody is now secured.',pos:[-4,0,-35],color:0xb58ad0}
];
const items=[];
for(const e of evidence){let g=new THREE.Group();let core=new THREE.Mesh(new THREE.OctahedronGeometry(.42),new THREE.MeshStandardMaterial({color:e.color,emissive:e.color,emissiveIntensity:.6,metalness:.4}));core.position.y=.9;g.add(core);let ring=new THREE.Mesh(new THREE.TorusGeometry(.7,.035,8,32),new THREE.MeshBasicMaterial({color:e.color}));ring.rotation.x=Math.PI/2;ring.position.y=.08;g.add(ring);g.position.set(...e.pos);scene.add(g);items.push({group:g,data:e,found:false,core})}
let yaw=0,pitch=-.12,keys={},move={forward:0,back:0,left:0,right:0},started=false,remaining=14400,last=performance.now(),toastTimer,missionState='active';
const extraction=new THREE.Group();
const extractRing=new THREE.Mesh(new THREE.TorusGeometry(1.35,.055,10,48),new THREE.MeshBasicMaterial({color:0x65c9a7}));extractRing.rotation.x=Math.PI/2;extractRing.position.y=.12;extraction.add(extractRing);
const extractBeam=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,3.4,8),new THREE.MeshBasicMaterial({color:0x65c9a7,transparent:true,opacity:.35}));extractBeam.position.y=1.7;extraction.add(extractBeam);extraction.position.set(-2,0,-8);extraction.visible=false;scene.add(extraction);
const $=s=>document.querySelector(s);
function notify(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2200)}
function interact(){if(!started)return;let nearest=null,dist=2.7;for(const it of items){if(it.found)continue;let d=player.position.distanceTo(it.group.position);if(d<dist){nearest=it;dist=d}}if(!nearest){notify('NO EVIDENCE IN REACH');return}nearest.found=true;nearest.group.visible=false;let n=items.filter(x=>x.found).length;$('#count').textContent=n;$('#progress').style.width=(n/3*100)+'%';let p=document.createElement('p');p.textContent='✓ '+nearest.data.name+' — '+nearest.data.detail;$('#intel').append(p);notify('EVIDENCE SECURED: '+nearest.data.name);if(n===3){$('#objective').textContent='Evidence secured. Reach the marked extraction point beside the convoy vehicle.';extraction.visible=true;notify('NEW OBJECTIVE — REACH EXTRACTION')}}
function finishMission(success){if(missionState!=='active')return;missionState=success?'complete':'failed';started=false;$('#endTitle').textContent=success?'OPERATION COMPLETE':'WINDOW EXPIRED';$('#endCopy').textContent=success?'Cole secured the evidence and reached the extraction point. The Meridian trail is now in intelligence custody.':'The statutory window expired before Cole could complete the operation.';$('#end').classList.add('visible');}
$('#begin').addEventListener('click',()=>{started=true;$('#start').style.display='none';if(innerWidth>800)renderer.domElement.requestPointerLock?.()});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')interact()});
document.addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('click',()=>{if(started&&innerWidth>800&&document.pointerLockElement!==canvas)canvas.requestPointerLock?.()});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){yaw-=e.movementX*.002;pitch=Math.max(-.65,Math.min(.35,pitch-e.movementY*.0015))}});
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
document.querySelector('.pad').addEventListener('contextmenu',e=>e.preventDefault());
document.querySelector('.pad').addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
$('#touchInteract').addEventListener('pointerdown',e=>{e.preventDefault();interact()});
function animate(now){requestAnimationFrame(animate);let dt=Math.min((now-last)/1000,.05);last=now;if(started&&missionState==='active'){remaining=Math.max(0,remaining-dt);if(remaining<=0){finishMission(false)}let s=Math.floor(remaining);$('#clock').textContent=[Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(v=>String(v).padStart(2,'0')).join(':');let f=(keys.KeyW||keys.ArrowUp||move.forward?1:0)-(keys.KeyS||keys.ArrowDown||move.back?1:0),r=(keys.KeyD||keys.ArrowRight||move.right?1:0)-(keys.KeyA||keys.ArrowLeft||move.left?1:0);let dir=new THREE.Vector3(r,0,-f);if(dir.lengthSq()>0){dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);player.position.addScaledVector(dir,dt*6);player.rotation.y=Math.atan2(-dir.x,-dir.z)}player.position.x=THREE.MathUtils.clamp(player.position.x,-66,66);player.position.z=THREE.MathUtils.clamp(player.position.z,-68,68);items.forEach(it=>{if(!it.found){it.group.rotation.y+=dt*.8;it.core.position.y=.9+Math.sin(now*.002)*.12}});if(extraction.visible){extraction.rotation.y+=dt*.35;if(player.position.distanceTo(extraction.position)<2.8){finishMission(true)}}}let target=new THREE.Vector3(player.position.x,1.5,player.position.z);let offset=new THREE.Vector3(0,3.1,7.2).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);camera.position.lerp(target.clone().add(offset),.12);camera.lookAt(target.clone().add(new THREE.Vector3(0,.25,0)));renderer.render(scene,camera)}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2))});