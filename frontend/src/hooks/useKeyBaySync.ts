import { useCallback, useEffect, useRef, useState } from "react";
import { fetchRepairOrders, fetchSorQueue } from "../api/client";
import type {
  AdvisorApprovalPayload,
  QueueItem,
  RepairOrder,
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
  const [wsConnected, setWsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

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
  }, [role]);

  return {
    ros,
    queue,
    wsConnected,
    loading,
    syncError,
    refreshAll,
  };
}
