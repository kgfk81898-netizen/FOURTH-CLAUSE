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
for(let side of [-1,1]){for(let i=0;i<9;i++){let z=-60+i*15;box(8,5+Math.random()*5,9,stone,side*17,3,z);for(let j=0;j<3;j++)box(.7,1.1,.08,glass,side*17-2+j*2,3,z+4.56);}}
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
document.querySelectorAll('[data-move]').forEach(b=>{let k=b.dataset.move;const on=e=>{e.preventDefault();move[k]=1};const off=e=>{e.preventDefault();move[k]=0};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)});
$('#touchInteract').addEventListener('pointerdown',e=>{e.preventDefault();interact()});
function animate(now){requestAnimationFrame(animate);let dt=Math.min((now-last)/1000,.05);last=now;if(started&&missionState==='active'){remaining=Math.max(0,remaining-dt);if(remaining<=0){finishMission(false)}let s=Math.floor(remaining);$('#clock').textContent=[Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(v=>String(v).padStart(2,'0')).join(':');let f=(keys.KeyW||keys.ArrowUp||move.forward?1:0)-(keys.KeyS||keys.ArrowDown||move.back?1:0),r=(keys.KeyD||keys.ArrowRight||move.right?1:0)-(keys.KeyA||keys.ArrowLeft||move.left?1:0);let dir=new THREE.Vector3(r,0,-f);if(dir.lengthSq()>0){dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);player.position.addScaledVector(dir,dt*6);player.rotation.y=Math.atan2(-dir.x,-dir.z)}player.position.x=THREE.MathUtils.clamp(player.position.x,-8,8);player.position.z=THREE.MathUtils.clamp(player.position.z,-55,15);items.forEach(it=>{if(!it.found){it.group.rotation.y+=dt*.8;it.core.position.y=.9+Math.sin(now*.002)*.12}});if(extraction.visible){extraction.rotation.y+=dt*.35;if(player.position.distanceTo(extraction.position)<2.8){finishMission(true)}}}let target=new THREE.Vector3(player.position.x,1.5,player.position.z);let offset=new THREE.Vector3(0,3.1,7.2).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);camera.position.lerp(target.clone().add(offset),.12);camera.lookAt(target.clone().add(new THREE.Vector3(0,.25,0)));renderer.render(scene,camera)}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2))});