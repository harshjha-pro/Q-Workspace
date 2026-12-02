import seedJson from '../seed/topics.seed.json';
import { buildTopicRecords, validateSeed } from '../domain/seed';
import type { Seed } from '../domain/types';
import { db, getSetting, putSetting } from './db';

export const SEED = seedJson as Seed;

/**
 * Loads the bundled seed into IndexedDB on first run, and replaces the plan
 * content (never the progress) when a newer seed version ships.
 * Progress is keyed by topic ID, so it survives a seed update.
 */
export async function ensureSeeded(seed: Seed = SEED): Promise<void> {
  const errors = validateSeed(seed);
  if (errors.length) throw new Error(`Seed is invalid:\n${errors.join('\n')}`);

  const loaded = await getSetting<number | null>('seedVersion', null);
  const topicCount = await db.topics.count();
  if (loaded === seed.seedVersion && topicCount === seed.topics.length) return;

  await db.transaction('rw', db.topics, db.plan, db.settings, async () => {
    await db.topics.clear();
    await db.topics.bulkPut(buildTopicRecords(seed));
    await db.plan.clear();
    await db.plan.put({ seedVersion: seed.seedVersion, meta: seed.meta, order: seed.order });
    await putSetting('seedVersion', seed.seedVersion);
    if ((await db.settings.get('installedAt')) === undefined) await putSetting('installedAt', Date.now());
  });
}
