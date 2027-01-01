import { useState } from "react";
import { Bug, OctagonAlert, Clock3, CheckCheck } from "lucide-react";
import { levels, type Bug as Ticket } from "./model";
import { select, dot, colors } from "./controls";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
export default function Dashboard({
  bugs,
  open,
  critical,
  passed,
  total,
}: {
  bugs: Ticket[];
  open: Ticket[];
  critical: Ticket[];
  passed: number;
  total: number;
}) {
  const [days, setDays] = useState("14 days");
  const closed = bugs.filter((b) => b.closed);
  const trend = Array.from({ length: parseInt(days) }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + 1 - parseInt(days) + i);
    const count = (key: "created" | "closed") =>
      bugs.filter((b) => new Date(b[key]).toDateString() === d.toDateString())
        .length;
    return {
      day: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      Created: count("created"),
      Resolved: count("closed"),
    };
  });
  const dist = levels.map((name) => ({
    name,
    value: open.filter((b) => b.severity === name).length,
  }));
  return (
    <>
      <div className="stats">
        {[Bug, OctagonAlert, Clock3, CheckCheck].map((Icon, i) => (
          <section key={i}>
            <span>
              <Icon />
            </span>
            {
              [
                "Open defects",
                "Critical defects",
                "Avg. resolution",
                "Tests passed",
              ][i]
            }
            <h2>
              {
                [
                  open.length,
                  critical.length,
                  closed.length
                    ? (
                        closed.reduce((n, b) => n + b.closed - b.created, 0) /
                        3600000 /
                        closed.length
                      ).toFixed(1) + "h"
                    : "—",
                  total ? Math.round((100 * passed) / total) + "%" : "—",
                ][i]
              }
            </h2>
          </section>
        ))}
      </div>
      <div className="charts">
        <section>
          <header>
            <h2>Defect trends</h2>
            {select(days, ["7 days", "14 days", "30 days"], setDays, "Period")}
          </header>
          <p>
            {dot(2)}Created　{dot(3)}Resolved
          </p>
          <ResponsiveContainer width="100%" height={215}>
            <AreaChart data={trend} margin={{ top: 18, right: 20, left: -28 }}>
              <CartesianGrid vertical={false} strokeDasharray="4 4" />
              <XAxis
                dataKey="day"
                minTickGap={24}
                axisLine={false}
                tickLine={false}
              />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
              <Tooltip />
              {["Created", "Resolved"].map((k, i) => (
                <Area
                  key={k}
                  type="monotone"
                  dataKey={k}
                  stroke={colors[i + 2]}
                  strokeWidth={2.5}
                  fill={colors[i + 2]}
                  fillOpacity={0.08}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </section>
        <section>
          <h2>Open by severity</h2>
          <div className="donut">
            <PieChart width={174} height={190}>
              <Pie
                data={dist}
                dataKey="value"
                innerRadius={58}
                outerRadius={79}
                paddingAngle={2}
                startAngle={90}
                endAngle={-270}
              >
                {colors.map((c) => (
                  <Cell key={c} fill={c} />
                ))}
              </Pie>
            </PieChart>
            <strong>
              {open.length}
              <p>Open</p>
            </strong>
            <div>
              {dist.map((d, i) => (
                <header key={i}>
                  <div>
                    {dot(i)}
                    {d.name}
                  </div>
                  <b>{d.value}</b>
                </header>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
