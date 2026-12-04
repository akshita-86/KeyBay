import type { QueueItem, RepairOrder } from "../types/keybay";
import { AdvisorView } from "./AdvisorView";
import { MechanicView } from "./MechanicView";
import { PartsManagerView } from "./PartsManagerView";

interface SplitScreenDemoViewProps {
  ros: RepairOrder[];
  queue: QueueItem[];
}

export function SplitScreenDemoView({ ros, queue }: SplitScreenDemoViewProps) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
      <MechanicView ros={ros} queue={queue} />
      <AdvisorView queue={queue} />
      <PartsManagerView queue={queue} />
    </div>
  );
}
