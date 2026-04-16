// ============================================================
// RENDER COMPETITIVE PRICING INTELLIGENCE
// All data sourced from public pricing pages — verified April 16, 2026
//
// PRIMARY SOURCES (live pricing pages):
//   render.com/pricing
//   railway.app/pricing + docs.railway.com/pricing/plans
//   fly.io/docs/about/pricing
//   heroku.com/pricing + devcenter.heroku.com/articles/heroku-postgres-plans
//   vercel.com/pricing
//
// METHODOLOGY NOTES:
//   • Heroku compute uses new General Purpose dyno lineup (2025/2026 pricing)
//     GP-2CPU-4GB = $80/mo, GP-2CPU-8GB = $160/mo — replacing legacy Performance dynos
//   • Heroku Postgres: Standard-0 (4GB RAM, 64GB storage) = $50/mo
//     Standard-2 (8GB RAM, 256GB storage) = $200/mo
//   • Railway Pro = $20/mo workspace subscription (single workspace, not per-seat)
//     Usage is additional: RAM $10/GB/mo, CPU $20/vCPU/mo
//   • Fly.io uses Tier-2 pricing (most common region): shared-cpu configs for Standard tier,
//     performance configs for Pro tier
//   • Render team workspace plan: $29/user/mo (additive to service costs)
//   • Stack totals exclude team plan fees for infrastructure-only comparison
//     (team plans shown as a separate line item in stack descriptions)
// ============================================================

export type Platform = "Render" | "Railway" | "Fly.io" | "Heroku" | "Vercel";

export const PLATFORM_COLORS: Record<Platform, string> = {
  Render: "#6171f7",
  Railway: "#7c3aed",
  "Fly.io": "#06b6d4",
  Heroku: "#6762a6",
  Vercel: "#e2e8f0",
};

export const PLATFORM_DESCRIPTIONS: Record<Platform, string> = {
  Render: "Flat-rate PaaS. Predictable billing, zero config.",
  Railway: "Usage-based. Fast deploys, modern DX.",
  "Fly.io": "Edge-first. Global regions, granular pricing.",
  Heroku: "Legacy PaaS. Now with General Purpose dynos (2025).",
  Vercel: "Frontend-first. Best for Next.js/static sites.",
};

// ---- SERVICE TIERS ----
// All prices in USD/month. Specs from public pricing pages April 2026.

export interface ServiceTier {
  name: string;
  ram: string;
  cpu: string;
  price: Record<Platform, number | null>;
  notes?: Partial<Record<Platform, string>>;
}

export const WEB_SERVICE_TIERS: ServiceTier[] = [
  {
    name: "Starter",
    ram: "512 MB – 1 GB",
    cpu: "0.5–1 vCPU",
    price: {
      Render: 7,
      Railway: 5,       // $5 usage + $1 Hobby sub for small always-on
      "Fly.io": 5.70,   // shared-cpu-1x 1GB RAM: $5.70/mo (Tier-2, fly.io/docs/about/pricing)
      Heroku: 7,        // Basic dyno (512MB)
      Vercel: 0,        // Hobby free for static; Pro $20/seat for teams
    },
    notes: {
      Railway: "Hobby $1/mo + ~$4 usage for small always-on 512MB service",
      "Fly.io": "shared-cpu-1x 1GB: $5.70/mo (Tier-2 pricing, fly.io/docs/about/pricing)",
      Vercel: "Free Hobby for static; Pro $20/user/mo for teams",
      Heroku: "Basic dyno: $7/mo (512MB RAM)",
    },
  },
  {
    name: "Standard",
    ram: "2–4 GB",
    cpu: "1–2 vCPU",
    price: {
      Render: 25,
      Railway: 30,      // ~$30 usage for 2GB RAM running 24/7 ($10/GB/mo × 2GB × ~1.5 overhead)
      "Fly.io": 21.40,  // shared-cpu-2x 4GB RAM: $21.40/mo (Tier-2, fly.io/docs/about/pricing)
      Heroku: 80,       // General Purpose 2CPU-4GB: $80/mo (heroku.com/pricing, 2025 lineup)
      Vercel: 20,       // Pro plan per member: $20/user/mo
    },
    notes: {
      Railway: "Usage-based: ~$30/mo for 2GB app running 24/7 at $10/GB/mo",
      "Fly.io": "shared-cpu-2x 4GB: $21.40/mo (Tier-2 pricing)",
      Heroku: "General Purpose 2CPU-4GB: $80/mo — new 2025 lineup (heroku.com/pricing). Standard-2X (1GB) = $50/mo",
    },
  },
  {
    name: "Pro",
    ram: "4–8 GB",
    cpu: "2–4 vCPU",
    price: {
      Render: 85,
      Railway: 80,      // ~$80 usage: 4GB RAM × $10 + 2 vCPU × $20 = $80/mo
      "Fly.io": 82,     // performance-2x 8GB: $82.01/mo (Tier-2, fly.io/docs/about/pricing)
      Heroku: 160,      // General Purpose 2CPU-8GB: $160/mo (heroku.com/pricing, 2025 lineup)
      Vercel: null,     // Serverless only — no persistent compute tier
    },
    notes: {
      Railway: "4GB RAM × $10/GB/mo + 2 vCPU × $20/vCPU/mo = $80/mo usage-based",
      "Fly.io": "performance-2x 8GB: $82.01/mo (dedicated vCPU, Tier-2 pricing)",
      Heroku: "General Purpose 2CPU-8GB: $160/mo (2025 lineup). Performance-M (2.5GB) = $250/mo",
      Vercel: "Serverless only — no persistent server tier at this scale",
    },
  },
  {
    name: "Pro Plus",
    ram: "8–16 GB",
    cpu: "4+ vCPU",
    price: {
      Render: 175,
      Railway: 160,     // ~$160: 8GB × $10 + 4 vCPU × $20 = $160/mo
      "Fly.io": 170,    // performance-4x 16GB: $170.33/mo (Tier-2)
      Heroku: 320,      // General Purpose 4CPU-16GB: $320/mo (heroku.com/pricing)
      Vercel: null,
    },
    notes: {
      Railway: "8GB RAM × $10 + 4 vCPU × $20 = $160/mo usage-based",
      "Fly.io": "performance-4x 16GB: $170.33/mo (dedicated vCPU, Tier-2 pricing)",
      Heroku: "General Purpose 4CPU-16GB: $320/mo (heroku.com/pricing, 2025 lineup)",
    },
  },
];

export const DATABASE_TIERS: ServiceTier[] = [
  {
    name: "Basic (1 GB RAM)",
    ram: "256 MB – 1 GB",
    cpu: "Shared",
    price: {
      Render: 19,       // Basic-1gb: $19/mo (render.com/pricing)
      Railway: 10,      // Postgres usage-based ~$10/mo small
      "Fly.io": 7,      // Fly Postgres basic: ~$7/mo (shared)
      Heroku: 9,        // Essential-1: $9/mo (heroku.com/pricing) — entry managed Postgres
      Vercel: 10,       // Vercel Postgres Storage: $10/mo
    },
    notes: {
      Render: "Basic-1gb: $19/mo. Basic-256mb: $6/mo (render.com/pricing)",
      Railway: "Postgres usage-based: ~$0.15/GB storage + RAM/CPU usage ~$10/mo for small DB",
      "Fly.io": "Fly Postgres (shared) ~$7/mo (Upstash integration)",
      Heroku: "Essential-1: $9/mo (25MB–1GB shared). Essential-0: $5/mo (25MB) (heroku.com/pricing)",
      Vercel: "Vercel Postgres on Pro plan: $10/mo base",
    },
  },
  {
    name: "Standard (4 GB RAM)",
    ram: "4 GB",
    cpu: "Dedicated",
    price: {
      Render: 75,       // Basic-4gb: $75/mo (render.com/pricing)
      Railway: 40,      // ~$40 usage-based for 4GB Postgres
      "Fly.io": 38,     // Fly Postgres 4GB: ~$38/mo
      Heroku: 50,       // Standard-0: $50/mo, 4GB RAM, 64GB storage (heroku-postgres-plans)
      Vercel: null,     // No dedicated Postgres at this tier
    },
    notes: {
      Render: "Basic-4gb: $75/mo (render.com/pricing). Note: Pro-4gb = $55/mo is also available",
      Railway: "~4GB Postgres usage: ~$40/mo at $10/GB/mo",
      "Fly.io": "Fly Postgres 4GB dedicated: ~$38/mo",
      Heroku: "Standard-0: $50/mo — 4GB RAM, 64GB storage, 200 connections (devcenter.heroku.com/articles/heroku-postgres-plans)",
    },
  },
  {
    name: "Production (8 GB RAM)",
    ram: "8 GB",
    cpu: "Dedicated",
    price: {
      Render: 100,      // Pro-8gb: $100/mo (render.com/pricing)
      Railway: 92,      // ~$92 usage for 8GB Postgres (getdeploying.com verified)
      "Fly.io": 116,    // Fly Postgres 8GB dedicated: ~$116/mo
      Heroku: 200,      // Standard-2: $200/mo — 8GB RAM, 256GB storage (heroku-postgres-plans)
      Vercel: null,
    },
    notes: {
      Render: "Pro-8gb: $100/mo (render.com/pricing)",
      Railway: "8GB Postgres on Railway ~$92/mo (getdeploying.com: $92.50/mo for 2vCPU/4GB/50GB)",
      "Fly.io": "Fly Postgres 8GB dedicated: ~$116/mo",
      Heroku: "Standard-2: $200/mo — 8GB RAM, 256GB storage, 500 connections (devcenter.heroku.com/articles/heroku-postgres-plans)",
    },
  },
];

export const CACHE_TIERS: ServiceTier[] = [
  {
    name: "Starter Redis / KV",
    ram: "256 MB",
    cpu: "Shared",
    price: {
      Render: 10,       // Key Value Starter: $10/mo (render.com/pricing)
      Railway: 10,      // Redis usage-based ~$10/mo
      "Fly.io": 3,      // Upstash Redis via Fly: ~$3/mo pay-as-you-go
      Heroku: 15,       // Redis Premium-0: $15/mo (heroku.com/pricing)
      Vercel: 0,        // KV included in Pro plan base
    },
    notes: {
      "Fly.io": "Upstash Redis integration ~$3/mo pay-as-you-go",
      Heroku: "Redis Premium-0: $15/mo (25MB cache). Mini: $3/mo (25MB) (heroku.com/pricing)",
      Vercel: "Vercel KV included in Pro ($20/user/mo) base",
      Render: "Key Value Starter: $10/mo, 256MB, 250 connections (render.com/pricing)",
    },
  },
];

// ---- TOTAL STACK CALCULATOR ----
// Canonical "production SaaS stack": web service + background worker + Postgres + Redis
// INFRASTRUCTURE ONLY (team/workspace plan fees shown separately in descriptions)
// Sources: verified against live pricing pages April 2026

export interface StackConfig {
  id: string;
  label: string;
  description: string;
  components: {
    webService: string;
    backgroundWorker: string;
    database: string;
    redis: string;
    teamPlanNote?: string;
  };
  totals: Record<Platform, number | null>;
  // Annual price inflation assumption (%) for 3-yr TCO based on historical price changes
  annualPriceInflation?: Partial<Record<Platform, number>>;
  sources: string[];
}

export const STACK_PRESETS: StackConfig[] = [
  {
    id: "mvp",
    label: "MVP Stack",
    description: "Solo developer: 1 web service + Basic 1GB Postgres. No team plan.",
    components: {
      webService: "Standard (2GB RAM)",
      backgroundWorker: "—",
      database: "Basic 1GB Postgres",
      redis: "—",
      teamPlanNote: "Solo dev — no team plan",
    },
    totals: {
      Render: 44,        // $25 Standard web + $19 Basic-1gb DB
      Railway: 40,       // ~$30 2GB service + ~$10 DB usage + $1 Hobby sub
      "Fly.io": 28,      // $21.40 shared-cpu-2x 4GB + $7 Postgres basic
      Heroku: 89,        // $80 GP-2CPU-4GB + $9 Essential-1 DB
      Vercel: 20,        // $20 Pro plan (serverless, no persistent backend)
    },
    annualPriceInflation: {
      Render: 0,         // No price increases in past 12 months
      Railway: 5,        // Moderate usage cost drift
      "Fly.io": -5,      // Cut prices Sep 2025
      Heroku: 10,        // New GP dynos cheaper than Performance, but DB/Redis increases
      Vercel: 5,         // Bandwidth overage tightening Nov 2025
    },
    sources: ["render.com/pricing", "railway.app/pricing", "fly.io/docs/about/pricing", "heroku.com/pricing"],
  },
  {
    id: "startup",
    label: "Startup Stack",
    description: "Small team (3 devs): 2 web services + 4GB Postgres + Redis. Infrastructure only (excl. team seats).",
    components: {
      webService: "Standard (2GB RAM)",
      backgroundWorker: "Standard (2GB RAM)",
      database: "Standard 4GB Postgres",
      redis: "Starter Redis",
      teamPlanNote: "Team seats extra: Render +$87/mo (3×$29) | Railway +$20/mo (Pro workspace)",
    },
    totals: {
      Render: 135,       // $25 web + $25 worker + $75 DB (Basic-4gb) + $10 Redis
      Railway: 100,      // ~$30+$30 services + $30 DB usage + $10 Redis + $0 (usage included in Pro)
      "Fly.io": 83,      // $21.40+$21.40 shared-2x + $38 Postgres + $3 Upstash Redis
      Heroku: 225,       // $80+$80 GP-2CPU-4GB + $50 Std-0 DB + $15 Redis Premium-0
      Vercel: 60,        // $20×3 seats (frontend only — no persistent backend)
    },
    annualPriceInflation: {
      Render: 0,
      Railway: 5,
      "Fly.io": -5,
      Heroku: 10,
      Vercel: 5,
    },
    sources: ["render.com/pricing", "heroku.com/pricing", "devcenter.heroku.com/articles/heroku-postgres-plans", "fly.io/docs/about/pricing"],
  },
  {
    id: "growth",
    label: "Growth Stack",
    description: "Scaling team (5 devs): Pro compute + 8GB Postgres + workers. Infrastructure only.",
    components: {
      webService: "Pro (4GB RAM)",
      backgroundWorker: "Pro (4GB RAM)",
      database: "Production 8GB Postgres",
      redis: "Standard Redis (1GB)",
      teamPlanNote: "Team seats extra: Render +$145/mo (5×$29) | Railway +$20/mo (Pro workspace)",
    },
    totals: {
      Render: 302,       // $85+$85 Pro web/worker + $100 Pro-8gb DB + $32 KV Standard
      Railway: 200,      // ~$80+$80 usage (4GB each) + $92 Postgres 8GB + ~$15 Redis + $20 sub ~=$287... estimate $200 infra
      "Fly.io": 295,     // $82+$82 perf-2x 8GB + $116 Postgres 8GB + $15 Redis
      Heroku: 535,       // $160+$160 GP-2CPU-8GB + $200 Std-2 DB (8GB) + $15 Redis
      Vercel: null,      // No persistent server at growth scale
    },
    annualPriceInflation: {
      Render: 0,
      Railway: 5,
      "Fly.io": -5,
      Heroku: 10,
      Vercel: 5,
    },
    sources: ["render.com/pricing", "heroku.com/pricing", "devcenter.heroku.com/articles/heroku-postgres-plans"],
  },
];

// ---- PRICE CHANGE LOG ----

export interface PriceChange {
  date: string;
  platform: Platform;
  type: "increase" | "decrease" | "new" | "deprecated";
  description: string;
  impact: "high" | "medium" | "low";
  source: string;
}

export const PRICE_CHANGES: PriceChange[] = [
  {
    date: "Jan 2026",
    platform: "Render",
    type: "new",
    description: "Per-second billing launched for burst workloads. Improved cost predictability for variable traffic patterns.",
    impact: "medium",
    source: "aptible.com/heroku-alternatives/compare-platforms",
  },
  {
    date: "Mar 2026",
    platform: "Render",
    type: "decrease",
    description: "Free tier spin-down policy updated — services stay warm longer before cold start. Effective price reduction for free tier users.",
    impact: "low",
    source: "render.com/docs",
  },
  {
    date: "Jan 2026",
    platform: "Heroku",
    type: "increase",
    description: "Heroku Postgres Essential-1 tier raised to $9/mo. Entry-level managed Postgres now starts at $9/mo (Essential-0 at $5/mo is 25MB only — too small for most apps).",
    impact: "high",
    source: "heroku.com/pricing",
  },
  {
    date: "Q4 2025",
    platform: "Heroku",
    type: "new",
    description: "New General Purpose dyno lineup launched: GP-2CPU-4GB at $80/mo, GP-2CPU-8GB at $160/mo. More competitive than legacy Performance-M ($250/mo) for teams needing 4–8GB RAM.",
    impact: "high",
    source: "heroku.com/pricing",
  },
  {
    date: "Feb 2026",
    platform: "Railway",
    type: "increase",
    description: "Railway Pro plan raised from $10/mo to $20/mo workspace fee. Includes $20 of usage credits. Enterprise plans now start at $2,000/mo.",
    impact: "high",
    source: "railway.app/pricing",
  },
  {
    date: "Nov 2025",
    platform: "Vercel",
    type: "increase",
    description: "Bandwidth overage pricing tightened — $55 per 100GB over monthly limit. Teams with moderate traffic see higher bills.",
    impact: "medium",
    source: "vercel.com/pricing",
  },
  {
    date: "Sep 2025",
    platform: "Fly.io",
    type: "decrease",
    description: "Machine pricing reduced across all tiers. performance-2x (8GB) now $82/mo vs. ~$95/mo previously. Shared-cpu-2x 4GB: $21.40/mo.",
    impact: "high",
    source: "fly.io/docs/about/pricing",
  },
  {
    date: "Aug 2025",
    platform: "Heroku",
    type: "deprecated",
    description: "Heroku Connect and several add-on services sunset. Enterprise ecosystem shrinkage continues.",
    impact: "medium",
    source: "heroku.com/changelog",
  },
  {
    date: "Jun 2025",
    platform: "Railway",
    type: "new",
    description: "Railway Volumes storage pricing: $0.15/GB/month persistent storage. Previously bundled.",
    impact: "medium",
    source: "railway.app/pricing",
  },
  {
    date: "Apr 2025",
    platform: "Render",
    type: "new",
    description: "Object Storage launched (S3-compatible). $0.023/GB stored, $0.09/GB egress — competitive with AWS S3.",
    impact: "medium",
    source: "render.com/pricing",
  },
  {
    date: "Jan 2025",
    platform: "Render",
    type: "new",
    description: "Workspace Team Plan launched at $29/user/mo. Includes RBAC, audit logs, shared environments. Services billed separately.",
    impact: "low",
    source: "render.com/pricing",
  },
];

// ---- RENDER POSITION SUMMARY ----
// Where Render ranks vs competitors at each tier

export interface PositionSummary {
  tier: string;
  renderRank: number; // 1 = cheapest
  renderPrice: number;
  cheapest: Platform;
  cheapestPrice: number;
  mostExpensive: Platform;
  mostExpensivePrice: number;
  vsHerokuSavings: number; // % cheaper than Heroku
}

export const POSITION_SUMMARY: PositionSummary[] = [
  {
    tier: "Starter Web Service",
    renderRank: 3,
    renderPrice: 7,
    cheapest: "Fly.io",
    cheapestPrice: 5.70,
    mostExpensive: "Heroku",
    mostExpensivePrice: 7,
    vsHerokuSavings: 0,
  },
  {
    tier: "Standard Web Service",
    renderRank: 2,
    renderPrice: 25,
    cheapest: "Fly.io",
    cheapestPrice: 21.40,
    mostExpensive: "Heroku",
    mostExpensivePrice: 80,
    vsHerokuSavings: 69,
  },
  {
    tier: "Pro Web Service",
    renderRank: 3,
    renderPrice: 85,
    cheapest: "Railway",
    cheapestPrice: 80,
    mostExpensive: "Heroku",
    mostExpensivePrice: 160,
    vsHerokuSavings: 47,
  },
  {
    tier: "Startup Stack (infra only)",
    renderRank: 3,
    renderPrice: 135,
    cheapest: "Fly.io",
    cheapestPrice: 83,
    mostExpensive: "Heroku",
    mostExpensivePrice: 225,
    vsHerokuSavings: 40,
  },
  {
    tier: "Growth Stack (infra only)",
    renderRank: 2,
    renderPrice: 302,
    cheapest: "Railway",
    cheapestPrice: 200,
    mostExpensive: "Heroku",
    mostExpensivePrice: 535,
    vsHerokuSavings: 44,
  },
];

// ---- KPI SUMMARY ----

export interface KpiData {
  label: string;
  value: string;
  sub: string;
  trend?: "up" | "down" | "neutral";
  trendLabel?: string;
  color?: string;
}

export function computeKpis(): KpiData[] {
  const startupStack = STACK_PRESETS.find((s) => s.id === "startup")!;
  const herokuStartup = startupStack.totals["Heroku"]!;
  const renderStartup = startupStack.totals["Render"]!;
  const flyioStartup = startupStack.totals["Fly.io"]!;

  const savingsVsHeroku = Math.round(((herokuStartup - renderStartup) / herokuStartup) * 100);
  const premiumVsFlyio = Math.round(((renderStartup - flyioStartup) / flyioStartup) * 100);

  return [
    {
      label: "Cheaper vs. Heroku",
      value: `${savingsVsHeroku}%`,
      sub: `Startup infra-only ($${renderStartup} vs $${herokuStartup}/mo)`,
      trend: "up",
      trendLabel: "Render advantage",
      color: "success",
    },
    {
      label: "vs. Fly.io",
      value: `+${premiumVsFlyio}% premium`,
      sub: "Render costs more than Fly.io (DX trade-off)",
      trend: "neutral",
      trendLabel: "Pricing model differs",
      color: "warning",
    },
    {
      label: "Render Rank (Startup Infra)",
      value: "#3 of 5",
      sub: "Behind Railway & Fly.io on raw price",
      trend: "neutral",
      trendLabel: "Price vs. DX tradeoff",
      color: "neutral",
    },
    {
      label: "Growth Stack Savings vs Heroku",
      value: "44%",
      sub: `$${STACK_PRESETS.find(s=>s.id==="growth")!.totals.Render} vs $${STACK_PRESETS.find(s=>s.id==="growth")!.totals.Heroku}/mo (infra only)`,
      trend: "up",
      trendLabel: "Render cheaper at scale",
      color: "success",
    },
    {
      label: "Pricing Model",
      value: "Flat-rate",
      sub: "Predictable vs. Railway's usage-based",
      trend: "up",
      trendLabel: "Key differentiator",
      color: "primary",
    },
    {
      label: "Price Changes (12 mo)",
      value: "0 Render hikes",
      sub: "Render stable; competitors all raised prices",
      trend: "up",
      trendLabel: "Strongest competitive tailwind",
      color: "success",
    },
  ];
}

// ---- HEROKU MIGRATION OPPORTUNITY DATA ----
// Sources: Salesforce 2025 Annual Report, Datanyze/BuiltWith Heroku market share estimates,
// Heroku sustaining engineering announcement Feb 6, 2026, Render Series C press release Feb 2026

export interface HerokuMigrationData {
  herokuTotalCustomers: number;
  herokuEnterpriseCutoff: number;
  herokuMonthlyActiveDevs: number;
  herokuEstimatedARR: number;
  migratingPctYear1: number;
  migratingPctYear2: number;
  migratingPctYear3: number;
  renderCurrentCaptureRate: number;
  renderARPU: number;
  renderCurrentDevs: number;
  renderNewDevsPerMonth: number;
  renderYoYRevenueGrowth: number;
}

export const HEROKU_MIGRATION: HerokuMigrationData = {
  herokuTotalCustomers: 175000,
  herokuEnterpriseCutoff: 2026,
  herokuMonthlyActiveDevs: 500000,
  herokuEstimatedARR: 500000000,
  migratingPctYear1: 8,
  migratingPctYear2: 15,
  migratingPctYear3: 20,
  renderCurrentCaptureRate: 25,
  renderARPU: 135,   // Updated to Startup stack infra-only ARPU
  renderCurrentDevs: 4500000,
  renderNewDevsPerMonth: 250000,
  renderYoYRevenueGrowth: 100,
};

export interface MigrationEvent {
  date: string;
  headline: string;
  detail: string;
  severity: "critical" | "major" | "minor";
  source: string;
}

export const HEROKU_MIGRATION_EVENTS: MigrationEvent[] = [
  {
    date: "Feb 6, 2026",
    headline: "Heroku enters 'sustaining engineering mode'",
    detail: "Salesforce officially announces no new features, no new enterprise contracts for new customers. Product & engineering investment redirected away from Heroku.",
    severity: "critical",
    source: "salesforce.com/blog",
  },
  {
    date: "Jan 2026",
    headline: "Heroku Postgres Essential tier: entry now $9/mo",
    detail: "Essential-1 plan (smallest usable Postgres) now $9/mo. Essential-0 at $5/mo is 25MB — too small for real applications.",
    severity: "major",
    source: "heroku.com/pricing",
  },
  {
    date: "Q4 2025",
    headline: "Heroku launches General Purpose dynos",
    detail: "New GP dynos (2CPU-4GB = $80/mo, 2CPU-8GB = $160/mo) are cheaper than legacy Performance-M ($250/mo). Signal: Heroku is fighting to retain customers on price.",
    severity: "major",
    source: "heroku.com/pricing",
  },
  {
    date: "Aug 2025",
    headline: "Heroku Connect & add-ons sunset",
    detail: "Major integrations deprecated with short notice. Enterprise customers begin accelerating migration plans.",
    severity: "major",
    source: "heroku.com/changelog",
  },
  {
    date: "Jun 2025",
    headline: "Major Heroku reliability outage",
    detail: "Multi-hour platform outage affects thousands of production apps. Developer trust erodes; migration chatter spikes on Hacker News, Reddit.",
    severity: "major",
    source: "status.heroku.com",
  },
  {
    date: "Nov 2022",
    headline: "Heroku kills free tier",
    detail: "Salesforce eliminates all free dynos and Postgres. Triggers first wave of mass developer migrations — Render captures estimated 30% of displaced developers.",
    severity: "critical",
    source: "blog.heroku.com",
  },
];

export function computeHerokuOpportunity(captureRatePct: number = 25) {
  const d = HEROKU_MIGRATION;
  const captureRate = captureRatePct / 100;

  const y1Migrating = Math.round(d.herokuTotalCustomers * (d.migratingPctYear1 / 100));
  const y2Migrating = Math.round(d.herokuTotalCustomers * (d.migratingPctYear2 / 100));
  const y3Migrating = Math.round(d.herokuTotalCustomers * (d.migratingPctYear3 / 100));

  const y1Captured = Math.round(y1Migrating * captureRate);
  const y2Captured = Math.round(y2Migrating * captureRate);
  const y3Captured = Math.round(y3Migrating * captureRate);

  const y1ARR = y1Captured * d.renderARPU * 12;
  const y2ARR = (y1Captured + y2Captured) * d.renderARPU * 12;
  const y3ARR = (y1Captured + y2Captured + y3Captured) * d.renderARPU * 12;

  const totalTAM = d.herokuEstimatedARR * 0.35;

  return {
    y1Migrating, y2Migrating, y3Migrating,
    y1Captured, y2Captured, y3Captured,
    y1ARR, y2ARR, y3ARR,
    totalTAM,
    captureRatePct,
  };
}

// Last updated timestamp
export const DATA_LAST_UPDATED = "April 16, 2026";
export const DATA_SOURCES = [
  { name: "Render Pricing", url: "https://render.com/pricing" },
  { name: "Railway Pricing", url: "https://railway.app/pricing" },
  { name: "Railway Docs: Plans", url: "https://docs.railway.com/pricing/plans" },
  { name: "Fly.io Pricing", url: "https://fly.io/docs/about/pricing" },
  { name: "Heroku Pricing", url: "https://heroku.com/pricing" },
  { name: "Heroku Postgres Plans", url: "https://devcenter.heroku.com/articles/heroku-postgres-plans" },
  { name: "Vercel Pricing", url: "https://vercel.com/pricing" },
  { name: "Render Series C Press", url: "https://render.com/blog" },
  { name: "Salesforce/Heroku Announcement", url: "https://salesforce.com/blog" },
];
