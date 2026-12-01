const TAU = 2 * Math.PI;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const colorValues = { light: [0.94, 0.83, 0.67], dark: [0.33, 0.27, 0.42] };
const normalize = ([x, y, z]) => {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
};

function cross(a, b, c) {
  const [ux, uy, uz] = b.map((value, index) => value - a[index]);
  const [vx, vy, vz] = c.map((value, index) => value - a[index]);
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
}

function triangle(mesh, a, b, c, normals) {
  const normal = normalize(cross(a, b, c));
  for (const [index, point] of [a, b, c].entries()) mesh.push(...point, ...(normals?.[index] ?? normal));
}

function lathe(mesh, profile, options = {}) {
  const { resolution = 48, center = [0, 0, 0], cut } = options;
  const row = (angle, index) => {
    const [radius, height] = profile[index];
    const [previousRadius, previousHeight] = profile[Math.max(0, index - 1)];
    const [nextRadius, nextHeight] = profile[Math.min(profile.length - 1, index + 1)];
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const cutDepth = cut?.(angle, index) ?? 0;
    const dr = nextRadius - previousRadius;
    const dy = nextHeight - previousHeight;
    return [[center[0] + (radius - cutDepth) * cosine, center[1] + height, center[2] + (radius - cutDepth) * sine], normalize([dy * cosine, -dr, dy * sine])];
  };
  for (let index = 0; index < profile.length - 1; index++) {
    for (let part = 0; part < resolution; part++) {
      const start = TAU * part / resolution;
      const end = TAU * (part + 1) / resolution;
      const [a, an] = row(start, index);
      const [b, bn] = row(start, index + 1);
      const [c, cn] = row(end, index + 1);
      const [d, dn] = row(end, index);
      const smooth = !cut || (!cut(start, index) && !cut(end, index) && !cut(start, index + 1) && !cut(end, index + 1));
      triangle(mesh, a, b, c, smooth ? [an, bn, cn] : undefined);
      triangle(mesh, a, c, d, smooth ? [an, cn, dn] : undefined);
    }
  }
}

function globe(mesh, center, horizontal, vertical, resolution = 32) {
  const rows = Array.from({ length: 13 }, (_, index) => {
    const angle = Math.PI * index / 12;
    return [horizontal * Math.sin(angle), -vertical * Math.cos(angle)];
  });
  lathe(mesh, rows, { center, resolution });
}

function flatCross(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function capIndices(points) {
  const indices = points.map((_, index) => index);
  const triangles = [];
  while (indices.length > 3) {
    const ear = indices.findIndex((current, index) => {
      const before = indices[(index + indices.length - 1) % indices.length];
      const next = indices[(index + 1) % indices.length];
      const [a, b, c] = [points[before], points[current], points[next]];
      if (flatCross(a, b, c) <= 0.00001) return false;
      return !indices.some(other => other !== before && other !== current && other !== next && flatCross(a, b, points[other]) >= 0 && flatCross(b, c, points[other]) >= 0 && flatCross(c, a, points[other]) >= 0);
    });
    if (ear < 0) break;
    triangles.push([indices[(ear + indices.length - 1) % indices.length], indices[ear], indices[(ear + 1) % indices.length]]);
    indices.splice(ear, 1);
  }
  if (indices.length === 3) triangles.push(indices);
  return triangles;
}

function prism(mesh, outline, depth, bevel = 0.07) {
  const area = outline.reduce((sum, point, index) => {
    const next = outline[(index + 1) % outline.length];
    return sum + point[0] * next[1] - point[1] * next[0];
  }, 0);
  const points = area < 0 ? [...outline].reverse() : outline;
  const center = points.reduce(([sx, sy], [x, y]) => [sx + x / points.length, sy + y / points.length], [0, 0]);
  const rings = [[-depth, 1 - bevel], [-depth * .68, 1], [depth * .68, 1], [depth, 1 - bevel]].map(([z, scale]) => (
    points.map(([x, y]) => [center[0] + (x - center[0]) * scale, center[1] + (y - center[1]) * scale, z])
  ));
  for (const [i, j, k] of capIndices(points)) {
    triangle(mesh, rings[0][k], rings[0][j], rings[0][i]);
    triangle(mesh, rings[3][i], rings[3][j], rings[3][k]);
  }
  for (let row = 0; row < rings.length - 1; row++) {
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length;
      triangle(mesh, rings[row + 1][i], rings[row][i], rings[row][j]);
      triangle(mesh, rings[row + 1][i], rings[row][j], rings[row + 1][j]);
    }
  }
}

const foot = [[0, 0], [.44, 0], [.53, .035], [.54, .09], [.52, .16], [.48, .19], [.47, .23], [.46, .25], [.43, .29], [.35, .32]];

function makePiece(type) {
  const mesh = [];
  if (type === 'n') {
    lathe(mesh, [...foot, [.32, .35], [.34, .4], [.32, .45], [0, .47]]);
    prism(mesh, [[-.35, .39], [.34, .39], [.44, .57], [.41, .84], [.36, 1.12], [.24, 1.45], [.14, 1.61], [.05, 1.7], [.025, 1.97], [-.17, 1.79], [-.31, 1.7], [-.43, 1.53], [-.54, 1.37], [-.65, 1.21], [-.66, 1.1], [-.55, 1.02], [-.43, 1.05], [-.31, 1.18], [-.16, 1.2], [-.1, 1.13], [-.17, .98], [-.29, .75], [-.36, .56]], .235, .16);
    globe(mesh, [-.275, 1.54, .215], .027, .031, 14);
    globe(mesh, [-.275, 1.54, -.215], .027, .031, 14);
  } else if (type === 'p') {
    lathe(mesh, [...foot, [.31, .35], [.26, .41], [.19, .53], [.145, .77], [.19, .88], [.26, .94], [.26, 1.01], [.2, 1.06], [0, 1.06]]);
    globe(mesh, [0, 1.23, 0], .265, .263);
  } else if (type === 'r') {
    lathe(mesh, [...foot, [.32, .39], [.28, .48], [.245, .77], [.235, 1.04], [.26, 1.24], [.37, 1.29], [.4, 1.34], [.4, 1.47], [.35, 1.5], [.27, 1.5], [.25, 1.46], [.25, 1.355], [0, 1.355]]);
    for (let merlon = 0; merlon < 6; merlon++) {
      const angle = merlon * TAU / 6;
      const point = (radius, height, shift) => [radius * Math.cos(angle + shift), height, radius * Math.sin(angle + shift)];
      const vertices = [point(.385, 1.45, -.25), point(.385, 1.45, .25), point(.26, 1.45, .25), point(.26, 1.45, -.25), point(.38, 1.67, -.235), point(.38, 1.67, .235), point(.265, 1.67, .235), point(.265, 1.67, -.235)];
      for (const [a, b, c, d] of [[0, 4, 5, 1], [4, 7, 6, 5], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]) {
        triangle(mesh, vertices[a], vertices[b], vertices[c]);
        triangle(mesh, vertices[a], vertices[c], vertices[d]);
      }
    }
  } else {
    lathe(mesh, [...foot, [.31, .37], [.28, .44], [.23, .58], [.17, .86], [.16, 1.1], [.2, 1.27], [.27, 1.36], [.32, 1.39], [.32, 1.44], [.285, 1.49], [.245, 1.51], [.26, 1.55], [.28, 1.58], [.275, 1.62], [0, 1.64]]);
    if (type === 'b') {
      const head = [[.12, 1.58], [.23, 1.64], [.27, 1.73], [.257, 1.85], [.23, 1.94], [.211, 1.99], [.185, 2.035], [.15, 2.085], [.095, 2.16], [.045, 2.19], [0, 2.2]];
      lathe(mesh, head, { cut: (angle, index) => {
        const side = Math.sin(angle);
        const line = 1.995 - Math.cos(angle) * .14;
        const distance = Math.abs(head[index][1] - line);
        return side > .18 && index > 1 && index < 9 ? .11 * Math.max(0, 1 - distance / .052) : 0;
      } });
      globe(mesh, [0, 2.235, 0], .09, .09);
    } else if (type === 'q') {
      lathe(mesh, [[.16, 1.6], [.245, 1.69], [.245, 1.75], [.28, 1.8], [.34, 1.98], [.32, 2.02], [.255, 2.01], [.21, 1.84], [0, 1.84]]);
      for (let tip = 0; tip < 8; tip++) {
        const angle = tip * TAU / 8;
        globe(mesh, [.31 * Math.cos(angle), 2.023, .31 * Math.sin(angle)], .064, .087, 16);
      }
      lathe(mesh, [[.08, 1.75], [.14, 1.87], [.135, 1.94], [.085, 2.06], [.085, 2.16], [0, 2.17]]);
      globe(mesh, [0, 2.19, 0], .106, .105);
    } else {
      lathe(mesh, [[.19, 1.6], [.255, 1.67], [.29, 1.76], [.31, 1.91], [.3, 1.97], [.25, 2.01], [.18, 2.04], [.115, 2.105], [.1, 2.145], [0, 2.15]]);
      prism(mesh, [[-.075, 2.075], [.075, 2.075], [.075, 2.22], [.225, 2.22], [.225, 2.34], [.075, 2.34], [.075, 2.48], [-.075, 2.48], [-.075, 2.34], [-.225, 2.34], [-.225, 2.22], [-.075, 2.22]], .067);
    }
  }
  const height = Math.max(...Array.from({length: mesh.length / 6}, (_, index) => mesh[index * 6 + 1]));
  for (let i = 0; i < mesh.length; i += 6) mesh[i + 1] -= height / 2;
  return new Float32Array(mesh);
}

function getWebGLRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram();
  const vertex = `
    attribute vec3 point, normal;
    uniform vec2 angles, frame;
    varying vec3 litNormal;
    vec3 orbit(vec3 v) {
      float cy = cos(angles.x), sy = sin(angles.x);
      float cx = cos(angles.y), sx = sin(angles.y);
      vec3 u = vec3(cy*v.x + sy*v.z, v.y, -sy*v.x + cy*v.z);
      return vec3(u.x, cx*u.y - sx*u.z, sx*u.y + cx*u.z);
    }
    void main() {
      vec3 p = orbit(point);
      litNormal = orbit(normal);
      gl_Position = vec4(p.x * frame.x, p.y * frame.y + 0.035, -p.z * 0.32, 1.0);
    }`;
  const fragment = `
    precision mediump float;
    uniform vec3 baseColor;
    varying vec3 litNormal;
    void main() {
      vec3 n = normalize(litNormal);
      vec3 key = normalize(vec3(-0.62, 0.78, 0.80));
      float diffuse = max(0.0, dot(n, key));
      float rim = max(0.0, dot(n, normalize(vec3(0.80, 0.33, -0.66))));
      float shine = pow(max(0.0, dot(n, normalize(key + vec3(0.0, 0.0, 1.0)))), 20.0);
      vec3 light = baseColor * (0.45 + 0.52 * diffuse + 0.14 * rim) + vec3(0.14, 0.11, 0.19) * rim + 0.24 * shine;
      gl_FragColor = vec4(light, 1.0);
    }`;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (const [attribute, offset] of [['point', 0], ['normal', 12]]) {
    const location = gl.getAttribLocation(program, attribute);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, offset);
  }
  const angles = gl.getUniformLocation(program, 'angles');
  const frame = gl.getUniformLocation(program, 'frame');
  const baseColor = gl.getUniformLocation(program, 'baseColor');
  let previousMesh;
  return (mesh, view, color) => {
    if (previousMesh !== mesh) gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    previousMesh = mesh;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const scale = 0.63 * view.zoom;
    gl.uniform2f(angles, view.yaw, view.pitch);
    gl.uniform2f(frame, scale * canvas.height / canvas.width, scale);
    gl.uniform3fv(baseColor, color);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 6);
  };
}

function getCanvasRenderer(canvas) {
  const context = canvas.getContext('2d');
  return (mesh, view, color) => {
    if (!context) return;
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw);
    const cx = Math.cos(view.pitch), sx = Math.sin(view.pitch);
    function orbit(x, y, z) {
      const forward = -sy * x + cy * z;
      return [cy * x + sy * z, cx * y - sx * forward, sx * y + cx * forward];
    }
    const faces = [];
    for (let index = 0; index < mesh.length; index += 18) {
      const points = [index, index + 6, index + 12].map(i => orbit(mesh[i], mesh[i + 1], mesh[i + 2]));
      if (cross(...points)[2] <= 0) continue;
      const normal = orbit(mesh[index + 3], mesh[index + 4], mesh[index + 5]);
      const brightness = .49 + .55 * Math.max(0, -.46 * normal[0] + .55 * normal[1] + .68 * normal[2]);
      faces.push({ points, brightness, depth: points.reduce((sum, point) => sum + point[2], 0) });
    }
    faces.sort((a, b) => a.depth - b.depth);
    context.clearRect(0, 0, canvas.width, canvas.height);
    const scale = canvas.height * .315 * view.zoom;
    for (const face of faces) {
      const [a, b, c] = face.points.map(([x, y]) => [canvas.width / 2 + x * scale, canvas.height * .4825 - y * scale]);
      const rgb = color.map(channel => Math.round(Math.min(255, channel * face.brightness * 255)));
      context.beginPath();
      context.moveTo(...a);
      context.lineTo(...b);
      context.lineTo(...c);
      context.closePath();
      context.fillStyle = context.strokeStyle = `rgb(${rgb.join(',')})`;
      context.lineWidth = .65;
      context.stroke();
      context.fill();
    }
  };
}

const initialView = { yaw: -.44, pitch: .18, zoom: 1 };

export function createModelViewer(canvas) {
  let draw = getWebGLRenderer(canvas);
  if (!draw) {
    const replacement = canvas.cloneNode(true);
    canvas.replaceWith(replacement);
    canvas = replacement;
    draw = getCanvasRenderer(canvas);
  }
  const view = { ...initialView };
  const meshes = new Map();
  const pointers = new Map();
  let piece = 'n';
  let color = 'light';
  let scheduled = false;

  function render() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const {width, height} = canvas.getBoundingClientRect();
      const pixelsWide = Math.round(width * density);
      const pixelsHigh = Math.round(height * density);
      if (!pixelsWide || !pixelsHigh) return;
      if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
      if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
      if (!meshes.has(piece)) meshes.set(piece, makePiece(piece));
      draw(meshes.get(piece), view, colorValues[color]);
    });
  }

  function zoomBy(multiplier) { view.zoom = clamp(view.zoom * multiplier, .63, 1.62); }

  const controls = {
    left: () => { view.yaw -= .25; }, right: () => { view.yaw += .25; },
    up: () => { view.pitch += .19; }, down: () => { view.pitch -= .19; },
    in: () => zoomBy(1.13), out: () => zoomBy(1 / 1.13), reset: () => Object.assign(view, initialView),
  };

  function action(name) {
    controls[name]?.();
    render();
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
  });
  canvas.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const next = [event.clientX, event.clientY];
    pointers.set(event.pointerId, next);
    if (pointers.size === 1) {
      view.yaw += (next[0] - previous[0]) * .011;
      view.pitch += (next[1] - previous[1]) * .011;
    } else if (pointers.size === 2) {
      const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)[1];
      const distance = ([x, y]) => Math.hypot(x - other[0], y - other[1]);
      if (distance(previous) > 5) zoomBy(distance(next) / distance(previous));
    }
    render();
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, input => pointers.delete(input.pointerId));
  }
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 200 : 1;
    zoomBy(Math.exp(clamp(-event.deltaY * multiplier * .002, -.35, .35)));
    render();
  }, { passive: false });
  canvas.addEventListener('keydown', event => {
    const name = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', '+': 'in', '=': 'in', '-': 'out', Home: 'reset' }[event.key];
    if (!name) return;
    event.preventDefault();
    action(name);
  });
  new ResizeObserver(render).observe(canvas);
  return {
    action,
    setPiece(type) { piece = type; action('reset'); },
    setColor(name) { color = name; render(); },
  };
}
