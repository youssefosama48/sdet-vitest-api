// Sequential vs Promise.all, tested against the REAL API.
//
// We use vi.spyOn WITHOUT a fake implementation: it simply watches fetch
// (counting calls) while still sending the real request.

import { describe, it, expect, vi, beforeAll, afterEach } from "vitest";
import { ProductClient } from "../src/api/productClient";
import {
  fetchThreeProductsSequentially,
  fetchThreeProductsInParallel,
} from "../src/api/asyncOperations";
import type { ThreeIds } from "../src/api/asyncOperations";
import { ApiError } from "../src/utils/apiErrors";
import { getThreeExistingIds, getNonexistentId } from "./helpers/testData";

const client = new ProductClient();

// Real IDs are loaded ONCE before any test and before any spy exists,
// so that this setup request is not counted in the fetch call counts below.
let existingIds: ThreeIds;
let missingId: number;

beforeAll(async () => {
  existingIds = await getThreeExistingIds(client);
  missingId = await getNonexistentId(client);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Fetching three products", () => {
  it("fetches three products sequentially", async () => {
    const start = Date.now();
    const products = await fetchThreeProductsSequentially(client, existingIds);
    console.log(`Sequential took ${Date.now() - start} ms`);

    expect(products.map((p) => p.id)).toEqual(existingIds);
  });

  it("fetches three products with Promise.all", async () => {
    const start = Date.now();
    const products = await fetchThreeProductsInParallel(client, existingIds);
    console.log(`Promise.all took ${Date.now() - start} ms`);

    // Promise.all keeps results in the SAME ORDER as the input,
    // even if the requests finish in a different order.
    expect(products.map((p) => p.id)).toEqual(existingIds);
  });
});

describe("When one request fails (the middle ID does not exist)", () => {
  // [real, MISSING, real]: the failure is in the middle on purpose.
  const getIdsWithBadOne = (): ThreeIds => [existingIds[0], missingId, existingIds[2]];

  it("sequential: stops at the failure, so the third request is never sent", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    await expect(
      fetchThreeProductsSequentially(client, getIdsWithBadOne()),
    ).rejects.toBeInstanceOf(ApiError);

    expect(fetchSpy).toHaveBeenCalledTimes(2); // first product, then the missing one (fails). Third never sent.
  });

  it("Promise.all: rejects with the first error, but all three requests were already sent", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const promise = fetchThreeProductsInParallel(client, getIdsWithBadOne());

    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({ status: 404 });

    // All three started at once. Promise.all cannot "un-send" them.
    // It just rejects as soon as one fails and ignores the other results.
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });
});
