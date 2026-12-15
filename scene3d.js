/* V2-V4: procedural Three.js magic-island scene, characters, event animation and camera controls. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const ELEMENTS = [
  {key:'火', name:'火火', color:0xff765d, dark:0xd84c3f, emoji:'🔥', pos:[-4.0,0, -2.6]},
  {key:'水', name:'水滴', color:0x6bd7f4, dark:0x2998d2, emoji:'💧', pos:[4.0,0,-2.6]},
  {key:'風', name:'呼呼', color:0x9ce8bd, dark:0x4ab99c, emoji:'🌀', pos:[-4.0,0,2.6]},
  {key:'土', name:'石石', color:0xe8c88b, dark:0xa87948, emoji:'🌱', pos:[4.0,0,2.6]}
];
const CARD = {'火':'🔥','水':'💧','風':'🌀','土':'🌱','碰碰炸彈':'💣'};

export class MagicWorld {
  constructor(canvas) {
    this.canvas=canvas; this.scene=new THREE.Scene(); this.scene.background=new THREE.Color(0xb8e7ff); this.scene.fog=new THREE.Fog(0xb8e7ff,24,58);
    this.camera=new THREE.PerspectiveCamera(42,1,.1,100); this.target=new THREE.Vector3(0,1.0,0); this.currentTarget=new THREE.Vector3(0,1.0,0); this.camera.position.set(0,13,17); this.camera.lookAt(this.target);
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false}); this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7)); this.renderer.shadowMap.enabled=true; this.renderer.shadowMap.type=THREE.PCFSoftShadowMap; this.renderer.outputColorSpace=THREE.SRGBColorSpace; this.renderer.toneMapping=THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure=1.12;
    this.clock=new THREE.Clock(); this.moving=[]; this.particles=[]; this.eventAnimations=[]; this.cardMeshes=[]; this.characterGroups=[]; this.lastPhase=''; this.lastSignature=''; this.lastState=null; this.cameraMode='board'; this.drag=null; this.zoom=17; this.yaw=0; this.pitch=.66; this.paused=false;
    this.buildLights(); this.buildIsland(); this.buildSky(); this.buildWorkshop(); this.buildCharacters(); this.buildPiles(); this.buildCards(); this.bindControls(); this.audioEnabled=true; this.audioContext=null; this.resize();
    window.addEventListener('resize',()=>this.resize()); this.animate();
  }
  mat(color,rough=.55,metal=0,extra={}) { return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,...extra}); }
  mesh(geo,mat,pos,parent=this.scene) { const m=new THREE.Mesh(geo,mat); m.position.set(...pos); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m; }
  buildLights(){
    this.scene.add(new THREE.HemisphereLight(0xe9f7ff,0x967c77,2.05));
    const sun=new THREE.DirectionalLight(0xfff1d6,3.0); sun.position.set(-8,15,9); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-14; sun.shadow.camera.right=14; sun.shadow.camera.top=14; sun.shadow.camera.bottom=-14; this.scene.add(sun);
    [[-5,4,-3,0xff9a78],[5,4,-3,0x7bdcff],[0,4,5,0xb7a0ff]].forEach(([x,y,z,c])=>{const l=new THREE.PointLight(c,35,12);l.position.set(x,y,z);this.scene.add(l);});
  }
  buildIsland(){
    const base=this.mesh(new THREE.CylinderGeometry(10.2,8.8,1.25,10,1),this.mat(0x5d8b78,.92),[0,-.65,0]); base.scale.z=.82;
    const grass=this.mesh(new THREE.CylinderGeometry(10.1,10.0,.22,10),this.mat(0x9acb91),[0,.05,0]); grass.scale.z=.82;
    const rock=this.mesh(new THREE.CylinderGeometry(8.9,6.8,2.2,9),this.mat(0x887e9d,.9),[0,-2.15,0]);rock.scale.z=.8;
    for(let i=0;i<9;i++){const a=i*Math.PI*2/9;const r=8.7;const geo=new THREE.DodecahedronGeometry(.6+Math.random()*.55,0);const crystal=this.mesh(geo,this.mat([0x86d9f3,0xc2a4ff,0xffb2c9,0x9be1b8][i%4],.2,.12,{transparent:true,opacity:.86}),[Math.cos(a)*r,.5,Math.sin(a)*r*.8]);crystal.rotation.set(Math.random(),Math.random(),Math.random());this.moving.push({obj:crystal,kind:'float',baseY:.5,phase:i});}
    const water=new THREE.Mesh(new THREE.CircleGeometry(10,64),new THREE.MeshBasicMaterial({color:0x8bdcf5,transparent:true,opacity:.08,side:THREE.DoubleSide}));water.rotation.x=-Math.PI/2;water.position.y=.17;water.scale.set(1,.82,1);this.scene.add(water);
    // Floating underside stalactites
    for(let i=0;i<14;i++){const a=i*Math.PI*2/14;const rockbit=this.mesh(new THREE.ConeGeometry(.34+Math.random()*.22,1.5+Math.random(),5),this.mat(0x77718e),[Math.cos(a)*7.2,-3.35,Math.sin(a)*5.8]);rockbit.rotation.x=Math.PI;}
  }
  buildSky(){
    const cloudMat=this.mat(0xffffff,.95); for(let i=0;i<22;i++){const g=new THREE.Group();const x=(Math.random()-.5)*42,z=(Math.random()-.5)*32,y=2+Math.random()*8;for(let j=0;j<5;j++){const s=this.mesh(new THREE.SphereGeometry(.65+Math.random()*.6,12,10),cloudMat,[ (j-2)*.65,Math.random()*.35,Math.random()*.3],g);s.scale.y=.55;}g.position.set(x,y,z);this.scene.add(g);this.moving.push({obj:g,kind:'cloud',phase:i});}
    const starMat=this.mat(0xfff0a6,.25,.1,{emissive:0xffd75c,emissiveIntensity:1.2});for(let i=0;i<40;i++){const s=this.mesh(new THREE.OctahedronGeometry(.09+Math.random()*.08),starMat,[(Math.random()-.5)*28,3+Math.random()*12,(Math.random()-.5)*26]);this.moving.push({obj:s,kind:'sparkle',phase:i});}
    // Rainbow arches behind the island
    [0xff8caa,0xffd17d,0xa8e6a1,0x85d8f5,0xb9a0f2].forEach((c,i)=>{const arc=new THREE.Mesh(new THREE.TorusGeometry(8.2+i*.33,.11,8,100,Math.PI),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.22,roughness:.4}));arc.position.set(0,2.3,-8.3-i*.08);arc.rotation.z=Math.PI;this.scene.add(arc);});
  }
  buildWorkshop(){
    // Magical stone floor medallion
    const floor=this.mesh(new THREE.CylinderGeometry(7.1,7.25,.25,64),this.mat(0x4d3e67,.4,.22),[0,.27,0]);
    const inlay=this.mesh(new THREE.TorusGeometry(6.5,.07,8,100),this.mat(0xe6bd72,.28,.7),[0,.43,0]);inlay.rotation.x=Math.PI/2;
    for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;const rune=this.mesh(new THREE.TorusGeometry(5.8,.045,6,60),this.mat([0xff8b75,0x73dafa,0x9be4b5,0xd9b27c][i],.3,.3,{emissive:[0xff684b,0x44cfff,0x6ddba0,0xc99a52][i],emissiveIntensity:.25}),[0,.45,0]);rune.rotation.x=Math.PI/2;rune.rotation.z=a;}
    // Central round table with gold rim and four runic slots
    this.table=this.mesh(new THREE.CylinderGeometry(3.45,3.65,.55,64),this.mat(0x302c4b,.35,.25),[0,1.0,0]);
    const tabletop=this.mesh(new THREE.CylinderGeometry(3.32,3.4,.12,64),this.mat(0x4c416c,.32,.18),[0,1.34,0]);
    const rim=this.mesh(new THREE.TorusGeometry(3.34,.12,12,80),this.mat(0xe8c47e,.24,.7),[0,1.39,0]);rim.rotation.x=Math.PI/2;
    const sigil=this.mesh(new THREE.TorusGeometry(1.35,.035,8,80),this.mat(0xb5a2ff,.25,.4,{emissive:0x8d70ff,emissiveIntensity:.6}),[0,1.42,0]);sigil.rotation.x=Math.PI/2;
    const core=this.mesh(new THREE.OctahedronGeometry(.48,1),this.mat(0xc8a7ff,.18,.25,{emissive:0x8055ff,emissiveIntensity:1.3}),[0,1.85,0]);this.moving.push({obj:core,kind:'core',baseY:1.85});this.core=core;
    for(let i=0;i<4;i++){const a=i*Math.PI/2;const p=[Math.cos(a)*2.25,1.48,Math.sin(a)*2.25];const pad=this.mesh(new THREE.CylinderGeometry(.48,.54,.12,32),this.mat(0x211e39,.3,.3),p);const ring=this.mesh(new THREE.TorusGeometry(.4,.045,8,40),this.mat(ELEMENTS[i].color,.3,.35,{emissive:ELEMENTS[i].color,emissiveIntensity:.4}),[p[0],1.57,p[2]]);ring.rotation.x=Math.PI/2;}
    // Deck and discard trays
    this.deckGroup=new THREE.Group();this.deckGroup.position.set(-1.05,1.5,0);this.scene.add(this.deckGroup);for(let i=0;i<5;i++){const c=this.mesh(new THREE.BoxGeometry(.8,.09,1.12),this.mat(i%2?0x8f77ce:0x68549d,.42,.15),[0,i*.075,0],this.deckGroup);c.rotation.y=(i-2)*.025;}
    const deckTop=this.mesh(new THREE.BoxGeometry(.78,.035,1.1),this.mat(0xf2d99c,.4,.1),[0,.39,0],this.deckGroup);
    this.discardTray=this.mesh(new THREE.BoxGeometry(1.15,.15,1.35),this.mat(0x936747,.7),[1.1,1.47,0]);
    this.discardCard=this.mesh(new THREE.BoxGeometry(.74,.07,1.03),this.mat(0xffd98b,.35),[1.1,1.59,0]);
    // Workshop pedestals, books, lanterns and crystals
    for(let i=0;i<4;i++){const e=ELEMENTS[i],x=e.pos[0],z=e.pos[2];const pedestal=this.mesh(new THREE.CylinderGeometry(.95,1.1,.48,8),this.mat(0x5d4c78,.5,.2),[x,.38,z]);const gem=this.mesh(new THREE.OctahedronGeometry(.68,1),this.mat(e.color,.18,.12,{transparent:true,opacity:.84,emissive:e.color,emissiveIntensity:.35}),[x,1.35,z]);this.moving.push({obj:gem,kind:'float',baseY:1.35,phase:i+7});}
    for(let i=0;i<6;i++){const x=(i%3-1)*6.7,z=(i<3?-5.6:5.6);const col=this.mesh(new THREE.OctahedronGeometry(.55,1),this.mat([0x8edcf0,0xd6a9ef,0xffd18b][i%3],.2,.1,{transparent:true,opacity:.75}),[x,.9,z]);col.scale.set(.7,1.8,.7);}
    // Floating book and spell orbs
    const book=new THREE.Group();book.position.set(-6.4,2.5,1);this.scene.add(book);this.mesh(new THREE.BoxGeometry(1.1,.16,.85),this.mat(0x8d4d74,.55),[0,0,0],book);this.mesh(new THREE.BoxGeometry(.06,.18,.9),this.mat(0xf0d78c),[0,0,.02],book);this.moving.push({obj:book,kind:'float',baseY:2.5,phase:14});
    for(let i=0;i<8;i++){const orb=this.mesh(new THREE.SphereGeometry(.16,16,12),this.mat([0xffb6d2,0x91e5ff,0xd5b4ff,0xffe18c][i%4],.15,.1,{emissive:[0xff8cb7,0x5ccfff,0xa47cff,0xffd45b][i%4],emissiveIntensity:1.4}),[(Math.random()-.5)*13,1.6+Math.random()*3,(Math.random()-.5)*10]);this.moving.push({obj:orb,kind:'float',baseY:orb.position.y,phase:i+22});}
  }
  buildCharacters(){
    ELEMENTS.forEach((e,i)=>{const group=new THREE.Group();group.position.set(e.pos[0],.55,e.pos[2]+(e.pos[2]>0?.7:-.7));this.scene.add(group);
      const body=this.mesh(new THREE.SphereGeometry(.48,24,18),this.mat(e.color,.48,0),[0,.65,0],group);body.scale.set(1,.9,.8);
      const eyeMat=this.mat(0x302b3c,.25),eyes=[];for(const x of [-.17,.17]){const eye=this.mesh(new THREE.SphereGeometry(.055,12,10),eyeMat,[x,.72,.39],group);eyes.push(eye);this.mesh(new THREE.SphereGeometry(.018,8,8),this.mat(0xffffff),[x-.015,.745,.435],group);}
      const cheek=this.mat(0xffa4b2,.7);for(const x of [-.3,.3]){const c=this.mesh(new THREE.SphereGeometry(.075,10,8),cheek,[x,.54,.32],group);c.scale.set(1,.55,.3);}
      if(e.key==='火'){for(let j=0;j<3;j++){const flame=this.mesh(new THREE.ConeGeometry(.16,.48,8),this.mat([0xffb04f,0xff754b,0xffd36e][j],.4,0,{emissive:0xff5a32,emissiveIntensity:.25}),[(j-1)*.16,1.12+(j===1?.12:0),0],group);flame.rotation.z=(j-1)*-.25;}}
      if(e.key==='水'){const drop=this.mesh(new THREE.SphereGeometry(.18,16,12),this.mat(0xb9f3ff,.2,.05,{transparent:true,opacity:.8}),[0,1.05,0],group);drop.scale.set(.65,1.25,.65);}
      if(e.key==='風'){for(let j=0;j<3;j++){const cloud=this.mesh(new THREE.SphereGeometry(.19,12,10),this.mat(0xd9fff0),[(j-1)*.23,1.0,0],group);}}
      if(e.key==='土'){const sprout=this.mesh(new THREE.ConeGeometry(.1,.38,7),this.mat(0x69bd6f),[0,1.14,0],group);sprout.rotation.z=-.2;const leaf=this.mesh(new THREE.SphereGeometry(.12,12,10),this.mat(0x79d77c),[.14,1.23,0],group);leaf.scale.set(1,.45,.7);}
      group.userData.eyes=eyes;this.characterGroups.push({group,body,element:e});
    });
  }
  buildPiles(){
    const labels=[['火焰區',-7,0xff886b],['水晶區',7,0x6edcf7],['風之區',-7,0x9de9c2],['大地區',7,0xe6c78c]];
    labels.forEach(([name,x,c],i)=>{const z=i<2?-4.7:4.7;const torus=this.mesh(new THREE.TorusGeometry(.95,.055,8,48),this.mat(c,.3,.3,{emissive:c,emissiveIntensity:.5}),[x,.55,z]);torus.rotation.x=Math.PI/2;});
  }
  makeCard(card,idx){const g=new THREE.Group();const colors={'火':0xff765d,'水':0x4db9e8,'風':0x73cfa5,'土':0xc79a5b,'碰碰炸彈':0x8c68ce};const base=this.mesh(new THREE.BoxGeometry(.64,.09,.92),this.mat(colors[card]||0xaaaacc,.35,.08),[0,0,0],g);const border=this.mesh(new THREE.BoxGeometry(.55,.018,.82),this.mat(0xffedc2,.35,.25),[0,.055,0],g);const symbol=this.makeTextSprite(CARD[card]||'✦');symbol.position.set(0,.12,0);symbol.scale.set(.5,.5,1);g.add(symbol);g.rotation.x=-.15;return g;}
  makeTextSprite(text){const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');ctx.clearRect(0,0,128,128);ctx.font='86px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,64,68);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));}
  buildCards(){this.handCardsGroup=new THREE.Group();this.scene.add(this.handCardsGroup);this.deckBadge=this.makeTextSprite('40');this.deckBadge.position.set(-1.05,2.25,0);this.deckBadge.scale.set(.55,.35,1);this.scene.add(this.deckBadge);}
  bindControls(){
    const el=this.canvas;el.addEventListener('pointerdown',e=>{this.drag={x:e.clientX,y:e.clientY,yaw:this.yaw,pitch:this.pitch};el.setPointerCapture(e.pointerId);});
    el.addEventListener('pointermove',e=>{if(!this.drag)return;this.yaw=this.drag.yaw+(e.clientX-this.drag.x)*.006;this.pitch=THREE.MathUtils.clamp(this.drag.pitch+(e.clientY-this.drag.y)*.004,.28,1.08);this.cameraMode='custom';});
    el.addEventListener('pointerup',()=>this.drag=null);el.addEventListener('pointercancel',()=>this.drag=null);
    el.addEventListener('wheel',e=>{e.preventDefault();this.zoom=THREE.MathUtils.clamp(this.zoom+e.deltaY*.012,10,25);},{passive:false});
    document.getElementById('cameraReset')?.addEventListener('click',()=>this.resetCamera());
    document.getElementById('cameraWide')?.addEventListener('click',()=>this.setWide());
    document.getElementById('cameraBoard')?.addEventListener('click',()=>this.setBoard());
    document.getElementById('scenePause')?.addEventListener('click',()=>{this.paused=!this.paused;document.getElementById('scenePause').textContent=this.paused?'▶ 繼續動畫':'Ⅱ 暫停動畫';});
    document.getElementById('soundToggle')?.addEventListener('click',()=>{this.audioEnabled=!this.audioEnabled;document.getElementById('soundToggle').textContent=this.audioEnabled?'🔊 音效開':'🔇 音效關';if(this.audioEnabled)this.playTone(660,.12);});
  }
  resize(){const w=this.canvas.clientWidth||800,h=this.canvas.clientHeight||500;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
  resetCamera(){this.cameraMode='board';this.zoom=17;this.yaw=0;this.pitch=.66;this.target.set(0,1,0);}
  setBoard(){this.cameraMode='board';this.zoom=17;this.yaw=0;this.pitch=.66;this.target.set(0,1,0);}
  setWide(){this.cameraMode='wide';this.zoom=25;this.yaw=0;this.pitch=.54;this.target.set(0,.7,0);}
  updateGame(state){
    if(!state)return;const sig=`${state.phase}|${state.round}|${state.deck_count}|${state.discard_count}|${state.winner}|${state.current}|${state.bomber}|${state.recipient}|${state.players.map(p=>p.hand.join(',')).join('|')}`;
    if(this.lastState && sig!==this.lastSignature){if(state.phase==='slap')this.playEvent('bomb');else if(state.phase==='recipient_discard' && this.lastState.phase==='slap')this.playEvent('transfer');else if(state.phase==='won')this.playEvent('win');else if(state.discard_count>this.lastState.discard_count)this.playEvent('discard');else if(state.deck_count<this.lastState.deck_count)this.playEvent('draw');}
    this.lastSignature=sig;this.lastPhase=state.phase;this.lastState={...state,players:state.players.map(p=>({...p,hand:p.hand.slice()}))};
    this.handCardsGroup.children.forEach(o=>o.traverse(child=>{child.geometry?.dispose();if(child.material){child.material.map?.dispose();child.material.dispose();}}));this.handCardsGroup.clear();
    const n=state.players.length; state.players.forEach((player,pi)=>{const angle=-Math.PI/2+pi*Math.PI*2/n;const cx=Math.sin(angle)*4.25,cz=Math.cos(angle)*4.25;player.hand.forEach((card,ci)=>{const mesh=this.makeCard(card,ci);const spread=(ci-(player.hand.length-1)/2)*.62;mesh.position.set(cx+Math.cos(angle)*spread,1.62,cz+Math.sin(angle)*spread);mesh.rotation.y=angle;mesh.scale.set(.78,.78,.78);this.handCardsGroup.add(mesh);});});
    if(this.deckBadge){this.scene.remove(this.deckBadge);this.deckBadge.material.map?.dispose();this.deckBadge.material.dispose();}this.deckBadge=this.makeTextSprite(String(state.deck_count));this.deckBadge.position.set(-1.05,2.2,0);this.deckBadge.scale.set(.55,.35,1);this.scene.add(this.deckBadge);
    const active=state.phase==='slap'?state.bomber:state.phase.startsWith('recipient')?state.recipient:state.current;
    this.characterGroups.forEach((c,i)=>{c.group.userData.active=i===active;c.body.material.emissive.setHex(i===active?c.element.color:0x000000);c.body.material.emissiveIntensity=i===active?.22:0;});
    this.discardCard.material.color.setHex(state.discard_top?({'火':0xff765d,'水':0x4db9e8,'風':0x73cfa5,'土':0xc79a5b}[state.discard_top]||0x8c68ce):0xffd98b);
  }
  burst(color=0xb18aff,count=28){for(let i=0;i<count;i++){const m=this.mesh(new THREE.SphereGeometry(.045+Math.random()*.045,8,8),new THREE.MeshBasicMaterial({color,transparent:true}),[0,1.8,0]);m.userData.vel=new THREE.Vector3((Math.random()-.5)*.18,Math.random()*.18,(Math.random()-.5)*.18);m.userData.life=1.2;this.particles.push(m);}}
  playEvent(type){
    if(type==='draw'){this.core.material.emissiveIntensity=2.2;this.burst(0xffdf87,16);this.cameraZoomPulse(1.1);this.flyCard(-1.05,0,0,0,1.8,0,0x8c77c5);this.playTone(620,.12);}
    if(type==='discard'){this.burst(0x9bdff4,12);this.flyCard(0,1.8,0,1.1,1.6,0,0xe3bd7d);this.playTone(420,.08);}
    if(type==='transfer'){this.burst(0xffd46b,24);this.flyCard(0,1.7,0,2.7,1.8,2.4,0xffb7d1);this.playTone(760,.14);}
    if(type==='bomb'){this.cameraZoomPulse(1.35);this.flyCard(-1.05,1.8,0,0,2.6,0,0x9864db,true);this.burst(0xb58aff,70);this.shakeUntil=performance.now()+850;this.core.material.emissive.setHex(0x9e58ff);this.core.material.emissiveIntensity=3.5;this.playTone(130,.5,'sawtooth');}
    if(type==='win'){this.showTrophy();this.cameraMode='win';this.zoom=13;this.pitch=.55;this.target.set(0,1.2,0);this.burst(0xffd46b,110);this.characterGroups.forEach(c=>c.group.userData.celebrate=true);this.playTone(880,.3);setTimeout(()=>this.playTone(1175,.35),180);}
  }
  flyCard(x1,y1,z1,x2,y2,z2,color,bomb=false){const g=new THREE.Group();const body=this.mesh(bomb?new THREE.SphereGeometry(.38,20,16):new THREE.BoxGeometry(.68,.1,.94),this.mat(color,.28,.15,{emissive:color,emissiveIntensity:.35}),[0,0,0],g);if(bomb){const fuse=this.mesh(new THREE.ConeGeometry(.1,.28,8),this.mat(0xffd77a),[0,.45,0],g);fuse.rotation.z=-.4;}else{const icon=this.makeTextSprite('✦');icon.position.y=.08;icon.scale.set(.48,.48,1);g.add(icon);}g.position.set(x1,y1,z1);this.scene.add(g);this.eventAnimations.push({obj:g,from:new THREE.Vector3(x1,y1,z1),to:new THREE.Vector3(x2,y2,z2),start:performance.now(),duration:bomb?900:620,bomb});}
  showTrophy(){const g=new THREE.Group();const gold=this.mat(0xffd15f,.2,.7,{emissive:0xffb52e,emissiveIntensity:.5});const cup=this.mesh(new THREE.CylinderGeometry(.42,.22,.5,12,1,true),gold,[0,2.25,0],g);const stem=this.mesh(new THREE.CylinderGeometry(.09,.13,.38,12),gold,[0,1.82,0],g);const base=this.mesh(new THREE.CylinderGeometry(.38,.42,.14,16),gold,[0,1.58,0],g);const star=this.mesh(new THREE.OctahedronGeometry(.24,1),gold,[0,2.7,0],g);g.position.set(0,0,0);this.scene.add(g);this.moving.push({obj:g,kind:'float',baseY:0,phase:3});}
  playTone(freq,duration,wave='sine'){if(!this.audioEnabled)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;this.audioContext ||= new AC();if(this.audioContext.state==='suspended')this.audioContext.resume();const osc=this.audioContext.createOscillator(),gain=this.audioContext.createGain();osc.type=wave;osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,this.audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.07,this.audioContext.currentTime+.02);gain.gain.exponentialRampToValueAtTime(.0001,this.audioContext.currentTime+duration);osc.connect(gain);gain.connect(this.audioContext.destination);osc.start();osc.stop(this.audioContext.currentTime+duration+.03);}catch(e){/* 音效不可用不影響遊戲 */}}
  cameraZoomPulse(mult){this.pulse={start:performance.now(),from:this.zoom,to:Math.max(10,this.zoom/mult),duration:450};}
  animate(){requestAnimationFrame(()=>this.animate());const dt=Math.min(this.clock.getDelta(),.05),t=this.clock.elapsedTime;if(!this.paused){
      this.moving.forEach(({obj,kind,baseY,phase})=>{if(kind==='float'){obj.position.y=baseY+Math.sin(t*1.4+phase)*.13;obj.rotation.y+=dt*.35;}if(kind==='cloud'){obj.position.x+=dt*.12;if(obj.position.x>23)obj.position.x=-23;}if(kind==='sparkle'){obj.rotation.y+=dt*.5;obj.material.opacity=.5+.45*Math.sin(t*2+phase);}if(kind==='core'){obj.rotation.y+=dt*.7;obj.rotation.x+=dt*.35;}});
      this.characterGroups.forEach((c,i)=>{const g=c.group;const active=g.userData.active;g.position.y=.55+Math.sin(t*2.2+i)*.06+(active?Math.abs(Math.sin(t*5))*.12:0)+(g.userData.celebrate?Math.abs(Math.sin(t*7))*.55:0);g.rotation.y=Math.sin(t*.6+i)*.12;g.rotation.z=g.userData.celebrate?Math.sin(t*7)*.22:Math.sin(t*1.5+i)*.035;const blink=(Math.sin(t*1.7+i*2.3)>0.985)?0.12:1;c.group.userData.eyes.forEach(eye=>eye.scale.y=blink);});
      this.eventAnimations=this.eventAnimations.filter(a=>{const k=Math.min(1,(performance.now()-a.start)/a.duration);const ease=1-Math.pow(1-k,3);a.obj.position.lerpVectors(a.from,a.to,ease);a.obj.rotation.y+=dt*5;if(a.bomb){a.obj.scale.setScalar(1+Math.sin(k*Math.PI)*.45);}if(k>=1){this.scene.remove(a.obj);a.obj.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose();}});if(a.bomb)this.burst(0xb58aff,65);return false;}return true;});
      this.particles=this.particles.filter(p=>{p.userData.life-=dt;p.position.addScaledVector(p.userData.vel,dt*5);p.material.opacity=Math.max(0,p.userData.life);if(p.userData.life<=0){this.scene.remove(p);p.geometry.dispose();p.material.dispose();return false;}return true;});
      if(this.pulse){const k=Math.min(1,(performance.now()-this.pulse.start)/this.pulse.duration);this.zoom=THREE.MathUtils.lerp(this.pulse.to,this.pulse.from,k);if(k>=1)this.pulse=null;}
      if(this.shakeUntil&&performance.now()<this.shakeUntil){this.target.x=(Math.random()-.5)*.12;this.target.z=(Math.random()-.5)*.12;}else if(this.shakeUntil){this.shakeUntil=0;this.target.set(0,1,0);}
    }
    const horizontal=Math.cos(this.pitch)*this.zoom;const desired=new THREE.Vector3(this.target.x+Math.sin(this.yaw)*horizontal,this.target.y+Math.sin(this.pitch)*this.zoom,this.target.z+Math.cos(this.yaw)*horizontal);this.camera.position.lerp(desired,.085);this.currentTarget.lerp(this.target,.1);this.camera.lookAt(this.currentTarget);this.renderer.render(this.scene,this.camera);
  }
}
