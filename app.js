import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import * as C from './core.js';
const $=id=>document.getElementById(id);
const S={gamma:['Gamma',.3,4,1.7],detail:['Detail',0,.6,.14],floor:['Floor',0,.8,.12],smooth:['Smoothness',0,10,2],tilt:['Tilt fix',0,1.5,.9],
 relief:['Local relief',0,3,1.4],bottom:['Lower bottom',0,.8,.25],width:['Width mm',20,600,150],depth:['Depth mm',1,50,10],base:['Base mm',.5,20,2]};
for(const [k,[name,min,max,val]] of Object.entries(S))$('ctl').insertAdjacentHTML('beforeend',`<label>${name}<input id="${k}" type="range" min="${min}" max="${max}" step="${(max-min)/200}" value="${val}"><output>${val}</output></label>`);
let img,pipe,raw,cur,timer,tab='img',scene,camera,renderer,controls,mesh;
const say=t=>$('msg').textContent=t,val=k=>+$(k).value,wait=()=>new Promise(r=>setTimeout(r,30));
function data(limit){const k=Math.min(limit/Math.max(img.width,img.height),4),w=Math.round(img.width*k),h=Math.round(img.height*k);
 const c=new OffscreenCanvas(w,h),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.imageSmoothingQuality='high';x.drawImage(img,0,0,w,h);
 const d=x.getImageData(0,0,w,h).data,g=new Float32Array(w*h);for(let i=0;i<g.length;i++)g[i]=(.299*d[4*i]+.587*d[4*i+1]+.114*d[4*i+2])/255;return{g,w,h,c}}
function build(limit){const {g,w,h}=data(limit),p={};for(const k in S)p[k]=val(k);
 return{z:C.heightmap(g,C.resize(raw.d,raw.w,raw.h,w,h),C.plainMask(g,w,h),w,h,p),w,h}}
function show(){const cv=$('c2d'),x=cv.getContext('2d');$('v3').style.display=tab==='3d'?'block':'none';cv.style.display=tab==='3d'?'none':'block';
 if(!img)return;$('hint').hidden=true;
 if(tab==='img'){cv.width=img.width;cv.height=img.height;x.drawImage(img,0,0)}
 else if(tab==='hm'&&cur){cv.width=cur.w;cv.height=cur.h;const d=x.createImageData(cur.w,cur.h);cur.z.forEach((v,i)=>d.data.set([v*255,v*255,v*255,255],4*i));x.putImageData(d,0,0)}
 else if(tab==='3d'&&cur)draw3d()}
function draw3d(){const box=$('v3');if(!renderer){renderer=new THREE.WebGLRenderer({antialias:true});box.append(renderer.domElement);scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(40,1,1,5000);camera.position.set(0,-120,260);controls=new OrbitControls(camera,renderer.domElement);
  const l=new THREE.DirectionalLight(0xffffff,2.2);l.position.set(-1,1,1);scene.add(l,new THREE.AmbientLight(0xffffff,.5));
  renderer.setAnimationLoop(()=>renderer.render(scene,camera))}
 renderer.setSize(box.clientWidth,box.clientHeight);camera.aspect=box.clientWidth/box.clientHeight;camera.updateProjectionMatrix();
 const k=Math.min(1,500/Math.max(cur.w,cur.h)),w=Math.round(cur.w*k),h=Math.round(cur.h*k),z=C.resize(cur.z,cur.w,cur.h,w,h);
 const g=new THREE.PlaneGeometry(150,150*h/w,w-1,h-1),pos=g.attributes.position;z.forEach((v,i)=>pos.setZ(i,v*val('depth')*150/val('width')));g.computeVertexNormals();
 if(mesh){scene.remove(mesh);mesh.geometry.dispose()}mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xb5783f,roughness:.7}));scene.add(mesh)}
function setTab(t){tab=t;document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));show()}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>setTab(b.dataset.t));
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;img=await createImageBitmap(f);raw=cur=null;setTab('img');say('Image ready')};
async function make(){if(!img)return say('Open an image first');
 try{if(!pipe){say('Downloading AI model (first time only)...');const {pipeline}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.5');
   pipe=await pipeline('depth-estimation','onnx-community/depth-anything-v2-small',{dtype:'fp32'})}
  say('Reading depth...');await wait();const out=await pipe(data(1024).c.convertToBlob?URL.createObjectURL(await data(1024).c.convertToBlob()):'');
  const t=out.predicted_depth,[h,w]=t.dims.slice(-2);raw={d:Float32Array.from(t.data),w,h};cur=build(1200);setTab('hm');say('Done')}
 catch(e){say('Could not create the heightmap: '+e.message)}}
$('make').onclick=make;
$('ctl').oninput=e=>{e.target.nextElementSibling.textContent=(+e.target.value).toFixed(2);clearTimeout(timer);if(raw)timer=setTimeout(()=>{cur=build(1200);show()},300)};
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function full(fn){if(!raw)return say('Create the heightmap first');say('Preparing file...');await wait();try{await fn(build(+$('size').value));say('Saved')}catch(e){say('Could not save. Try a smaller size. '+e.message)}}
$('png').onclick=()=>full(async m=>save(await C.png16(m.z,m.w,m.h),'heightmap_16bit.png'));
$('stl').onclick=()=>full(m=>{const k=Math.min(1,1200/Math.max(m.w,m.h)),w=Math.round(m.w*k),h=Math.round(m.h*k);
 save(C.stl(C.resize(m.z,m.w,m.h,w,h),w,h,val('width'),val('depth'),val('base')),'relief.stl')});
