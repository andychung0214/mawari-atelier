import { clampTransform, GARMENT_CATEGORIES, MANNEQUINS } from './schema.js';
import { getDefaultTransform } from '../data/catalog.js';

export const ActionTypes = Object.freeze({
  SET_MANNEQUIN: 'SET_MANNEQUIN',
  SET_CATEGORY: 'SET_CATEGORY',
  SELECT_GARMENT: 'SELECT_GARMENT',
  REMOVE_GARMENT: 'REMOVE_GARMENT',
  UPDATE_TRANSFORM: 'UPDATE_TRANSFORM',
  RESET_TRANSFORM: 'RESET_TRANSFORM',
  RESET_OUTFIT: 'RESET_OUTFIT',
  SET_STATUS: 'SET_STATUS',
  SET_CAMERA_DISTANCE: 'SET_CAMERA_DISTANCE',
  RESTORE_SELECTION: 'RESTORE_SELECTION'
});

function clamp(value, minimum, maximum, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
}

export { clampTransform };

function replaceSlot(state, mannequin, category, garment) {
  return {
    ...state,
    outfits: {
      ...state.outfits,
      [mannequin]: {
        ...state.outfits[mannequin],
        [category]: garment
      }
    }
  };
}

function currentGarment(state) {
  return state.outfits[state.mannequin][state.activeCategory];
}

export function reducer(state, action) {
  switch (action?.type) {
    case ActionTypes.SET_MANNEQUIN:
      if (!MANNEQUINS.includes(action.mannequin) || state.mannequin === action.mannequin) return state;
      return { ...state, mannequin: action.mannequin, selectedGarmentId: state.outfits[action.mannequin][state.activeCategory]?.id ?? null };

    case ActionTypes.SET_CATEGORY:
      if (!GARMENT_CATEGORIES.includes(action.category) || state.activeCategory === action.category) return state;
      return { ...state, activeCategory: action.category, selectedGarmentId: state.outfits[state.mannequin][action.category]?.id ?? null };

    case ActionTypes.SELECT_GARMENT: {
      const garment = action.garment;
      if (!garment || !GARMENT_CATEGORIES.includes(garment.category)) return state;
      const category = garment.category;
      const normalized = {
        ...garment,
        transform: clampTransform({ ...getDefaultTransform(category, state.mannequin), ...garment.transform })
      };
      let next = replaceSlot(state, state.mannequin, category, normalized);
      if (category === 'bottom') next = replaceSlot(next, state.mannequin, 'skirt', null);
      if (category === 'skirt') next = replaceSlot(next, state.mannequin, 'bottom', null);
      return { ...next, activeCategory: category, selectedGarmentId: normalized.id };
    }

    case ActionTypes.REMOVE_GARMENT: {
      if (!currentGarment(state)) return state;
      const next = replaceSlot(state, state.mannequin, state.activeCategory, null);
      return { ...next, selectedGarmentId: null };
    }

    case ActionTypes.UPDATE_TRANSFORM: {
      const garment = currentGarment(state);
      if (!garment) return state;
      const transform = clampTransform({ ...garment.transform, ...action.transform });
      return replaceSlot(state, state.mannequin, state.activeCategory, { ...garment, transform });
    }

    case ActionTypes.RESET_TRANSFORM: {
      const garment = currentGarment(state);
      if (!garment) return state;
      return replaceSlot(state, state.mannequin, state.activeCategory, {
        ...garment,
        transform: getDefaultTransform(state.activeCategory, state.mannequin)
      });
    }

    case ActionTypes.RESET_OUTFIT: {
      const empty = { headwear: null, top: null, bottom: null, skirt: null };
      return {
        ...state,
        outfits: { ...state.outfits, [state.mannequin]: empty },
        selectedGarmentId: null
      };
    }

    case ActionTypes.RESTORE_SELECTION:
      if (!MANNEQUINS.includes(action.mannequin) || !action.slots || typeof action.slots !== 'object') return state;
      if (!action.failedGarment || !GARMENT_CATEGORIES.includes(action.failedGarment.category)) return state;
      {
        const current = state.outfits[action.mannequin][action.failedGarment.category];
        if (current?.id !== action.failedGarment.id || current?.imageUrl !== action.failedGarment.imageUrl) return state;
        const restoreUi = state.mannequin === action.mannequin
          && state.activeCategory === action.failedGarment.category
          && state.selectedGarmentId === action.failedGarment.id;
        return {
          ...state,
          activeCategory: restoreUi && GARMENT_CATEGORIES.includes(action.activeCategory)
            ? action.activeCategory
            : state.activeCategory,
          selectedGarmentId: restoreUi
            ? (typeof action.selectedGarmentId === 'string' ? action.selectedGarmentId : null)
            : state.selectedGarmentId,
          outfits: {
            ...state.outfits,
            [action.mannequin]: { ...state.outfits[action.mannequin], ...action.slots }
          }
        };
      }

    case ActionTypes.SET_STATUS:
      return { ...state, status: { tone: action.tone ?? 'neutral', message: String(action.message ?? '') } };

    case ActionTypes.SET_CAMERA_DISTANCE: {
      const distance = clamp(action.distance, 3.2, 8.5, state.preferences.cameraDistance);
      if (distance === state.preferences.cameraDistance) return state;
      return { ...state, preferences: { ...state.preferences, cameraDistance: distance } };
    }

    default:
      return state;
  }
}

export function createStore(initialState) {
  let state = initialState;
  const subscribers = new Set();
  return {
    getState: () => state,
    dispatch(action) {
      const next = reducer(state, action);
      if (next === state) return state;
      state = next;
      for (const subscriber of subscribers) subscriber(state, action);
      return state;
    },
    subscribe(subscriber) {
      subscribers.add(subscriber);
      return () => subscribers.delete(subscriber);
    }
  };
}
