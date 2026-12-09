// The API runs inside this Next.js app (src/app/api), so requests are same-origin.
const API_BASE_URL = "/api";

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

type ApiIssue = {
  path: string;
  message: string;
};

type ApiErrorResponse = {
  message: string;
  issues?: ApiIssue[];
};

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(status: number, message: string, issues?: ApiIssue[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = Object.fromEntries(
      (issues ?? []).map((issue) => [issue.path, issue.message])
    );
  }
}

async function readError(response: Response): Promise<ApiError> {
  const fallbackMessage = "Something went wrong.";
  let payload: ApiErrorResponse | null = null;

  try {
    payload = (await response.json()) as ApiErrorResponse;
  } catch {
    payload = null;
  }

  return new ApiError(
    response.status,
    payload?.message ?? fallbackMessage,
    payload?.issues
  );
}

// The NextAuth session cookie authenticates each request; there is no token
// to attach and nothing to refresh here.
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, headers, ...rest } = options;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw await readError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
