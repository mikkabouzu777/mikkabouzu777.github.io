import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const D=Math.PI/180, still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const S=Math.sin, lerp=(a,b,t)=>a+(b-a)*t, step=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

/* 最後の遊び: 1 秒おきに三回たたき、うとうとして、起きる */
const LOOP=9, HITS=[1.2,2.2,3.2];let clock=0;
function beat(c){c%=LOOP;let arm=0,hit=0;
  for(const h of HITS){const d=c-h;arm+=d<-.12?step(-.6,-.12,d):d<0?1-(d/.12+1)**2:0;if(d>=0)hit=Math.exp(-9*d)}
  return{arm,hit,doze:step(4.6,5.6,c)-step(8.2,8.6,c)}}
/* 姿勢: 骨は度（x 左右の軸、y 縦の軸、z 前後の軸）、root は体ごと */
const POSE={
  fall:t=>({root:[-18+8*S(t*.9),-24+10*S(t*.7),16*S(t*.55)-14,10*S(t*1.1)],
    uaL:[0,0,48+14*S(t*3)],uaR:[0,0,-22+16*S(t*2.6)],faL:[0,-20,20],faR:[0,20,-34],
    thL:[-58+10*S(t*2.4),0,14],thR:[26+12*S(t*2.1),0,-16],shL:[52,0,0],shR:[40,0,0],face:[-6,10*S(t*.8),6*S(t*1.2)]}),
  vr:t=>({root:[0,(innerWidth>700?48:-34)+7*S(t*.5),0,0],
    uaL:[0,-34+14*S(t*1.3),14+16*S(t*.9)],uaR:[0,48+14*S(t*1.1+1),-10+16*S(t*.8)],faL:[0,-20,0],faR:[0,22,0],
    thL:[-6,0,6],thR:[6,0,-6],shL:[0,0,0],shR:[0,0,0],face:[-10+8*S(t*.6),22*S(t*.75),0]}),
  live:t=>({root:[-4,-16+10*S(t*1.6),4*S(t*4.2),46*Math.abs(S(t*4.2))],
    uaL:[0,0,30+13*S(t*4.2)],uaR:[0,0,-30+13*S(t*4.2)],faL:[0,0,24],faR:[0,0,-24],
    thL:[-14*Math.abs(S(t*4.2)),0,6],thR:[-14*Math.abs(S(t*4.2)),0,-6],shL:[20,0,0],shR:[20,0,0],face:[-4,8*S(t*1.1),6*S(t*4.2)]}),
  sit:t=>({root:[0,-22,0,0],
    uaL:[0,-14,-56],uaR:[0,14,56],faL:[0,-30,0],faR:[0,30,0],
    thL:[-82,-8,0],thR:[-82,8,0],shL:[62+16*S(t*2),0,0],shR:[62-16*S(t*2),0,0],face:[14+3*S(t*.9),16*S(t*.45),0]}),
  point:t=>({root:[0,26,0,0],
    uaL:[0,-14,8+7*S(t*1.8)],uaR:[0,20,60],faL:[0,0,6],faR:[0,60,0],haL:[-90,28,0],grip:1,
    thL:[0,0,5],thR:[0,0,-5],shL:[0,0,0],shR:[0,0,0],face:[0,14+6*S(t*.9),5*S(t*1.8)]}),
  /* 合掌して読経する */
  pray:t=>({root:[3+2*S(t*1.6),30,0,0],
    uaL:[0,-98,-26],uaR:[0,98,26],faL:[0,-62,4],faR:[0,62,-4],haL:[0,24,96],haR:[0,-24,-96],
    thL:[0,0,2],thR:[0,0,-2],shL:[0,0,0],shR:[0,0,0],face:[9+4*S(t*1.6),0,2*S(t*.8)]}),
  /* 袖を広げてこちらを向く */
  open:t=>({root:[0,-10,0,0],
    uaL:[0,0,6+7*S(t*2.2)],uaR:[0,0,-6-7*S(t*2.2)],faL:[0,0,26+6*S(t*2.2-.6)],faR:[0,0,-26-6*S(t*2.2-.6)],
    thL:[0,0,3],thR:[0,0,-3],shL:[0,0,0],shR:[0,0,0],face:[-2+2*S(t*2.2),5*S(t*.7),6*S(t*1.1)]}),
  /* 洗濯ばさみで頭のてっぺんを留められて揺れる。root の 5 つ目は横のずれで、留めた所を動かさない */
  hang:t=>{const a=7*S(t*1.7);return{root:[0,16,a,300*(1-Math.cos(a*D)),300*S(a*D)],
    uaL:[0,0,-62-a],uaR:[0,0,62-a],faL:[0,0,-6-a],faR:[0,0,6-a],
    thL:[5*S(t*1.7-.8),0,4-a*.7],thR:[-5*S(t*1.7-.8),0,-4-a*.7],shL:[8,0,0],shR:[4,0,0],face:[6,10*S(t*.5),-a*.25]}},
  /* 跳び上がって、手のひらで文字をたたく。三回で飽きて、うとうとする */
  tap:t=>{const {arm,hit,doze}=beat(clock);return{root:[5*doze+2*S(clock*2)*doze+4*hit,24-8*arm,5*arm-7*hit,62*arm],
    uaL:[0,0,lerp(2+52*arm-20*hit,-58,doze)],uaR:[0,0,lerp(48-60*arm,56,doze)],faL:[0,0,lerp(4+14*arm-6*hit,0,doze)],faR:[0,0,-10*arm],haL:[0,0,lerp(20*arm-16*hit,0,doze)],
    thL:[-22*arm,0,4],thR:[14*arm,0,-4],shL:[34*arm,0,0],shR:[30*arm,0,0],face:[lerp(2-8*arm+7*hit,20+4*S(clock*2),doze),lerp(6,0,doze),lerp(-4*arm,9,doze)]}}
};
const BONE={uaL:'upper_armL',uaR:'upper_armR',faL:'forearmL',faR:'forearmR',thL:'thighL',thR:'thighR',shL:'shinL',shR:'shinR',haL:'handL',haR:'handR',face:'face'}, FLAT=[0,0,0];

const cv=document.getElementById('bouzu');
const gl=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});
const BOX=800, UNIT=BOX/1.75;                       /* 坊主を描く四角の一辺と、その中での身長（px） */
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(24,1,10,20000);cam.position.z=BOX/2/Math.tan(12*D);
scene.add(new THREE.HemisphereLight(0xffffff,0xecd8c0,1.7));
const key=new THREE.DirectionalLight(0xffffff,2.1);key.position.set(-.6,1,1.2);scene.add(key);

/* 居場所はページの中の座標で持つ。坊主の絵はページに貼り付くので、スクロールしても揺れない */
const seats=[...document.querySelectorAll('[data-pose]')];
/* 積み木の字: たたかれた字がつぶれ、はねが隣へ伝わる */
const blocks=[...document.querySelectorAll('.say i')].map(e=>({e,d:0}));
let spot=[];
function survey(){
  spot=seats.map(s=>{const r=s.getBoundingClientRect();return{x:r.left+scrollX+r.width/2,y:r.top+scrollY+r.height/2,h:r.height,p:innerWidth<=700&&s.dataset.narrow||s.dataset.pose}});
  const px=Math.round(Math.min(1200,BOX*Math.max(...spot.map(s=>s.h))/UNIT*Math.min(devicePixelRatio,2)));
  if(cv.width!==px)gl.setSize(px,px,false);
  /* たたく字は、手の届く所。ほかの字は、そこから遠いほど遅れてはねる */
  const at=e=>[e.offsetLeft+e.offsetWidth/2,e.offsetTop+e.offsetHeight/2],[x,y]=at(blocks[innerWidth<=700?9:6].e),f=innerWidth<=700?80:150;
  for(const b of blocks){const [u,v]=at(b.e);b.d=Math.hypot(u-x,v-y)/f}
}
survey();new ResizeObserver(survey).observe(document.body);addEventListener('resize',survey);

const tones=new THREE.DataTexture(new Uint8Array([218,242,255]),3,1,THREE.RedFormat);
tones.minFilter=tones.magFilter=THREE.NearestFilter;tones.needsUpdate=true;
const toon=c=>new THREE.MeshToonMaterial({color:c,gradientMap:tones});

const place=new THREE.Group(), turn=new THREE.Group();place.add(turn);scene.add(place);
const TALL=1.43, bones={};
const twice=f=>f().catch(()=>new Promise(r=>setTimeout(r,900)).then(f));   /* 通信が一度切れても、坊主だけは必ず出す */
const [data,tex]=await Promise.all([
  twice(()=>fetch('m/bouzu.glb').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status))),
  twice(()=>new THREE.TextureLoader().loadAsync('m/bouzu.png'))]);
tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
const model=(await new GLTFLoader().parseAsync(data,'')).scene;
model.traverse(o=>{if(o.isMesh){o.material=toon(0xffffff);o.material.map=tex;o.frustumCulled=false}});
model.position.y=-TALL/2;turn.add(model);
model.updateWorldMatrix(true,true);
const inv=model.getWorldQuaternion(new THREE.Quaternion()).invert();
for(const k in BONE){
  const b=model.getObjectByName(BONE[k]);if(!b)continue;
  bones[k]={b,rest:b.quaternion.clone(),up:inv.clone().multiply(b.parent.getWorldQuaternion(new THREE.Quaternion()))};
}

/* 小道具 */
function carry(name,g,at){const b=model.getObjectByName(name),m=new THREE.Matrix4().copy(b.matrixWorld).invert().multiply(new THREE.Matrix4().multiplyMatrices(model.matrixWorld,new THREE.Matrix4().makeTranslation(...at)));
  const h=new THREE.Group();h.applyMatrix4(m);h.add(g);b.add(h);return g}
const box=(w,h,d,r)=>{const s=new THREE.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
  return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:3,curveSegments:8})};
const goggles=new THREE.Group();
{const a=new THREE.Mesh(box(.5,.23,.13,.09),toon(0x1c1a19));a.position.z=.17;
 const f=new THREE.Mesh(box(.42,.15,.004,.06),toon(0xf6a51c));f.position.z=.32;
 /* レンズに、まっすぐな線の「三」 */
 const san=new THREE.Group(),ink=new THREE.MeshBasicMaterial({color:0x141211});san.position.z=.344;
 for(const [y,w] of [[.056,.15],[0,.125],[-.056,.18]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,.024),ink);m.position.y=y;san.add(m)}
 goggles.add(a,f,san)}
carry('face',goggles,[0,1.07,-.0]);
const FIST=1.45, arrow=new THREE.Group();   /* 手首をひねって握るので、寝かせて付けておく */
{const s=new THREE.Shape([[0,0],[0,-.62],[.165,-.5],[.293,-.83],[.335,-.814],[.207,-.484],[.43,-.44]].map(p=>new THREE.Vector2(...p)));
 const a=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.026,bevelEnabled:false}),toon(0xffffff));
 const e=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.016,bevelEnabled:true,bevelSize:.017,bevelThickness:.002,bevelSegments:1}),toon(0x141414));e.position.z=.003;
 const n=new THREE.Group(),k=-21*D,z=.88/FIST;n.add(a,e);n.rotation.z=k;n.scale.setScalar(z);   /* 軸の (.29,-.76) を握る */
 n.position.set(-z*(.29*Math.cos(k)+.76*S(k)),-z*(.29*S(k)-.76*Math.cos(k)),-.009);arrow.add(n);arrow.rotation.x=90*D;arrow.userData.n=n}
carry('handL',arrow,[.47,.607,.032]);
const lamp=new THREE.Group();
for(const s of [1,-1]){const l=new THREE.Mesh(new THREE.CapsuleGeometry(.024,.34,4,10),new THREE.MeshBasicMaterial({color:0xffc64a}));l.rotation.z=90*D;l.position.x=.16*s;
  carry(s>0?'handL':'handR',l,[.45*s,.62,.02]);(lamp.userData.l??=[]).push(l)}

const peg=new THREE.Group();
for(const s of [1,-1]){const m=new THREE.Mesh(box(.012,.12,.05,.004),toon(0xe4502b));m.position.set(.062*s,0,-.025);peg.add(m)}
carry('face',peg,[0,1.44,0]);

let face;model.traverse(o=>{if(o.isMesh&&o.morphTargetInfluences)face=o});

/* 腕・手・持ち物を顔に入れない。頭の中心から見た向きごとに、表面までの長さを持っておく */
const V=(...a)=>new THREE.Vector3(...a), HEAD=V(0,.95,.03), NU=48, NV=24, hull=new Float32Array(NU*NV);
const bind=n=>{const i=face.skeleton.bones.findIndex(b=>b.name===n);return{b:face.skeleton.bones[i],i,m:face.skeleton.boneInverses[i]}}, skull=bind('face');
{const {position:p,skinIndex:j,skinWeight:w}=face.geometry.attributes,raw=new Float32Array(NU*NV),d=V();
 for(let i=0;i<p.count;i++){let k=0;for(let c=0;c<4;c++)if(j.getComponent(i,c)===skull.i)k+=w.getComponent(i,c);
   if(k<.5)continue;d.fromBufferAttribute(p,i).sub(HEAD);const l=d.length(),u=Math.floor((Math.atan2(d.x,d.z)/Math.PI/2+.5)*NU)%NU,v=Math.min(NV-1,Math.floor(Math.acos(d.y/l)/Math.PI*NV));raw[v*NU+u]=Math.max(raw[v*NU+u],l)}
 for(let v=0;v<NV;v++)for(let u=0;u<NU;u++)for(const [a,c] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])hull[v*NU+u]=Math.max(hull[v*NU+u],raw[Math.min(NV-1,Math.max(0,v+c))*NU+(u+a+NU)%NU])}
const shell=d=>{const u=(Math.atan2(d.x,d.z)/Math.PI/2+.5)*NU-.5+NU,v=Math.min(NV-1,Math.max(0,Math.acos(d.y/d.length())/Math.PI*NV-.5)),a=Math.floor(u),c=Math.floor(v),e=Math.min(NV-1,c+1);
  return lerp(lerp(hull[c*NU+a%NU],hull[c*NU+(a+1)%NU],u-a),lerp(hull[e*NU+a%NU],hull[e*NU+(a+1)%NU],u-a),v-c)};
/* ゴーグルのベルトは頭の表面に沿わせる */
{const q=[];for(let n=0;n<28;n++){const t=n/28*2*Math.PI,d=V(S(t),.36,Math.cos(t)).normalize();q.push(d.multiplyScalar(shell(d)-.004).add(HEAD).sub(V(0,1.07,0)).setY(.0))}
 const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q,true),96,.026,8,true),toon(0x1c1a19));goggles.add(m)}
/* 当たりを見る点: [骨か物, 位置, 太さ] */
const arms=['L','R'].map(s=>{const k=s==='L'?1:-1,fa=bind('forearm'+s),ha=bind('hand'+s),at=(o,x,y,z,r)=>[o.b,V(k*x,y,z).applyMatrix4(o.m),r];
  return{up:bones['ua'+s].b,own:[at(fa,.31,.62,.02,.05),at(fa,.37,.62,.025,.045),at(ha,.43,.62,.03,.035),at(ha,.5,.622,.03,.035),at(ha,.57,.616,.035,.02)],
    held:s==='L'?[[arrow,[[0,0],[0,-.31],[0,-.62],[.165,-.5]].map(q=>[arrow.userData.n,V(...q,.02),.05])],[lamp.userData.l[0],[-.19,0,.19].map(y=>[lamp.userData.l[0],V(0,y,0),.03])]]
      :[[lamp.userData.l[1],[-.19,0,.19].map(y=>[lamp.userData.l[1],V(0,y,0),.03])]]}});
const toHead=new THREE.Matrix4(), out=new THREE.Matrix4(), PQ=new THREE.Quaternion(), RQ=new THREE.Quaternion(), pw=V(), ph=V(), hitP=V(), hitN=V(), piv=V(), ax=V();
function clear(){
  place.updateWorldMatrix(false,true);out.multiplyMatrices(skull.b.matrixWorld,skull.m);toHead.copy(out).invert();const size=out.getMaxScaleOnAxis();
  for(const {up,own,held} of arms){const pts=[...own,...held.filter(([o])=>o.scale.x>.5).flatMap(h=>h[1])];
    for(let n=0;n<10;n++){let deep=.002;
      for(const [o,at,r] of pts){pw.copy(at).applyMatrix4(o.matrixWorld);ph.copy(pw).applyMatrix4(toHead).sub(HEAD);const d=shell(ph)+r-ph.length();if(d>deep){deep=d;hitP.copy(pw);hitN.copy(ph).normalize().transformDirection(out)}}
      if(deep===.002)break;
      piv.setFromMatrixPosition(up.matrixWorld);hitP.sub(piv);const l=hitP.length();ax.crossVectors(hitP,hitN);const s=ax.length()/l;if(s<.05)break;
      RQ.setFromAxisAngle(ax.normalize(),Math.min(.4,deep*size/l/Math.max(.35,s)));up.parent.getWorldQuaternion(PQ);
      up.quaternion.premultiply(PQ).premultiply(RQ).premultiply(PQ.invert());up.updateWorldMatrix(false,true)}}
}
const shut=face.morphTargetDictionary.close;
/* まばたき: すばやく閉じ、ゆっくり開く。間は 2〜6 秒で不ぞろい、ときどき 2 回続ける */
let next=2;
const blink=t=>{const d=t-next;if(d<0)return 0;if(d>.3){next=t+(Math.random()<.2?.12:2+Math.random()*4);return 0}
  return d<.08?step(0,.08,d):d<.12?1:1-step(.12,.3,d)};
const MOUTH={fall:t=>[4,1],vr:t=>[2,.5+.5*S(t*.9)],live:t=>[0,Math.abs(S(t*4.2))],sit:t=>[1,.3],point:t=>[0,.5+.5*S(t*3)],pray:t=>[S(t*1.1)>0?0:4,.3+.7*Math.abs(S(t*5.2))],open:t=>[1,.6],hang:t=>[1,.6],tap:t=>{const {hit,doze}=beat(clock);return doze>.5?[1,1]:[0,hit]}};

/* 左手の指。grip で握る */
const fingers=[];
for(const [n,...a] of [['f_index',-72,-45,-68],['f_middle',-72,-45,-68],['f_ring',-72,-45,-68],['f_pinky',-72,-45,-68],['thumb',-72,15,40]])a.forEach((z,i)=>{
  const b=model.getObjectByName(`${n}0${i+1}L`);fingers.push({b,rest:b.quaternion.clone(),up:inv.clone().multiply(b.parent.getWorldQuaternion(new THREE.Quaternion())),z})});
const E=new THREE.Euler(), Q=new THREE.Quaternion(), U=new THREE.Quaternion();
function pose(a,b,w,t){
  const A=POSE[a](t),B=POSE[b](t);
  for(const k in bones){
    const o=bones[k],p=A[k]||FLAT,q=B[k]||FLAT;
    Q.setFromEuler(E.set(lerp(p[0],q[0],w)*D,lerp(p[1],q[1],w)*D,lerp(p[2],q[2],w)*D));
    U.copy(o.up).invert();o.b.quaternion.copy(U).multiply(Q).multiply(o.up).multiply(o.rest);
  }
  const g=lerp(A.grip||0,B.grip||0,w);bones.haL.b.scale.setScalar(lerp(1,FIST,g));   /* 握りこぶしは少し大きく見せる */
  for(const o of fingers){Q.setFromEuler(E.set(0,0,o.z*g*D));U.copy(o.up).invert();o.b.quaternion.copy(U).multiply(Q).multiply(o.up).multiply(o.rest)}
  const r=[0,1,2,3,4].map(i=>lerp(A.root[i]||0,B.root[i]||0,w));
  turn.rotation.set((r[0]-360*w)*D,r[1]*D,r[2]*D);
  return r;
}
function play(){
  const c=clock%LOOP,h=HITS.findLast(h=>h<=c);
  for(const {e,d} of blocks){const a=h===undefined?9:c-h-d*.075;
    if(a<0||a>1.2){if(e.style.transform)e.style.transform='';continue}
    const up=a<.4?S(Math.PI*a/.4):a<.62?.28*S(Math.PI*(a-.4)/.22):0,sq=Math.exp(-7*a)*Math.cos(20*a)*(d?.1:.34);
    e.style.transform=`translateY(${(-up*(d?.42:.05)*Math.max(.45,1-d*.09)).toFixed(3)}em) rotate(${(up*(d%2>1?9:-7)*(d?1:0)).toFixed(1)}deg) scale(${(1+sq*.6).toFixed(3)},${(1-sq).toFixed(3)})`}
}
let since=0;
let way=null,last=0;                                 /* way: 何番目の居場所にいるか（1.5 なら 1 と 2 のあいだ） */
function draw(ms){
  const t=still?0:ms/1000,mid=scrollY+innerHeight/2,n=spot.length;
  let i=0;while(i<n-2&&spot[i+1].y<=mid)i++;
  const end=scrollY+innerHeight>=document.documentElement.scrollHeight-4;
  const to=end?n-1:i+step(.3,.74,1-(spot[i+1].y-mid)/Math.min(spot[i+1].y-spot[i].y,innerHeight*1.35));   /* 次の居場所の手前でだけ飛ぶ */
  way=way===null||still?to:to+(way-to)*Math.exp(-Math.min(.1,(ms-last)/1000)*13);last=ms;
  if(Math.abs(way-to)<.0005)way=to;
  i=Math.min(n-2,Math.floor(way));const w=way-i,a=spot[i],b=spot[i+1],pa=a.p,pb=b.p;
  const h=lerp(a.h,b.h,w)*(1-(innerWidth<700?.5:.3)*S(Math.PI*w)),k=h/UNIT,x=lerp(a.x,b.x,w),y=lerp(a.y,b.y,w);
  cv.style.transform=`translate3d(${x-BOX*k/2}px,${y-BOX*k/2}px,0) scale(${k})`;
  if(y+BOX*k/2<scrollY-200||y-BOX*k/2>scrollY+innerHeight+200)return;
  const near=(pa==='tap'?1-w:0)+(pb==='tap'?w:0);since=near<.98?t:since;clock=t-since;play();
  const r=pose(pa,pb,w,t);place.position.set(r[4]*UNIT/600,r[3]*UNIT/600,0);place.scale.setScalar(UNIT/TALL);
  const on=n=>Math.max(.0001,(pa===n?1-w:0)+(pb===n?w:0));
  /* ゴーグルは、宙返りで背中がこちらを向いた時に掛け替える */
  goggles.visible=(w<.5?pa:pb)==='vr';arrow.scale.setScalar(on('point'));peg.scale.setScalar(on('hang'));lamp.userData.l.forEach(l=>l.scale.setScalar(on('live')));
  const f=face.morphTargetInfluences;f.fill(0);for(const [n,k] of [[pa,1-w],[pb,w]]){const [i,v]=MOUTH[n](t);f[i]+=v*k}
  f[shut]=Math.max(still?0:blink(t),near*step(.3,.9,beat(clock).doze));
  clear();gl.render(scene,cam);
}

cv.classList.add('on');
gl.setAnimationLoop(draw);
