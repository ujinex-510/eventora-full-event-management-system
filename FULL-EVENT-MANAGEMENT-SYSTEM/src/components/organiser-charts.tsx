"use client";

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

export interface EventChartPoint {
  name: string;
  confirmed: number;
  waitlisted: number;
  attended: number;
  capacity: number;
}

export interface DailyTrendPoint {
  date: string;
  registrations: number;
}

export function OrganiserCapacityChart({ data }: { data: EventChartPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-[#585C75]">
        No event registration records yet.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(82,54,111,0.12)" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#585C75" }} />
          <YAxis tick={{ fontSize: 11, fill: "#585C75" }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid rgba(82,54,111,0.2)",
              fontSize: 12,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="confirmed" name="Confirmed/Attended" fill="#1D356D" radius={[6, 6, 0, 0]} />
          <Bar dataKey="waitlisted" name="Waitlisted" fill="#86396E" radius={[6, 6, 0, 0]} />
          <Bar dataKey="attended" name="Checked In" fill="#C23E73" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RegistrationTrendChart({ data }: { data: DailyTrendPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-[#585C75]">
        No registration timeline data recorded yet.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(82,54,111,0.12)" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#585C75" }} />
          <YAxis tick={{ fontSize: 11, fill: "#585C75" }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid rgba(82,54,111,0.2)",
              fontSize: 12,
            }}
          />
          <Bar dataKey="registrations" name="Registrations" fill="#52366F" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
