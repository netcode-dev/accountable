import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Dashboard } from "../../api/types";
import { money, monthLabel, shortMoney } from "../../lib/format";

const axis = { fontFamily: "var(--font-mono)", fontSize: 11, fill: "var(--color-slate)" };
const tooltip = {
  background: "var(--color-panel)",
  border: "1px solid var(--color-tooltip-edge)",
};

export function RevenueChart({ months }: { months: Dashboard["months"] }) {
  return (
    <ResponsiveContainer width="100%" height={224}>
      <LineChart data={months} margin={{ top: 8, right: 17, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--color-grid)" />
        <XAxis
          dataKey="month"
          tickFormatter={monthLabel}
          tick={axis}
          axisLine={false}
          tickLine={false}
          interval={0}
        />
        <YAxis
          tickFormatter={shortMoney}
          tick={axis}
          axisLine={false}
          tickLine={false}
          width={44}
        />
        <Tooltip
          contentStyle={tooltip}
          formatter={(value) => [money(Number(value)), "Revenue won"]}
          labelFormatter={(m) => monthLabel(String(m))}
        />
        <Line
          dataKey="revenue_cents"
          stroke="var(--color-cerulean)"
          strokeWidth={3}
          dot={{ r: 3.5, fill: "var(--color-cerulean)", strokeWidth: 0 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DealsChart({ months }: { months: Dashboard["months"] }) {
  return (
    <ResponsiveContainer width="100%" height={224}>
      <BarChart
        data={months}
        barCategoryGap="18%"
        margin={{ top: 20, right: 6, left: 5, bottom: 0 }}
      >
        <XAxis
          dataKey="month"
          tickFormatter={monthLabel}
          tick={axis}
          axisLine={false}
          tickLine={false}
          interval={0}
        />
        <Tooltip
          cursor={{ fill: "var(--color-menu-hover)" }}
          contentStyle={tooltip}
          formatter={(value) => [String(value), "Deals won"]}
          labelFormatter={(m) => monthLabel(String(m))}
        />
        <Bar dataKey="deals" fill="var(--color-sea)" radius={[5, 5, 0, 0]}>
          <LabelList dataKey="deals" position="top" style={{ ...axis, fill: "var(--color-ink)" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
