import {
  missingProductIds,
  productErrorCode,
} from '../repository/ProductRepositoryError';

import type { ProductRepository } from '../repository/ProductRepository';

// The backend removes up to 25 products per call, and the table is small. The
// steps are sent one after another, with a short pause, so a long list does
// not burst through the write capacity; they also let the screen show how far
// it got.
export const REMOVAL_CHUNK_SIZE = 25;
export const PAUSE_BETWEEN_CHUNKS_MS = 400;
// A `server` failure may be the table running out of capacity, which comes
// back on its own. The same step is tried again after each of these waits.
export const RETRY_DELAYS_MS: readonly number[] = [2000, 4000];

export function chunkIds(
  ids: string[],
  size: number = REMOVAL_CHUNK_SIZE
): string[][] {
  const chunks: string[][] = [];
  for (let start = 0; start < ids.length; start += size) {
    chunks.push(ids.slice(start, start + size));
  }
  return chunks;
}

const waitFor = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

interface RemoveInChunksOptions {
  // Called after each step with the products removed so far.
  onProgress: (removed: number) => void;
  // Replaced in tests, so they do not really wait.
  wait?: (milliseconds: number) => Promise<void>;
}

async function removeWithServerRetries(
  repository: ProductRepository,
  chunk: string[],
  wait: (milliseconds: number) => Promise<void>
): Promise<void> {
  for (const delay of [...RETRY_DELAYS_MS, null]) {
    try {
      await repository.remove(chunk);
      return;
    } catch (error) {
      if (delay === null || productErrorCode(error) !== 'server') throw error;
      await wait(delay);
    }
  }
}

// Products already deleted on another device are the result the user wanted:
// the step drops the ids the server says are gone and sends the rest. A
// `not-found` that names none of this step's ids cannot be worked around.
async function removeSkippingMissing(
  repository: ProductRepository,
  chunk: string[],
  wait: (milliseconds: number) => Promise<void>
): Promise<void> {
  let pending = chunk;
  while (pending.length > 0) {
    try {
      await removeWithServerRetries(repository, pending, wait);
      return;
    } catch (error) {
      const missing =
        productErrorCode(error) === 'not-found' ? missingProductIds(error) : [];
      const stillThere = pending.filter((id) => !missing.includes(id));
      if (stillThere.length === pending.length) throw error;
      pending = stillThere;
    }
  }
}

// Removes the products step by step and stops at the first step that fails
// for good: what was already removed stays removed, and the error is thrown.
// Each step is all-or-nothing, so a failed one removed nothing.
export async function removeInChunks(
  repository: ProductRepository,
  productIds: string[],
  { onProgress, wait = waitFor }: RemoveInChunksOptions
): Promise<void> {
  let removed = 0;
  for (const [index, chunk] of chunkIds(productIds).entries()) {
    if (index > 0) await wait(PAUSE_BETWEEN_CHUNKS_MS);
    await removeSkippingMissing(repository, chunk, wait);
    removed += chunk.length;
    onProgress(removed);
  }
}
