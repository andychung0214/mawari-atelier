function garmentKey(garment) {
  return garment ? `${garment.id}\u0000${garment.imageUrl}` : null;
}

function groupFor(category) {
  return ['bottom', 'skirt'].includes(category) ? 'lower' : category;
}

export function createLayerManager({ categories, createLayer, addMesh, onError = () => {}, onReady = () => {} }) {
  const active = new Map();
  const pending = new Map();
  const failed = new Map();
  const groups = [...new Set(categories.map(groupFor))];

  function disposeRecord(record) {
    if (!record || record.disposed) return;
    record.disposed = true;
    record.layer.dispose();
  }

  function clearGroup(group) {
    disposeRecord(pending.get(group));
    disposeRecord(active.get(group));
    pending.delete(group);
    active.delete(group);
    failed.delete(group);
  }

  function startCandidate(category, garment, anchor) {
    const group = groupFor(category);
    const key = garmentKey(garment);
    let layer;
    try {
      layer = createLayer(garment, anchor);
    } catch (error) {
      failed.set(group, key);
      onError(error.message, { category, garment, activeGarment: active.get(group)?.garment ?? null });
      return;
    }
    const record = { key, id: garment.id, garment, layer, disposed: false };
    pending.set(group, record);
    addMesh(layer.mesh);

    layer.ready.then(() => {
      if (pending.get(group) !== record) {
        disposeRecord(record);
        return;
      }
      pending.delete(group);
      failed.delete(group);
      disposeRecord(active.get(group));
      active.set(group, record);
      onReady({ category, garment });
    }).catch((error) => {
      if (pending.get(group) !== record) {
        disposeRecord(record);
        return;
      }
      pending.delete(group);
      failed.set(group, key);
      disposeRecord(record);
      onError(error.message, { category, garment, activeGarment: active.get(group)?.garment ?? null });
    });
  }

  return {
    sync(slots, anchors) {
      for (const group of groups) {
        const groupCategories = group === 'lower' ? ['bottom', 'skirt'] : [group];
        const category = groupCategories.find((item) => slots?.[item]) ?? groupCategories[0];
        const garment = slots?.[category] ?? null;
        if (!garment) {
          clearGroup(group);
          continue;
        }
        const key = garmentKey(garment);
        const current = active.get(group);
        const candidate = pending.get(group);
        if (current?.key === key) {
          failed.delete(group);
          current.layer.updateTransform(garment.transform);
          if (candidate?.key !== key) {
            disposeRecord(candidate);
            pending.delete(group);
            if (candidate) onReady({ category, garment, reused: true });
          }
          continue;
        }
        if (candidate?.key === key) {
          candidate.layer.updateTransform(garment.transform);
          continue;
        }
        if (failed.get(group) === key) continue;
        disposeRecord(candidate);
        pending.delete(group);
        failed.delete(group);
        startCandidate(category, garment, anchors?.[category]);
      }
    },
    clear() {
      for (const group of groups) clearGroup(group);
    },
    getActiveId(category) {
      return active.get(groupFor(category))?.id ?? null;
    }
  };
}
