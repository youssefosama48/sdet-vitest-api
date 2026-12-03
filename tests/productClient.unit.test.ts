// MOCKED UNIT TESTS: no real network is used here.
//
// Real API test  -> proves the live service behaves correctly,
//                   but can't force a 500 or a network outage on demand.
// Mocked unit test -> proves OUR client reacts correctly to failures,
//                   because we control exactly what "fetch" returns.

import { describe, it, expect, vi, afterEach } from "vitest";
import { ProductClient } from "../src/api/productClient";
import { ApiError, NetworkError } from "../src/utils/apiErrors";

// A fake address: if the mock were missing, this would fail loudly.
const FAKE_BASE_URL = "https://fake-api.test";
const client = new ProductClient(FAKE_BASE_URL);

afterEach(() => {
  vi.restoreAllMocks(); // put the real fetch back after every test
});

describe("ProductClient failure handling (mocked fetch)", () => {
  it("handles an HTTP 500 response with an ApiError", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "Database is down" }), {
        status: 500,
        statusText: "Internal Server Error",
      }),
    );

    const promise = client.getAllProducts();

    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({ status: 500 });

    // Proves the mock was used and the right URL was requested.
    expect(fetchMock).toHaveBeenCalledWith(`${FAKE_BASE_URL}/products`);
  });

  it("includes meaningful information in the HTTP 500 error message", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "Database is down" }), {
        status: 500,
        statusText: "Internal Server Error",
      }),
    );

    await expect(client.getProductById(1)).rejects.toThrow(
      `GET ${FAKE_BASE_URL}/products/1 failed with HTTP 500 Internal Server Error: Database is down`,
    );
  });

  it("handles a network failure with a NetworkError", async () => {
    // fetch() rejects with a TypeError when the network is unreachable.
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fetch failed"));

    const promise = client.getAllProducts();

    await expect(promise).rejects.toBeInstanceOf(NetworkError);
    await expect(promise).rejects.not.toBeInstanceOf(ApiError);
  });

  it("includes meaningful information in the network error message", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fetch failed"));

    await expect(client.searchProducts("phone")).rejects.toThrow(
      `Network error while calling GET ${FAKE_BASE_URL}/products/search?q=phone: fetch failed`,
    );
  });
});
