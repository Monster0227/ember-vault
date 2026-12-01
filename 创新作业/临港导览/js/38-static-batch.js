/* Combine static sibling meshes after constructing the campus and before adding moving agents. */
(function (AG) {
  'use strict';

  function mergeMeshes(meshes) {
    // Keep the indexed topology and all vertex attributes. Each source matrix is
    // local to the same parent, so the parent can still move or hide its entire group.
    const prepared = meshes.map(mesh => {
      if (mesh.matrixAutoUpdate) mesh.updateMatrix();
      return mesh.geometry.clone().applyMatrix4(mesh.matrix);
    });
    const vertices = prepared.reduce((n, g) => n + g.attributes.position.count, 0);
    const indices = prepared.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count), 0);
    const merged = new THREE.BufferGeometry();
    const IndexArray = vertices > 65535 ? Uint32Array : Uint16Array;
    const index = new IndexArray(indices);
    const attributes = prepared[0].attributes;
    for (const [name, attr] of Object.entries(attributes)) {
      const packed = new attr.array.constructor(vertices * attr.itemSize);
      let offset = 0;
      for (const g of prepared) {
        const data = g.attributes[name].array;
        packed.set(data, offset);
        offset += data.length;
      }
      merged.setAttribute(name, new THREE.BufferAttribute(packed, attr.itemSize, attr.normalized));
    }
    let vertexOffset = 0, indexOffset = 0;
    for (const g of prepared) {
      const count = g.index ? g.index.count : g.attributes.position.count;
      for (let i = 0; i < count; i++) {
        index[indexOffset++] = vertexOffset + (g.index ? g.index.getX(i) : i);
      }
      vertexOffset += g.attributes.position.count;
    }
    merged.setIndex(new THREE.BufferAttribute(index, 1));
    merged.computeBoundingSphere();
    return merged;
  }

  AG.batchCampus = function (world) {
    if (world.staticBatch) return world.staticBatch;
    const stats = { original: 0, batches: 0 };
    const exclude = new Set([
      ...world.flags, ...world.turbines, ...world.interactables,
      world.reflectionGroup, world.snowCover?.group
    ]);

    function visit(parent) {
      const groups = new Map();
      for (const mesh of parent.children.slice()) {
        if (exclude.has(mesh) || !mesh.visible) continue;
        if (mesh.children.length) {
          visit(mesh);
          continue;
        }
        const g = mesh.geometry, m = mesh.material;
        if (!mesh.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh || !g?.isBufferGeometry ||
            !m?.isMeshStandardMaterial || m.transparent || !m.visible ||
            !g.attributes.position || Object.keys(g.morphAttributes).length ||
            g.drawRange.start !== 0 || Number.isFinite(g.drawRange.count) ||
            mesh.scale.x * mesh.scale.y * mesh.scale.z <= 0) continue;
        // Material identity preserves live weather, night lighting and snow changes.
        // Transparent surfaces retain the renderer's individual depth sorting.
        const attrs = Object.entries(g.attributes).sort(([a], [b]) => a.localeCompare(b));
        if (attrs.some(([, a]) => a.isInterleavedBufferAttribute)) continue;
        const layout = attrs.map(([n, a]) => [n, a.itemSize, a.normalized, a.array.constructor.name].join(':')).join(',');
        const key = [m.id, mesh.castShadow, mesh.receiveShadow, mesh.layers.mask, mesh.renderOrder, mesh.frustumCulled, layout].join('|');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(mesh);
      }
      for (const group of groups.values()) {
        if (group.length < 2) continue;
        const source = group[0];
        const batch = new THREE.Mesh(mergeMeshes(group), source.material);
        batch.castShadow = source.castShadow;
        batch.receiveShadow = source.receiveShadow;
        batch.layers.mask = source.layers.mask;
        batch.renderOrder = source.renderOrder;
        batch.frustumCulled = source.frustumCulled;
        parent.remove(...group);
        parent.add(batch);
        stats.original += group.length;
        stats.batches++;
      }
    }
    visit(world.scene);
    world.staticBatch = stats;
    return stats;
  };
})(window.AG);
