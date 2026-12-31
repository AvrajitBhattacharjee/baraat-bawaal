// One pool of soft dots for smoke, petals, sparks, fire and confetti.
import * as THREE from 'three';
import { dotTexture } from './paint.js';
const N = 900;
export class Fx {
  constructor(scene) {
    this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 3); this.size = new Float32Array(N); this.alpha = new Float32Array(N);
    this.p = Array.from({ length: N }, () => ({ life: 0 })); this.i = 0; this.c = new THREE.Color();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { map: { value: dotTexture() }, h: { value: 800 } },
      vertexShader: 'attribute float size,alpha; attribute vec3 color; varying vec3 c; varying float a; uniform float h; void main(){ c=color; a=alpha; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=min(size*h/max(-p.z,.1),220.); gl_Position=projectionMatrix*p; }',
      fragmentShader: 'uniform sampler2D map; varying vec3 c; varying float a; void main(){ float t=texture2D(map,gl_PointCoord).a*a; if(t<.02) discard; gl_FragColor=vec4(c,t);\n#include <colorspace_fragment>\n }',
    });
    this.mat = m; this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh);
  }
  add(x, y, z, vx, vy, vz, size, life, color, { g = 0, grow = 0, fade = 1 } = {}) {
    const i = this.i; this.i = (i + 1) % N; const q = this.p[i];
    Object.assign(q, { x, y, z, vx, vy, vz, size, life, max: life, g, grow, fade }); this.c.set(color); this.col.set([this.c.r, this.c.g, this.c.b], i * 3);
  }
  burst(p, n, colors, { speed = 5, up = 4, size = 0.25, life = 0.8, g = -9, grow = 0 } = {}) {
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, r = Math.random() * speed; this.add(p.x, p.y, p.z, Math.cos(a) * r, Math.random() * up, Math.sin(a) * r, size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.7), colors[k % colors.length], { g, grow }); }
  }
  update(dt) {
    for (let i = 0; i < N; i++) {
      const q = this.p[i]; if (q.life <= 0) { this.alpha[i] = 0; this.size[i] = 0; continue; }
      q.life -= dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.size += q.grow * dt;
      this.pos[i * 3] = q.x; this.pos[i * 3 + 1] = q.y; this.pos[i * 3 + 2] = q.z; this.size[i] = q.size; this.alpha[i] = Math.max(0, Math.min(1, (q.life / q.max) * 1.8)) * q.fade;
    }
    for (const k of ['position', 'color', 'size', 'alpha']) this.mesh.geometry.attributes[k].needsUpdate = true;
  }
}
