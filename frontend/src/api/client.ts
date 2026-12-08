import type {
  AdvisorApprovalPayload,
  ApprovalStatus,
  ConfirmLookupRequest,
  ParsePreviewResponse,
  QueueItem,
  RepairOrder,
  SorActionType,
} from "../types/keybay";

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = (await response.json()) as { detail?: string };
      if (data?.detail) {
        message = data.detail;
      }
    } catch {
      // Ignore JSON parse failure on non-JSON error responses.
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function fetchRepairOrders(): Promise<RepairOrder[]> {
  return requestJson<RepairOrder[]>("/api/ros");
}

export function fetchSorQueue(): Promise<QueueItem[]> {
  return requestJson<QueueItem[]>("/api/sor/queue");
}

export function parseMpiPreview(
  roId: number,
  rawNote: string,
): Promise<ParsePreviewResponse> {
  return requestJson<ParsePreviewResponse>("/api/mpi/parse-preview", {
    method: "POST",
    body: JSON.stringify({ ro_id: roId, raw_note: rawNote }),
  });
}

export function confirmMpiLookup(
  payload: ConfirmLookupRequest,
): Promise<QueueItem> {
  return requestJson<QueueItem>("/api/mpi/confirm-lookup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdvisorApproval(
  roId: number,
  sorId: string | null,
  approvalStatus: ApprovalStatus,
  preferredSku?: string | null,
): Promise<AdvisorApprovalPayload> {
  return requestJson<AdvisorApprovalPayload>("/api/advisor/approval", {
    method: "POST",
    body: JSON.stringify({
      ro_id: roId,
      sor_id: sorId,
      approval_status: approvalStatus,
      preferred_sku: preferredSku ?? null,
    }),
  });
}

export function executeSorAction(
  sorId: string,
  action: SorActionType,
  storeId?: number | null,
  substituteSku?: string | null,
): Promise<QueueItem> {
  return requestJson<QueueItem>("/api/sor/action", {
    method: "POST",
    body: JSON.stringify({
      sor_id: sorId,
      action,
      store_id: storeId ?? null,
      substitute_sku: substituteSku ?? null,
    }),
  });
}
