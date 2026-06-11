'use client';
/**
 * migrations.js
 *
 * Puck 0.19+ replaced DropZones (data stored in a global `zones` map) with
 * slots (data stored inline on the component's own props). Old saved pages
 * from the Puck 0.18 era still carry a `zones` object — this module upgrades
 * them in one pass, in memory, before the data reaches <Puck> or <Render>.
 *
 * The old Columns block created DYNAMIC zones named `col-0` … `col-3`.
 * Dynamic zone names can't be auto-matched to slot fields, so we map them
 * explicitly to the new slot props `col0` … `col3` via
 * `migrateDynamicZonesForComponent`.
 *
 * Real-world drafts also contain ORPHANED zones: the old "disappearing
 * column" bug (and deleted blocks) left `zones` entries whose parent
 * component no longer exists anywhere in the tree. Puck's migrate() throws
 * on those, so we prune them first — their content was already invisible.
 */
import { migrate } from '@puckeditor/core';

const dynamicZoneMigrations = {
  Columns: (props, zones) => {
    const next = { ...props };
    for (const [zoneName, content] of Object.entries(zones)) {
      // zoneName: "col-0" → slot prop "col0"
      const m = zoneName.match(/^col-(\d)$/);
      if (m) next[`col${m[1]}`] = content;
    }
    return next;
  },
  Tabs: (props, zones) => {
    const next = { ...props };
    for (const [zoneName, content] of Object.entries(zones)) {
      const m = zoneName.match(/^tab-(\d)$/);
      if (m) next[`tab${m[1]}`] = content;
    }
    return next;
  },
};

/** Collect every component id present in content AND inside zones. */
function collectIds(data) {
  const ids = new Set();
  const walk = (items) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (item?.props?.id) ids.add(item.props.id);
    }
  };
  walk(data.content);
  for (const zone of Object.values(data.zones ?? {})) walk(zone);
  return ids;
}

/**
 * Remove zones that migrate() cannot process:
 *  • orphaned zones — parent component id no longer exists in the tree
 *  • zones owned by component types we have no migration mapping for
 *    (their content has been invisible since the parent stopped rendering it)
 */
function pruneUnmigratableZones(data) {
  if (!data.zones || typeof data.zones !== 'object') return data;

  const ids = collectIds(data);
  const typeById = {};
  const walk = (items) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (item?.props?.id) typeById[item.props.id] = item.type;
    }
  };
  walk(data.content);
  for (const zone of Object.values(data.zones)) walk(zone);

  const zones = {};
  for (const [key, content] of Object.entries(data.zones)) {
    const parentId = key.split(':')[0];
    if (!ids.has(parentId)) {
      console.warn(`[store-builder] dropping orphaned zone "${key}" (parent no longer exists)`);
      continue;
    }
    const parentType = typeById[parentId];
    if (!dynamicZoneMigrations[parentType]) {
      console.warn(`[store-builder] dropping zone "${key}" — no slot mapping for "${parentType}"`);
      continue;
    }
    zones[key] = content;
  }
  return { ...data, zones };
}

/**
 * migratePageData(data, config) → upgraded data (or null/empty passthrough).
 * Safe to call on already-migrated data — migrate() is idempotent for slots.
 * Never throws: if even the pruned payload fails, all remaining zones are
 * stripped so a corrupt draft can't take down the whole editor.
 */
export function migratePageData(data, config) {
  if (!data || typeof data !== 'object') return data;
  const opts = { migrateDynamicZonesForComponent: dynamicZoneMigrations };

  try {
    return migrate(pruneUnmigratableZones(data), config, opts);
  } catch (err) {
    // console.warn (not error) — Next.js dev surfaces console.error as a
    // full-screen overlay even for handled failures.
    console.warn('[store-builder] zone migration failed — stripping legacy zones', err);
    try {
      const { zones, ...rest } = data;
      return migrate(rest, config, opts);
    } catch {
      return data;
    }
  }
}
