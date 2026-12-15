import * as T from 'three';
import { illuminate, clock, craft, shirt, loadGLB } from './models';
const renderer = new T.WebGLRenderer({
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setSize(512, 512);
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 80);
cam.position.z = 6;
illuminate(renderer, scene);
window.thumb = async (k) => {
  if (k === 'tisort') return shirt().toDataURL();
  let obj =
    k === 'saat'
      ? clock()
      : /^[A-Z]/.test(k)
        ? await loadGLB(await (await fetch(k + '.glb')).arrayBuffer())
        : craft(k);
  scene.add(obj);
  if (k === 'saat') obj.rotation.set(0.48, -0.76, -0.42, 'ZYX');
  else obj.rotation.set(0.19, -0.31, 0);
  const bb = new T.Box3().setFromObject(obj, true),
    sz = bb.getSize(new T.Vector3());
  obj.position.sub(bb.getCenter(new T.Vector3()));
  cam.zoom = 1.8 / Math.max(sz.x, sz.y);
  cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  scene.remove(obj);
  return renderer.domElement.toDataURL();
};
