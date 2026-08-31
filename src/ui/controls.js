const EMPTY_TRANSFORM = Object.freeze({ x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 });

export function buildViewModel(state, catalog, searchResults = []) {
  const current = state.outfits[state.mannequin][state.activeCategory];
  const visibleGarments = [...catalog, ...searchResults]
    .filter((garment) => garment.category === state.activeCategory);
  return {
    mannequin: state.mannequin,
    activeCategory: state.activeCategory,
    selectedGarmentId: state.selectedGarmentId,
    currentGarment: current,
    visibleGarments,
    transform: current?.transform ? { ...current.transform } : { ...EMPTY_TRANSFORM },
    transformDisabled: !current,
    attribution: current?.source === 'unsplash' ? current.attribution : null,
    status: state.status
  };
}

function required(root, selector) {
  const element = root.querySelector(selector);
  if (!element) throw new Error(`介面缺少必要元素：${selector}`);
  return element;
}

export function getNextTabIndex(current, key, length) {
  if (!length) return null;
  if (key === 'ArrowRight') return (current + 1) % length;
  if (key === 'ArrowLeft') return (current - 1 + length) % length;
  if (key === 'Home') return 0;
  if (key === 'End') return length - 1;
  return null;
}

export function buildGarmentCredit(garment) {
  if (garment?.source !== 'unsplash' || !garment.attribution) return null;
  return {
    photographer: garment.attribution.photographer,
    photographerUrl: garment.attribution.photographerUrl,
    providerUrl: garment.attribution.providerUrl
  };
}

function createGarmentCard(garment, selected, onSelect) {
  const frame = document.createElement('article');
  frame.className = 'garment-card-frame';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'garment-card';
  button.dataset.selected = String(selected);
  button.setAttribute('aria-pressed', String(selected));
  button.addEventListener('click', () => onSelect(garment));

  const imageFrame = document.createElement('span');
  imageFrame.className = 'garment-card__image';
  const image = document.createElement('img');
  image.src = garment.thumbnailUrl || garment.imageUrl;
  image.alt = '';
  image.loading = 'lazy';
  imageFrame.append(image);

  const copy = document.createElement('span');
  copy.className = 'garment-card__copy';
  const name = document.createElement('strong');
  name.textContent = garment.name || '未命名單品';
  const source = document.createElement('small');
  source.textContent = garment.source === 'unsplash' ? 'Unsplash' : 'Atelier collection';
  copy.append(name, source);

  button.append(imageFrame, copy);
  frame.append(button);
  const creditModel = buildGarmentCredit(garment);
  if (creditModel) {
    const credit = document.createElement('small');
    credit.className = 'garment-card__credit';
    const photographer = document.createElement('a');
    const provider = document.createElement('a');
    setLink(photographer, creditModel.photographerUrl, creditModel.photographer);
    setLink(provider, creditModel.providerUrl, 'Unsplash');
    credit.append('Photo by ', photographer, ' on ', provider);
    frame.append(credit);
  }
  return frame;
}

function setLink(link, href, text) {
  link.href = href;
  link.textContent = text;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}

export function createControls({ root = document, callbacks = {} }) {
  const abortController = new AbortController();
  const signal = abortController.signal;
  const elements = {
    mannequinButtons: [...root.querySelectorAll('[data-mannequin]')],
    categoryButtons: [...root.querySelectorAll('[data-category]')],
    catalog: required(root, '[data-role="catalog"]'),
    emptyCatalog: required(root, '[data-role="catalog-empty"]'),
    status: required(root, '[data-role="status"]'),
    keyInput: required(root, '[data-role="unsplash-key"]'),
    queryInput: required(root, '[data-role="unsplash-query"]'),
    searchForm: required(root, '[data-role="unsplash-form"]'),
    searchButton: required(root, '[data-role="unsplash-submit"]'),
    uploadInput: required(root, '[data-role="upload-input"]'),
    attribution: required(root, '[data-role="attribution"]'),
    photographerLink: required(root, '[data-role="photographer-link"]'),
    photoLink: required(root, '[data-role="photo-link"]'),
    providerLink: required(root, '[data-role="provider-link"]'),
    transformInputs: [...root.querySelectorAll('[data-transform]')],
    resetGarment: required(root, '[data-action="reset-garment"]'),
    removeGarment: required(root, '[data-action="remove-garment"]'),
    resetOutfit: required(root, '[data-action="reset-outfit"]'),
    resetCameras: [...root.querySelectorAll('[data-action="reset-camera"]')]
  };

  if (!elements.resetCameras.length) throw new Error('介面缺少必要元素：[data-action="reset-camera"]');

  let latestState = null;
  let latestCatalog = [];
  let searchResults = [];

  elements.mannequinButtons.forEach((button) => {
    button.addEventListener('click', () => callbacks.onMannequinChange?.(button.dataset.mannequin), { signal });
  });
  elements.categoryButtons.forEach((button) => {
    button.addEventListener('click', () => callbacks.onCategoryChange?.(button.dataset.category), { signal });
    button.addEventListener('keydown', (event) => {
      const current = elements.categoryButtons.indexOf(button);
      const next = getNextTabIndex(current, event.key, elements.categoryButtons.length);
      if (next === null) return;
      event.preventDefault();
      const target = elements.categoryButtons[next];
      target.focus();
      callbacks.onCategoryChange?.(target.dataset.category);
    }, { signal });
  });
  elements.transformInputs.forEach((input) => {
    input.addEventListener('input', () => {
      callbacks.onTransformChange?.({ [input.dataset.transform]: Number(input.value) });
    }, { signal });
  });
  elements.resetGarment.addEventListener('click', () => callbacks.onResetGarment?.(), { signal });
  elements.removeGarment.addEventListener('click', () => callbacks.onRemove?.(), { signal });
  elements.resetOutfit.addEventListener('click', () => callbacks.onResetOutfit?.(), { signal });
  elements.resetCameras.forEach((button) => {
    button.addEventListener('click', () => callbacks.onResetCamera?.(), { signal });
  });
  elements.searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    callbacks.onUnsplashSearch?.({
      accessKey: elements.keyInput.value,
      query: elements.queryInput.value
    });
  }, { signal });
  elements.uploadInput.addEventListener('change', () => {
    const [file] = elements.uploadInput.files ?? [];
    if (file) callbacks.onUpload?.(file);
    elements.uploadInput.value = '';
  }, { signal });

  function render(state, catalog = latestCatalog) {
    latestState = state;
    latestCatalog = catalog;
    const model = buildViewModel(state, catalog, searchResults);

    elements.mannequinButtons.forEach((button) => {
      const active = button.dataset.mannequin === model.mannequin;
      button.setAttribute('aria-pressed', String(active));
      button.dataset.active = String(active);
    });
    elements.categoryButtons.forEach((button) => {
      const active = button.dataset.category === model.activeCategory;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      button.dataset.active = String(active);
    });

    elements.catalog.replaceChildren();
    for (const garment of model.visibleGarments) {
      elements.catalog.append(createGarmentCard(
        garment,
        garment.id === model.selectedGarmentId,
        (selected) => callbacks.onGarmentSelect?.(selected)
      ));
    }
    elements.emptyCatalog.hidden = model.visibleGarments.length > 0;

    elements.transformInputs.forEach((input) => {
      const key = input.dataset.transform;
      input.value = String(model.transform[key]);
      input.disabled = model.transformDisabled;
      const output = root.querySelector(`[data-output="${key}"]`);
      if (output) output.value = key === 'opacity'
        ? `${Math.round(model.transform[key] * 100)}%`
        : Number(model.transform[key]).toFixed(key === 'rotation' ? 0 : 2);
    });
    elements.resetGarment.disabled = model.transformDisabled;
    elements.removeGarment.disabled = model.transformDisabled;

    if (model.attribution) {
      elements.attribution.hidden = false;
      setLink(elements.photographerLink, model.attribution.photographerUrl, model.attribution.photographer);
      setLink(elements.photoLink, model.attribution.photoUrl, '檢視照片');
      setLink(elements.providerLink, model.attribution.providerUrl, 'Unsplash');
    } else {
      elements.attribution.hidden = true;
    }
    elements.status.dataset.tone = model.status?.tone ?? 'neutral';
    elements.status.textContent = model.status?.message ?? '';
  }

  return {
    render,
    setSearchResults(results) {
      searchResults = Array.isArray(results) ? results : [];
      if (latestState) render(latestState, latestCatalog);
    },
    setBusy(busy) {
      elements.searchButton.disabled = Boolean(busy);
      elements.searchButton.textContent = busy ? '搜尋中…' : '搜尋單品';
      elements.catalog.setAttribute('aria-busy', String(Boolean(busy)));
    },
    announce(message, tone = 'neutral') {
      elements.status.dataset.tone = tone;
      elements.status.textContent = message;
    },
    dispose() {
      abortController.abort();
      elements.catalog.replaceChildren();
    }
  };
}
