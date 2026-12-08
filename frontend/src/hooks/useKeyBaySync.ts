import { useCallback, useEffect, useRef, useState } from "react";
import { fetchRepairOrders, fetchSorQueue } from "../api/client";
import type {
  AdvisorApprovalPayload,
  QueueItem,
  RepairOrder,
  SystemTraceEvent,
  WsEventEnvelope,
} from "../types/keybay";

function upsertQueueItem(items: QueueItem[], incoming: QueueItem): QueueItem[] {
  const index = items.findIndex((item) => item.id === incoming.id);
  if (index === -1) {
    return [incoming, ...items];
  }
  const next = [...items];
  next[index] = incoming;
  return next;
}

export function useKeyBaySync(role: string = "split") {
  const [ros, setRos] = useState<RepairOrder[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [traceEvents, setTraceEvents] = useState<SystemTraceEvent[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  const pushTraceEvent = useCallback(
    (stage: SystemTraceEvent["stage"], title: string, detail: string) => {
      const time = new Date().toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      const entry: SystemTraceEvent = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        time,
        stage,
        title,
        detail,
      };
      setTraceEvents((prev) => [entry, ...prev].slice(0, 8));
    },
    [],
  );

  const refreshAll = useCallback(async () => {
    try {
      setLoading(true);
      const [roList, queueList] = await Promise.all([
        fetchRepairOrders(),
        fetchSorQueue(),
      ]);
      setRos(roList);
      setQueue(queueList);
      setSyncError(null);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Failed to load KeyBay data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    let active = true;
    let socket: WebSocket | null = null;

    const connect = () => {
      if (!active) return;
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/ws/sync?role=${encodeURIComponent(role)}`;
      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        if (active) setWsConnected(true);
      };

      socket.onclose = () => {
        if (!active) return;
        setWsConnected(false);
        reconnectTimerRef.current = window.setTimeout(connect, 2000);
      };

      socket.onerror = () => {
        socket?.close();
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as WsEventEnvelope;

          if (
            message.event === "sor.synced" ||
            message.event === "sor.action_completed"
          ) {
            const updatedItem = message.payload as QueueItem;
            setQueue((prev) => upsertQueueItem(prev, updatedItem));
            pushTraceEvent(
              "WS",
              `WS ${message.event}`,
              `${updatedItem.ro_number} (${updatedItem.matched_sku}) → ${updatedItem.status}`,
            );
          } else if (message.event === "advisor.approval_updated") {
            const payload = message.payload as AdvisorApprovalPayload;
            setRos((prev) =>
              prev.map((ro) =>
                ro.id === payload.ro_id
                  ? { ...ro, customer_approval_status: payload.approval_status }
                  : ro,
              ),
            );
            setQueue((prev) => {
              let next = prev;
              for (const item of payload.updated_sors) {
                next = upsertQueueItem(next, item);
              }
              return next;
            });
            pushTraceEvent(
              "WS",
              "WS advisor.approval_updated",
              `${payload.ro_number} → Customer ${payload.approval_status}`,
            );
          }
        } catch {
          // Ignore malformed frames.
        }
      };
    };

    connect();

    return () => {
      active = false;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      socket?.close();
    };
  }, [role, pushTraceEvent]);

  return {
    ros,
    queue,
    traceEvents,
    pushTraceEvent,
    wsConnected,
    loading,
    syncError,
    refreshAll,
  };
}
