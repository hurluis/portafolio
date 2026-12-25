import * as THREE from "three";

interface LightPanel {
  readonly at: readonly [number, number, number];
  readonly size: readonly [number, number];
  readonly power?: number;
  readonly color?: string;
}

/** Paneles de luz alrededor del objeto: es lo que se refleja en el metal y el vidrio. */
export function studioEnvironment(
  renderer: THREE.WebGLRenderer,
  { background, panels }: { background: string; panels: readonly LightPanel[] },
): THREE.Texture {
  const studio = new THREE.Scene();
  const walls = new THREE.MeshBasicMaterial({ color: background, side: THREE.BackSide });
  studio.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), walls));
  for (const { at, size, power = 4, color = "#ffffff" } of panels) {
    const glow = new THREE.Color(color).multiplyScalar(power);
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(...size),
      new THREE.MeshBasicMaterial({ color: glow, side: THREE.DoubleSide }),
    );
    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(studio, 0.02);
  generator.dispose();
  studio.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    object.material.dispose();
  });
  return texture;
}

/**
 * Varias luces con sombra repartidas en cúpula: juntas imitan una caja de luz enorme y oscurecen los
 * rincones, sin una pasada extra de oclusión ambiental.
 */
export function addDomeLights(
  scene: THREE.Scene,
  options: {
    compact: boolean;
    power: number;
    area: number;
    direction: readonly [number, number, number];
    softness: number;
    radius?: number;
    center?: readonly [number, number, number];
    far?: number;
  },
): void {
  const { compact, power, area, direction, softness } = options;
  const { radius = 12, center = [0, 0, 0], far = 30 } = options;
  const keyShare = 0.4;
  const fillCount = compact ? 2 : 5;

  const addLight = (from: THREE.Vector3, intensity: number, blur: number, mapSize: number) => {
    const light = new THREE.DirectionalLight("#ffffff", intensity);
    light.target.position.set(...center);
    light.position.copy(from).normalize().multiplyScalar(radius).add(light.target.position);
    light.castShadow = true;
    light.shadow.mapSize.setScalar(mapSize);
    Object.assign(light.shadow.camera, {
      left: -area,
      right: area,
      top: area,
      bottom: -area,
      near: 0.5,
      far,
    });
    light.shadow.bias = -0.0006;
    light.shadow.normalBias = 0.012;
    light.shadow.radius = blur;
    scene.add(light, light.target);
  };

  const keyMap = compact ? 1024 : 2048;
  addLight(new THREE.Vector3(...direction), power * keyShare, softness * 0.55, keyMap);
  for (let i = 0; i < fillCount; i++) {
    const angle = (i / fillCount) * Math.PI * 2 + 0.7;
    const from = new THREE.Vector3(Math.cos(angle) * 0.9, 1.05, Math.sin(angle) * 0.9);
    addLight(from, (power * (1 - keyShare)) / fillCount, softness, 1024);
  }
}
