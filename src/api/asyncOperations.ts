import type { Product } from "../models/product";
import type { ProductClient } from "./productClient";

// Exactly three product IDs.
export type ThreeIds = [number, number, number];

// SEQUENTIAL: wait for each request to finish before starting the next.
//   - Total time  = time(1) + time(2) + time(3)
//   - If request 2 fails, request 3 is NEVER sent (the function stops there).
export async function fetchThreeProductsSequentially(
  client: ProductClient,
  ids: ThreeIds = [1, 2, 3],
): Promise<Product[]> {
  const products: Product[] = [];
  for (const id of ids) {
    const product = await client.getProductById(id); // pause here until done
    products.push(product);
  }
  return products;
}

// PARALLEL: start all three requests at the same moment.
//   - Total time  = roughly the slowest single request
//   - Promise.all REJECTS AS SOON AS ONE promise rejects, with that first error.
//     The other requests are NOT cancelled: they are already in flight,
//     but their results are ignored.
export async function fetchThreeProductsInParallel(
  client: ProductClient,
  ids: ThreeIds = [1, 2, 3],
): Promise<Product[]> {
  return Promise.all(ids.map((id) => client.getProductById(id)));
}
