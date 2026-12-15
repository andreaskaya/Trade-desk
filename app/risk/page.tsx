import { RiskCalculator } from "@/components/RiskCalculator";
import { ASSET_IDS } from "@/types/trading";

export default async function RiskPage({ searchParams }: { searchParams: Promise<{ asset?: string; entry?: string; stop?: string }> }) {
  const q = await searchParams;
  const asset = ASSET_IDS.find((a) => a === q.asset) ?? "XAUUSD";
  return <RiskCalculator key={`${asset}:${q.entry}:${q.stop}`} init={{ asset, entry: q.entry ?? "", stop: q.stop ?? "" }} />;
}
