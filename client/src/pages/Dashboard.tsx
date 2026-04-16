import { useState, useRef, useCallback } from "react";
import {
  PLATFORM_COLORS,
  PLATFORM_DESCRIPTIONS,
  WEB_SERVICE_TIERS,
  DATABASE_TIERS,
  CACHE_TIERS,
  STACK_PRESETS,
  PRICE_CHANGES,
  POSITION_SUMMARY,
  HEROKU_MIGRATION,
  HEROKU_MIGRATION_EVENTS,
  computeKpis,
  computeHerokuOpportunity,
  DATA_LAST_UPDATED,
  DATA_SOURCES,
  type Platform,
} from "@/lib/pricingData";
import {
  Bar,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LineChart,
  Line,
  Legend,
  Area,
  AreaChart,
} from "recharts";

// ---- Types ----
type Tab = "overview" | "services" | "calculator" | "migration" | "history";
type Theme = "dark" | "light";
type BillingPeriod = "monthly" | "annual";

// ---- Helpers ----
function fmt(n: number | null | undefined): string {
  if (n == null) return "—";
  return `$${n.toLocaleString()}`;
}

function fmtShort(n: number | null | undefined): string {
  if (n == null) return "—";
  return `$${n}`;
}

function fmtM(n: number): string {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return `${n}`;
}

const PLATFORMS: Platform[] = ["Render", "Railway", "Fly.io", "Heroku", "Vercel"];

// ---- Platform Badge ----
function PlatformBadge({ platform }: { platform: Platform }) {
  const isRender = platform === "Render";
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium`}
      style={{
        background: isRender
          ? `${PLATFORM_COLORS[platform]}22`
          : "var(--color-surface-3)",
        color: isRender ? PLATFORM_COLORS[platform] : "var(--color-text-muted)",
        border: isRender
          ? `1px solid ${PLATFORM_COLORS[platform]}44`
          : "1px solid var(--color-border)",
        fontFamily: "var(--font-mono)",
      }}
    >
      {isRender && (
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{ background: PLATFORM_COLORS[platform] }}
        />
      )}
      {platform}
    </span>
  );
}

// ---- Price Cell ----
function PriceCell({
  price,
  platform,
  highlight,
  isCheapest,
  isMostExpensive,
  note,
}: {
  price: number | null;
  platform: Platform;
  highlight: boolean;
  isCheapest: boolean;
  isMostExpensive: boolean;
  note?: string;
}) {
  const isRender = platform === "Render";
  return (
    <td
      className="px-4 py-3 text-right relative"
      style={{
        background: isRender ? `${PLATFORM_COLORS.Render}0d` : "transparent",
        borderLeft: isRender
          ? `2px solid ${PLATFORM_COLORS.Render}44`
          : "none",
      }}
      title={note}
    >
      <div className="flex items-center justify-end gap-1.5">
        {isCheapest && price != null && (
          <span
            className="text-xs px-1 py-0.5 rounded"
            style={{
              background: "var(--color-success-bg, rgba(52,211,153,0.12))",
              color: "var(--color-success)",
              fontSize: "10px",
            }}
          >
            ↓ low
          </span>
        )}
        {isMostExpensive && price != null && (
          <span
            className="text-xs px-1 py-0.5 rounded"
            style={{
              background: "var(--color-danger-bg, rgba(248,113,113,0.12))",
              color: "var(--color-danger)",
              fontSize: "10px",
            }}
          >
            ↑ high
          </span>
        )}
        <span
          className="price-value font-medium"
          style={{
            color:
              price == null
                ? "var(--color-text-faint)"
                : isRender
                ? PLATFORM_COLORS.Render
                : isCheapest
                ? "var(--color-success)"
                : isMostExpensive
                ? "var(--color-danger)"
                : "var(--color-text)",
            fontSize: "var(--text-sm)",
          }}
        >
          {price == null ? "N/A" : fmtShort(price)}
          {price != null && (
            <span style={{ color: "var(--color-text-faint)", fontSize: "10px" }}>
              /mo
            </span>
          )}
        </span>
      </div>
    </td>
  );
}

// ---- KPI Card ----
function KpiCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub: string;
  color?: string;
}) {
  const colorMap: Record<string, string> = {
    success: "var(--color-success)",
    warning: "var(--color-warning)",
    danger: "var(--color-danger)",
    primary: "var(--color-primary)",
    neutral: "var(--color-text-muted)",
  };
  const accentColor = colorMap[color || "neutral"];

  return (
    <div
      className="rounded-lg p-4 flex flex-col gap-2"
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
      }}
    >
      <p
        className="text-xs uppercase tracking-widest font-medium"
        style={{ color: "var(--color-text-faint)", letterSpacing: "0.08em" }}
      >
        {label}
      </p>
      <p
        className="font-display font-bold leading-none"
        style={{
          fontSize: "var(--text-lg)",
          color: accentColor,
          fontFamily: "var(--font-mono)",
        }}
      >
        {value}
      </p>
      <p style={{ color: "var(--color-text-muted)", fontSize: "var(--text-xs)" }}>
        {sub}
      </p>
    </div>
  );
}

// ---- Pricing Table ----
function PricingTable({
  tiers,
  title,
}: {
  tiers: typeof WEB_SERVICE_TIERS;
  title: string;
}) {
  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{
        border: "1px solid var(--color-border)",
        background: "var(--color-surface)",
      }}
    >
      <div
        className="px-4 py-3 flex items-center justify-between"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        <h3
          className="font-semibold"
          style={{ fontSize: "var(--text-sm)", color: "var(--color-text)" }}
        >
          {title}
        </h3>
        <span
          className="text-xs px-2 py-0.5 rounded"
          style={{
            background: "var(--color-surface-3)",
            color: "var(--color-text-muted)",
            fontFamily: "var(--font-mono)",
          }}
        >
          /mo
        </span>
      </div>
      <div className="overflow-x-auto">
        <table style={{ fontSize: "var(--text-xs)" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
              <th
                className="px-4 py-2 text-left font-medium"
                style={{ color: "var(--color-text-muted)", width: "200px" }}
              >
                Tier / Specs
              </th>
              {PLATFORMS.map((p) => (
                <th
                  key={p}
                  className="px-4 py-2 text-right font-medium"
                  style={{
                    color:
                      p === "Render"
                        ? PLATFORM_COLORS.Render
                        : "var(--color-text-muted)",
                    background:
                      p === "Render"
                        ? `${PLATFORM_COLORS.Render}0a`
                        : "transparent",
                    borderLeft:
                      p === "Render"
                        ? `2px solid ${PLATFORM_COLORS.Render}44`
                        : "none",
                    fontFamily: "var(--font-mono)",
                    minWidth: "100px",
                  }}
                >
                  {p === "Render" ? "★ Render" : p}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tiers.map((tier, i) => {
              const prices = PLATFORMS.map((p) => tier.price[p]).filter(
                (v): v is number => v != null
              );
              const minPrice = Math.min(...prices);
              const maxPrice = Math.max(...prices);

              return (
                <tr
                  key={tier.name}
                  style={{
                    borderBottom:
                      i < tiers.length - 1
                        ? "1px solid var(--color-divider)"
                        : "none",
                    background:
                      i % 2 === 1 ? "var(--color-surface-2)" : "transparent",
                  }}
                >
                  <td className="px-4 py-3">
                    <div
                      className="font-medium"
                      style={{ color: "var(--color-text)", fontSize: "var(--text-xs)" }}
                    >
                      {tier.name}
                    </div>
                    <div
                      style={{
                        color: "var(--color-text-faint)",
                        fontSize: "11px",
                        fontFamily: "var(--font-mono)",
                        marginTop: "2px",
                      }}
                    >
                      {tier.ram} · {tier.cpu}
                    </div>
                  </td>
                  {PLATFORMS.map((p) => (
                    <PriceCell
                      key={p}
                      price={tier.price[p]}
                      platform={p}
                      highlight={p === "Render"}
                      isCheapest={
                        tier.price[p] === minPrice && tier.price[p] != null
                      }
                      isMostExpensive={
                        tier.price[p] === maxPrice && tier.price[p] != null
                      }
                      note={tier.notes?.[p]}
                    />
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---- Stack Calculator ----
function StackCalculator() {
  const [selectedStack, setSelectedStack] = useState<string>("startup");
  const [billing, setBilling] = useState<BillingPeriod>("monthly");
  const [tcoYears, setTcoYears] = useState<number>(3);

  const stack = STACK_PRESETS.find((s) => s.id === selectedStack)!;

  const multiplier = billing === "annual" ? 12 : 1;

  const validTotals = PLATFORMS.filter(
    (p) => stack.totals[p] != null
  ).map((p) => ({ platform: p, total: stack.totals[p]! * multiplier }));

  const sorted = [...validTotals].sort((a, b) => a.total - b.total);
  const renderTotal = stack.totals["Render"]! * multiplier;
  const herokuTotal = (stack.totals["Heroku"] || 0) * multiplier;
  const savingVsHeroku = herokuTotal
    ? Math.round(((herokuTotal - renderTotal) / herokuTotal) * 100)
    : 0;
  const annualSaving = herokuTotal - renderTotal;

  const chartData = PLATFORMS.filter((p) => stack.totals[p] != null).map(
    (p) => ({
      name: p,
      cost: stack.totals[p]! * multiplier,
      fill: PLATFORM_COLORS[p],
    })
  );

  // 3-Year TCO with price inflation
  const tcoData = Array.from({ length: tcoYears }, (_, yearIdx) => {
    const year = yearIdx + 1;
    const row: Record<string, number | string> = { year: `Year ${year}` };
    PLATFORMS.forEach((p) => {
      if (stack.totals[p] == null) return;
      const inflation = (stack.annualPriceInflation?.[p] ?? 0) / 100;
      const yearlyBase = stack.totals[p]! * 12;
      // Cumulative cost over years with compounding inflation
      let cumulative = 0;
      for (let y = 1; y <= year; y++) {
        cumulative += yearlyBase * Math.pow(1 + inflation, y - 1);
      }
      row[p] = Math.round(cumulative);
    });
    return row;
  });

  const tcoSaving3yr = tcoYears >= 3
    ? (tcoData[2]["Heroku"] as number || 0) - (tcoData[2]["Render"] as number || 0)
    : 0;

  // CSV Export
  const exportCSV = useCallback(() => {
    const platforms = PLATFORMS.filter((p) => stack.totals[p] != null);
    const header = ["Platform", `${billing === "annual" ? "Annual" : "Monthly"} Cost`, "vs Heroku Savings%"];
    const rows = sorted.map((item) => {
      const savings = herokuTotal && item.platform !== "Heroku"
        ? `${Math.round(((herokuTotal - item.total) / herokuTotal) * 100)}%`
        : "baseline";
      return [item.platform, `$${item.total}`, savings];
    });
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `render-pricing-${stack.id}-${billing}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [stack, billing, sorted, herokuTotal]);

  return (
    <div className="space-y-6">
      {/* Controls row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Stack selector */}
        <div className="flex gap-2 flex-wrap">
          {STACK_PRESETS.map((s) => (
            <button
              key={s.id}
              data-testid={`stack-${s.id}`}
              onClick={() => setSelectedStack(s.id)}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
              style={{
                background:
                  selectedStack === s.id
                    ? `${PLATFORM_COLORS.Render}22`
                    : "var(--color-surface)",
                color:
                  selectedStack === s.id
                    ? PLATFORM_COLORS.Render
                    : "var(--color-text-muted)",
                border:
                  selectedStack === s.id
                    ? `1px solid ${PLATFORM_COLORS.Render}66`
                    : "1px solid var(--color-border)",
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Right controls: billing toggle + export */}
        <div className="flex items-center gap-2">
          {/* Annual/Monthly toggle */}
          <div
            className="flex rounded-lg overflow-hidden"
            style={{ border: "1px solid var(--color-border)" }}
          >
            {(["monthly", "annual"] as BillingPeriod[]).map((period) => (
              <button
                key={period}
                data-testid={`billing-${period}`}
                onClick={() => setBilling(period)}
                className="px-3 py-1.5 text-xs font-medium transition-all"
                style={{
                  background:
                    billing === period
                      ? `${PLATFORM_COLORS.Render}22`
                      : "var(--color-surface)",
                  color:
                    billing === period
                      ? PLATFORM_COLORS.Render
                      : "var(--color-text-muted)",
                  borderRight: period === "monthly" ? "1px solid var(--color-border)" : "none",
                }}
              >
                {period === "monthly" ? "Monthly" : "Annual (×12)"}
              </button>
            ))}
          </div>

          {/* Export CSV */}
          <button
            data-testid="export-csv"
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{
              background: "var(--color-surface)",
              color: "var(--color-text-muted)",
              border: "1px solid var(--color-border)",
            }}
          >
            ↓ Export CSV
          </button>
        </div>
      </div>

      {/* Stack description */}
      <div
        className="rounded-lg p-4"
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
        }}
      >
        <div className="flex items-start justify-between gap-3 mb-1">
          <p
            className="font-semibold"
            style={{ color: "var(--color-text)", fontSize: "var(--text-sm)" }}
          >
            {stack.label}
          </p>
          {billing === "annual" && (
            <span
              className="text-xs px-2 py-0.5 rounded shrink-0"
              style={{
                background: `${PLATFORM_COLORS.Render}18`,
                color: PLATFORM_COLORS.Render,
                border: `1px solid ${PLATFORM_COLORS.Render}44`,
                fontFamily: "var(--font-mono)",
              }}
            >
              ARR view
            </span>
          )}
        </div>
        <p style={{ color: "var(--color-text-muted)", fontSize: "var(--text-xs)" }}>
          {stack.description}
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
          {Object.entries(stack.components).map(([key, val]) => (
            <div key={key}>
              <p
                className="uppercase tracking-widest"
                style={{ fontSize: "10px", color: "var(--color-text-faint)" }}
              >
                {key.replace(/([A-Z])/g, " $1").trim()}
              </p>
              <p
                className="font-medium mt-0.5"
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-text)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {val}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Cost comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar chart */}
        <div
          className="rounded-lg p-4"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
          }}
        >
          <h3
            className="font-semibold mb-4"
            style={{ fontSize: "var(--text-sm)", color: "var(--color-text)" }}
          >
            {billing === "monthly" ? "Monthly Cost by Platform" : "Annual Cost by Platform (ARR)"}
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={chartData}
              margin={{ top: 0, right: 8, left: -10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--color-border)"
              />
              <XAxis
                dataKey="name"
                tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => billing === "annual" ? `$${(v/1000).toFixed(0)}K` : `$${v}`}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--color-surface-3)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "8px",
                  color: "var(--color-text)",
                  fontSize: "12px",
                }}
                formatter={(value: number) => [
                  billing === "annual" ? `$${value.toLocaleString()}/yr` : `$${value}/mo`,
                  "Cost",
                ]}
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
              />
              <Bar dataKey="cost" radius={[4, 4, 0, 0]}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={entry.fill}
                    fillOpacity={entry.name === "Render" ? 1 : 0.65}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Rankings */}
        <div
          className="rounded-lg p-4"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
          }}
        >
          <h3
            className="font-semibold mb-4"
            style={{ fontSize: "var(--text-sm)", color: "var(--color-text)" }}
          >
            Platform Rankings (cheapest first)
          </h3>
          <div className="space-y-2">
            {sorted.map((item, idx) => {
              const isRender = item.platform === "Render";
              const pct = Math.round((item.total / sorted[sorted.length - 1].total) * 100);
              return (
                <div key={item.platform} className="flex items-center gap-3">
                  <span
                    className="w-5 text-center font-mono text-xs"
                    style={{ color: "var(--color-text-faint)" }}
                  >
                    #{idx + 1}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className="font-medium text-xs"
                        style={{
                          color: isRender
                            ? PLATFORM_COLORS.Render
                            : "var(--color-text)",
                        }}
                      >
                        {item.platform}
                        {isRender && " ★"}
                      </span>
                      <span
                        className="font-mono text-xs"
                        style={{
                          color: isRender
                            ? PLATFORM_COLORS.Render
                            : "var(--color-text-muted)",
                        }}
                      >
                        {billing === "annual"
                          ? `$${item.total.toLocaleString()}/yr`
                          : `$${item.total}/mo`}
                      </span>
                    </div>
                    <div
                      className="h-1.5 rounded-full overflow-hidden"
                      style={{ background: "var(--color-surface-3)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${pct}%`,
                          background: isRender
                            ? PLATFORM_COLORS.Render
                            : PLATFORM_COLORS[item.platform],
                          opacity: isRender ? 1 : 0.5,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Savings callout */}
          {savingVsHeroku > 0 && (
            <div
              className="mt-4 rounded-lg p-3"
              style={{
                background: "rgba(52,211,153,0.08)",
                border: "1px solid rgba(52,211,153,0.2)",
              }}
            >
              <p
                className="text-xs font-medium"
                style={{ color: "var(--color-success)" }}
              >
                Render saves customers{" "}
                <strong>{savingVsHeroku}% vs. Heroku</strong> on this stack
              </p>
              <p
                className="text-xs mt-0.5"
                style={{ color: "var(--color-text-muted)" }}
              >
                {billing === "annual"
                  ? `$${herokuTotal.toLocaleString()}/yr → $${renderTotal.toLocaleString()}/yr = $${annualSaving.toLocaleString()} saved annually`
                  : `$${herokuTotal}/mo → $${renderTotal}/mo = $${annualSaving} saved monthly`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3-Year TCO section */}
      <div
        className="rounded-lg p-4"
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
        }}
      >
        <div className="flex items-center justify-between mb-1">
          <h3
            className="font-semibold"
            style={{ fontSize: "var(--text-sm)", color: "var(--color-text)" }}
          >
            {tcoYears}-Year Total Cost of Ownership
          </h3>
          <div className="flex items-center gap-2">
            <span style={{ color: "var(--color-text-faint)", fontSize: "11px" }}>
              Years:
            </span>
            {[1, 2, 3].map((y) => (
              <button
                key={y}
                data-testid={`tco-year-${y}`}
                onClick={() => setTcoYears(y)}
                className="w-7 h-7 rounded text-xs font-medium transition-all"
                style={{
                  background:
                    tcoYears === y ? `${PLATFORM_COLORS.Render}22` : "var(--color-surface-2)",
                  color: tcoYears === y ? PLATFORM_COLORS.Render : "var(--color-text-muted)",
                  border:
                    tcoYears === y
                      ? `1px solid ${PLATFORM_COLORS.Render}44`
                      : "1px solid var(--color-border)",
                }}
              >
                {y}
              </button>
            ))}
          </div>
        </div>
        <p style={{ color: "var(--color-text-faint)", fontSize: "11px", marginBottom: "16px" }}>
          Includes historical price inflation per platform. Render: 0% inflation | Heroku: +10%/yr | Railway: +5%/yr | Fly.io: −5%/yr
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* TCO chart */}
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={tcoData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
              <defs>
                {PLATFORMS.filter((p) => stack.totals[p] != null).map((p) => (
                  <linearGradient key={p} id={`grad-${p}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={PLATFORM_COLORS[p]} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={PLATFORM_COLORS[p]} stopOpacity={0.0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
              <XAxis dataKey="year" tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}K`} />
              <Tooltip
                contentStyle={{
                  background: "var(--color-surface-3)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "8px",
                  color: "var(--color-text)",
                  fontSize: "12px",
                }}
                formatter={(value: number, name: string) => [`$${value.toLocaleString()}`, name]}
              />
              {PLATFORMS.filter((p) => stack.totals[p] != null).map((p) => (
                <Area
                  key={p}
                  type="monotone"
                  dataKey={p}
                  stroke={PLATFORM_COLORS[p]}
                  strokeWidth={p === "Render" ? 2.5 : 1.5}
                  fill={`url(#grad-${p})`}
                  strokeOpacity={p === "Render" ? 1 : 0.6}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>

          {/* TCO table */}
          <div className="space-y-2">
            {tcoData.map((row) => (
              <div key={String(row.year)} className="flex items-center gap-3">
                <span
                  className="w-14 text-xs font-mono shrink-0"
                  style={{ color: "var(--color-text-faint)" }}
                >
                  {row.year}
                </span>
                <div className="flex-1 flex items-center gap-2 flex-wrap">
                  {PLATFORMS.filter((p) => stack.totals[p] != null).map((p) => {
                    const val = row[p] as number;
                    const isRender = p === "Render";
                    const herokuVal = row["Heroku"] as number | undefined;
                    const savings = herokuVal && !isRender && p !== "Heroku"
                      ? null
                      : isRender && herokuVal
                      ? `saves $${(herokuVal - val).toLocaleString()} vs Heroku`
                      : null;
                    return (
                      <div key={p} className="flex items-baseline gap-1">
                        <span
                          className="w-2 h-2 rounded-full inline-block"
                          style={{ background: PLATFORM_COLORS[p] }}
                        />
                        <span style={{ fontSize: "11px", color: isRender ? PLATFORM_COLORS.Render : "var(--color-text-muted)" }}>
                          {p}
                        </span>
                        <span
                          className="font-mono"
                          style={{ fontSize: "11px", color: isRender ? PLATFORM_COLORS.Render : "var(--color-text-muted)" }}
                        >
                          ${val ? val.toLocaleString() : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {tcoSaving3yr > 0 && tcoYears === 3 && (
              <div
                className="mt-3 rounded-lg p-3"
                style={{
                  background: "rgba(52,211,153,0.08)",
                  border: "1px solid rgba(52,211,153,0.2)",
                }}
              >
                <p className="text-xs font-semibold" style={{ color: "var(--color-success)" }}>
                  3-Year Heroku → Render savings: ${tcoSaving3yr.toLocaleString()}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
                  Includes Heroku's historical +10%/yr price inflation compounded over 3 years
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sources */}
      <p style={{ color: "var(--color-text-faint)", fontSize: "11px" }}>
        Sources: {stack.sources.join(" · ")}
      </p>
    </div>
  );
}

// ---- Price History ----
function PriceHistory() {
  const [filter, setFilter] = useState<string>("all");

  const platforms = ["all", ...PLATFORMS];
  const filtered =
    filter === "all"
      ? PRICE_CHANGES
      : PRICE_CHANGES.filter((c) => c.platform === filter);

  const typeStyles: Record<string, { bg: string; color: string; label: string }> = {
    increase: {
      bg: "rgba(248,113,113,0.12)",
      color: "var(--color-danger)",
      label: "↑ Price increase",
    },
    decrease: {
      bg: "rgba(52,211,153,0.12)",
      color: "var(--color-success)",
      label: "↓ Price decrease",
    },
    new: {
      bg: "rgba(97,113,247,0.12)",
      color: "var(--color-primary)",
      label: "+ New",
    },
    deprecated: {
      bg: "rgba(251,191,36,0.12)",
      color: "var(--color-warning)",
      label: "⊘ Deprecated",
    },
  };

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {platforms.map((p) => (
          <button
            key={p}
            data-testid={`filter-${p}`}
            onClick={() => setFilter(p)}
            className="px-3 py-1.5 rounded text-xs font-medium transition-all"
            style={{
              background:
                filter === p
                  ? p === "all"
                    ? "var(--color-primary)"
                    : `${PLATFORM_COLORS[p as Platform]}22`
                  : "var(--color-surface)",
              color:
                filter === p
                  ? p === "all"
                    ? "white"
                    : PLATFORM_COLORS[p as Platform]
                  : "var(--color-text-muted)",
              border:
                filter === p
                  ? `1px solid ${p === "all" ? "var(--color-primary)" : PLATFORM_COLORS[p as Platform] + "66"}`
                  : "1px solid var(--color-border)",
            }}
          >
            {p === "all" ? "All Platforms" : p}
          </button>
        ))}
      </div>

      {/* Timeline */}
      <div className="space-y-2">
        {filtered.map((change, i) => {
          const style = typeStyles[change.type];
          return (
            <div
              key={i}
              className="flex gap-3 rounded-lg p-4"
              style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
              }}
            >
              {/* Date + impact */}
              <div className="w-20 shrink-0 pt-0.5">
                <p
                  className="font-mono font-medium"
                  style={{
                    fontSize: "11px",
                    color: "var(--color-text-muted)",
                  }}
                >
                  {change.date}
                </p>
                {change.impact === "high" && (
                  <span
                    className="text-xs"
                    style={{ color: "var(--color-danger)", fontSize: "10px" }}
                  >
                    HIGH IMPACT
                  </span>
                )}
              </div>

              {/* Platform badge */}
              <div className="pt-0.5">
                <PlatformBadge platform={change.platform} />
              </div>

              {/* Type tag */}
              <div className="pt-0.5">
                <span
                  className="text-xs px-2 py-0.5 rounded font-medium"
                  style={{
                    background: style.bg,
                    color: style.color,
                    fontSize: "10px",
                    whiteSpace: "nowrap",
                  }}
                >
                  {style.label}
                </span>
              </div>

              {/* Description */}
              <div className="flex-1">
                <p
                  style={{
                    color: "var(--color-text)",
                    fontSize: "var(--text-xs)",
                    lineHeight: "1.5",
                  }}
                >
                  {change.description}
                </p>
                <a
                  href={`https://${change.source}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 block"
                  style={{
                    color: "var(--color-text-faint)",
                    fontSize: "10px",
                    textDecoration: "none",
                  }}
                  onMouseOver={(e) =>
                    ((e.target as HTMLElement).style.color =
                      "var(--color-primary)")
                  }
                  onMouseOut={(e) =>
                    ((e.target as HTMLElement).style.color =
                      "var(--color-text-faint)")
                  }
                >
                  ↗ {change.source}
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---- Position Overview ----
function PositionOverview() {
  const kpis = computeKpis();
  const [sensitivityDelta, setSensitivityDelta] = useState<number>(0);

  // Compute adjusted prices with sensitivity slider
  const adjustedPositions = POSITION_SUMMARY.map((row) => ({
    ...row,
    renderPrice: Math.round(row.renderPrice * (1 + sensitivityDelta / 100)),
    vsHerokuSavings: row.mostExpensivePrice > 0
      ? Math.round(
          ((row.mostExpensivePrice - row.renderPrice * (1 + sensitivityDelta / 100)) /
            row.mostExpensivePrice) *
            100
        )
      : 0,
  }));

  return (
    <div className="space-y-6">
      {/* KPI grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {kpis.map((kpi, i) => (
          <KpiCard
            key={i}
            label={kpi.label}
            value={kpi.value}
            sub={kpi.sub}
            color={kpi.color}
          />
        ))}
      </div>

      {/* Position table */}
      <div
        className="rounded-lg overflow-hidden"
        style={{
          border: "1px solid var(--color-border)",
          background: "var(--color-surface)",
        }}
      >
        <div
          className="px-4 py-3 flex items-center justify-between flex-wrap gap-3"
          style={{ borderBottom: "1px solid var(--color-border)" }}
        >
          <h3
            className="font-semibold"
            style={{ fontSize: "var(--text-sm)", color: "var(--color-text)" }}
          >
            Render's Competitive Position by Tier
          </h3>

          {/* Pricing Sensitivity Slider */}
          <div className="flex items-center gap-3">
            <span style={{ fontSize: "11px", color: "var(--color-text-faint)", whiteSpace: "nowrap" }}>
              Price sensitivity:
            </span>
            <input
              data-testid="sensitivity-slider"
              type="range"
              min={-20}
              max={30}
              step={5}
              value={sensitivityDelta}
              onChange={(e) => setSensitivityDelta(Number(e.target.value))}
              style={{ width: "100px", accentColor: PLATFORM_COLORS.Render }}
            />
            <span
              className="font-mono text-xs px-2 py-0.5 rounded"
              style={{
                background: sensitivityDelta === 0
                  ? "var(--color-surface-3)"
                  : sensitivityDelta > 0
                  ? "rgba(248,113,113,0.12)"
                  : "rgba(52,211,153,0.12)",
                color: sensitivityDelta === 0
                  ? "var(--color-text-muted)"
                  : sensitivityDelta > 0
                  ? "var(--color-danger)"
                  : "var(--color-success)",
                minWidth: "44px",
                textAlign: "center",
              }}
            >
              {sensitivityDelta > 0 ? `+${sensitivityDelta}%` : `${sensitivityDelta}%`}
            </span>
            {sensitivityDelta !== 0 && (
              <button
                onClick={() => setSensitivityDelta(0)}
                className="text-xs"
                style={{ color: "var(--color-text-faint)" }}
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {sensitivityDelta !== 0 && (
          <div
            className="px-4 py-2 text-xs"
            style={{
              background: sensitivityDelta > 0
                ? "rgba(248,113,113,0.06)"
                : "rgba(52,211,153,0.06)",
              borderBottom: "1px solid var(--color-border)",
              color: sensitivityDelta > 0 ? "var(--color-danger)" : "var(--color-success)",
            }}
          >
            Simulating Render prices{" "}
            {sensitivityDelta > 0 ? `raised ${sensitivityDelta}%` : `reduced ${Math.abs(sensitivityDelta)}%`}{" "}
            — showing updated competitive position
          </div>
        )}

        <div className="overflow-x-auto">
          <table style={{ fontSize: "var(--text-xs)" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                {["Tier", "Render Price", "Rank", "Cheapest Alt.", "vs. Heroku Savings"].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-left font-medium"
                      style={{
                        color: "var(--color-text-muted)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {adjustedPositions.map((row, i) => {
                const baseRow = POSITION_SUMMARY[i];
                const priceChanged = row.renderPrice !== baseRow.renderPrice;
                return (
                  <tr
                    key={row.tier}
                    style={{
                      borderBottom:
                        i < adjustedPositions.length - 1
                          ? "1px solid var(--color-divider)"
                          : "none",
                      background:
                        i % 2 === 1 ? "var(--color-surface-2)" : "transparent",
                    }}
                  >
                    <td
                      className="px-4 py-3 font-medium"
                      style={{ color: "var(--color-text)" }}
                    >
                      {row.tier}
                    </td>
                    <td
                      className="px-4 py-3 price-value font-medium"
                      style={{ color: PLATFORM_COLORS.Render }}
                    >
                      ${row.renderPrice}/mo
                      {priceChanged && (
                        <span
                          className="ml-1 text-xs"
                          style={{
                            color: "var(--color-text-faint)",
                            fontFamily: "var(--font-mono)",
                            fontSize: "10px",
                          }}
                        >
                          (was ${baseRow.renderPrice})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold"
                        style={{
                          background:
                            row.renderRank === 1
                              ? "rgba(52,211,153,0.15)"
                              : row.renderRank <= 2
                              ? "rgba(97,113,247,0.15)"
                              : "rgba(251,191,36,0.12)",
                          color:
                            row.renderRank === 1
                              ? "var(--color-success)"
                              : row.renderRank <= 2
                              ? "var(--color-primary)"
                              : "var(--color-warning)",
                        }}
                      >
                        #{row.renderRank}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        style={{ color: "var(--color-text-muted)", fontFamily: "var(--font-mono)" }}
                      >
                        {row.cheapest} (${row.cheapestPrice}/mo)
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {row.vsHerokuSavings > 0 ? (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium"
                          style={{
                            background: "rgba(52,211,153,0.12)",
                            color: "var(--color-success)",
                          }}
                        >
                          {row.vsHerokuSavings}% cheaper
                        </span>
                      ) : (
                        <span style={{ color: "var(--color-text-faint)" }}>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Narrative insight */}
      <div
        className="rounded-lg p-4 space-y-3"
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
        }}
      >
        <h3
          className="font-semibold"
          style={{ fontSize: "var(--text-sm)", color: "var(--color-text)" }}
        >
          Strategic Pricing Narrative
        </h3>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            {
              icon: "💸",
              heading: "vs. Heroku",
              body: "Render is 40–69% cheaper on web compute vs. Heroku's new GP dynos. Advantage is strongest at Standard and Pro tiers — even after Heroku's 2025 price cuts.",
              color: "success",
            },
            {
              icon: "⚡",
              heading: "vs. Railway / Fly.io",
              body: "Render is 23–60% more expensive than Railway and Fly.io on infra-only cost. The trade-off: flat-rate predictability and zero price hikes in 12 months vs. variable billing.",
              color: "warning",
            },
            {
              icon: "🏗",
              heading: "Pricing Position",
              body: "Render is the flat-rate alternative in a usage-based world — no price increases in 12 months, no surprise bills. Heroku's new GP dynos close the gap on compute, but Render still wins 40–69% on web tier costs.",
              color: "primary",
            },
          ].map((item) => (
            <div
              key={item.heading}
              className="rounded-lg p-3"
              style={{ background: "var(--color-surface-2)" }}
            >
              <p className="text-base mb-1">{item.icon}</p>
              <p
                className="font-semibold mb-1.5"
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-text)",
                }}
              >
                {item.heading}
              </p>
              <p
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-text-muted)",
                  lineHeight: 1.6,
                }}
              >
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---- Heroku Migration Opportunity ----
function HerokuMigration() {
  const [captureRate, setCaptureRate] = useState<number>(25);
  const opp = computeHerokuOpportunity(captureRate);
  const d = HEROKU_MIGRATION;

  const funnelData = [
    {
      name: "Year 1",
      migrating: opp.y1Migrating,
      captured: opp.y1Captured,
      arr: opp.y1ARR,
    },
    {
      name: "Year 2",
      migrating: opp.y1Migrating + opp.y2Migrating,
      captured: opp.y1Captured + opp.y2Captured,
      arr: opp.y2ARR,
    },
    {
      name: "Year 3",
      migrating: opp.y1Migrating + opp.y2Migrating + opp.y3Migrating,
      captured: opp.y1Captured + opp.y2Captured + opp.y3Captured,
      arr: opp.y3ARR,
    },
  ];

  const severityColors = {
    critical: { bg: "rgba(248,113,113,0.12)", color: "var(--color-danger)", label: "CRITICAL" },
    major: { bg: "rgba(251,191,36,0.12)", color: "var(--color-warning)", label: "MAJOR" },
    minor: { bg: "rgba(97,113,247,0.12)", color: "var(--color-primary)", label: "MINOR" },
  };

  return (
    <div className="space-y-6">

      {/* Alert banner */}
      <div
        className="rounded-lg p-4"
        style={{
          background: "rgba(248,113,113,0.07)",
          border: "1px solid rgba(248,113,113,0.3)",
        }}
      >
        <div className="flex items-start gap-3">
          <span
            className="text-xs px-2 py-0.5 rounded font-bold shrink-0 mt-0.5"
            style={{ background: "rgba(248,113,113,0.2)", color: "var(--color-danger)" }}
          >
            LIVE SIGNAL
          </span>
          <div>
            <p
              className="font-semibold"
              style={{ fontSize: "var(--text-sm)", color: "var(--color-text)" }}
            >
              Heroku entered "sustaining engineering mode" — Feb 6, 2026
            </p>
            <p
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-muted)",
                marginTop: "4px",
                lineHeight: 1.6,
              }}
            >
              Salesforce has officially stopped investing in Heroku: no new features, no new enterprise contracts for new customers. Product and engineering resources are being redirected. This is the largest single displacement event in PaaS history — representing Render's biggest revenue tailwind for 2026–2028.
            </p>
          </div>
        </div>
      </div>

      {/* Market size KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          {
            label: "Heroku Customers",
            value: fmtNum(d.herokuTotalCustomers),
            sub: "Datanyze/BuiltWith est.",
            color: "danger",
          },
          {
            label: "Heroku Est. ARR",
            value: fmtM(d.herokuEstimatedARR),
            sub: "Salesforce segment est.",
            color: "warning",
          },
          {
            label: "Addressable TAM",
            value: fmtM(opp.totalTAM),
            sub: "Render's SMB/startup segment (35%)",
            color: "primary",
          },
          {
            label: "Render Growth Rate",
            value: ">100% YoY",
            sub: "Revenue, Series C press — Feb 2026",
            color: "success",
          },
        ].map((kpi) => (
          <KpiCard key={kpi.label} label={kpi.label} value={kpi.value} sub={kpi.sub} color={kpi.color} />
        ))}
      </div>

      {/* Capture rate slider + pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* ARR opportunity model */}
        <div
          className="rounded-lg p-4"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3
              className="font-semibold"
              style={{ fontSize: "var(--text-sm)", color: "var(--color-text)" }}
            >
              ARR Opportunity Model
            </h3>
            <div className="flex items-center gap-2">
              <span style={{ fontSize: "11px", color: "var(--color-text-faint)" }}>
                Render capture rate:
              </span>
              <input
                data-testid="capture-rate-slider"
                type="range"
                min={10}
                max={50}
                step={5}
                value={captureRate}
                onChange={(e) => setCaptureRate(Number(e.target.value))}
                style={{ width: "80px", accentColor: PLATFORM_COLORS.Render }}
              />
              <span
                className="font-mono text-xs px-2 py-0.5 rounded"
                style={{
                  background: `${PLATFORM_COLORS.Render}18`,
                  color: PLATFORM_COLORS.Render,
                  border: `1px solid ${PLATFORM_COLORS.Render}44`,
                  minWidth: "36px",
                  textAlign: "center",
                }}
              >
                {captureRate}%
              </span>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={funnelData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
              <XAxis dataKey="name" tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => fmtM(v)} />
              <Tooltip
                contentStyle={{
                  background: "var(--color-surface-3)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "8px",
                  color: "var(--color-text)",
                  fontSize: "12px",
                }}
                formatter={(value: number, name: string) => [
                  name === "arr" ? fmtM(value) + " ARR" : fmtNum(value) + " customers",
                  name === "arr" ? "Incremental ARR" : name === "captured" ? "Render Captures" : "Migrating from Heroku",
                ]}
              />
              <Legend
                formatter={(value) =>
                  value === "arr"
                    ? "Incremental ARR"
                    : value === "captured"
                    ? "Render Captures"
                    : "Migrating from Heroku"
                }
                wrapperStyle={{ fontSize: "11px", color: "var(--color-text-muted)" }}
              />
              <Bar dataKey="migrating" fill={PLATFORM_COLORS.Heroku} fillOpacity={0.4} radius={[3, 3, 0, 0]} />
              <Bar dataKey="captured" fill={PLATFORM_COLORS.Render} fillOpacity={0.9} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>

          {/* ARR summary */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            {[
              { label: "Year 1 ARR", value: fmtM(opp.y1ARR), customers: opp.y1Captured },
              { label: "Year 2 ARR", value: fmtM(opp.y2ARR), customers: opp.y1Captured + opp.y2Captured },
              { label: "Year 3 ARR", value: fmtM(opp.y3ARR), customers: opp.y1Captured + opp.y2Captured + opp.y3Captured },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg p-3 text-center"
                style={{
                  background: "var(--color-surface-2)",
                  border: "1px solid var(--color-border)",
                }}
              >
                <p style={{ fontSize: "10px", color: "var(--color-text-faint)", marginBottom: "4px" }}>
                  {item.label}
                </p>
                <p
                  className="font-mono font-bold"
                  style={{ fontSize: "var(--text-sm)", color: PLATFORM_COLORS.Render }}
                >
                  {item.value}
                </p>
                <p style={{ fontSize: "10px", color: "var(--color-text-faint)", marginTop: "2px" }}>
                  {fmtNum(item.customers)} customers
                </p>
              </div>
            ))}
          </div>

          <p style={{ fontSize: "10px", color: "var(--color-text-faint)", marginTop: "12px" }}>
            Model assumes {d.migratingPctYear1}%/{d.migratingPctYear2}%/{d.migratingPctYear3}% of Heroku's ~{fmtNum(d.herokuTotalCustomers)} customers migrate in Yr1/2/3. ARPU = ${d.renderARPU}/mo avg (Startup stack).
          </p>
        </div>

        {/* Migration timeline */}
        <div
          className="rounded-lg p-4"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
          }}
        >
          <h3
            className="font-semibold mb-4"
            style={{ fontSize: "var(--text-sm)", color: "var(--color-text)" }}
          >
            Key Migration Signals Timeline
          </h3>
          <div className="space-y-3">
            {HEROKU_MIGRATION_EVENTS.map((event, i) => {
              const s = severityColors[event.severity];
              return (
                <div
                  key={i}
                  className="flex gap-3 rounded-lg p-3"
                  style={{
                    background: "var(--color-surface-2)",
                    border: `1px solid var(--color-border)`,
                  }}
                >
                  <div className="shrink-0 pt-0.5">
                    <p
                      className="font-mono font-medium"
                      style={{ fontSize: "10px", color: "var(--color-text-faint)" }}
                    >
                      {event.date}
                    </p>
                    <span
                      className="text-xs px-1 py-0.5 rounded font-bold"
                      style={{
                        background: s.bg,
                        color: s.color,
                        fontSize: "9px",
                      }}
                    >
                      {s.label}
                    </span>
                  </div>
                  <div>
                    <p
                      className="font-semibold"
                      style={{ fontSize: "var(--text-xs)", color: "var(--color-text)" }}
                    >
                      {event.headline}
                    </p>
                    <p
                      style={{
                        fontSize: "11px",
                        color: "var(--color-text-muted)",
                        lineHeight: 1.5,
                        marginTop: "3px",
                      }}
                    >
                      {event.detail}
                    </p>
                    <span style={{ fontSize: "10px", color: "var(--color-text-faint)" }}>
                      ↗ {event.source}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Render competitive context */}
      <div
        className="rounded-lg p-4"
        style={{
          background: `${PLATFORM_COLORS.Render}08`,
          border: `1px solid ${PLATFORM_COLORS.Render}30`,
        }}
      >
        <h3
          className="font-semibold mb-3"
          style={{ fontSize: "var(--text-sm)", color: "var(--color-text)" }}
        >
          Render's Competitive Position in the Migration Wave
        </h3>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            {
              label: "Developer Reach",
              value: `${fmtNum(d.renderCurrentDevs)} devs`,
              sub: `+${fmtNum(d.renderNewDevsPerMonth)}/mo — Series C press, Feb 2026`,
              color: "primary",
            },
            {
              label: "Free Tier Migration",
              value: "~30% captured",
              sub: "Estimated share of 2022 Heroku free tier displacement",
              color: "success",
            },
            {
              label: "Price Advantage",
              value: "40–44% cheaper",
              sub: "vs. Heroku on Startup/Growth stacks (infra)",
              color: "success",
            },
          ].map((item) => (
            <div key={item.label}>
              <p style={{ fontSize: "10px", color: "var(--color-text-faint)", marginBottom: "4px" }}>
                {item.label}
              </p>
              <p
                className="font-mono font-bold"
                style={{
                  fontSize: "var(--text-sm)",
                  color: item.color === "success" ? "var(--color-success)" : "var(--color-primary)",
                }}
              >
                {item.value}
              </p>
              <p style={{ fontSize: "11px", color: "var(--color-text-muted)", marginTop: "2px" }}>
                {item.sub}
              </p>
            </div>
          ))}
        </div>
      </div>

      <p style={{ color: "var(--color-text-faint)", fontSize: "11px" }}>
        Sources: Salesforce 2025 Annual Report · Datanyze/BuiltWith market share data · Render Series C press release (Feb 2026) · Heroku status.heroku.com · salesforce.com/blog
      </p>
    </div>
  );
}

// ---- Main Dashboard ----
export default function Dashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const [theme, setTheme] = useState<Theme>("dark");

  const setThemeAndApply = (t: Theme) => {
    setTheme(t);
    document.documentElement.setAttribute("data-theme", t);
    if (t === "light") {
      document.documentElement.classList.add("light");
    } else {
      document.documentElement.classList.remove("light");
    }
  };

  // Apply theme on mount
  useState(() => {
    document.documentElement.setAttribute("data-theme", theme);
  });

  const tabs: { id: Tab; label: string; icon: string; badge?: string }[] = [
    { id: "overview", label: "Position Overview", icon: "◈" },
    { id: "services", label: "Service Pricing", icon: "⊞" },
    { id: "calculator", label: "Stack Calculator", icon: "⊕" },
    {
      id: "migration",
      label: "Heroku Opportunity",
      icon: "⚡",
      badge: "NEW",
    },
    { id: "history", label: "Price Changes", icon: "⊗" },
  ];

  const subtitles: Record<Tab, string> = {
    overview: "Render's price position vs. every major competitor across service tiers",
    services: "Line-by-line pricing comparison for web services, databases, and caches",
    calculator: "Total cost of a production stack — monthly, annual, and 3-year TCO",
    migration: "Quantifying Render's revenue opportunity from Heroku's sustaining mode (Feb 2026)",
    history: "Tracked pricing changes across all platforms — last 12 months",
  };

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--color-bg)", color: "var(--color-text)" }}
    >
      {/* Header */}
      <header
        className="sticky top-0 z-20 px-6 py-3 flex items-center justify-between gap-4"
        style={{
          background: "var(--color-surface)",
          borderBottom: "1px solid var(--color-border)",
          backdropFilter: "blur(12px)",
        }}
      >
        {/* Logo + title */}
        <div className="flex items-center gap-3">
          <svg
            viewBox="0 0 32 32"
            width="28"
            height="28"
            aria-label="PriceScope logo"
            fill="none"
          >
            <rect
              x="2"
              y="2"
              width="28"
              height="28"
              rx="7"
              fill={PLATFORM_COLORS.Render}
              fillOpacity="0.15"
            />
            <rect
              x="2"
              y="2"
              width="28"
              height="28"
              rx="7"
              stroke={PLATFORM_COLORS.Render}
              strokeWidth="1.5"
            />
            <rect x="8" y="18" width="4" height="8" rx="1" fill={PLATFORM_COLORS.Render} fillOpacity="0.6" />
            <rect x="14" y="12" width="4" height="14" rx="1" fill={PLATFORM_COLORS.Render} />
            <rect x="20" y="8" width="4" height="18" rx="1" fill={PLATFORM_COLORS.Render} fillOpacity="0.4" />
          </svg>
          <div>
            <h1
              className="font-display font-bold leading-none"
              style={{
                fontSize: "var(--text-sm)",
                color: "var(--color-text)",
                fontFamily: "var(--font-display)",
              }}
            >
              PriceScope
            </h1>
            <p
              style={{
                fontSize: "10px",
                color: "var(--color-text-faint)",
                marginTop: "1px",
              }}
            >
              Render · Competitive Pricing Intelligence
            </p>
          </div>
        </div>

        {/* Tabs (desktop) */}
        <nav className="hidden md:flex items-center gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              data-testid={`tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className="px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1"
              style={{
                background:
                  tab === t.id
                    ? `${PLATFORM_COLORS.Render}18`
                    : "transparent",
                color:
                  tab === t.id
                    ? PLATFORM_COLORS.Render
                    : "var(--color-text-muted)",
                border:
                  tab === t.id
                    ? `1px solid ${PLATFORM_COLORS.Render}44`
                    : "1px solid transparent",
              }}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
              {t.badge && (
                <span
                  className="text-xs px-1 py-0.5 rounded font-bold"
                  style={{
                    background: "rgba(248,113,113,0.18)",
                    color: "var(--color-danger)",
                    fontSize: "9px",
                    lineHeight: 1,
                  }}
                >
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          <span
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded text-xs"
            style={{
              background: "var(--color-surface-2)",
              color: "var(--color-text-faint)",
              border: "1px solid var(--color-border)",
              fontFamily: "var(--font-mono)",
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: "var(--color-success)" }}
            />
            Updated {DATA_LAST_UPDATED}
          </span>
          <button
            data-testid="theme-toggle"
            onClick={() => setThemeAndApply(theme === "dark" ? "light" : "dark")}
            className="w-8 h-8 rounded-md flex items-center justify-center text-sm"
            style={{
              background: "var(--color-surface-2)",
              border: "1px solid var(--color-border)",
              color: "var(--color-text-muted)",
            }}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>
        </div>
      </header>

      {/* Mobile tabs */}
      <div
        className="md:hidden flex overflow-x-auto px-4 py-2 gap-1"
        style={{
          borderBottom: "1px solid var(--color-border)",
          background: "var(--color-surface)",
        }}
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className="px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1"
            style={{
              background:
                tab === t.id ? `${PLATFORM_COLORS.Render}18` : "transparent",
              color:
                tab === t.id ? PLATFORM_COLORS.Render : "var(--color-text-muted)",
              border:
                tab === t.id
                  ? `1px solid ${PLATFORM_COLORS.Render}44`
                  : "1px solid transparent",
            }}
          >
            {t.icon} {t.label}
            {t.badge && (
              <span
                className="text-xs px-1 rounded font-bold"
                style={{
                  background: "rgba(248,113,113,0.18)",
                  color: "var(--color-danger)",
                  fontSize: "9px",
                }}
              >
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Main content */}
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Page title */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              className="font-display font-bold"
              style={{
                fontSize: "var(--text-lg)",
                color: "var(--color-text)",
                fontFamily: "var(--font-display)",
              }}
            >
              {tabs.find((t) => t.id === tab)?.label}
            </h2>
            <p style={{ color: "var(--color-text-muted)", fontSize: "var(--text-xs)", marginTop: "4px" }}>
              {subtitles[tab]}
            </p>
          </div>

          {/* Platform legend — not shown on migration tab */}
          {tab !== "migration" && (
            <div className="hidden sm:flex items-center gap-3 shrink-0">
              {PLATFORMS.slice(0, 4).map((p) => (
                <div key={p} className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: PLATFORM_COLORS[p] }}
                  />
                  <span
                    style={{
                      fontSize: "10px",
                      color:
                        p === "Render"
                          ? PLATFORM_COLORS.Render
                          : "var(--color-text-faint)",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    {p}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tab content */}
        {tab === "overview" && <PositionOverview />}

        {tab === "services" && (
          <div className="space-y-6">
            <PricingTable tiers={WEB_SERVICE_TIERS} title="Web Services" />
            <PricingTable tiers={DATABASE_TIERS} title="Managed Databases (Postgres)" />
            <PricingTable tiers={CACHE_TIERS} title="Cache / Key-Value (Redis)" />

            {/* Notes */}
            <div
              className="rounded-lg p-4 space-y-2"
              style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
              }}
            >
              <h3
                className="font-semibold"
                style={{ fontSize: "var(--text-xs)", color: "var(--color-text)" }}
              >
                Methodology Notes
              </h3>
              <ul
                className="space-y-1"
                style={{ color: "var(--color-text-muted)", fontSize: "var(--text-xs)" }}
              >
                <li>• All prices from public pricing pages — verified April 2026. Hover cells for footnotes on approximate estimates.</li>
                <li>• Railway prices are estimates based on usage-based model for always-on services running 24/7.</li>
                <li>• Fly.io performance-1x is shared CPU; performance-2x and above are dedicated vCPUs.</li>
                <li>• Vercel is serverless-first — not directly comparable for persistent backend services.</li>
                <li>• Enterprise/custom pricing tiers excluded (contact sales required).</li>
              </ul>
              <div className="pt-1 flex flex-wrap gap-2">
                {DATA_SOURCES.map((s) => (
                  <a
                    key={s.name}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-2 py-1 rounded transition-colors"
                    style={{
                      background: "var(--color-surface-3)",
                      color: "var(--color-text-faint)",
                      border: "1px solid var(--color-border)",
                      textDecoration: "none",
                    }}
                  >
                    ↗ {s.name}
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "calculator" && <StackCalculator />}
        {tab === "migration" && <HerokuMigration />}
        {tab === "history" && <PriceHistory />}
      </main>

      {/* Footer */}
      <footer
        className="mt-12 px-6 py-4 flex items-center justify-between gap-4"
        style={{
          borderTop: "1px solid var(--color-border)",
          background: "var(--color-surface)",
        }}
      >
        <p style={{ color: "var(--color-text-faint)", fontSize: "11px" }}>
          All data from public pricing pages. Not affiliated with any platform.
          Built for Render Finance Team.
        </p>
        <p
          style={{
            color: "var(--color-text-faint)",
            fontSize: "11px",
            fontFamily: "var(--font-mono)",
            whiteSpace: "nowrap",
          }}
        >
          v2.0 · April 2026
        </p>
      </footer>
    </div>
  );
}
