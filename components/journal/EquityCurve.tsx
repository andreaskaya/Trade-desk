"use client";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function EquityCurve({ balance, points }: { balance: number; points: number[] }) {
  const data = [balance, ...points].map((equity, n) => ({ n, equity: Math.round(equity * 100) / 100 }));
  return (
    <div className="h-56 w-full" role="img" aria-label={`Equity curve from ${balance} to ${data[data.length - 1].equity} USD`}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#232b39" vertical={false} />
          <XAxis dataKey="n" stroke="#8b95a7" fontSize={11} />
          <YAxis stroke="#8b95a7" fontSize={11} width={56} domain={["auto", "auto"]} />
          <Tooltip contentStyle={{ background: "#151a23", border: "1px solid #232b39", fontSize: 12 }} labelFormatter={(n) => `After trade ${n}`} />
          <ReferenceLine y={balance} stroke="#8b95a7" strokeDasharray="4 4" />
          <Area type="linear" dataKey="equity" stroke="#60a5fa" strokeWidth={2} fill="#60a5fa" fillOpacity={0.12} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
