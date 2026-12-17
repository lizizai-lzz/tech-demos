struct SceneUniforms {
  resolution: vec2f,
  worldMin: vec2f,
  worldMax: vec2f,
  trackWidth: f32,
  carCount: u32,
  _pad: vec2f,
}

struct CarGpu {
  posAngle: vec4f,
  colorKind: vec4f,
}

@group(0) @binding(0) var<uniform> scene: SceneUniforms;
@group(0) @binding(1) var<storage, read> cars: array<CarGpu>;
@group(0) @binding(2) var<storage, read> centerline: array<vec2f>;

fn worldFromUv(uv: vec2f) -> vec2f {
  let t = uv;
  return mix(scene.worldMin, scene.worldMax, t);
}

fn uvFromWorld(p: vec2f) -> vec2f {
  return (p - scene.worldMin) / (scene.worldMax - scene.worldMin);
}

fn distToSegment(p: vec2f, a: vec2f, b: vec2f) -> f32 {
  let ab = b - a;
  let ap = p - a;
  let denom = dot(ab, ab);
  if (denom < 1e-6) {
    return length(ap);
  }
  let t = clamp(dot(ap, ab) / denom, 0.0, 1.0);
  return length(p - (a + ab * t));
}

fn trackDistance(p: vec2f) -> f32 {
  var best = 1e9;
  let n = arrayLength(&centerline);
  for (var i = 0u; i < n; i++) {
    let a = centerline[i];
    let b = centerline[(i + 1u) % n];
    best = min(best, distToSegment(p, a, b));
  }
  return best;
}

struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn vs_main(@builtin(vertex_index) idx: u32) -> VsOut {
  var pos = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f(3.0, -1.0),
    vec2f(-1.0, 3.0),
  );
  var out: VsOut;
  out.position = vec4f(pos[idx], 0.0, 1.0);
  out.uv = pos[idx] * 0.5 + 0.5;
  return out;
}

fn carSdf(p: vec2f, c: CarGpu) -> f32 {
  let center = c.posAngle.xy;
  let ang = c.posAngle.z;
  let hw = c.posAngle.w;
  let rel = p - center;
  let ca = cos(ang);
  let sa = sin(ang);
  let local = vec2f(
    rel.x * ca + rel.y * sa,
    -rel.x * sa + rel.y * ca,
  );
  let half = vec2f(hw, hw * 0.45);
  let d = abs(local) - half;
  return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0);
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4f {
  let p = worldFromUv(in.uv);
  let d = trackDistance(p);
  let halfW = scene.trackWidth * 0.5;
  var col = vec3f(0.12, 0.38, 0.14);
  if (d < halfW + 2.0) {
    let edge = smoothstep(halfW, halfW - 6.0, d);
    col = mix(vec3f(0.18, 0.2, 0.22), vec3f(0.35, 0.36, 0.38), edge);
  }
  if (d < halfW - 2.0) {
    col = vec3f(0.28, 0.3, 0.32);
  }

  var carMin = 1e9;
  var carCol = vec3f(0.0);
  for (var i = 0u; i < scene.carCount; i++) {
    let cd = carSdf(p, cars[i]);
    if (cd < carMin) {
      carMin = cd;
      carCol = cars[i].colorKind.xyz;
    }
  }
  if (carMin < 1.5) {
    col = mix(col, carCol, smoothstep(1.5, -0.5, carMin));
  }

  let uvp = in.uv;
  let vig = 1.0 - 0.25 * length(uvp - 0.5);
  return vec4f(col * vig, 1.0);
}