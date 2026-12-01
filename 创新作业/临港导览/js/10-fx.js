/* ============================================================
   10 · fx — 自建后处理管线（HDR + 双级泛光 + ACES + 暗角 + 颗粒）
   纯 three 核心 API，无 addons 依赖
   ============================================================ */
(function (AG) {
  'use strict';
  const U = AG.U;

  const VERT = `
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `;

  const BRIGHT = `
    uniform sampler2D tDiffuse;
    uniform float uThreshold;
    uniform float uKnee;
    varying vec2 vUv;
    vec3 guard(vec3 c){
      if (c.r != c.r) c.r = 0.0;
      if (c.g != c.g) c.g = 0.0;
      if (c.b != c.b) c.b = 0.0;
      return clamp(c, vec3(0.0), vec3(48.0));
    }
    void main(){
      vec3 c = guard(texture2D(tDiffuse, vUv).rgb);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float k = clamp(l - uThreshold + uKnee, 0.0, 2.0 * uKnee);
      k = k * k / (4.0 * uKnee + 1e-4);
      k = max(k, l - uThreshold) / max(l, 1e-4);
      gl_FragColor = vec4(c * clamp(k, 0.0, 1.0), 1.0);
    }
  `;

  const BLUR = `
    uniform sampler2D tDiffuse;
    uniform vec2 uTexel;
    uniform vec2 uDir;
    varying vec2 vUv;
    void main(){
      vec2 o = uTexel * uDir;
      vec3 s = texture2D(tDiffuse, vUv).rgb * 0.2270270270;
      s += texture2D(tDiffuse, vUv + o * 1.3846153846).rgb * 0.3162162162;
      s += texture2D(tDiffuse, vUv - o * 1.3846153846).rgb * 0.3162162162;
      s += texture2D(tDiffuse, vUv + o * 3.2307692308).rgb * 0.0702702703;
      s += texture2D(tDiffuse, vUv - o * 3.2307692308).rgb * 0.0702702703;
      gl_FragColor = vec4(s, 1.0);
    }
  `;

  // Reconstruct positions from the scene depth buffer. A short sampling radius
  // darkens contact points while leaving distant walls and open sky alone.
  const OCCLUSION = `
    uniform sampler2D tDepth;
    uniform mat4 uInverseProjection;
    uniform vec2 uTexel, uFocal;
    uniform float uRadius;
    varying vec2 vUv;
    vec3 positionAt(vec2 uv) {
      float depth = texture2D(tDepth, uv).x;
      vec4 p = uInverseProjection * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
      return p.xyz / p.w;
    }
    void main() {
      vec3 p = positionAt(vUv);
      if (-p.z > 220.0) { gl_FragColor = vec4(1.0); return; }
      vec2 dx = vec2(uTexel.x, 0.0), dy = vec2(0.0, uTexel.y);
      vec3 a = positionAt(vUv + dx) - p, b = p - positionAt(vUv - dx);
      vec3 c = positionAt(vUv + dy) - p, d = p - positionAt(vUv - dy);
      vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
      n *= dot(n, -p) < 0.0 ? -1.0 : 1.0;
      vec2 reach = min(vec2(0.12), uFocal * (uRadius / max(-p.z, 0.15)));
      float occ = 0.0;
      for (int i = 0; i < 12; i++) {
        float fi = float(i) + 0.5, angle = fi * 2.39996;
        vec2 uv = vUv + vec2(cos(angle), sin(angle)) * reach * sqrt(fi / 12.0);
        if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) continue;
        vec3 v = positionAt(uv) - p;
        float dist = length(v);
        float facing = max(0.0, dot(n, v) / max(dist, 0.001) - 0.075);
        occ += facing * (1.0 - smoothstep(0.04*uRadius, uRadius*1.45, dist));
      }
      float shade = 1.0 - min(0.45, occ * 0.16);
      gl_FragColor = vec4(shade, clamp(log2(1.0-p.z)/12.0, 0.0, 1.0), 0.0, 1.0);
    }
  `;

  const COMPOSITE = `
    uniform sampler2D tScene;
    uniform sampler2D tBloom1;
    uniform sampler2D tBloom2;
    uniform sampler2D tOcclusion, tDepth;
    uniform vec2 uClip;
    uniform float uOcclusion;
    uniform float uStrength;
    uniform float uExposure;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uSat;
    uniform float uTime;
    uniform float uFlash;
    varying vec2 vUv;

    vec3 aces(vec3 x){
      const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }
    vec3 lin2srgb(vec3 c){
      c = max(c, vec3(0.0));
      return mix(c * 12.92, 1.055 * pow(c, vec3(0.41666667)) - 0.055, step(0.0031308, c));
    }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

    vec3 guard(vec3 c){
      if (c.r != c.r) c.r = 0.0;
      if (c.g != c.g) c.g = 0.0;
      if (c.b != c.b) c.b = 0.0;
      return clamp(c, vec3(0.0), vec3(48.0));
    }

    void main(){
      vec3 base = guard(texture2D(tScene, vUv).rgb);
      if (uOcclusion > 0.0) {
        vec2 ao = texture2D(tOcclusion, vUv).rg;
        float d = texture2D(tDepth, vUv).r;
        float z = uClip.x * uClip.y / max(uClip.y - d * (uClip.y-uClip.x), 0.00001);
        float edge = 1.0 - smoothstep(0.012, 0.045, abs(log2(1.0+z)/12.0 - ao.g));
        base *= mix(1.0, ao.r, edge * uOcclusion);
      }
      vec3 b1 = guard(texture2D(tBloom1, vUv).rgb);
      vec3 b2 = guard(texture2D(tBloom2, vUv).rgb);
      vec3 col = base + (b1 * 0.85 + b2 * 1.75) * uStrength;
      col += uFlash * vec3(0.55, 0.62, 0.9);

      col *= uExposure;
      col = aces(col);

      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, uSat);

      vec2 q = vUv - 0.5;
      float vig = 1.0 - smoothstep(0.28, 0.92, length(q * vec2(1.06, 1.0)));
      col *= mix(1.0, vig, uVignette);

      float g = hash(vUv * vec2(1024.0, 768.0) + fract(uTime) * 91.7) - 0.5;
      col += g * uGrain;

      col = lin2srgb(col);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function mat(frag, uniforms) {
    return new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: frag, uniforms: uniforms,
      depthTest: false, depthWrite: false, toneMapped: false
    });
  }

  function makeRT(w, h, samples, colorType) {
    const rt = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
      type: colorType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: false,
      stencilBuffer: false,
      samples: samples || 0
    });
    rt.texture.generateMipmaps = false;
    return rt;
  }

  class FX {
    constructor(renderer, scene, camera) {
      this.r = renderer;
      this.scene = scene;
      this.camera = camera;

      this.quadScene = new THREE.Scene();
      this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
      this.quad.frustumCulled = false;
      this.quadScene.add(this.quad);

      const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
      this.w = sz.x; this.h = sz.y;

      const colorType = renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
      this.msaa = AG.compactGPU ? 0 : Math.min(4, renderer.capabilities.maxSamples || 0);
      this.rtScene = makeRT(this.w, this.h, this.msaa, colorType);
      this.rtScene.depthBuffer = true;
      this.depthEnabled = renderer.capabilities.isWebGL2;
      if (this.depthEnabled) this.rtScene.depthTexture = new THREE.DepthTexture(this.w, this.h, THREE.UnsignedIntType);
      this.rtAO = makeRT(1, 1, 0, THREE.UnsignedByteType);

      this.rtB1 = makeRT(this.w >> 1, this.h >> 1, 0, colorType);
      this.rtB1t = makeRT(this.w >> 1, this.h >> 1, 0, colorType);
      this.rtB2 = makeRT(this.w >> 2, this.h >> 2, 0, colorType);
      this.rtB2t = makeRT(this.w >> 2, this.h >> 2, 0, colorType);
      this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
      this.black.needsUpdate = true;
      this.smooth = AG.compactGPU;

      this.mBright = mat(BRIGHT, {
        tDiffuse: { value: null }, uThreshold: { value: 0.72 }, uKnee: { value: 0.32 }
      });
      this.mBlur = mat(BLUR, {
        tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2() }, uDir: { value: new THREE.Vector2() }
      });
      this.mComp = mat(COMPOSITE, {
        tScene: { value: null }, tBloom1: { value: null }, tBloom2: { value: null },
        tOcclusion: { value: this.black }, tDepth: { value: this.black }, uOcclusion: { value: 0 }, uClip: { value: new THREE.Vector2() },
        uStrength: { value: 1.0 }, uExposure: { value: 1.0 }, uVignette: { value: 0.04 },
        uGrain: { value: 0.00045 }, uSat: { value: 1.0 }, uTime: { value: 0 }, uFlash: { value: 0 }
      });
      this.mAO = mat(OCCLUSION, {
        tDepth: { value: this.rtScene.depthTexture }, uInverseProjection: { value: camera.projectionMatrixInverse },
        uTexel: { value: new THREE.Vector2() }, uFocal: { value: new THREE.Vector2() }, uRadius: { value: 0.9 }
      });

      this._prevClear = renderer.autoClear;
    }

    setSize(w, h) {
      this.w = Math.max(1, w); this.h = Math.max(1, h);
      this.rtScene.setSize(this.w, this.h);
      const reduction = this.smooth ? 4 : 2;
      this.rtAO.setSize(Math.max(1, Math.ceil(this.w / reduction)), Math.max(1, Math.ceil(this.h / reduction)));
      this.mAO.uniforms.uTexel.value.set(1/this.w, 1/this.h);
      const halfW = this.smooth ? 1 : Math.max(1, this.w >> 1);
      const halfH = this.smooth ? 1 : Math.max(1, this.h >> 1);
      this.rtB1.setSize(halfW, halfH);
      this.rtB1t.setSize(halfW, halfH);
      this.rtB2.setSize(Math.max(1, this.w >> 2), Math.max(1, this.h >> 2));
      this.rtB2t.setSize(this.rtB2.width, this.rtB2.height);
    }

    blit(material, target) {
      this.quad.material = material;
      this.r.setRenderTarget(target);
      this.r.clear();
      this.r.render(this.quadScene, this.quadCam);
    }

    bloomLevel(source, target, scratch, threshold) {
      this.mBright.uniforms.tDiffuse.value = source;
      this.mBright.uniforms.uThreshold.value = threshold;
      this.blit(this.mBright, target);
      const u = this.mBlur.uniforms;
      u.uTexel.value.set(1 / target.width, 1 / target.height);
      u.tDiffuse.value = target.texture;
      u.uDir.value.set(1, 0);
      this.blit(this.mBlur, scratch);
      u.tDiffuse.value = scratch.texture;
      u.uDir.value.set(0, 1);
      this.blit(this.mBlur, target);
    }

    render(dt, t) {
      const r = this.r;

      // 1) scene → HDR
      r.setRenderTarget(this.rtScene);
      r.clear();
      r.render(this.scene, this.camera);
      this.calls = r.info.render.calls;
      this.tris = r.info.render.triangles;
      this.programs = r.info.programs ? r.info.programs.length : 0;

      const c = this.mComp.uniforms;
      const inside = !!AG.Interiors.active;
      const nearCampus = AG.UI.mode !== 'orbit' || AG.UI.rig.r < 280;
      const useAO = this.depthEnabled && (inside || (!this.smooth && nearCampus));
      c.uOcclusion.value = useAO ? 1 : 0;
      if (useAO) {
        const projection = this.camera.projectionMatrix.elements;
        this.mAO.uniforms.uFocal.value.set(projection[0]*0.5, projection[5]*0.5);
        this.mAO.uniforms.uRadius.value = inside ? 0.90 : 2.0;
        this.blit(this.mAO, this.rtAO);
        c.uClip.value.set(this.camera.near, this.camera.far);
        c.tDepth.value = this.rtScene.depthTexture;
        c.tOcclusion.value = this.rtAO.texture;
      }
      c.tScene.value = this.rtScene.texture;
      c.tBloom1.value = this.black;
      c.tBloom2.value = this.black;
      if (c.uStrength.value > 0) {
        if (this.smooth) {
          this.bloomLevel(this.rtScene.texture, this.rtB2, this.rtB2t, 0.72);
          c.tBloom1.value = this.rtB2.texture;
        } else {
          this.bloomLevel(this.rtScene.texture, this.rtB1, this.rtB1t, 0.72);
          this.bloomLevel(this.rtB1.texture, this.rtB2, this.rtB2t, 0.28);
          c.tBloom1.value = this.rtB1.texture;
          c.tBloom2.value = this.rtB2.texture;
        }
      }
      c.uTime.value = t;
      this.quad.material = this.mComp;
      r.setRenderTarget(null);
      r.clear();
      r.render(this.quadScene, this.quadCam);
    }

    param(k, v) { this.mComp.uniforms[k].value = v; }
  }

  AG.FX = FX;
})(window.AG);
