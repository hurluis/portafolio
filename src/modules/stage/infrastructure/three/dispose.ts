import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

function disposeMaterial(material: THREE.Material): void {
  for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
  if (material instanceof THREE.ShaderMaterial)
    for (const { value } of Object.values(material.uniforms))
      if (value instanceof THREE.Texture) value.dispose();
  material.dispose();
}

/** Devuelve a la tarjeta gráfica todo lo que la escena pidió. */
export function disposeScene(scene: THREE.Scene): void {
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
      object.geometry.dispose();
      [object.material].flat().forEach(disposeMaterial);
    }
    if (object instanceof THREE.Light && "shadow" in object)
      (object as THREE.DirectionalLight | THREE.SpotLight).shadow.map?.dispose();
    if (object instanceof THREE.InstancedMesh || object instanceof Reflector) object.dispose();
  });
  scene.environment?.dispose();
}
