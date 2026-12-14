export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

interface Credentials {
  token: () => Promise<string | null>;
  // Called when the API refuses the token
  rejected: () => void;
}

let credentials: Credentials = { token: async () => null, rejected: () => {} };

export function configureApi(next: Credentials) {
  credentials = next;
}

async function headers(hasBody: boolean) {
  const token = await credentials.token();
  return {
    ...(hasBody && { "Content-Type": "application/json" }),
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: await headers(body !== undefined),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Accountable is not responding. Check that it is still running.", 0);
  }
  if (response.status === 401) credentials.rejected();
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (response.ok) return data as T;

  // Validation errors arrive as a list, one for each field
  const detail = data?.detail;
  if (Array.isArray(detail)) {
    const fields = Object.fromEntries(detail.map((e) => [String(e.loc.at(-1)), e.msg as string]));
    throw new ApiError(detail[0].msg, response.status, fields);
  }
  throw new ApiError(
    typeof detail === "string" ? detail : "Something went wrong. Try again.",
    response.status,
  );
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: (path: string) => request<void>("DELETE", path),
};
