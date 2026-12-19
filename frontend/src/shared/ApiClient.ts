const TOKEN_STORAGE_KEY = "ndertoks_token";
const USER_STORAGE_KEY = "ndertoks_user";

export type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

export class ApiError extends Error {
  public constructor(
    public readonly status: number,
    message: string,
    public readonly responseBody?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class ApiClient {
  public constructor(private readonly baseUrl = "/api") {}

  public get<TResponse>(path: string, options: Omit<ApiRequestOptions, "body" | "method"> = {}): Promise<TResponse> {
    return this.request<TResponse>(path, { ...options, method: "GET" });
  }

  public post<TResponse>(path: string, body?: unknown, options: Omit<ApiRequestOptions, "body" | "method"> = {}): Promise<TResponse> {
    return this.request<TResponse>(path, { ...options, method: "POST", body });
  }

  public put<TResponse>(path: string, body?: unknown, options: Omit<ApiRequestOptions, "body" | "method"> = {}): Promise<TResponse> {
    return this.request<TResponse>(path, { ...options, method: "PUT", body });
  }

  public patch<TResponse>(path: string, body?: unknown, options: Omit<ApiRequestOptions, "body" | "method"> = {}): Promise<TResponse> {
    return this.request<TResponse>(path, { ...options, method: "PATCH", body });
  }

  public delete<TResponse>(path: string, options: Omit<ApiRequestOptions, "body" | "method"> = {}): Promise<TResponse> {
    return this.request<TResponse>(path, { ...options, method: "DELETE" });
  }

  public async getBlob(path: string): Promise<Blob> {
    const headers = new Headers({ Accept: "application/octet-stream" });
    const token = typeof localStorage === "undefined" ? null : localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    const response = await fetch(this.buildUrl(path), { method: "GET", headers });
    if (!response.ok) {
      this.signOutIfUnauthorized(response.status, token);
      const body = await this.readResponseBody(response);
      throw new ApiError(response.status, this.getErrorMessage(body, response.statusText), body);
    }
    return response.blob();
  }

  public async request<TResponse>(path: string, options: ApiRequestOptions = {}): Promise<TResponse> {
    const { body, headers: requestHeaders, ...requestOptions } = options;
    const headers = new Headers(requestHeaders);
    headers.set("Accept", "application/json");

    const token = typeof localStorage === "undefined" ? null : localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    let requestBody: BodyInit | undefined;
    if (body !== undefined && body !== null) {
      if (typeof FormData !== "undefined" && body instanceof FormData) {
        requestBody = body;
      } else if (typeof body === "string" || body instanceof Blob || body instanceof URLSearchParams) {
        requestBody = body;
      } else {
        headers.set("Content-Type", "application/json");
        requestBody = JSON.stringify(body);
      }
    }

    const response = await fetch(this.buildUrl(path), {
      ...requestOptions,
      headers,
      body: requestBody,
    });

    if (response.status === 204) return undefined as TResponse;

    const responseBody = await this.readResponseBody(response);
    if (!response.ok) {
      this.signOutIfUnauthorized(response.status, token);
      throw new ApiError(response.status, this.getErrorMessage(responseBody, response.statusText), responseBody);
    }

    return responseBody as TResponse;
  }

  /** An expired or invalid token is removed, and the user is sent back to the login page. */
  private signOutIfUnauthorized(status: number, token: string | null): void {
    if (status !== 401 || !token) return;
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    window.location.assign("/login");
  }

  private buildUrl(path: string): string {
    const normalizedBaseUrl = this.baseUrl.replace(/\/$/, "");
    const normalizedPath = path.replace(/^\/+/, "");
    return `${normalizedBaseUrl}/${normalizedPath}`;
  }

  private async readResponseBody(response: Response): Promise<unknown> {
    const responseText = await response.text();
    if (!responseText) return undefined;

    try {
      return JSON.parse(responseText) as unknown;
    } catch {
      return responseText;
    }
  }

  private getErrorMessage(responseBody: unknown, fallback: string): string {
    if (typeof responseBody === "object" && responseBody !== null && "message" in responseBody) {
      const message = responseBody.message;
      if (typeof message === "string" && message.trim()) return message;
    }
    if (typeof responseBody === "string" && responseBody.trim()) return responseBody;
    return fallback || "The API request failed.";
  }
}

export const apiClient = new ApiClient();
