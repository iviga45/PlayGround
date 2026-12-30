import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as THREE from 'three';
import {Settings, Hammer, FlaskConical, Shield, Zap, Package, Box, RotateCcw, Trash2, Plus, ChevronRight, X, Cpu, BatteryCharging, Radio, Clock3, Swords, CircleDot, Volume2} from 'lucide-react';
import './style.css';

const buildingDefs={
  smelter:{name:'Плавильная печь',type:'ПРОИЗВОДСТВО',cost:120,power:-48,icon:'▦',desc:'Переплавляет железную руду в слитки'},
  assembler:{name:'Сборочный цех',type:'ПРОИЗВОДСТВО',cost:240,power:-65,icon:'⚙',desc:'Создаёт сложные промышленные детали'},
  generator:{name:'Генератор',type:'ЭНЕРГИЯ',cost:180,power:+110,icon:'ϟ',desc:'Вырабатывает энергию для сети'},
  panel:{name:'Солнечная панель',type:'ЭНЕРГИЯ',cost:90,power:+35,icon:'▱',desc:'Пассивный источник энергии'},
  battery:{name:'Аккумулятор',type:'ЭНЕРГИЯ',cost:150,power:0,icon:'▣',desc:'Хранит избыток энергии'},
  turret:{name:'Башня «Кобра»',type:'ЗАЩИТА',cost:210,power:-32,icon:'◎',desc:'Автоматическая турель с радиусом 24м'},
};

function Scene({mode,selected,setSelected,buildTick}){
 const host=useRef(),state=useRef({});
 useEffect(()=>{
  const el=host.current,w=el.clientWidth,h=el.clientHeight;
  const scene=new THREE.Scene(); scene.background=new THREE.Color('#090e12'); scene.fog=new THREE.FogExp2('#0b1115',.006);
  const camera=new THREE.PerspectiveCamera(38,w/h,.1,1000); camera.position.set(82,58,82); camera.lookAt(0,0,0);
  const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(w,h); renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; el.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight('#77aacf','#20140c',1.25));
  const sun=new THREE.DirectionalLight('#ffb46b',2.4); sun.position.set(-35,60,-30); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
  const blue=new THREE.PointLight('#27aeca',35,55); blue.position.set(18,10,12); scene.add(blue); const orange=new THREE.PointLight('#ff7518',42,48); orange.position.set(-18,7,-10); scene.add(orange);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(140,140,28,28),new THREE.MeshStandardMaterial({color:'#1a2222',roughness:.92,metalness:.05,wireframe:false})); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
  const grid=new THREE.GridHelper(140,28,'#384844','#293633'); grid.position.y=.02; scene.add(grid);
  // voxel terrain patches
  for(let i=0;i<150;i++){const x=(Math.random()-.5)*125,z=(Math.random()-.5)*125; if(Math.random()<.7){const g=new THREE.Mesh(new THREE.BoxGeometry(1.5+Math.random()*2,.4+Math.random()*1.2,1.5+Math.random()*2),new THREE.MeshStandardMaterial({color:Math.random()<.25?'#39413b':'#202b29',roughness:1}));g.position.set(x,.25,z);g.receiveShadow=true;scene.add(g)}}
  const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.38,metalness:.55});
  function box(x,y,z,sx,sy,sz,c,opts={}){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;if(opts.rx)m.rotation.x=opts.rx;if(opts.ry)m.rotation.y=opts.ry;scene.add(m);return m}
  // industrial buildings
  function building(x,z,key,rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;
   const add=(sx,sy,sz,px,py,pz,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(c));m.position.set(px,py,pz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
   if(key==='smelter'||key==='assembler'){add(9,7,8,0,3.5,0,key==='smelter'?'#4a4a42':'#354552');add(7,1,6.5,0,7.2,0,'#20282a');add(1.2,8.5,1.2,-3.8,4.2,3,'#252b2b');add(1.2,8.5,1.2,3.8,4.2,3,'#252b2b');
    const glow=new THREE.Mesh(new THREE.BoxGeometry(5,.55,1),new THREE.MeshBasicMaterial({color:'#ff6b19'}));glow.position.set(0,3,-4.05);g.add(glow);const chip=new THREE.Mesh(new THREE.BoxGeometry(2,1.2,.2),new THREE.MeshBasicMaterial({color:'#65d8ff'}));chip.position.set(0,5,-4.05);g.add(chip);
   } else if(key==='generator'||key==='battery'){add(9,5,7,0,2.5,0,key==='battery'?'#26363c':'#3a443f');for(let i=-2;i<=2;i++){add(.15,3.2,7.3,i*1.5,2.7,0,'#121718')}if(key==='battery'){for(let i=-2;i<=2;i++)add(.7,2.8,.7,i*1.5,4.5,0,'#19bfe2')}}
   else if(key==='panel'){add(11,.5,7,0,5,0,'#172e3a');add(.25,5,.25,-4,2.5,3,'#71828a');add(.25,5,.25,4,2.5,3,'#71828a');for(let i=-3;i<=3;i+=2)add(.12,5.2,7,i,5,.0,'#31a9c7')}
   else {add(5,2,5,0,1,0,'#3c4845');add(2,2,2,0,3,0,'#252c2c');const barrel=add(1,1,5,0,3.6,2,'#6f7d7b');barrel.rotation.x=.15;const orb=new THREE.Mesh(new THREE.SphereGeometry(.55,12,8),new THREE.MeshBasicMaterial({color:'#ff7431'}));orb.position.set(0,3.6,4.7);g.add(orb)}
   g.userData={key,x,z}; scene.add(g); buildings.push(g);return g}
  const buildings=[];
  building(-25,-8,'smelter',0);building(-8,-18,'smelter',Math.PI/2);building(18,-12,'assembler',-.3);building(-38,18,'generator',0);building(38,22,'panel',0);building(42,-20,'battery',0);building(16,22,'turret',0);building(-10,20,'turret',-.5);
  // central pipes and conveyors
  function conveyor(x,z,len,dir=0){const g=new THREE.Group();g.position.set(x,1,z);g.rotation.y=dir;const rail1=box(0,0,0,len,.35,.5,'#59645f');g.add(rail1);const rail2=new THREE.Mesh(new THREE.BoxGeometry(len,.35,.5),mat('#59645f'));rail2.position.set(0,0,-2.4);g.add(rail2);for(let i=-len/2+1;i<len/2;i+=2){const roll=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,2.1,10),mat('#1a2626'));roll.rotation.z=Math.PI/2;roll.position.set(i,0,-1.2);roll.rotation.y=dir;g.add(roll)}scene.add(g)}
  conveyor(-16,-7,22,0);conveyor(5,-7,20,0);conveyor(18,-2,16,Math.PI/2);conveyor(-26,8,18,Math.PI/2);
  const cargo=[];for(let i=0;i<18;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(.65,.65,.65),mat(i%3?'#c95c23':'#d9a43f'));c.position.set(-25+i*.9,1.8,-7);scene.add(c);cargo.push({m:c,base:-25+i*.9})}
  // cables
  function cable(a,b){const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(a[0],.55,a[1]),new THREE.Vector3((a[0]+b[0])/2,.7,(a[1]+b[1])/2),new THREE.Vector3(b[0],.55,b[1])]);const m=new THREE.Mesh(new THREE.TubeGeometry(curve,12,.12,5,false),new THREE.MeshBasicMaterial({color:'#35b9c8'}));scene.add(m)}
  cable([-38,18],[-25,-8]);cable([-25,-8],[18,-12]);cable([18,-12],[42,-20]);
  // smoke
  const smoke=[];for(let i=0;i<22;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(.7+Math.random()*1.2,8,6),new THREE.MeshBasicMaterial({color:'#9a9b91',transparent:true,opacity:.12}));s.position.set(-25+(Math.random()-.5)*2,10+Math.random()*12,0);scene.add(s);smoke.push(s)}
  // rain
  const rainGeo=new THREE.BufferGeometry();const rainPos=new Float32Array(300*3);for(let i=0;i<300;i++){rainPos[i*3]=(Math.random()-.5)*110;rainPos[i*3+1]=Math.random()*55;rainPos[i*3+2]=(Math.random()-.5)*110}rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:'#91b6c2',size:.13,transparent:true,opacity:.28}));scene.add(rain);
  let mouseDown=false,lastX=0,angle=.72;
  el.onpointerdown=e=>{mouseDown=true;lastX=e.clientX};el.onpointermove=e=>{if(!mouseDown)return;const dx=e.clientX-lastX;lastX=e.clientX;angle-=dx*.004;camera.position.set(Math.cos(angle)*116,58,Math.sin(angle)*116);camera.lookAt(0,0,0)};el.onpointerup=()=>mouseDown=false;
  const clock=new THREE.Clock();let frame;
  function animate(){frame=requestAnimationFrame(animate);const t=clock.getElapsedTime();cargo.forEach((c,i)=>{c.m.position.x=c.base+(t*2.2%23)-11.5});rain.position.y=(rain.position.y-t*1.2);const pa=rain.geometry.attributes.position.array;for(let i=1;i<pa.length;i+=3){pa[i]-=.25;if(pa[i]<0)pa[i]=55}rain.geometry.attributes.position.needsUpdate=true;smoke.forEach((s,i)=>{s.position.y+=.012;s.position.x+=Math.sin(t+i)*.004;if(s.position.y>24)s.position.y=10});
   blue.intensity=32+Math.sin(t*2)*5;orange.intensity=38+Math.sin(t*3)*7;buildings.forEach((g,i)=>g.children.forEach((m,j)=>{if(j>4&&j<8&&m.material?.color?.b)m.rotation.y=t*.3*(i%2?1:-1)}));renderer.render(scene,camera)}animate();
  state.current={renderer,scene,camera};
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)};window.addEventListener('resize',resize);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);el.removeChild(renderer.domElement);renderer.dispose()}
 },[buildTick]);
 return <div className="scene" ref={host}></div>
}

function App(){
 const [tab,setTab]=useState('СТРОИТЕЛЬСТВО'),constTab=tab;
 const [selected,setSelected]=useState('smelter'),[buildMode,setBuildMode]=useState(null),[notice,setNotice]=useState(true),[buildTick,setBuildTick]=useState(0);
 const [energy,setEnergy]=useState(486),[time,setTime]=useState('18:42'),[credits,setCredits]=useState(2840);
 useEffect(()=>{const id=setInterval(()=>setEnergy(e=>e>=500?480:e+3),2500);return()=>clearInterval(id)},[]);
 const d=buildingDefs[selected];
 return <main><Scene mode={buildMode} selected={selected} setSelected={setSelected} buildTick={buildTick}/>
  <header className="topbar"><div className="brand"><div className="brand-mark">IN</div><div><b>INDUSTRIAL</b><strong>NEXUS</strong></div></div><div className="world"><span className="live-dot"></span><span>Сектор 07</span><b>• ОЗОННЫЙ БЕЛЬТ</b></div><div className="top-actions"><div className="weather"><Clock3 size={16}/>{time}<span>•</span><span className="rain-dot"></span> Дождь</div><button><Volume2 size={16}/></button><button><Settings size={16}/></button></div></header>
  <aside className="left-panel"><div className="tabs"><button className="active"><Hammer size={16}/>СТРОИТЕЛЬСТВО</button><button><Cpu size={16}/>РОБОТЫ</button></div><div className="category"><span>ПРОИЗВОДСТВО</span><button>⌄</button></div><div className="build-grid">{['smelter','assembler','generator','panel','battery','turret'].map(k=>{const b=buildingDefs[k];return <button key={k} className={selected===k?'build-card selected':'build-card'} onClick={()=>{setSelected(k);setBuildMode(k)}}><div className="build-icon">{k==='generator'?<Zap/>:k==='panel'?<CircleDot/>:k==='battery'?<BatteryCharging/>:k==='turret'?<Swords/>:k==='assembler'?<Settings/>:<FlaskConical/>}</div><div><b>{b.name}</b><span><Zap size={11}/>{b.power>0?'+':''}{b.power} кВт</span></div><em>{b.cost}</em></button>})}</div><div className="category"><span>ЛОГИСТИКА</span><button>⌄</button></div><div className="subcats"><button>Конвейеры</button><button>Кабели</button><button>Разветвители</button></div></aside>
  <div className="resourcebar"><div><span className="ore">◆</span><b>ЖЕЛЕЗНАЯ РУДА</b><strong>1 248</strong></div><div><span className="ingot">⬡</span><b>ЖЕЛЕЗО</b><strong>684</strong></div><div><span className="coin">◈</span><b>КРЕДИТЫ</b><strong>{credits.toLocaleString()}</strong></div><div><span className="chip">▣</span><b>ДЕТАЛИ</b><strong>92</strong></div></div>
  <aside className="right-panel"><div className="panel-title"><span>ИНФОРМАЦИЯ ОБ ОБЪЕКТЕ</span><button><X size={14}/></button></div><div className="selected-preview"><div className="machine-visual"><div className="machine-stack"></div><div className="machine-glow"></div></div><div><span>{d.type}</span><h3>{d.name}</h3><p>{d.desc}</p></div></div><div className="stats"><div><span>Эффективность</span><b>94%</b></div><div className="bar"><i style={{width:'94%'}}></i></div><div><span>Температура</span><b>742°C</b></div><div><span>Прочность</span><b>100%</b></div></div><div className="actions"><button onClick={()=>setBuildTick(v=>v+1)}><RotateCcw size={15}/>Улучшить</button><button><Plus size={15}/>Модуль</button><button className="danger"><Trash2 size={15}/></button></div><div className="energy-card"><div><Zap size={16}/><span>СЕТЬ ЭНЕРГИИ</span><b>{energy} / 720 кВт</b></div><div className="bar blue"><i style={{width:`${energy/720*100}%`}}></i></div><div className="energy-sub"><span>ПРОИЗВОДСТВО <b>610 кВт</b></span><span>ПОТРЕБЛЕНИЕ <b>124 кВт</b></span></div></div></aside>
  <div className="minimap"><div className="map-head"><span>МИНИ-КАРТА</span><b>1.4 км</b></div><div className="map"><div className="map-grid"></div><i className="base"></i><i className="node n1"></i><i className="node n2"></i><i className="enemy e1"></i><i className="enemy e2"></i></div><div className="map-filters"><button className="active">▣</button><button>◆</button><button>⚠</button></div></div>
  <div className="tasks"><div className="task-head"><span>АКТИВНЫЕ ЗАДАЧИ</span><b>2 / 5</b></div><div className="task"><div><b>Запустите производственную линию</b><span>Печи работают</span></div><strong>2/3</strong><div className="bar"><i style={{width:'66%'}}></i></div></div><div className="task"><div><b>Исследуйте северный сектор</b><span>Расстояние до цели</span></div><strong>740 м</strong><div className="bar"><i style={{width:'38%'}}></i></div></div></div>
  {notice&&<div className="notice"><div className="notice-icon"><Shield size={18}/></div><div><b>СКАНЕР ОБНАРУЖИЛ УГРОЗУ</b><span>Вражеский отряд приближается с востока</span></div><div className="notice-progress"></div><button onClick={()=>setNotice(false)}><X size={14}/></button></div>}
  <div className="bottomhud"><button><Radio size={16}/>СЕТЬ</button><button className="active"><Hammer size={16}/>СТРОИТЕЛЬСТВО</button><button><Box size={16}/>ИНВЕНТАРЬ</button><button><FlaskConical size={16}/>ИССЛЕДОВАНИЯ</button><button><Shield size={16}/>ЗАЩИТА</button></div>
 </main>
}
createRoot(document.getElementById('root')).render(<App/>);
