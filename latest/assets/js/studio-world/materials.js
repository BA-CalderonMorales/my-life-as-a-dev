import * as THREE from "../../vendor/three/three.module.min.js";

export class PaperMaterials {
  constructor() {
    this.owned = new Set();
    this.cache = new Map();
  }
  material(color, options = {}) {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.92,
      metalness: 0,
      ...options,
    });
    this.owned.add(material);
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
    texture.anisotropy = 16;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.owned.add(texture);
    return texture;
  }
  label(text, color = "#1f282e", size = 1, { pill = null } = {}) {
    const height = 256;
    const fontSize = 172;
    const font = `700 ${fontSize}px "JetBrains Mono", monospace`;
    const probe = document.createElement("canvas").getContext("2d");
    probe.font = font;
    const textWidth = Math.ceil(probe.measureText(text).width);
    const padX = pill ? 120 : 72;
    const width = Math.max(512, Math.ceil((textWidth + padX * 2) / 64) * 64);

    const texture = this.inkTexture(
      (ctx, w, h) => {
        if (pill) {
          const r = 44;
          ctx.fillStyle = pill;
          ctx.beginPath();
          ctx.roundRect(12, 18, w - 24, h - 36, r);
          ctx.fill();
        }
        ctx.font = font;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (!pill) {
          ctx.lineJoin = "round";
          ctx.lineWidth = 10;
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
  }
}
