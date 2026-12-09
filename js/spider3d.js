/* spider mode, 3D: Spider-Man hanging upside down from the thread.
   Loaded on demand by night.js only when spider mode is on. three.js is vendored in js/vendor. */
import { Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, Box3, Vector3, Group, SRGBColorSpace, GLTFLoader } from './vendor/three-gltf.min.js';

const MODEL = '/images/3d/spiderman.glb';
const FOV = 18;          // narrow lens: little perspective distortion, easy to frame
const CROTCH = 0.47;     // where the web is stuck, as a fraction of his height from the feet
let gltfP = null;
const load = () => (gltfP ||= new GLTFLoader().loadAsync(MODEL));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export async function create(canvas, { reduced = false } = {}) {
  const gltf = await load();
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));

  const scene = new Scene();
  const key = new DirectionalLight(0xffffff, 2.4); key.position.set(1.5, 3, 4);
  const rim = new DirectionalLight(0x9ec9ff, 1.4); rim.position.set(-3, -1, -3);
  scene.add(new HemisphereLight(0xffffff, 0x3a4250, 1.9), key, rim);

  // turn him to face the camera, then flip him upside down (feet up, at the web)
  const model = gltf.scene.clone(true);
  model.rotation.y = -Math.PI / 2;
  const flip = new Group(); flip.add(model); flip.rotation.z = Math.PI;
  flip.updateMatrixWorld(true);
  const box = new Box3().setFromObject(flip), H = box.max.y - box.min.y;

  // every vertex, upside down, in world space
  const pts = [], v = new Vector3();
  flip.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone());
  });
  // the web hangs from the point between his legs: centre of the vertices at crotch height
  const yC = box.max.y - CROTCH * H;
  let sx = 0, sz = 0, n = 0;
  for (const q of pts) if (Math.abs(q.y - yC) < H * 0.04) { sx += q.x; sz += q.z; n++; }
  const px = n ? sx / n : (box.min.x + box.max.x) / 2, pz = n ? sz / n : (box.min.z + box.max.z) / 2;
  flip.position.set(-px, -box.max.y, -pz);   // spin axis through the web, feet at y = 0

  // frame him so nothing clips at any spin angle
  const yc = -H / 2, t = Math.tan((FOV / 2) * Math.PI / 180);
  let d = H * 3, vh = H / 2, wh = H / 2;
  for (let k = 0; k < 3; k++) {
    vh = 0; wh = 0;
    for (const q of pts) {
      const x = q.x - px, y = q.y - box.max.y - yc, z = q.z - pz, r = Math.hypot(x, z);
      vh = Math.max(vh, Math.abs(y) * d / (d - r));
      wh = Math.max(wh, r * d / Math.sqrt(d * d - r * r));
    }
    vh *= 1.04; wh *= 1.04; d = vh / t;
  }
  const camera = new PerspectiveCamera(FOV, wh / vh, d * 0.2, d * 3);
  camera.position.set(0, yc, d); camera.lookAt(0, yc, 0);

  const spin = new Group(); spin.add(flip);
  const sway = new Group(); sway.add(spin); scene.add(sway);

  canvas.style.aspectRatio = `${wh.toFixed(2)} / ${vh.toFixed(2)}`;
  // where the web meets him, as a fraction of the canvas height from the top
  const attach = (vh - (-CROTCH * H - yc)) / (2 * vh);

  let w = 0, h = 0;
  const resize = () => {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch || (cw === w && ch === h)) return;
    w = cw; h = ch; renderer.setSize(cw, ch, false);
  };
  const ro = new ResizeObserver(resize); ro.observe(canvas);

  let yaw = 0, pitch = 0, spinFrom = -1;
  const t0 = performance.now();
  return {
    attach,
    aspect: wh / vh,
    /* look: -1..1 where the cursor is relative to him; vel: how fast the thread is moving */
    frame(look = 0, lookY = 0, vel = 0) {
      const now = performance.now(), s = (now - t0) / 1000;
      const idle = reduced ? 0 : Math.sin(s * 0.7) * 0.35;
      yaw += ((look * 0.75 + idle) - yaw) * 0.06;
      pitch += ((-lookY * 0.18 + Math.max(-0.35, Math.min(0.35, vel * 0.04))) - pitch) * 0.08;
      let extra = 0;
      if (spinFrom >= 0) {
        const k = (now - spinFrom) / 1100;
        if (k >= 1) spinFrom = -1; else extra = ease(k) * Math.PI * 2;
      }
      spin.rotation.y = yaw + extra;
      sway.rotation.x = pitch;
      sway.position.y = reduced ? 0 : Math.sin(s * 1.6) * H * 0.006;
      renderer.render(scene, camera);
    },
    spin() { if (!reduced && spinFrom < 0) spinFrom = performance.now(); },
    dispose() { ro.disconnect(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
