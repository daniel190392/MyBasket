# api-client

HTTP client for the MyBasket backend. Plain TypeScript over `fetch` (no axios), shared by every feature so none of them builds requests, attaches the token or parses errors on its own.

## What it does

- Sends the **access token** (not the ID token) as `Authorization: Bearer`.
- Serializes the body as JSON and parses the JSON answer; `204` resolves `undefined`.
- Turns every failure into an `ApiError` with a stable `code`: `unauthorized`, `not-found` (404), `conflict` (409), `validation` (400), `network`, `server` (5xx) or `unknown`. The UI maps the code to a message; `detail` holds the backend text for logs only.
- Gives up on a request that gets no answer: **15 s for a read** (`GET`) and **25 s for a write**, because the API Gateway cuts a request at 29 s and a write may still be saving when a shorter limit would stop waiting. The request is aborted and fails as `network`: for the user a timeout is the same as no connection. The limits are configurable (`timeouts: { readMs, writeMs }`); the timer covers the wait for the response, not the reading of its body.
- Reads both backend error shapes: `{ "error": "..." }` and API Gateway's `{ "message": "..." }`.

## What it does not know

It does not depend on `auth-flow`. The host injects a `getAccessToken` function, so the dependency is wired in one place:

```ts
const apiClient = createApiClient({
  baseUrl: apiBaseUrl,
  getAccessToken: () => authService.getAccessToken(),
  // Optional: timeouts: { readMs: 15_000, writeMs: 25_000 } are the defaults.
});

const products = await apiClient.request<Product[]>('/products');
await apiClient.request('/products', {
  method: 'POST',
  body: { name: 'Milk' },
});
```

When `getAccessToken` resolves `null` there is no session: the request is not sent and fails as `unauthorized`.

A `POST` that times out may have been saved anyway (the server can finish after the client gives up) and `POST /products` is not idempotent: whoever retries an add must warn the user it may be duplicated.

## Not built yet

- Retry once after a 401 (renew the token and repeat). The place for it is `send` in `createApiClient.ts`. Concurrent 401s must share a single renewal.
- Retry with backoff on `server` errors (the backend can answer 500 under DynamoDB throttling).

## Testing

`npm test` runs the Jest suite with an injected `fetch`. Build: `npm run build`.
