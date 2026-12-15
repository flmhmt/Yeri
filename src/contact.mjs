import { Matrix4 } from 'three';
// Measure extreme points in the local surface frame, independent of camera movement.
// The root still carries the user's explicit millimetre corrections.
export function seat(o, enabled) {
  const { pivot, holder, wall } = o;
  pivot.position.set(0, 0, 0);
  if (!enabled) return;
  const key = [wall, ...o.size, o.yaw, o.pitch, o.roll].join('/');
  const axis = wall ? 2 : 1;
  if (o.contactKey !== key) {
    const rotation = new Matrix4().makeRotationFromQuaternion(pivot.quaternion);
    let low = Infinity;
    function visit(node, parent) {
      if (!node.visible) return;
      if (node.matrixAutoUpdate) node.updateMatrix();
      const m = new Matrix4().multiplyMatrices(parent, node.matrix);
      const p = node.isMesh && node.geometry?.attributes.position;
      if (p) {
        const e = m.elements,
          a = e[axis],
          b = e[4 + axis],
          c = e[8 + axis],
          d = e[12 + axis];
        for (let i = 0; i < p.count; i++)
          low = Math.min(
            low,
            a * p.getX(i) + b * p.getY(i) + c * p.getZ(i) + d,
          );
      }
      for (let ch of node.children) visit(ch, m);
    }
    visit(holder, rotation);
    o.contactKey = key;
    o.lift = Number.isFinite(low) ? -low : 0;
  }
  pivot.position.setComponent(axis, o.lift + (wall ? 0.0005 : 0));
}
