import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
<div id="game"><canvas id="scene"></canvas>
  <div class="topbar"><div class="brand"><i></i><b>INDUSTRIAL <em>NEXUS</em></b><span>SECTOR 7-G</span></div>
    <div class="clock"><span id="time">DAY 024 · 17:42</span><small>WEATHER: ACID RAIN</small></div>
  </div>
  <div class="resources">
    <div><small>IRON</small><b id="iron">1,284</b><i class="blue"></i></div>
    <div><small>COPPER</small><b id="copper">428</b><i class="orange"></i></div>
    <div><small>SCRAP</small><b id="scrap">763</b><i class="gray"></i></div>
    <div><small>ENERGY</small><b id="energy">68%</b><i class="yellow"></i></div>
  </div>
  <div class="left-stack">
    <button class="mode active" data-mode="build">⌂<span>BUILD</span></button>
    <button class="mode" data-mode="scan">⌖<span>SCAN</span></button>
    <button class="mode" data-mode="upgrade">↥<span>UPGRADE</span></button>
  </div>
  <aside class="build-menu"><header>CONSTRUCTION <b>LV. 04</b></header>
    <div class="tabs"><button class="active" data-tab="industry">INDUSTRY</button><button data-tab="power">POWER</button><button data-tab="defense">DEFENSE</button></div>
    <div id="buildCards"></div>
  </aside>
  <aside class="object-panel" id="objectPanel"><header><span>SELECTED STRUCTURE</span><b id="level">LV. 1</b></header><h2 id="objName">SMELTING UNIT</h2><div class="status"><i></i><span id="objStatus">ONLINE</span></div><div class="stat"><span>EFFICIENCY</span><b id="eff">94%</b><div><i style="width:94%"></i></div></div><div class="stat"><span>POWER</span><b id="powerUse">48 MW</b><div><i class="orangebar" style="width:62%"></i></div></div><button id="upgradeBtn">UPGRADE MODULE <b>▸ 240</b></button></aside>
  <div class="bottom-left"><header>ACTIVE OBJECTIVES <b>2 / 5</b></header><div class="objective"><i>01</i><div><b>Establish smelting line</b><span><i style="width:75%"></i></span></div><em>75%</em></div><div class="objective"><i>02</i><div><b>Defend the Nexus</b><span><i style="width:40%"></i></span></div><em>40%</em></div></div>
  <div class="minimap"><canvas id="map" width="190" height="190"></canvas><div class="map-label">NEXUS GRID <b>7G</b></div><div class="map-filters"><button class="active">◉</button><button>▲</button><button>⚡</button></div></div>
  <div class="powerbar"><span>GRID STATUS</span><div><i id="gridFill"></i></div><b id="gridText">164 / 240 MW</b></div>
  <div id="toast" class="toast">SYSTEM READY — BUILD MODE ACTIVE</div>
  <button id="craftBtn" class="craft">CRAFT</button>
  <div class="mobile-actions"><button id="mobileBuild" class="primary">⌂<span>BUILD</span></button><button id="mobileScan">⌖<span>SCAN</span></button><button id="mobileMenu">≡<span>MENU</span></button></div>
  <div id="tooltip"></div>
</div>`;

const buildings = {
 industry:[['Smelter','48 MW','SMLT',240],['Assembler','34 MW','ASSM',180],['Conveyor','2 MW','CNVY',12],['Storage','8 MW','STOR',80]],
 power:[['Generator','+120 MW','GEN',160],['Solar Array','+75 MW','SOLR',220],['Battery','+40 MW','BAT',130],['Power Pole','Cable','PWR',20]],
 defense:[['Auto Turret','22 MW','TRRT',190],['Wall','Structural','WALL',30],['Shield Core','60 MW','SHLD',320],['Repair Bot','18 MW','ROBT',150]]
};
let selectedTab='industry', buildType=null;
const mobileBuild=document.querySelector('#mobileBuild');
const buildMenu=document.querySelector('.build-menu');
mobileBuild.onclick=()=>{buildMenu.classList.toggle('mobile-open');document.querySelectorAll('.mode').forEach(x=>x.classList.remove('active'));};
document.querySelector('#mobileScan').onclick=()=>toast('SCAN MODE ACTIVE');
document.querySelector('#mobileMenu').onclick=()=>{document.querySelector('.object-panel').classList.toggle('mobile-open')};
const buildCards=document.querySelector('#buildCards');
function renderCards(){buildCards.innerHTML='';buildings[selectedTab].forEach((b,i)=>{const el=document.createElement('button');el.className='card'+(i===0?' active':'');el.innerHTML=`<div class="icon ${selectedTab}"><span>${b[2]}</span></div><div><b>${b[0]}</b><small>${b[1]} · COST ${b[3]}</small></div>`;el.onclick=()=>{document.querySelectorAll('.card').forEach(x=>x.classList.remove('active'));el.classList.add('active');buildType=b;toast('PLACEMENT: '+b[0].toUpper());};buildCards.appendChild(el);});}
renderCards();document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active');selectedTab=b.dataset.tab;renderCards();});

const canvas=document.querySelector('#scene');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x081019);scene.fog=new THREE.FogExp2(0x0b1822,.018);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,500);camera.position.set(38,34,38);camera.lookAt(0,0,0);
const hemi=new THREE.HemisphereLight(0x70b7d8,0x8c3e1a,1.3);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffc18a,2.4);sun.position.set(-25,35,-15);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);

const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.78,metalness:.15});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),mat(0x1d292a));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const grid=new THREE.GridHelper(100,50,0x40575a,0x26383a);grid.position.y=.015;scene.add(grid);

const structures=[];
function box(parent,size,pos,material,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(...size),material);m.position.set(...pos);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;}
function addBuilding(type,x,z,rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;
  const base=box(g,[5,.45,5],[0,.225,0],mat(0x35464a));
  if(type==='Smelter'||type==='SMLT'||type.includes('Smelt')){box(g,[3.8,3,3.8],[0,1.8,0],mat(0x56666a));box(g,[1.4,3.8,1.4],[0,3.8,0],mat(0x26353a));box(g,[1.1,1.1,1.1],[0,4.9,0],mat(0xff8a28));const door=box(g,[1.6,.12,2],[0,1.2,-1.96],new THREE.MeshStandardMaterial({color:0xffaa36,emissive:0xff4b10,emissiveIntensity:2}));g.userData.anim=()=>{door.material.emissiveIntensity=1.5+Math.sin(performance.now*.006)*.5};}
  else if(type==='Generator'||type==='GEN'){box(g,[4,2.5,4],[0,1.25,0],mat(0x596862));for(let i=-1;i<=1;i++)box(g,[.65,.65,.65],[i*1.2,2.8,-1],new THREE.MeshStandardMaterial({color:0xff8a28,emissive:0xff5a10,emissiveIntensity:1.5}));}
  else if(type==='Auto Turret'||type==='TRRT'){box(g,[3,1,3],[0,.5,0],mat(0x46565a));box(g,[1.6,.8,1.6],[0,1.3,0],mat(0x66777a));box(g,[.35,.35,2.2],[0,1.55,-1.2],mat(0x1d282a));}
  else if(type==='Solar Array'||type==='SOLR'){box(g,[5,.3,3],[0,2,0],new THREE.MeshStandardMaterial({color:0x1c4c62,metalness:.6,roughness:.25,emissive:0x092b38,emissiveIntensity:.8}),false);}
  else {box(g,[4,2,4],[0,1,0],mat(0x59686a));}
  g.userData.type=type;g.userData.level=1;g.userData.eff=.94;scene.add(g);structures.push(g);g.traverse(o=>{if(o.isMesh)o.userData.building=g});return g;
}
// starting factory
const smelter=addBuilding('Smelter',-8,-4);const gen=addBuilding('Generator',7,-7);addBuilding('Solar Array',12,7);addBuilding('Auto Turret',-12,-12);
// conveyors
for(let i=-4;i<5;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(1.8,.45,.9),mat(0x526064));c.position.set(i*2,0.45,-4);c.castShadow=true;c.receiveShadow=true;scene.add(c);}
const ores=[];for(let i=0;i<12;i++){const o=new THREE.Mesh(new THREE.BoxGeometry(.28,.28,.28),new THREE.MeshStandardMaterial({color:i%3?0xb66a34:0xd69a55,emissive:0x542000,emissiveIntensity:.2}));o.position.set(-20+i*1.6,.95,-4);scene.add(o);ores.push(o);}
// mountains / rocks
for(let i=0;i<45;i++){const r=new THREE.Mesh(new THREE.DodecahedronGeometry(1+Math.random()*2.5,0),mat(i%4?0x26383a:0x35494a));r.position.set((Math.random()-.5)*80,(r.geometry.parameters?.radius||1)*.3,(Math.random()-.5)*80);r.scale.y=.35+Math.random()*1.2;r.castShadow=true;r.receiveShadow=true;scene.add(r);}

// particles smoke/rain
const rainGeo=new THREE.BufferGeometry();const rainPos=new Float32Array(900*3);for(let i=0;i<rainPos.length;i+=3){rainPos[i]=(Math.random()-.5)*90;rainPos[i+1]=Math.random()*35;rainPos[i+2]=(Math.random()-.5)*90;}rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0x83aebe,size:.055,transparent:true,opacity:.55}));scene.add(rain);

const raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2();let hover=null;
function updateMouse(e){const r=canvas.getBoundingClientRect();const p=e.touches?.[0]||e;mouse.x=((p.clientX-r.left)/r.width)*2-1;mouse.y=-((p.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(mouse,camera);const hits=raycaster.intersectObjects([...structures].flatMap(g=>g.children),true);hover=hits[0]?.object.userData.building||null;}
canvas.addEventListener('pointermove',updateMouse);canvas.addEventListener('pointerdown',e=>{updateMouse(e);if(buildType&&hover===null){raycaster.setFromCamera(mouse,camera);const p=raycaster.intersectObject(ground)[0]?.point;if(p){const x=Math.round(p.x/2)*2,z=Math.round(p.z/2)*2;addBuilding(buildType[2],x,z);toast(buildType[0].toUpper()+' CONSTRUCTED');} }else if(hover){selectObject(hover)}});

function selectObject(g){document.querySelector('#objName').textContent=g.userData.type.toUpperCase();document.querySelector('#level').textContent='LV. '+g.userData.level;document.querySelector('#eff').textContent=Math.round(g.userData.eff*100)+'%';document.querySelector('#objectPanel').classList.add('show');}
selectObject(smelter);
const tooltip=document.querySelector('#tooltip');canvas.addEventListener('pointermove',e=>{tooltip.style.left=e.clientX+14+'px';tooltip.style.top=e.clientY+14+'px';tooltip.textContent=hover?hover.userData.type+' · LV '+hover.userData.level:'';tooltip.classList.toggle('show',!!hover);});

let angle=.72,drag=false,last={};canvas.addEventListener('pointerdown',()=>{drag=true;last={x:event.clientX,y:event.clientY}});canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointermove',e=>{if(drag){angle+=(e.clientX-last.x)*.004;last={x:e.clientX,y:e.clientY}}});

const clock=new THREE.Clock();let energy=164, iron=1284;
function animate(){requestAnimationFrame(animate);const t=clock.getElapsedTime();camera.position.set(Math.sin(angle)*53,34,Math.cos(angle)*53);camera.lookAt(0,0,0);ores.forEach((o,i)=>{o.position.x=-20+(i*1.6+t*1.15)%35;if(o.position.x>2)o.visible=false;else o.visible=true;});structures.forEach(g=>g.userData.anim?.());rain.position.y=(rain.position.y-.12)%35; const a=rain.geometry.attributes.position.array;for(let i=1;i<a.length;i+=3){a[i]-=.25;if(a[i]<0)a[i]=35;}rain.geometry.attributes.position.needsUpdate=true;
sun.intensity=1.9+.35*Math.sin(t*.08);document.querySelector('#gridFill').style.width=(energy/240*100)+'%';document.querySelector('#gridText').textContent=Math.floor(energy)+' / 240 MW';renderer.render(scene,camera);}

function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)}addEventListener('resize',resize);resize();animate();
function toast(s){const t=document.querySelector('#toast');t.textContent=s;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2600);}document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{document.querySelectorAll('.mode').forEach(x=>x.classList.remove('active'));b.classList.add('active');toast(b.dataset.mode.toUpperCase()+' MODE ACTIVE');});
setInterval(()=>{iron+=3;document.querySelector('#iron').textContent=iron.toLocaleString('ru-RU');energy=164+Math.sin(Date.now()/4000)*18;},1000);

// minimap
const mc=document.querySelector('#map'),ctx=mc.getContext('2d');function drawMap(){ctx.fillStyle='#091218';ctx.fillRect(0,0,190,190);ctx.strokeStyle='#1d3a40';for(let i=0;i<190;i+=19){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,190);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(190,i);ctx.stroke();}[[95,95,0xff9a32],[72,118,0x64d4ec],[130,58,0x64d4ec],[48,64,0xff6a25],[150,145,0x64d4ec]].forEach(p=>{ctx.fillStyle='#'+p[2].toString(16).padStart(6,'0');ctx.fillRect(p[0]-3,p[1]-3,6,6);});ctx.strokeStyle='#ffb036';ctx.beginPath();ctx.arc(95,95,38,0,Math.PI*2);ctx.stroke();requestAnimationFrame(drawMap);}drawMap();
