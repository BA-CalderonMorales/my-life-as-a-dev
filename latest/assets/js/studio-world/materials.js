import * as THREE from "../../vendor/three/three.module.min.js";

export class PaperMaterials {
  constructor({ compact = false } = {}) {
    this.owned = new Set();
    this.cache = new Map();
    this.compact = compact;
  }
  material(color, options = {}) {
    const canCache = !options.map && !options.emissive && !options.transparent;
    const key = canCache
      ? `${color}|${options.roughness ?? 0.92}|${options.metalness ?? 0}|${options.side ?? THREE.FrontSide}`
      : null;
    if (key && this.cache.has(key)) return this.cache.get(key);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.92,
      metalness: 0,
      ...options,
    });
    this.owned.add(material);
    if (key) this.cache.set(key, material);
    return material;
  }
  inkTexture(draw, width = 1024, height = 512) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    draw(context, width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.compact ? 4 : 12;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.owned.add(texture);
    return texture;
  }
  label(text, color = "#1f282e", size = 1, { pill = null } = {}) {
    const scale = this.compact ? 0.5 : 1;
    const height = Math.round(256 * scale);
    const fontSize = Math.round(172 * scale);
    const font = `700 ${fontSize}px "JetBrains Mono", monospace`;
    const probe = document.createElement("canvas").getContext("2d");
    probe.font = font;
    const textWidth = Math.ceil(probe.measureText(text).width);
    const padX = Math.round((pill ? 120 : 72) * scale);
    const width = Math.max(Math.round(512 * scale), Math.ceil((textWidth + padX * 2) / 64) * 64);

    const texture = this.inkTexture(
      (ctx, w, h) => {
        if (pill) {
          const r = Math.round(44 * scale);
          const insetX = Math.round(12 * scale);
          const insetY = Math.round(18 * scale);
          ctx.fillStyle = pill;
          ctx.beginPath();
          ctx.roundRect(insetX, insetY, w - insetX * 2, h - insetY * 2, r);
          ctx.fill();
        }
        ctx.font = font;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (!pill) {
          ctx.lineJoin = "round";
          ctx.lineWidth = Math.max(4, Math.round(10 * scale));
          ctx.strokeStyle = "rgba(242, 236, 222, 0.92)";
          ctx.strokeText(text, w / 2, h / 2);
        }
        ctx.fillStyle = color;
        ctx.fillText(text, w / 2, h / 2);
      },
      width,
      height,
    );
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    this.owned.add(material);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size * (width / height), size),
      material,
    );
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }
  dispose() {
    this.owned.forEach((resource) => resource.dispose());
    this.owned.clear();
    this.cache.clear();
  }
}
