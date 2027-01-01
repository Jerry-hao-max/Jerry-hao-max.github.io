import * as THREE from './vendor/three.module.js';
import {orbitConfig,positionAt,TAU} from './orbital-math.js';
export function createSolarSystem(host,nodes,ui){
 const canvas = document.createElement('canvas');
 const options = {antialias:true,alpha:true,powerPreference:'low-power'};
 const context = canvas.getContext('webgl2', options);
 if (!context) return null;
 const renderer = new THREE.WebGLRenderer({canvas, context, ...options});
 renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
 renderer.outputColorSpace = THREE.SRGBColorSpace;
 renderer.toneMapping = THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure = 1.05;
 canvas.setAttribute('aria-hidden', 'true');
 const scene = new THREE.Scene();
 const camera = new THREE.PerspectiveCamera(42, 1, .1, 220);
 const motion = matchMedia('(prefers-reduced-motion: reduce)');
 scene.add(new THREE.AmbientLight(0x889acc,.48));scene.add(new THREE.PointLight(0xe4f4ff,135,0,1.3));
 const owned=[],bodies=[],pickables=[],orbitLines=[];const focusOffset=new THREE.Vector3(0,5,11);const save=o=>(owned.push(o),o);
 const sphereGeo=save(new THREE.SphereGeometry(1,40,28));
 const starMaterial=save(new THREE.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;uniform float time;void main(){float n=sin(v.x*19.+time*.6)*sin(v.y*22.-time*.4)*sin(v.z*16.);gl_FragColor=vec4(mix(vec3(.38,.62,1.),vec3(.85,.96,1.),.65+n*.15),1.);}'}));
 const sun=new THREE.Mesh(sphereGeo,starMaterial);sun.scale.setScalar(1.65);scene.add(sun);
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;const gc=glowCanvas.getContext('2d'),g=gc.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(190,235,255,.8)');g.addColorStop(.25,'rgba(90,160,255,.3)');g.addColorStop(.55,'rgba(128,80,230,.10)');g.addColorStop(1,'rgba(80,70,200,0)');gc.fillStyle=g;gc.fillRect(0,0,128,128);const glowTex=save(new THREE.CanvasTexture(glowCanvas)),glowMat=save(new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})),halo=new THREE.Sprite(glowMat);halo.scale.set(10,10,1);scene.add(halo);
 const coronaGeo=save(new THREE.BufferGeometry()),coronaData=new Float32Array(450*3);for(let i=0;i<450;i++){const a=i*2.39996,z=1-2*(i+.5)/450,r=2.1+(i%13)*.045;coronaData[i*3]=Math.cos(a)*Math.sqrt(1-z*z)*r;coronaData[i*3+1]=z*r;coronaData[i*3+2]=Math.sin(a)*Math.sqrt(1-z*z)*r;}coronaGeo.setAttribute('position',new THREE.BufferAttribute(coronaData,3));const corona=new THREE.Points(coronaGeo,save(new THREE.PointsMaterial({color:0x8fbcff,size:.035,transparent:true,opacity:.65,depthWrite:false})));scene.add(corona);
 const colors=['#aaa69e','#c9a970','#2d8eaa','#a85436','#b28c67','#c8b285','#65b7c6'],radii=[.37,.55,.62,.45,1.05,.9,.72];
 function texture(i){const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=colors[i];ctx.fillRect(0,0,512,256);let seed=1234+i;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let k=0;k<1800;k++){const x=rand()*512,y=rand()*256;ctx.fillStyle=k%2?'rgba(255,248,224,.12)':'rgba(15,20,28,.15)';ctx.beginPath();if(i>=4)ctx.ellipse(x,y,40+rand()*95,1+rand()*3,0,0,TAU);else if(i===2)ctx.ellipse(x,y,rand()*20+3,rand()*5+2,-.3,0,TAU);else ctx.arc(x,y,rand()*(i===1?15:5)+1,0,TAU);ctx.fill();}const t=save(new THREE.CanvasTexture(c));t.colorSpace=THREE.SRGBColorSpace;return t;}
 for(let i=0;i<7;i++){const p=orbitConfig(i),tex=texture(i),mat=save(new THREE.MeshStandardMaterial({map:tex,roughness:i===2?.45:.85,bumpMap:tex,bumpScale:i===0||i===3?.055:.015,emissive:0x25486a,emissiveIntensity:0}));const mesh=new THREE.Mesh(sphereGeo,mat);mesh.scale.setScalar(radii[i]);const group=new THREE.Group();group.add(mesh);
 if([1,2,6].includes(i)){const atmosphere=new THREE.Mesh(sphereGeo,save(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{tint:{value:new THREE.Color(i===1?0xb3a57a:0x529bbf)}},vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',fragmentShader:'varying vec3 n;varying vec3 v;uniform vec3 tint;void main(){float rim=pow(1.-max(dot(normalize(n),normalize(v)),0.),3.);gl_FragColor=vec4(tint,rim*.22);}'})));atmosphere.scale.setScalar(radii[i]*1.06);group.add(atmosphere);}
 group.rotation.z=.12+i*.025;scene.add(group);mesh.userData.index=i;pickables.push(mesh);if(i===5||i===6){for(let j=0;j<(i===5?3:1);j++){const geo=save(new THREE.RingGeometry(radii[i]*(1.4+j*.26),radii[i]*(1.6+j*.26),96));const ring=new THREE.Mesh(geo,save(new THREE.MeshStandardMaterial({color:i===5?0xc7b58d:0x8abacb,side:THREE.DoubleSide,transparent:true,opacity:.35+j*.12,roughness:.9,depthWrite:false})));ring.rotation.x=-Math.PI/2+.4;group.add(ring);}}bodies.push({group,mesh,p,radius:radii[i]});const points=[];for(let j=0;j<=192;j++){const v=positionAt({...p,initialMeanAnomaly:0},p.orbitalPeriod*j/192);points.push(new THREE.Vector3(v.x,v.y,v.z));}const line=new THREE.Line(save(new THREE.BufferGeometry().setFromPoints(points)),save(new THREE.LineBasicMaterial({color:0x8995d6,transparent:true,opacity:.24})));scene.add(line);orbitLines.push(line);}
 const events = new AbortController();
 const opts = {signal: events.signal};
 const labels = nodes.map((node, index) => {
   const button = document.createElement('button');
   button.className = 'solar-label';
   button.type = 'button';
   button.tabIndex = -1;
   button.textContent = node.label;
   button.setAttribute('aria-haspopup', 'dialog');
   button.setAttribute('aria-controls', 'solar-detail');
   button.addEventListener('click', () => ui.open(index, button), opts);
   button.addEventListener('pointerenter', () => ui.hover(index), opts);
   button.addEventListener('pointerleave', () => ui.hover(-1), opts);
   return button;
 });
 host.prepend(canvas);
 host.append(...labels);

 const ray = new THREE.Raycaster();
 const pointer = new THREE.Vector2();
 const projected = new THREE.Vector3();
 const target = new THREE.Vector3();
 const desiredTarget = new THREE.Vector3();
 const desiredCamera = new THREE.Vector3();
 const defaultView = {yaw: .35, elevation: .78, distance: 87};
 let {yaw, elevation, distance} = defaultView;
 let drag, dead = false, initialized = false;

 function pick(event) {
   const rect = canvas.getBoundingClientRect();
   pointer.set((event.clientX - rect.left) / rect.width * 2 - 1,
     1 - (event.clientY - rect.top) / rect.height * 2);
   ray.setFromCamera(pointer, camera);
   return ray.intersectObjects(pickables, false)[0]?.object.userData.index ?? -1;
 }
 canvas.addEventListener('pointermove', event => {
   if (!drag) {
     const hit = pick(event);
     canvas.style.cursor = hit >= 0 ? 'pointer' : '';
     ui.hover(hit);
     return;
   }
   yaw -= (event.clientX - drag.x) * .005;
   elevation = THREE.MathUtils.clamp(elevation + (event.clientY - drag.y) * .004, .35, 1.25);
   drag = {x: event.clientX, y: event.clientY};
   ui.wake();
 }, opts);
 canvas.addEventListener('pointerleave', () => ui.hover(-1), opts);
 canvas.addEventListener('pointerdown', event => {
   if (event.button !== 0) return;
   const hit = pick(event);
   if (hit >= 0) {
     ui.open(hit);
     return;
   }
   drag = {x: event.clientX, y: event.clientY};
   canvas.setPointerCapture(event.pointerId);
   ui.drag(true);
 }, opts);
 function endDrag() {
   if (!drag) return;
   drag = null;
   ui.drag(false);
 }
 canvas.addEventListener('lostpointercapture', endDrag, opts);
 canvas.addEventListener('pointercancel', endDrag, opts);
 canvas.addEventListener('wheel', event => {
   if (!event.shiftKey) return;
   event.preventDefault();
   distance = THREE.MathUtils.clamp(distance + (event.deltaY || event.deltaX) * .025, 55, 110);
   ui.wake();
 }, {...opts, passive: false});
 function reset() {
   ({yaw, elevation, distance} = defaultView);
   ui.wake();
 }
 function size() {
   const {width, height} = host.getBoundingClientRect();
   if (!width || !height) return;
   renderer.setSize(width, height, false);
   camera.aspect = width / height;
   camera.updateProjectionMatrix();
   ui.wake();
 }
 const resize = new ResizeObserver(size);
 resize.observe(host);
 size();

 function render(time, dt, {selected, hovered, focused}) {
   for (const [index, body] of bodies.entries()) {
     positionAt(body.p, time, body.group.position);
     body.mesh.rotation.y = time * body.p.rotationSpeed;
     const active = index === hovered || index === focused || index === selected;
     body.mesh.material.emissiveIntensity = active ? .32 : 0;
     orbitLines[index].material.opacity = active ? .68 : .24;
     labels[index].classList.toggle('is-active', active);
   }
   starMaterial.uniforms.time.value = time;
   corona.rotation.y = time * .06;
   if (selected >= 0) {
     desiredTarget.copy(bodies[selected].group.position);
     desiredCamera.copy(desiredTarget).add(focusOffset);
   } else {
     desiredTarget.set(0, 0, 0);
     desiredCamera.set(Math.sin(yaw) * Math.cos(elevation) * distance, Math.sin(elevation) * distance,
       Math.cos(yaw) * Math.cos(elevation) * distance);
   }
   const amount = !initialized || motion.matches ? 1 : 1 - Math.exp(-dt * 6);
   camera.position.lerp(desiredCamera, amount);
   target.lerp(desiredTarget, amount);
   camera.lookAt(target);
   initialized = true;
   renderer.render(scene, camera);
   const width = host.clientWidth;
   const height = host.clientHeight;
   for (const [index, label] of labels.entries()) {
     projected.copy(bodies[index].group.position).project(camera);
     label.style.left = (projected.x * .5 + .5) * width + 'px';
     label.style.top = (.5 - projected.y * .5) * height + 16 + 'px';
     label.hidden = projected.z > 1 || Math.abs(projected.x) > .95 || Math.abs(projected.y) > .9 ||
       (selected >= 0 && selected !== index);
   }
 }

 function moving() {
   return camera.position.distanceToSquared(desiredCamera) > .0004 ||
     target.distanceToSquared(desiredTarget) > .0004;
 }
 canvas.addEventListener('webglcontextlost', event => {
   event.preventDefault();
   dispose();
   ui.fallback();
 }, opts);
 function dispose() {
   if (dead) return;
   dead = true;
   endDrag();
   events.abort();
   resize.disconnect();
   owned.forEach(item => item.dispose());
   renderer.dispose();
   renderer.forceContextLoss();
   canvas.remove();
   labels.forEach(label => label.remove());
 }
 return {render, moving, reset, dispose};
}
