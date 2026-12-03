# sdet-vitest-api

API regression suite for the [DummyJSON Products API](https://dummyjson.com/docs/products)
(Ticket **SDET-INT-005**), built with **TypeScript**, **Vitest** and the native **fetch** API.

## Prerequisites
- Node.js 18+ (native `fetch` is built in)
- Git

## Setup
```bash
npm install
```

## Running the tests
| Command | What it runs |
|---|---|
| `npm test` | All tests |
| `npm run test:api` | Real API tests (`API-001` to `API-008`), real HTTP requests |
| `npm run test:unit` | Mocked unit tests (HTTP 500 and network failure), no internet needed |
| `npm run test:async` | Sequential vs `Promise.all` tests, real HTTP requests |
| `npm run test:watch` | Re-runs tests when files change |
| `npm run typecheck` | TypeScript type check only |

## Configuration
The API base URL lives in `src/config.ts` (default `https://dummyjson.com`).
Override it without editing code:
```bash
API_BASE_URL=https://example.com npm test
```

## Project structure
```
src/
  config.ts                 Base URL configuration
  api/productClient.ts      Reusable API client (all HTTP logic)
  api/asyncOperations.ts    Sequential vs Promise.all functions
  models/product.ts         TypeScript interfaces
  utils/apiErrors.ts        ApiError and NetworkError
tests/
  product.api.test.ts       Real API tests
  productClient.unit.test.ts  Mocked failure tests
  asyncOperations.test.ts   Sequential vs Promise.all (real API)
  helpers/testData.ts       Looks up real IDs/keywords so tests never hardcode data
```

## Sequential vs `Promise.all` (Part D)
Both functions live in `src/api/asyncOperations.ts` and fetch three products.

| | Sequential (`await` in a loop) | Parallel (`Promise.all`) |
|---|---|---|
| How it works | Waits for each request to finish before sending the next | Sends all three requests at the same moment |
| Total time | Sum of the three requests | About the slowest single request |
| Result order | Input order | Input order (guaranteed, even if requests finish out of order) |
| When one request fails | Stops immediately; later requests are never sent | Rejects immediately with the **first** error |

**What `Promise.all` does when one promise rejects:** it rejects right away with that
error and ignores the other results. The other requests are **not cancelled**: they were
already sent and keep running in the background. If you need every outcome (successes and
failures), `Promise.allSettled` is the tool for that.

`tests/asyncOperations.test.ts` proves this with a real API and a spy that only counts
`fetch` calls: with one missing product in the middle, the sequential version makes
**2** requests and `Promise.all` makes **3**.

## No hardcoded data
The tests never copy the product catalog. Where a test needs an existing product ID, a
missing ID or a search keyword, `tests/helpers/testData.ts` asks the API for real data first.
Assertions check properties (price above 0, no duplicate IDs, count equals limit) instead of
stored values, so they survive changes to the public practice data.

## Real vs mocked tests
- `product.api.test.ts` and `asyncOperations.test.ts` send **real HTTP requests**. They need internet access, and can fail if the public service is down.
- `productClient.unit.test.ts` **mocks `fetch`** to force failures on demand. It never touches the network.

## Git
Work is done on branch `feature/SDET-INT-005-product-api-automation`.
