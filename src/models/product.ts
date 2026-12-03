// TypeScript interfaces describe the SHAPE of the data we expect from the API.
// We only list the fields our tests care about; the API returns a few more.

export interface Product {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  tags: string[];
  brand?: string; // the "?" means optional: some products have no brand
  availabilityStatus: string;
  images: string[];
  thumbnail: string;
}

// The shape returned by every "list" endpoint:
// GET /products, GET /products/search and GET /products?limit=..&skip=..
export interface ProductsResponse {
  products: Product[];
  total: number; // how many products exist in total (not just on this page)
  skip: number; // how many products were skipped
  limit: number; // the page size that was applied
}
