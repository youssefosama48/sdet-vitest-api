// Small helpers that ask the API for REAL data to use in tests,
// so the tests never depend on a hardcoded product ID or keyword.
// (They only call ProductClient: no extra request logic lives here.)

import type { ProductClient } from "../../src/api/productClient";
import type { ThreeIds } from "../../src/api/asyncOperations";

// Returns IDs of three products that currently exist.
export async function getThreeExistingIds(client: ProductClient): Promise<ThreeIds> {
  const { products } = await client.getAllProducts();
  if (products.length < 3) {
    throw new Error(`Test setup needs at least 3 products, but the API returned ${products.length}`);
  }
  return [products[0].id, products[1].id, products[2].id];
}

// Returns an ID that is guaranteed NOT to exist: bigger than every real ID.
export async function getNonexistentId(client: ProductClient): Promise<number> {
  const { products } = await client.getAllProducts();
  const highestId = Math.max(...products.map((p) => p.id));
  return highestId + 1000;
}

// Returns a search keyword taken from a real product title
// (its first word, letters and digits only, lowercase).
export async function getExistingKeyword(client: ProductClient): Promise<string> {
  const { products } = await client.getAllProducts();
  for (const product of products) {
    const firstWord = product.title.split(" ")[0].replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
    if (firstWord.length >= 3) {
      return firstWord;
    }
  }
  throw new Error("Test setup could not find a usable keyword in the product titles");
}
