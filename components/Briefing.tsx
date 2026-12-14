import { ShieldAlert, Sunrise } from "lucide-react";
import { ago } from "@/lib/format";
import { Card, Skeleton } from "./ui";
import type { Analysis } from "@/types/trading";

export function Briefing({ a }: { a?: Analysis }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Card title="Daily briefing" right={<span className="flex items-center gap-1 text-xs text-mut"><Sunrise size={14} />{a && `${ago(a.asOf)} ago`}</span>}>
        {a ? <p className="leading-relaxed">{a.briefing}</p> : <Skeleton rows={3} />}
      </Card>
      <Card title="Contrarian risk warning" right={<ShieldAlert size={14} className="text-warn" />} className="border-warn/30">
        {a ? <p className="leading-relaxed">{a.contrarian}</p> : <Skeleton rows={3} />}
      </Card>
    </div>
  );
}
