import type {
  FormatCode,
  FormatDetail,
  FormatStats,
  FormatSummary,
  PredictionListResponse,
  PredictionRequest,
  PredictionResponse,
  Projection,
} from "./types";

const API_BASE = "/api/v1";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    let message = "The server could not be reached. Check that it is running, then try again.";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { detail?: string | { msg: string }[] };
      if (Array.isArray(payload.detail)) {
        message = payload.detail.map((issue) => issue.msg).join(" ");
      } else {
        message = payload.detail ?? message;
      }
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function getFormats() {
  return request<FormatSummary[]>("/formats");
}

export function getFormatDetail(format: FormatCode) {
  return request<FormatDetail>(`/formats/${format}`);
}

export function getFormatStats(format: FormatCode) {
  return request<FormatStats>(`/formats/${format}/stats`);
}

export function getProjection(payload: PredictionRequest, signal?: AbortSignal) {
  return request<Projection>("/projections", {
    method: "POST",
    body: JSON.stringify(payload),
    signal,
  });
}

export function setActualTotal(predictionId: number, actualTotal: number | null) {
  return request<void>(`/predictions/${predictionId}`, {
    method: "PATCH",
    body: JSON.stringify({ actual_total: actualTotal }),
  });
}

export function deletePrediction(predictionId: number) {
  return request<void>(`/predictions/${predictionId}`, { method: "DELETE" });
}

export function createPrediction(payload: PredictionRequest) {
  return request<PredictionResponse>("/predictions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getPredictionHistory(format?: FormatCode, limit = 100) {
  const search = new URLSearchParams();
  if (format) {
    search.set("format", format);
  }
  search.set("limit", String(limit));
  return request<PredictionListResponse>(`/predictions?${search.toString()}`);
}

export function clearPredictionHistory() {
  return request<{ deleted: number }>("/predictions", {
    method: "DELETE",
  });
}
