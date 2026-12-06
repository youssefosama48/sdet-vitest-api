import { config } from "../config";
import type { Product, ProductsResponse } from "../models/product";
import { ApiError, NetworkError, ResponseParseError } from "../utils/apiErrors";

export class ProductClient {
  // The base URL can be passed in (handy for tests) or taken from the config.
  constructor(private readonly baseUrl: string = config.baseUrl) {}

  // GET /products
  getAllProducts(): Promise<ProductsResponse> {
    return this.get<ProductsResponse>("/products");
  }

  // GET /products/{id}
  getProductById(id: number): Promise<Product> {
    return this.get<Product>(`/products/${id}`);
  }

  // GET /products/search?q={query}
  searchProducts(query: string): Promise<ProductsResponse> {
    // encodeURIComponent makes sure spaces and special characters are URL-safe.
    return this.get<ProductsResponse>(
      `/products/search?q=${encodeURIComponent(query)}`,
    );
  }

  // GET /products?limit={limit}&skip={skip}
  getProductsPaginated(limit: number, skip: number): Promise<ProductsResponse> {
    return this.get<ProductsResponse>(`/products?limit=${limit}&skip=${skip}`);
  }

  // One private method does the real work, so every endpoint
  // gets the same error handling for free.
  private async get<T>(path: string): Promise<T> {
    const url = `${this.baseUrl}${path}`;

    // Step 1: send the request. fetch() only REJECTS when the network fails.
    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new NetworkError(
        `Network error while calling GET ${url}: ${reason}`,
        url,
        { cause: error },
      );
    }

    // Step 2: fetch() does NOT reject on 404 or 500, so we check response.ok ourselves.
    if (!response.ok) {
      const serverMessage = await this.readServerMessage(response);
      const statusText = response.statusText ? ` ${response.statusText}` : "";
      throw new ApiError(
        `GET ${url} failed with HTTP ${response.status}${statusText}` +
          (serverMessage ? `: ${serverMessage}` : ""),
        response.status,
        url,
      );
    }

    // Step 3: success. Parse the JSON body and tell TypeScript what shape it has.

    try {
      return (await response.json()) as T;
    } catch (error) {
      throw new ResponseParseError(`GET ${url} returned invalid JSON`, url, {
        cause: error,
      });
    }
  }

  // Error responses often look like { "message": "..." }. Try to read it,
  // but never let a bad body hide the real HTTP error.

  private async readServerMessage(response: Response): Promise<string> {
    try {
      const text = await response.text();

      try {
        return (JSON.parse(text) as { message?: string }).message ?? "";
      } catch {
        return text.trim().slice(0, 200);
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);

      return `Unable to read error response body: ${reason}`;
    }
  }
}
