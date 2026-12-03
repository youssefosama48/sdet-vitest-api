// All settings that might change between environments live here,
// so the rest of the code never hardcodes a URL.

export const config = {
  // Uses the API_BASE_URL environment variable if it is set,
  // otherwise falls back to the public DummyJSON service.
  baseUrl: process.env.API_BASE_URL ?? "https://dummyjson.com",
};
