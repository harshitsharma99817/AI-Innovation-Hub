import { AlertCircle, CheckCircle2, Circle, MinusCircle } from "lucide-react";
import type { TopicStatus } from "../types";

interface StatusLabelProps {
  status: TopicStatus;
}

const STATUS_STYLES: Record<TopicStatus, { colorClass: string; Icon: typeof Circle }> = {
  "Not started": { colorClass: "text-[#524F49]", Icon: Circle },
  Weak: { colorClass: "text-[#B91C1C]", Icon: AlertCircle },
  Okay: { colorClass: "text-[#B45309]", Icon: MinusCircle },
  Strong: { colorClass: "text-[#15803D]", Icon: CheckCircle2 },
};

export function StatusLabel({ status }: StatusLabelProps) {
  const { colorClass, Icon } = STATUS_STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap ${colorClass}`}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
