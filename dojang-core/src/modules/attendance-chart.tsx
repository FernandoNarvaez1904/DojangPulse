import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Item, rpc } from "../client/client";
import { full } from "../lib/format";
type Props = { rows: Item<typeof rpc.reports.attendance>[] };
export default function AttendanceChart({ rows }: Props) {
  const data = rows.map((r) => ({ ...r, student: full(r) }));
  return (
    <div style={{ height: Math.max(210, rows.length * 46 + 80) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          barSize={16}
          margin={{ left: 4, right: 12 }}
        >
          <CartesianGrid
            strokeDasharray="3 4"
            horizontal={false}
            stroke="var(--border)"
          />
          <XAxis type="number" allowDecimals={false} fontSize={12} />
          <YAxis
            dataKey="student"
            type="category"
            width={100}
            fontSize={12}
            interval={0}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid var(--border)",
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar
            stackId="total"
            name="Presentes"
            dataKey="present"
            fill="var(--chart-1)"
            isAnimationActive={false}
          />
          <Bar
            stackId="total"
            name="Tardes"
            dataKey="late"
            fill="#ad6c0a"
            isAnimationActive={false}
          />
          <Bar
            stackId="total"
            name="Ausentes"
            dataKey="absent"
            fill="var(--chart-2)"
            isAnimationActive={false}
          />
          <Bar
            stackId="total"
            name="Justificadas"
            dataKey="excused"
            fill="var(--chart-3)"
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
