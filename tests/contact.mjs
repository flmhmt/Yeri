import * as T from 'three';
import { seat } from '../src/contact.mjs';
import assert from 'node:assert/strict';
let holder = new T.Group(),
  pivot = new T.Group(),
  root = new T.Group(),
  obj = new T.Mesh(new T.CylinderGeometry(0.1, 0.22, 0.5, 100));
holder.add(obj);
pivot.add(holder);
root.add(pivot);
obj.position.set(0.1, 0.25, -0.05);
holder.scale.set(0.75, 1.4, 0.65);
let o = { holder, pivot, size: [33, 70, 29] };
for (let wall of [false, true])
  for (let a = 0; a < 360; a += 5) {
    Object.assign(o, { wall, roll: a, pitch: a / 3, yaw: a / 5 });
    pivot.rotation.set(
      (o.pitch * Math.PI) / 180,
      (o.yaw * Math.PI) / 180,
      (-o.roll * Math.PI) / 180,
      'YXZ',
    );
    seat(o, true);
    seat(o, true);
    root.position.set(0, 0.005, 0.01);
    root.updateMatrixWorld(true);
    let min = new T.Box3().setFromObject(root, true).min;
    assert.ok(Math.abs(wall ? min.z - 0.0105 : min.y - 0.005) < 1e-6);
  }
seat(o, false);
assert.equal(pivot.position.length(), 0);
console.log('144 floor and wall contacts passed');
