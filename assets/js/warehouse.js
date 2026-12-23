import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
(()=>{
const canvas=document.querySelector('#warehouse3d');if(!canvas)return;
const loading=document.querySelector('#model-loading');
let renderer,scene,camera,root,drag=false,lastX=0,lastY=0,rotX=-.48,rotY=.72,zoom=1.0;
const groups={structure:new THREE.Group(),fire:new THREE.Group(),sprinkler:new THREE.Group(),smoke:new THREE.Group(),ventilation:new THREE.Group(),cable:new THREE.Group(),water:new THREE.Group(),power:new THREE.Group()};
const mat=(color,roughness=.7,metalness=.1,transparent=false,opacity=1)=>new THREE.MeshStandardMaterial({color,roughness,metalness,transparent,opacity,side:transparent?THREE.DoubleSide:THREE.FrontSide});
const materials={concrete:mat(0xb9bdb3,.9),steel:mat(0x78877d,.55,.65),rack:mat(0x9a8060,.65,.45),floor:mat(0x657168,.9),red:mat(0xe4513e,.35,.5),orange:mat(0xd9a34d,.4,.5),blue:mat(0x69a8c9,.45,.4),white:mat(0xd9ded4,.55,.3),water:mat(0x54a9a0,.4,.45),power:mat(0xf0d78b,.35,.2),detector:mat(0xf0eee4,.4,.1),glass:mat(0x9eb8b0,.3,.2,true,.16),dark:mat(0x202923,.8)};
function box(g,x,y,z,sx,sy,sz,m){const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
function pipe(g,a,b,r,m){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=new THREE.Vector3().subVectors(B,A),mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),10),m);mesh.position.copy(A).add(B).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());mesh.castShadow=true;g.add(mesh);return mesh}
function beam(g,a,b,r,m){return pipe(g,a,b,r,m)}
function point(g,x,y,z,r,m){const o=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),m);o.position.set(x,y,z);g.add(o);return o}
function build(){
scene=new THREE.Scene();scene.background=new THREE.Color(0x1b251e);scene.fog=new THREE.Fog(0x1b251e,45,95);
camera=new THREE.PerspectiveCamera(42,1,.1,180);camera.position.set(34,27,37);
renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
scene.add(new THREE.HemisphereLight(0xe8f0e5,0x29352c,2.1));
const sun=new THREE.DirectionalLight(0xffe7c0,3.2);sun.position.set(-18,34,22);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;scene.add(sun);
const fill=new THREE.DirectionalLight(0x9fc8df,1.1);fill.position.set(20,15,-25);scene.add(fill);
root=new THREE.Group();scene.add(root);Object.values(groups).forEach(g=>root.add(g));
const S=groups.structure,F=groups.fire,SP=groups.sprinkler,SM=groups.smoke,V=groups.ventilation,C=groups.cable,W=groups.water,P=groups.power;
// Плита и разметка склада
box(S,0,-.35,0,38,.7,26,materials.floor);
const grid=new THREE.GridHelper(38,38,0x829084,0x526056);grid.position.y=.02;S.add(grid);
// Наружные колонны, связи и фермы
for(const x of [-18,-12,-6,0,6,12,18])for(const z of [-12,12]){beam(S,[x,.1,z],[x,11.5,z],.17,materials.steel);beam(S,[x,11.5,z],[x+3,11.5,z],.09,materials.steel)}
for(const z of [-12,12])for(const y of [4.5,8,11.5])beam(S,[-18,y,z],[18,y,z],.12,materials.steel);
for(const x of [-18,18])for(const y of [4.5,8,11.5])beam(S,[x,y,-12],[x,y,12],.12,materials.steel);
for(let x=-15;x<=15;x+=6){beam(S,[x,11.5,-12],[x,11.5,12],.11,materials.steel);beam(S,[x,11.5,-12],[x+3,10.6,0],.07,materials.steel);beam(S,[x+3,10.6,0],[x,11.5,12],.07,materials.steel)}
// Мезонин: площадка, стойки, ограждение, лестница
box(S,0,4.35,-3,20,.35,12,materials.concrete);
for(const x of [-10,-5,0,5,10])for(const z of [-9,3])beam(S,[x,.1,z],[x,4.4,z],.13,materials.steel);
for(const x of [-10,-5,0,5,10])beam(S,[x,4.65,-9],[x,4.65,3],.09,materials.steel);
for(const z of [-9,3])beam(S,[-10,4.65,z],[10,4.65,z],.1,materials.steel);
for(let i=0;i<10;i++){const x=-8+i*1.7;beam(S,[x,4.6,3],[x,5.6,3],.045,materials.steel)}
beam(S,[-10,5.6,3],[10,5.6,3],.045,materials.steel);
for(let i=0;i<11;i++){const x=8-i*.8,y=.45+i*.38;box(S,x,y,5,.95,.12,3,materials.rack)}
beam(S,[8,.3,3.5],[0,4.6,3.5],.1,materials.steel);beam(S,[8,.3,6.5],[0,4.6,6.5],.1,materials.steel);
// Стеллажи в нижней зоне и на мезонине
function racks(g,zStart,zEnd,yBase){for(const z of [zStart,zEnd])for(const x of [-14,-8,-2,4,10,15]){beam(g,[x,yBase,z],[x,yBase+3.7,z],.09,materials.rack);beam(g,[x+3.4,yBase,z],[x+3.4,yBase+3.7,z],.09,materials.rack);for(let y= yBase+.7;y<yBase+3.5;y+=.9){beam(g,[x,y,z],[x+3.4,y,z],.065,materials.rack);for(let xx=x+.4;xx<x+3.4;xx+=.75)box(g,xx,y+.16,z,.65,.28,.8,materials.orange)}}}
racks(S,-8,-5,.1);racks(S,7,10,.1);racks(S,-8,-5,4.6);
// Стеклянный объём контура, частично прозрачные стены
box(S,-19,5.5,0,.25,11,24,materials.glass);box(S,19,5.5,0,.25,11,24,materials.glass);box(S,0,5.5,-13,38,11,.25,materials.glass);
// Пожарная сигнализация: извещатели, ручные извещатели, трасса
for(let x=-15;x<=15;x+=5)for(let z=-9;z<=9;z+=6){pipe(F,[x,9.3,z],[x,9.65,z],.055,materials.orange);point(F,x,9.15,z,.22,materials.detector)}
for(let x=-8;x<=8;x+=4)for(let z=-7;z<=2;z+=4){point(F,x,5.15,z,.19,materials.detector);pipe(F,[x,5.2,z],[x,5.55,z],.04,materials.orange)}
pipe(F,[-17,8.8,-10],[17,8.8,-10],.07,materials.orange);pipe(F,[-17,8.8,-10],[-17,8.8,10],.07,materials.orange);pipe(F,[17,8.8,-10],[17,8.8,10],.07,materials.orange);
for(const x of [-17,17])for(const z of [-10,10])point(F,x,8.8,z,.16,materials.orange);
// Звуковые и световые оповещатели в составе общего комплекса\nfor(const x of [-14,-7,0,7,14]){box(F,x,7.4,11,.75,.32,.5,materials.orange);point(F,x,7.7,11,.12,materials.detector)}\n// Шкаф пожарной автоматики и ручные извещатели у выходов
box(F,-17,1.5,0,.8,2,.55,materials.orange);box(F,17,1.5,0,.8,2,.55,materials.orange);
for(const z of [-10,10])box(F,-18,1.4,z,.18,.5,.18,materials.red);
// Автоматическое пожаротушение: магистрали и ответвления
pipe(SP,[-16,10.2,-9],[16,10.2,-9],.14,materials.red);pipe(SP,[-16,10.2,0],[16,10.2,0],.14,materials.red);pipe(SP,[-16,10.2,9],[16,10.2,9],.14,materials.red);
for(const x of [-14,-8,-2,4,10,14]){pipe(SP,[x,10.2,-9],[x,10.2,9],.095,materials.red);for(const z of [-6,-3,0,3,6]){pipe(SP,[x,10.2,z],[x,9.7,z],.045,materials.red);point(SP,x,9.62,z,.12,materials.red)}}
pipe(SP,[-16,10.2,-9],[-18,10.2,-9],.2,materials.red);box(SP,-17.5,1.3,-10,1.8,2.2,1.5,materials.red);
// Противодымная вентиляция: отдельные воздуховоды и шахты
for(const z of [-7,7]){box(SM,0,9.8,z,28,.7,1.1,materials.blue);for(const x of [-12,-4,4,12]){box(SM,x,8.8,z,.75,2,.75,materials.blue);box(SM,x,7.65,z,1.4,.15,1.4,materials.blue)}}
box(SM,16,10,0,2.2,2,2.2,materials.blue);box(SM,16,6.5,0,1.2,5,1.2,materials.blue);
// Общеобменная вентиляция: подача и возврат
box(V,-2,8.7,0,18,.45,.65,materials.white);box(V,-2,7.7,0,.55,2,.55,materials.white);
for(const x of [-9,-3,3,9]){box(V,x,8.25,0,.45,.3,.45,materials.white);box(V,x,7.5,0,1.1,.12,1.1,materials.white)}
box(V,-16,10,0,2.5,1.5,3,materials.white);
// Кабельные трассы: лотки вдоль пролётов и спуски к оборудованию
for(const z of [-10,0,10]){box(C,0,8.2,z,34,.12,.42,materials.orange);for(const x of [-15,-10,-5,0,5,10,15])beam(C,[x,8.1,z],[x,8.8,z],.035,materials.orange)}
for(const x of [-12,0,12]){box(C,x,5.8,0,.35,.12,18,materials.orange);pipe(C,[x,5.8,0],[x,1.2,0],.045,materials.orange)}
// Внутренний противопожарный водопровод: магистраль, стояки и шкафы
pipe(W,[-17,2.1,-10],[17,2.1,-10],.13,materials.water);
pipe(W,[-17,2.1,10],[17,2.1,10],.13,materials.water);
pipe(W,[-17,2.1,-10],[-17,2.1,10],.13,materials.water);
pipe(W,[17,2.1,-10],[17,2.1,10],.13,materials.water);
for(const x of [-12,0,12]){pipe(W,[x,2.1,-10],[x,2.1,10],.09,materials.water);for(const z of [-10,10]){pipe(W,[x,2.1,z],[x,1.4,z],.06,materials.water);box(W,x,1.2,z,.8,1.2,.35,materials.water)}}
// Электроснабжение и освещение: светильники, распределительный щит и магистраль
box(P,-17,2.2,0,.9,2.2,.6,materials.power);
pipe(P,[-17,8.5,0],[17,8.5,0],.07,materials.power);
for(const x of [-15,-10,-5,0,5,10,15])for(const z of [-8,0,8]){
box(P,x,10.8,z,1.8,.18,.75,materials.power);
point(P,x,10.65,z,.14,materials.power);
pipe(P,[x,8.5,z],[x,10.65,z],.035,materials.power);
}
// Основание и мягкие тени
const base=new THREE.Mesh(new THREE.PlaneGeometry(200,200),mat(0x172019,1));base.rotation.x=-Math.PI/2;base.position.y=-.75;base.receiveShadow=true;scene.add(base);
const target=new THREE.Vector3(0,4.7,0);root.position.y=0;camera.lookAt(target);
resize();loading.classList.add('hidden');
}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
function updateCamera(){const radius=47/zoom;const x=radius*Math.cos(rotX)*Math.sin(rotY),z=radius*Math.cos(rotX)*Math.cos(rotY),y=radius*Math.sin(-rotX);camera.position.set(x,y+5,z);camera.lookAt(0,4.7,0)}
function animate(){requestAnimationFrame(animate);if(!renderer)return;updateCamera();const t=performance.now()*.001;groups.fire.children.forEach((o,i)=>{if(o.geometry&&o.geometry.type==='SphereGeometry'){const s=1+Math.sin(t*2+i)*.08;o.scale.setScalar(s)}});renderer.render(scene,camera)}
try{build();animate()}catch(e){loading.innerHTML='НЕ УДАЛОСЬ ЗАГРУЗИТЬ ТРЁХМЕРНУЮ МОДЕЛЬ';console.error(e)}
window.addEventListener('resize',resize);
canvas.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;rotY-=(e.clientX-lastX)*.008;rotX=Math.max(-1.15,Math.min(.2,rotX+(e.clientY-lastY)*.006));lastX=e.clientX;lastY=e.clientY});
canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.65,Math.min(1.65,zoom*(e.deltaY>0?.94:1.06)))},{passive:false});
document.querySelector('#model-reset')?.addEventListener('click',()=>{rotX=-.48;rotY=.72;zoom=1});
document.querySelector('#model-zoom-in')?.addEventListener('click',()=>zoom=Math.min(1.65,zoom*1.12));
document.querySelector('#model-zoom-out')?.addEventListener('click',()=>zoom=Math.max(.65,zoom/1.12));
document.querySelectorAll('.layer-btn').forEach(btn=>btn.addEventListener('click',()=>{const key=btn.dataset.layer;const active=btn.classList.toggle('active');groups[key].visible=active;btn.querySelector('b').textContent=active?'ВКЛ':'ВЫКЛ'}));
const toggle=document.querySelector('.nav-toggle'),nav=document.querySelector('.nav-ru');toggle?.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'ЗАКРЫТЬ':'МЕНЮ'});
document.querySelectorAll('.nav-ru a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle?.setAttribute('aria-expanded','false');if(toggle)toggle.textContent='МЕНЮ'}));
const year=document.querySelector('#year');if(year)year.textContent=new Date().getFullYear();
const revealTargets=document.querySelectorAll('.section-top,.process-card,.service-card-ru,.regional-inner,.contact-inner,.numbers-grid>div');revealTargets.forEach(el=>el.classList.add('reveal'));const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');io.unobserve(entry.target)}}),{threshold:.12});revealTargets.forEach(el=>io.observe(el));
const counters=document.querySelectorAll('[data-count]');const counterObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(!entry.isIntersecting)return;const el=entry.target,end=Number(el.dataset.count);let start=0;const duration=900,begin=performance.now();function tick(now){const p=Math.min(1,(now-begin)/duration);el.textContent=String(Math.round(end*(1-Math.pow(1-p,3))));if(p<1)requestAnimationFrame(tick)}requestAnimationFrame(tick);counterObserver.unobserve(el)}),{threshold:.5});counters.forEach(el=>counterObserver.observe(el));
})();