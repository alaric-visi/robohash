import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  Scene,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  Vector3,
  WebGLRenderer,
} from 'three';
import { PALETTES, type LoaderPalette } from './palettes';
import { COLS, ROWS, buildCells, clamp01, cycleLength, inCubic, outBack, outCubic, timing } from './shape';

/**
 * One WebGL context drives every loader on the page.
 *
 * The original project gave each tile its own iframe and Three.js renderer.
 * Browsers cap live WebGL contexts at around 16, so a grid of 24+ tiles lost
 * contexts. Here a single offscreen renderer draws the monogram once per frame
 * and each loading tile copies that frame into a cheap 2D canvas.
 */

interface Target {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  visible: boolean;
}

interface Block {
  readonly mesh: Mesh;
  readonly home: Vector3;
  readonly from: Vector3;
  readonly away: Vector3;
  readonly spinIn: Vector3;
  readonly spinOut: Vector3;
  readonly tIn: number;
  readonly tOut: number;
  readonly phase: number;
}

const SP = 1.0;
const BLOCK_SIZE = 0.93;
const MAX_RENDER_PX = 1024;

export class BlockLoader {
  private static instance: BlockLoader | null = null;

  /** Lazily created so pages without loaders never touch WebGL. */
  static shared(): BlockLoader {
    BlockLoader.instance ??= new BlockLoader();
    return BlockLoader.instance;
  }

  private readonly targets = new Map<HTMLCanvasElement, Target>();
  private readonly observer: IntersectionObserver;
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private renderer: WebGLRenderer | null = null;
  private failed = false;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(34, 1, 0.1, 200);
  private readonly root = new Group();
  private readonly matBlock = new MeshStandardMaterial({ roughness: 0.46, metalness: 0.16 });
  private readonly matJoint = new MeshStandardMaterial({ roughness: 0.3, metalness: 0.4 });
  private readonly hemi = new HemisphereLight(0xffffff, 0x000000, 2.2);
  private readonly rim = new PointLight(0xffffff, 3.4, 42, 0);
  private readonly blocks: Block[] = [];
  private readonly startedAt = performance.now();
  private renderSize = 0;
  private frameId = 0;
  private cycle = 0;
  private holdEnd = 0;

  private constructor() {
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = this.targets.get(entry.target as HTMLCanvasElement);
          if (target) target.visible = entry.isIntersecting;
        }
        this.ensureRunning();
      },
      { rootMargin: '100px' },
    );
    this.buildScene();
    this.setPalette(PALETTES.mono);
  }

  /** Start drawing the loader into `canvas`. Returns an unregister function. */
  register(canvas: HTMLCanvasElement): () => void {
    const ctx = canvas.getContext('2d');
    if (!ctx || this.failed) return () => {};
    this.targets.set(canvas, { canvas, ctx, visible: false });
    this.observer.observe(canvas);
    return () => {
      this.observer.unobserve(canvas);
      this.targets.delete(canvas);
    };
  }

  setPalette(p: LoaderPalette): void {
    const joint = new Color(p.joint);
    this.matBlock.color.set(p.block);
    this.matJoint.color.copy(joint);
    this.matJoint.emissive.copy(joint).multiplyScalar(0.22);
    this.hemi.color.set(p.sky);
    this.hemi.groundColor.set(p.ground);
    this.rim.color.copy(joint);
  }

  private buildScene(): void {
    const cells = buildCells();
    const t = timing(this.reduced.matches);
    const { holdEnd, cycle } = cycleLength(cells.length, t);
    this.holdEnd = holdEnd;
    this.cycle = cycle;

    this.scene.add(this.root);
    // Three r155+ uses physical light units; intensities are the originals × π.
    const key = new DirectionalLight(0xffffff, 3.6);
    key.position.set(6, 9, 8);
    const fill = new DirectionalLight(0xffffff, 1.1);
    fill.position.set(-8, -3, 4);
    this.rim.position.set(-9, 4, -6);
    this.scene.add(key, fill, this.hemi, this.rim, new AmbientLight(0xffffff, 0.15));

    const geo = new BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    const rnd = (): number => (Math.random() - 0.5) * 2;
    cells.forEach((cell, i) => {
      const mesh = new Mesh(geo, cell.shared ? this.matJoint : this.matBlock);
      this.root.add(mesh);
      const x = (cell.c - (COLS - 1) / 2) * SP;
      const y = ((ROWS - 1) / 2 - cell.r) * SP;
      const a = Math.random() * Math.PI * 2;
      const rad = 8 + Math.random() * 7;
      this.blocks.push({
        mesh,
        home: new Vector3(x, y, 0),
        from: new Vector3(x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.75, 8 + Math.random() * 12),
        away: new Vector3(x * 1.25 + rnd() * 3, y - 9 - Math.random() * 5, -5 - Math.random() * 9),
        spinIn: new Vector3(rnd() * 3, rnd() * 3, rnd() * 3),
        spinOut: new Vector3(rnd() * 2.4, rnd() * 2.4, rnd() * 2.4),
        tIn: i * t.inStagger,
        tOut: (cells.length - 1 - i) * t.outStagger,
        phase: cell.c * 0.42 + cell.r * 0.3,
      });
    });

    // Fit the 9×7 monogram in a square view.
    const vFov = (this.camera.fov * Math.PI) / 180;
    const needH = (ROWS * SP) / 2 / Math.tan(vFov / 2);
    const needW = (COLS * SP) / 2 / Math.tan(vFov / 2);
    this.camera.position.set(0, 0, Math.max(needH, needW) * 1.42);
    this.camera.updateProjectionMatrix();
  }

  private getRenderer(): WebGLRenderer | null {
    if (this.renderer || this.failed) return this.renderer;
    try {
      const renderer = new WebGLRenderer({ antialias: true, alpha: true });
      renderer.outputColorSpace = SRGBColorSpace;
      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.setPixelRatio(1);
      renderer.setClearColor(0x000000, 0);
      this.renderer = renderer;
    } catch {
      // No WebGL: tiles keep their CSS placeholder instead.
      this.failed = true;
    }
    return this.renderer;
  }

  private ensureRunning(): void {
    if (this.frameId === 0 && [...this.targets.values()].some((t) => t.visible)) {
      this.frameId = requestAnimationFrame(this.frame);
    }
  }

  private readonly frame = (): void => {
    this.frameId = 0;
    const visible = [...this.targets.values()].filter((t) => t.visible && t.canvas.isConnected);
    if (visible.length === 0) return;
    const renderer = this.getRenderer();
    if (!renderer) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let needed = 0;
    for (const t of visible) {
      const w = Math.max(1, Math.round(t.canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(t.canvas.clientHeight * dpr));
      if (t.canvas.width !== w || t.canvas.height !== h) {
        t.canvas.width = w;
        t.canvas.height = h;
      }
      needed = Math.max(needed, Math.min(w, h));
    }
    const size = Math.min(MAX_RENDER_PX, Math.max(96, Math.ceil(needed / 64) * 64));
    if (size !== this.renderSize) {
      renderer.setSize(size, size, false);
      this.renderSize = size;
    }

    this.animate((performance.now() - this.startedAt) / 1000);
    renderer.render(this.scene, this.camera);

    const source = renderer.domElement;
    for (const t of visible) {
      const { width: w, height: h } = t.canvas;
      const side = Math.min(w, h);
      t.ctx.clearRect(0, 0, w, h);
      t.ctx.drawImage(source, (w - side) / 2, (h - side) / 2, side, side);
    }
    this.frameId = requestAnimationFrame(this.frame);
  };

  private animate(elapsed: number): void {
    const reduced = this.reduced.matches;
    const t = elapsed % this.cycle;
    const assembling = t < this.holdEnd;
    const dur = timing(reduced);

    for (const b of this.blocks) {
      const m = b.mesh;
      if (assembling) {
        const p = clamp01((t - b.tIn) / dur.inDuration);
        const e = outCubic(p);
        m.position.lerpVectors(b.from, b.home, e);
        m.rotation.set(b.spinIn.x * (1 - e), b.spinIn.y * (1 - e), b.spinIn.z * (1 - e));
        m.scale.setScalar(Math.max(0, outBack(clamp01(p * 1.15))));
        if (p >= 1 && !reduced) {
          const wave = Math.sin(elapsed * 2.2 - b.phase) * 0.07;
          m.position.y += wave;
          m.position.z += wave * 0.5;
        }
      } else {
        const q = clamp01((t - this.holdEnd - b.tOut) / dur.outDuration);
        const e = inCubic(q);
        m.position.lerpVectors(b.home, b.away, e);
        m.rotation.set(b.spinOut.x * e, b.spinOut.y * e, b.spinOut.z * e);
        m.scale.setScalar(Math.max(0, 1 - e));
      }
    }

    const idle = reduced ? 0 : 1;
    this.root.rotation.y = Math.sin(elapsed * 0.42) * 0.4 * idle;
    this.root.rotation.x = Math.sin(elapsed * 0.31) * 0.11 * idle;
  }
}
