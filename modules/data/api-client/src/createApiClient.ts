import { ApiError } from './ApiError';
import { toApiError } from './errorMapping';
import { fetchWithTimeout } from './fetchWithTimeout';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type RequestOptions = {
  method?: HttpMethod;
  /** Serialized as JSON. */
  body?: unknown;
};

export type ApiClient = {
  request<T>(path: string, options?: RequestOptions): Promise<T>;
};

export type RequestTimeouts = {
  /** How long a `GET` may wait for the response. */
  readMs?: number;
  /** How long a `POST`, `PUT`, `PATCH` or `DELETE` may wait for the response. */
  writeMs?: number;
};

export type ApiClientConfig = {
  baseUrl: string;
  /** `null` means there is no session; the call is not made. */
  getAccessToken: () => Promise<string | null>;
  fetchImpl?: typeof fetch;
  timeouts?: RequestTimeouts;
};

const HTTP_NO_CONTENT = 204;

// The API Gateway in front of the backend cuts a request at 29 s, so waiting
// longer than that never helps. A write waits more than a read because the
// server may still be saving when a shorter limit would give up.
export const DEFAULT_READ_TIMEOUT_MS = 15_000;
export const DEFAULT_WRITE_TIMEOUT_MS = 25_000;

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    // An error response may carry no JSON body; the status says enough.
    return undefined;
  }
};

export const createApiClient = ({
  baseUrl,
  getAccessToken,
  fetchImpl = fetch,
  timeouts = {},
}: ApiClientConfig): ApiClient => {
  const {
    readMs = DEFAULT_READ_TIMEOUT_MS,
    writeMs = DEFAULT_WRITE_TIMEOUT_MS,
  } = timeouts;

  const send = async (
    path: string,
    { method = 'GET', body }: RequestOptions
  ): Promise<Response> => {
    const accessToken = await getAccessToken();
    if (!accessToken) {
      throw new ApiError('unauthorized');
    }
    try {
      return await fetchWithTimeout(
        fetchImpl,
        `${baseUrl}${path}`,
        {
          method,
          headers: {
            Authorization: `Bearer ${accessToken}`,
            ...(body !== undefined && { 'Content-Type': 'application/json' }),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        },
        method === 'GET' ? readMs : writeMs
      );
    } catch {
      // A timeout counts as no connection: the user cannot tell them apart.
      throw new ApiError('network');
    }
  };

  const request = async <T>(
    path: string,
    options: RequestOptions = {}
  ): Promise<T> => {
    const response = await send(path, options);
    if (!response.ok) {
      throw toApiError(response.status, await readJson(response));
    }
    if (response.status === HTTP_NO_CONTENT) {
      return undefined as T;
    }
    return (await response.json()) as T;
  };

  return { request };
};
