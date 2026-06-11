'use client';
/**
 * presets.js — shared field-group presets used across all blocks.
 *
 * Every block gets a `style` group (background / padding / radius / max width)
 * so sellers always have the same granular control in the same place,
 * plus helpers for the common "accent color", "text color" and icon cases.
 */
import { DEFAULT_PADDING } from './PaddingField';
import { color, pad, slider, sel, txt } from './Group';
import { ICON_OPTIONS } from '../lib/resolveIcon';

/**
 * styleSpecs(opts?) → spec map for the shared Style group.
 *   opts.radius   — include a corner-radius slider (default true)
 *   opts.maxWidth — include a max-width slider (default true)
 *   opts.extra    — extra specs appended to the group
 */
export function styleSpecs({ radius = true, maxWidth = true, bgImage = true, extra = {} } = {}) {
  return {
    bgColor: color('Background'),
    ...(bgImage ? {
      bgImage: txt('Background image', { def: '', placeholder: 'https://… image URL' }),
      bgFit: sel('Image fit', [
        { value: 'cover',   label: 'Cover (fill section)' },
        { value: 'contain', label: 'Contain (fit inside)' },
        { value: 'repeat',  label: 'Repeat (tile pattern)' },
      ], { def: 'cover', showIf: v => !!v.bgImage }),
    } : {}),
    ...(radius   ? { radius:   slider('Corner radius', 0, 48, 2) } : {}),
    ...(maxWidth ? { maxWidth: slider('Max width', 480, 1440, 20) } : {}),
    padding: pad(),
    ...extra,
  };
}

/**
 * styleDefaults(overrides?) → default value for the style group.
 * Pass overrides like { padding: {...}, bgColor: '#0b0f1a' }.
 */
export function styleDefaults(overrides = {}) {
  return {
    bgColor: 'transparent',
    bgImage: '',
    bgFit: 'cover',
    radius: 0,
    maxWidth: 1200,
    padding: { ...DEFAULT_PADDING },
    ...overrides,
  };
}

/** Padding default shorthand: hv mode with given horizontal/vertical. */
export function padHV(h, v) {
  return { ...DEFAULT_PADDING, mode: 'hv', h, v, all: v, t: v, b: v, l: h, r: h };
}

/** Icon select spec built from the curated lucide map. */
export function iconSel(label = 'Icon') {
  return sel(label, ICON_OPTIONS);
}

/**
 * gv(groupValue, defaults) — resolve a group's value with defaults.
 * Blocks call this at the top of render so missing/legacy props never crash:
 *   const c = gv(props.content, DEFAULTS.content);
 */
export function gv(value, defaults) {
  return { ...defaults, ...(value ?? {}) };
}
