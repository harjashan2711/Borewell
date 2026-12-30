// Turns the 3D picture into something that looks inked and printed: a slightly
// shaky dark line on every edge, colour printed a hair out of line, and paper grain.
import * as THREE from 'three'

const vertexShader = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

const fragmentShader = `
uniform sampler2D tColour;
uniform sampler2D tDepth;
uniform vec2 uSize;
uniform float uNear;
uniform float uFar;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// 1/distance changes evenly across any flat surface, so a jump in its slope is an edge.
float nearness(vec2 uv) { return (1.0 - texture2D(tDepth, uv).x * (uFar - uNear) / uFar) / uNear; }

void main() {
  vec2 px = 1.0 / uSize;
  vec2 spot = vUv * uSize;
  vec2 shake = (vec2(noise(spot / 26.0), noise(spot / 26.0 + 40.0)) - 0.5) * 2.0;
  vec2 uv = vUv + shake * px;
  float width = 0.75 + noise(spot / 60.0) * 0.5;
  vec2 dx = vec2(px.x * width, 0.0), dy = vec2(0.0, px.y * width);
  float c = nearness(uv);
  float bend = abs(nearness(uv + dx) + nearness(uv - dx) - 2.0 * c) + abs(nearness(uv + dy) + nearness(uv - dy) - 2.0 * c);
  // Bigger gaps get darker lines, so outlines are firm and leaves stay light.
  float gap = bend / (c * c);
  float ink = smoothstep(0.12, 1.3, gap) * 0.9;

  vec4 colour = texture2D(tColour, vUv + vec2(-0.7, 0.5) * px);
  vec3 rgb = colour.a > 0.001 ? colour.rgb / colour.a : vec3(0.0);
  rgb *= 0.95 + 0.09 * hash(floor(spot * 1.3)) - 0.05 * noise(spot / 3.0);
  rgb = mix(rgb, rgb * 0.16 + vec3(0.018, 0.006, 0.014), ink);
  float alpha = max(colour.a, ink);
  gl_FragColor = vec4(rgb, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha);
}`

export function createPrint(renderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
  target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType)
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      tColour: { value: target.texture },
      tDepth: { value: target.depthTexture },
      uSize: { value: new THREE.Vector2(1, 1) },
      uNear: { value: 1 },
      uFar: { value: 100 },
    },
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
  })
  const page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  page.frustumCulled = false
  const flat = new THREE.Camera()
  const pixels = new THREE.Vector2()
  return {
    resize() {
      renderer.getDrawingBufferSize(pixels)
      target.setSize(pixels.x, pixels.y)
      renderer.getSize(material.uniforms.uSize.value)
    },
    render(scene, camera) {
      material.uniforms.uNear.value = camera.near
      material.uniforms.uFar.value = camera.far
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.render(page, flat)
    },
    dispose() {
      target.depthTexture.dispose()
      target.dispose()
      material.dispose()
      page.geometry.dispose()
    },
  }
}
