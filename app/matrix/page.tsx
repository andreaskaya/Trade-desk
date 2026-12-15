import { Heatmap } from "@/components/Heatmap";
import { Sessions } from "@/components/Sessions";

export default function MatrixPage() {
  return (
    <main className="mx-auto grid max-w-[1400px] items-start gap-3 p-3 lg:grid-cols-2">
      <Sessions />
      <Heatmap />
    </main>
  );
}
