function garmentKey(garment) {
  return garment ? `${garment.id}\u0000${garment.imageUrl}` : null;
}

export function createLayerManager({ categories, createLayer, addMesh, onError = () => {}, onReady = () => {} }) {
  const active = new Map();
  const pending = new Map();
  const failed = new Map();

  function disposeRecord(record) {
    if (!record || record.disposed) return;
    record.disposed = true;
    record.layer.dispose();
  }

  function clearCategory(category) {
    disposeRecord(pending.get(category));
    disposeRecord(active.get(category));
    pending.delete(category);
    active.delete(category);
    failed.delete(category);
  }

  function startCandidate(category, garment, anchor) {
    const key = garmentKey(garment);
    let layer;
    try {
      layer = createLayer(garment, anchor);
    } catch (error) {
      failed.set(category, key);
      onError(error.message, { category, garment, activeGarment: active.get(category)?.garment ?? null });
      return;
    }
    const record = { key, id: garment.id, garment, layer, disposed: false };
    pending.set(category, record);
    addMesh(layer.mesh);

    layer.ready.then(() => {
      if (pending.get(category) !== record) {
        disposeRecord(record);
        return;
      }
      pending.delete(category);
      failed.delete(category);
      disposeRecord(active.get(category));
      active.set(category, record);
      onReady({ category, garment });
    }).catch((error) => {
      if (pending.get(category) !== record) {
        disposeRecord(record);
        return;
      }
      pending.delete(category);
      failed.set(category, key);
      disposeRecord(record);
      onError(error.message, { category, garment, activeGarment: active.get(category)?.garment ?? null });
    });
  }

  return {
    sync(slots, anchors) {
      for (const category of categories) {
        const garment = slots?.[category] ?? null;
        if (!garment) {
          clearCategory(category);
          continue;
        }
        const key = garmentKey(garment);
        const current = active.get(category);
        const candidate = pending.get(category);
        if (current?.key === key) {
          failed.delete(category);
          current.layer.updateTransform(garment.transform);
          if (candidate?.key !== key) {
            disposeRecord(candidate);
            pending.delete(category);
            if (candidate) onReady({ category, garment, reused: true });
          }
          continue;
        }
        if (candidate?.key === key) {
          candidate.layer.updateTransform(garment.transform);
          continue;
        }
        if (failed.get(category) === key) continue;
        disposeRecord(candidate);
        pending.delete(category);
        failed.delete(category);
        startCandidate(category, garment, anchors?.[category]);
      }
    },
    clear() {
      for (const category of categories) clearCategory(category);
    },
    getActiveId(category) {
      return active.get(category)?.id ?? null;
    }
  };
}
