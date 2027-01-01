// What makes things look solid: surface grain, sky with clouds and a far skyline, reflections and the sun's shadows.
import * as THREE from 'three';

let grain;
/** A seamless cloudy texture. Every wall, road and field gets its roughness from it. */
export function grainTexture() {
  if (grain) return grain;
  const N = 256, d = new Uint8Array(N * N); let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sum = new Float32Array(N * N);
  for (const [cells, amp] of [[8, 0.3], [16, 0.25], [32, 0.2], [64, 0.15], [128, 0.1]]) {
    const g = Float32Array.from({ length: cells * cells }, rnd), at = (x, y) => g[(y % cells) * cells + (x % cells)], k = cells / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x * k, fy = y * k, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
      sum[y * N + x] += amp * ((at(ix, iy) * (1 - a) + at(ix + 1, iy) * a) * (1 - b) + (at(ix, iy + 1) * (1 - a) + at(ix + 1, iy + 1) * a) * b);
    }
  }
  for (let i = 0; i < d.length; i++) d[i] = Math.max(0, Math.min(255, ((sum[i] - 0.5) * 1.9 + 0.5) * 255));
  grain = new THREE.DataTexture(d, N, N, THREE.RedFormat); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.magFilter = THREE.LinearFilter; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.generateMipmaps = true; grain.anisotropy = 4; grain.needsUpdate = true;
  return grain;
}

/** Gives a material grain and stains that stay fixed to the world, so nothing needs its own picture. */
export function rough(mat, amount = 0.34, soil = null) { // soil: a second colour that shows through in patches
  mat.onBeforeCompile = (s) => {
    s.uniforms.gMap = { value: grainTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gP; varying vec3 gN;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 gQ = vec4(position, 1.); vec3 gM = normal;
      #ifdef USE_INSTANCING
        gQ = instanceMatrix * gQ; gM = mat3(instanceMatrix) * gM;
      #endif
      gP = (modelMatrix * gQ).xyz; gN = mat3(modelMatrix) * gM;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D gMap; varying vec3 gP; varying vec3 gN;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gA = abs(gN); vec2 gU = gA.y > gA.x && gA.y > gA.z ? gP.xz : gA.x > gA.z ? gP.zy : gP.xy;
      float gV = texture2D(gMap, gU * .045).r * .45 + texture2D(gMap, gU * .31).r * .33 + texture2D(gMap, gU * 1.7).r * .22;
      ${soil ? 'diffuseColor.rgb = mix(diffuseColor.rgb, soilC, smoothstep(.45, .68, texture2D(gMap, gU * .012).r * .55 + gV * .45));' : ''}
      diffuseColor.rgb *= 1. + (gV - .5) * ${(amount * 2).toFixed(3)};`);
    if (soil) { s.uniforms.soilC = { value: new THREE.Color(soil) }; s.fragmentShader = 'uniform vec3 soilC;\n' + s.fragmentShader; }
  };
  mat.customProgramCacheKey = () => `rough${amount}${!!soil}`;
  return mat;
}

/** A soft bright edge, as if the sky lit the character from behind. */
export function rim(mat, strength = 0.35) {
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rK = 1. - saturate(dot(normal, normalize(vViewPosition))); outgoingLight += diffuseColor.rgb * rK * rK * rK * ${strength.toFixed(2)} * 3.;\n#include <opaque_fragment>`); };
  mat.customProgramCacheKey = () => `rim${strength}`;
  return mat;
}

/** Sky dome. `line` draws something far away at the horizon: 1 city, 2 hills. */
export function makeSky() {
  const u = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, f: { value: new THREE.Color() }, stars: { value: 0 }, cloud: { value: 0.5 }, line: { value: 1 }, lit: { value: 0 }, moon: { value: 0 }, t: { value: 0 }, orb: { value: new THREE.Vector3(0, 0.2, -1) }, orbC: { value: new THREE.Color() }, gMap: { value: grainTexture() } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b,c,f,orb,orbC; uniform float stars,cloud,line,lit,t,moon; uniform sampler2D gMap;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.55); }
      float G(vec2 p){ return textureLod(gMap,p,0.).r; }
      float puff(vec2 p){ return G(p)*.5+G(p*2.3+.31)*.27+G(p*5.3+.62)*.15+G(p*12.1+.17)*.08; }
      void main(){ vec3 n=normalize(d), O=normalize(orb); float y=n.y; vec3 k=mix(c,b,smoothstep(.02,.24,y)); k=mix(k,a,smoothstep(.18,.62,y)); k=mix(f,k,smoothstep(-.02,.1,y));
        float o=dot(n,O), g1=max(o,0.);
        vec3 X=normalize(cross(vec3(0.,1.,0.),O)), Y=cross(O,X); vec2 m=vec2(dot(n,X),dot(n,Y)); // flat picture of the sun or moon
        vec3 g=floor(n*330.); float s0=h(g), s=step(.9966,s0)*(1.-smoothstep(.1,.5,length(fract(n*330.)-.5)))*smoothstep(.12,.45,y)*stars; s*=(.25+.75*pow(h(g+3.),3.))*(.8+.2*sin(t*3.+s0*9e4));
        k+=s*mix(vec3(1.,.86,.7),vec3(.75,.86,1.),h(g+7.))*1.5;
        float mw=1.-smoothstep(0.,.3,abs(dot(n,normalize(vec3(.62,.42,.66))))); k+=vec3(.5,.55,.75)*mw*stars*stars*.075*smoothstep(.1,.5,y)*(.3+1.4*G(n.xz*.7));
        if(moon<.5){ k+=orbC*(.55*pow(g1,900.)+.34*pow(g1,70.)+.2*pow(g1,9.)); k=mix(k,max(k,orbC*.5+vec3(1.5)),(1.-smoothstep(.026,.031,length(m)))*step(0.,o)); }
        else { float r=length(m)/.043; k+=orbC*(.2*pow(g1,160.)+.09*pow(g1,14.)); if(r<1.&&o>0.){ vec2 q=m/.043; q*=1.+.3*r*r; float sea=smoothstep(.44,.6,G(q*.05+vec2(.37,.12))*.7+G(q*.17)*.3), cr=0.;
            for(int i=0;i<3;i++){ vec2 z=q*(2.3+float(i)*2.6)+float(i)*3.7, id=floor(z); float j=h(vec3(id,float(i))), e=length(fract(z)-.5-(j-.5)*.35)/(.12+.24*fract(j*7.)); cr+=step(.45,j)*((1.-smoothstep(0.,.3,abs(e-1.)))*.13-(1.-smoothstep(.5,1.,e))*.1); }
            vec3 N=vec3(q/(1.+.3*r*r),sqrt(max(0.,1.-r*r))); float lg=smoothstep(-.1,.55,dot(N,normalize(vec3(.5,.3,.75)))); vec3 mc=vec3(1.,.965,.88)*(1.02-.42*sea+.26*(G(q*.6)-.5)+cr)*lg; k=mix(k,mc*1.12,(1.-smoothstep(.96,1.,r))*(.15+.85*lg)); } }
        vec2 q=n.xz/(max(y,.02)+.14)*.075+vec2(t*.0011,-t*.0005); float w=puff(q); // clouds, lit on the side that faces the sun
        float cover=mix(.66,.49,cloud), dn=smoothstep(cover,cover+.16,w)*smoothstep(.02,.16,y), sh=clamp((w-puff(q+normalize(O.xz+1e-4)*.016))*7.+.45,0.,1.), th=smoothstep(cover+.04,cover+.3,w);
        vec3 shade=mix(mix(k,f,.35),a,.25)*mix(.92,.62,th), sun=mix(mix(f,vec3(1.),.35),orbC,.5)*mix(.35+.65*length(f)/1.2,1.,1.-moon), col=mix(shade,sun,sh*(1.-.45*th)); col+=orbC*(1.-th)*pow(g1,18.)*.55;
        k=mix(k,col,dn*.94);
        float az=atan(n.x,-n.z), top=0., far=0.;
        if(line>1.5){ top=.034+.02*sin(az*5.)+.013*sin(az*13.+1.)+.008*(G(vec2(az*1.7,.2))-.5); far=.07+.03*sin(az*3.+2.)+.012*sin(az*9.)+.014*(G(vec2(az*1.1,.7))-.5); }
        else if(line>.5){ float i=floor(az*30.), j=floor(az*19.+.5); top=.02+.06*fract(sin(i*91.7)*437.5); far=.04+.075*fract(sin(j*53.3)*917.1); }
        if(y<far) k=mix(k,mix(f,a,.3),.5);
        if(y<top){ k=mix(k,mix(f,a,.5),.72); if(line>.5&&line<1.5){ vec2 v=vec2(az*420.,y*480.); vec2 z=floor(v); float win=step(.78,fract(sin(dot(z,vec2(12.9,78.2)))*43758.5))*step(.35,fract(v.x))*step(.45,fract(v.y)); k+=mix(vec3(1.,.66,.3),vec3(.8,.9,1.),step(.8,fract(z.x*.37+z.y*.61)))*win*lit; } }
        k=mix(k,f,1.-smoothstep(-.01,.035,y)); gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), mat); dome.renderOrder = -10; dome.frustumCulled = false;
  /** look: { sky: [top, middle, low], fog, orb: [x, y, z], orbC, stars, cloud, line, lit } */
  dome.userData.set = (l) => { u.a.value.set(l.sky[0]); u.b.value.set(l.sky[1]); u.c.value.set(l.sky[2]); u.f.value.set(l.fog); u.orb.value.set(...l.orb); u.orbC.value.set(l.orbC); for (const k of ['stars', 'cloud', 'line', 'lit', 'moon']) u[k].value = l[k] ?? 0; };
  dome.userData.u = u; return dome;
}

/** Reflections for shiny things, taken from that sky. */
export function skyLight(renderer, dome) {
  const p = new THREE.PMREMGenerator(renderer), s = new THREE.Scene(), m = new THREE.Mesh(dome.geometry, dome.material); m.scale.setScalar(0.05); s.add(m);
  const r = p.fromScene(s, 0.03, 0.1, 100); p.dispose(); return r;
}

/** The sun with real shadows that travel with the player. size = half the width of the lit square in metres. */
export function makeSun(color, power, dir, size = 42, dark = 0.72) {
  const d = new THREE.DirectionalLight(color, power), at = new THREE.Vector3(), v = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), n = new THREE.Vector3(...dir).normalize();
  Object.assign(d.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 190 }); d.shadow.camera.updateProjectionMatrix(); d.shadow.bias = -0.0006; d.shadow.normalBias = 0.05; d.shadow.radius = 2.5; d.shadow.intensity = dark;
  d.userData.aim = (x, y, z) => { // moves in whole shadow pixels, so edges do not crawl
    const px = (size * 2) / d.shadow.mapSize.x; right.set(0, 1, 0).cross(n).normalize(); up.copy(n).cross(right); at.set(x, y, z);
    v.copy(right).multiplyScalar(Math.round(at.dot(right) / px) * px).addScaledVector(up, Math.round(at.dot(up) / px) * px).addScaledVector(n, at.dot(n));
    d.target.position.copy(v); d.position.copy(v).addScaledVector(n, 95); d.target.updateMatrixWorld();
  };
  d.userData.dir = (...q) => n.set(...q).normalize();
  /** quality: 0 none, 1 phone, 2 laptop */
  d.userData.quality = (q) => { d.castShadow = q > 0; const m = q > 1 ? 2048 : 1024; if (d.shadow.mapSize.x !== m) { d.shadow.mapSize.set(m, m); d.shadow.map?.dispose(); d.shadow.map = null; } };
  return d;
}
/** Marks a whole model as something that throws and catches shadows. Glowing and see-through parts do neither. */
export function solid(o, cast = true, take = true) { o.traverse((m) => { if (!m.isMesh || m.material.isMeshBasicMaterial || m.material.transparent) return; m.castShadow = cast; m.receiveShadow = take; }); return o; }
