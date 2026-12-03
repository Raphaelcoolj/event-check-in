"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const PALETTE = ["#12533F", "#3F8F6E", "#8FC7AD", "#D7A94A", "#C0564B", "#7C7A72", "#B9CFE0"];

type Point = { date: string; count: number };

function formatDay(value: string) {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function TrendChart({
  data,
  label = "Count",
}: {
  data: Point[];
  label?: string;
}) {
  if (data.length === 0) {
    return <ChartEmpty />;
  }
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#12533F" stopOpacity={0.24} />
              <stop offset="100%" stopColor="#12533F" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E9E5DC" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDay}
            tick={{ fontSize: 11, fill: "#6F6A60" }}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#6F6A60" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            labelFormatter={(value) => formatDay(String(value))}
            formatter={(value) => [value, label]}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #E7E3DA",
              fontSize: 12,
              boxShadow: "0 12px 32px -12px rgba(16,24,40,0.18)",
            }}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#12533F"
            strokeWidth={2}
            fill="url(#trendFill)"
            activeDot={{ r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistributionChart({
  data,
  nameKey,
  valueKey = "count",
}: {
  data: Record<string, string | number>[];
  nameKey: string;
  valueKey?: string;
}) {
  if (data.length === 0) return <ChartEmpty />;
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey={valueKey}
            nameKey={nameKey}
            innerRadius={54}
            outerRadius={84}
            paddingAngle={2}
            strokeWidth={0}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={PALETTE[index % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #E7E3DA",
              fontSize: 12,
            }}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 12, color: "#4E4A42" }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarsChart({
  data,
  nameKey,
  valueKey = "count",
}: {
  data: Record<string, string | number>[];
  nameKey: string;
  valueKey?: string;
}) {
  if (data.length === 0) return <ChartEmpty />;
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E9E5DC" vertical={false} />
          <XAxis
            dataKey={nameKey}
            tick={{ fontSize: 11, fill: "#6F6A60" }}
            axisLine={false}
            tickLine={false}
            interval={0}
            angle={data.length > 5 ? -20 : 0}
            textAnchor={data.length > 5 ? "end" : "middle"}
            height={data.length > 5 ? 52 : 30}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#6F6A60" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #E7E3DA",
              fontSize: 12,
            }}
          />
          <Bar dataKey={valueKey} fill="#12533F" radius={[6, 6, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ChartEmpty() {
  return (
    <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
      Data will appear here as guests respond.
    </div>
  );
}
