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

const axis = { fontFamily: "var(--font-mono)", fontSize: 11, fill: "#4b6a76" };

export function RevenueChart({ months }: { months: Dashboard["months"] }) {
  return (
    <ResponsiveContainer width="100%" height={224}>
      <LineChart data={months} margin={{ top: 8, right: 17, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#e3eaec" />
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
          formatter={(value) => [money(Number(value)), "Revenue won"]}
          labelFormatter={(m) => monthLabel(String(m))}
        />
        <Line
          dataKey="revenue_cents"
          stroke="#118ab2"
          strokeWidth={3}
          dot={{ r: 3.5, fill: "#118ab2", strokeWidth: 0 }}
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
          cursor={{ fill: "#f0f4f5" }}
          formatter={(value) => [String(value), "Deals won"]}
          labelFormatter={(m) => monthLabel(String(m))}
        />
        <Bar dataKey="deals" fill="#06d6a0" radius={[5, 5, 0, 0]}>
          <LabelList dataKey="deals" position="top" style={{ ...axis, fill: "#073b4c" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
