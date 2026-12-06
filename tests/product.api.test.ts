// REAL API TESTS: these send real HTTP requests (nothing is mocked).
// The request logic lives in ProductClient; this file only contains assertions.

import { describe, it, expect } from "vitest";
import { ProductClient } from "../src/api/productClient";
import { ApiError } from "../src/utils/apiErrors";
import {
  getThreeExistingIds,
  getNonexistentId,
  getExistingKeyword,
} from "./helpers/testData";

const client = new ProductClient();

describe("Product API (real HTTP)", () => {
  it("API-001: retrieves all products", async () => {
    const response = await client.getAllProducts();

    expect(Array.isArray(response.products)).toBe(true);
    expect(response.products.length).toBeGreaterThan(0);
    expect(typeof response.total).toBe("number");

    expect(response.skip).toBe(0);
    expect(response.limit).toBe(response.products.length);
  });

  it("API-002: retrieves an existing product", async () => {
    // Get existing products from the list endpoint.
    const [existingId] = await getThreeExistingIds(client);

    const productsResponse = await client.getAllProducts();
    const expectedProduct = productsResponse.products.find(
      (product) => product.id === existingId,
    );

    // Retrieve the same product using its ID.
    const product = await client.getProductById(existingId);

    expect(product.id).toBe(existingId);
    expect(typeof product.title).toBe("string");
    expect(product.title.length).toBeGreaterThan(0);
    expect(typeof product.price).toBe("number");
    expect(product.price).toBeGreaterThan(0);
    expect(typeof product.category).toBe("string");
    expect(typeof product.description).toBe("string");
    expect(Array.isArray(product.images)).toBe(true);

    // Verify that both endpoints return consistent product data.
    expect(expectedProduct).toBeDefined();
    expect(product.title).toBe(expectedProduct?.title);
    expect(product.price).toBe(expectedProduct?.price);
  });

  it("API-003: handles a nonexistent product with a controlled error", async () => {
    const missingId = await getNonexistentId(client);
    const promise = client.getProductById(missingId);

    // The client must reject with OUR ApiError, not crash in some random way.
    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({ status: 404 });
    await expect(promise).rejects.toThrow(/404/);
    await expect(promise).rejects.toThrow(String(missingId));
  });

  it("API-004: search by an existing keyword returns matching products", async () => {
    // The keyword comes from a real product title, so it always has a match.
    const keyword = await getExistingKeyword(client);
    const response = await client.searchProducts(keyword);

    expect(response.products.length).toBeGreaterThan(0);

    // Check only the fields that the API is expected to search.
    for (const product of response.products) {
      const searchableFields = [
        product.title,
        product.description,
        product.category,
        product.brand,
        ...product.tags,
      ];

      const productText = searchableFields.join(" ").toLowerCase();

      expect(productText, `product ${product.id}`).toContain(
        keyword.toLowerCase(),
      );
    }
  });

  it("API-005: search with an unlikely keyword returns empty results", async () => {
    const response = await client.searchProducts("zzzxqwv-no-such-product-123");

    expect(response.products).toEqual([]);
    expect(response.total).toBe(0);
  });

  it("API-006: respects the requested limit", async () => {
    const limit = 5;
    const response = await client.getProductsPaginated(limit, 0);

    expect(response.products).toHaveLength(limit);
    expect(response.limit).toBe(limit);
  });

  it("API-007: pagination metadata and data are consistent when using an offset", async () => {
    const limit = 10;
    const skip = 10;

    const reference = await client.getProductsPaginated(skip + limit, 0);
    const secondPage = await client.getProductsPaginated(limit, skip);

    // Metadata echoes what we asked for.
    expect(secondPage.limit).toBe(limit);
    expect(secondPage.skip).toBe(skip);

    // The number of returned items matches the metadata.
    const expectedCount = Math.min(limit, secondPage.total - skip);
    expect(secondPage.products).toHaveLength(expectedCount);

    // Page 2 must contain the correct products.
    expect(secondPage.products.map((p) => p.id)).toEqual(
      reference.products.slice(skip).map((p) => p.id),
    );
  });

  it("API-008: validates product data constraints", async () => {
    const { products } = await client.getProductsPaginated(0, 0);
    const seenIds = new Set<number>();

    for (const product of products) {
      const label = `product ${product.id}`;

      expect(Number.isInteger(product.id), label).toBe(true);
      expect(product.id, label).toBeGreaterThan(0);
      expect(seenIds.has(product.id), `${label} is a duplicate id`).toBe(false);
      seenIds.add(product.id);

      expect(product.title.trim().length, label).toBeGreaterThan(0);
      expect(product.price, label).toBeGreaterThan(0);
      expect(product.discountPercentage, label).toBeGreaterThanOrEqual(0);
      expect(product.discountPercentage, label).toBeLessThanOrEqual(100);
      expect(product.rating, label).toBeGreaterThanOrEqual(0);
      expect(product.rating, label).toBeLessThanOrEqual(5);
      expect(product.stock, label).toBeGreaterThanOrEqual(0);
      expect(product.category.length, label).toBeGreaterThan(0);
      expect(product.availabilityStatus.length, label).toBeGreaterThan(0);
      expect(Array.isArray(product.images), label).toBe(true);
      expect(typeof product.thumbnail, label).toBe("string");
    }
  });
});
