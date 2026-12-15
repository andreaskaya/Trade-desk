export const ASSET_IDS = ["XAUUSD", "BTCUSD", "EURUSD", "US100", "GBPUSD", "USDJPY"] as const;
export const TIMEFRAMES = ["M15", "H1", "H4", "D1"] as const;

export type AssetId = (typeof ASSET_IDS)[number];
export type Timeframe = (typeof TIMEFRAMES)[number];
export type Sentiment = "bullish" | "bearish" | "neutral";
export type DataSource = "live" | "sim";
export type Engine = "llm" | "rules";
export type Side = "long" | "short";

export interface Asset {
  id: AssetId;
  name: string;
  digits: number;
  pip: number;
  td: string;
  contract: number;
  quote: "USD" | "JPY";
  sim: { base: number; vol: number; weekend: boolean; usd: number; risk: number };
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface Series {
  candles: Candle[];
  source: DataSource;
  fetchedAt: number;
}

export interface Quote {
  asset: AssetId;
  price: number;
  changePct: number;
  volatility: number;
  source: DataSource;
  updatedAt: number;
}

export interface NewsItem {
  id: string;
  headline: string;
  summary: string;
  source: string;
  url: string | null;
  publishedAt: string;
  origin: DataSource;
}

export interface AssetImpact {
  asset: AssetId;
  score: number;
  direction: Sentiment;
}

export interface ScoredNews extends NewsItem {
  sentiment: Sentiment;
  impacts: AssetImpact[];
  sectors: string[];
  rationale: string;
  engine: Engine;
}

export type ZoneKind = "support" | "resistance" | "ob_bull" | "ob_bear" | "fvg_bull" | "fvg_bear";

export interface Zone {
  kind: ZoneKind;
  tf: Timeframe;
  low: number;
  high: number;
  time: number;
  touches?: number;
}

export interface TfBias {
  tf: Timeframe;
  bias: Sentiment;
  score: number;
  rsi: number;
}

export interface TradeSetup {
  side: Side;
  entry: number;
  stop: number;
  tp1: number;
  tp2: number;
  rr: number;
  rr2: number;
  confidence: number;
  thesis: string;
  invalidation: string;
  engine: Engine;
}

export interface Analysis {
  asset: AssetId;
  asOf: string;
  price: number;
  source: DataSource;
  engine: Engine;
  biases: TfBias[];
  bias: Sentiment;
  atr: number;
  levels: Zone[];
  setup: TradeSetup | null;
  noTrade: string | null;
  briefing: string;
  contrarian: string;
  warnings: string[];
}

export interface AnalyzeRequest {
  asset: AssetId;
  refresh?: boolean;
}

export interface AnalyzeResponse {
  analysis: Analysis;
  news: ScoredNews[];
}

export interface MarketResponse {
  asset: AssetId;
  tf: Timeframe;
  candles: Candle[];
  quotes: Quote[];
}

export type EventImpact = "high" | "medium" | "low";

export interface CalendarEvent {
  id: string;
  title: string;
  currency: string;
  time: string;
  impact: EventImpact;
  unit: string;
  forecast: number | null;
  previous: number | null;
  actual: number | null;
  history: number[];
  origin: DataSource;
}

export interface ExpectedMove {
  asset: AssetId;
  pips: number;
  ifBeat: "up" | "down";
}

export interface ScoredEvent extends CalendarEvent {
  moves: ExpectedMove[];
  note: string;
  engine: Engine;
}

export interface CalendarResponse {
  events: ScoredEvent[];
  source: DataSource;
  warnings: string[];
}

export type MistakeTag = "NO_STOP" | "POOR_RR" | "STOP_IGNORED" | "CUT_WINNER" | "OVERSIZED" | "REVENGE" | "OVERTRADING" | "OFF_SESSION";

export interface Trade {
  id: string;
  asset: AssetId;
  side: Side;
  openedAt: string;
  entry: number;
  stop: number | null;
  target: number | null;
  exit: number;
  lots: number;
  notes: string;
}

export interface AnalyzedTrade extends Trade {
  pnl: number;
  r: number | null;
  riskPct: number | null;
  session: string;
  tags: MistakeTag[];
  equity: number;
}

export interface EdgeRow {
  key: string;
  n: number;
  winRate: number;
  net: number;
  avgR: number | null;
}

export interface JournalStats extends EdgeRow {
  profitFactor: number | null;
  maxDrawdown: number;
}

export interface JournalReview {
  summary: string;
  strengths: string[];
  leaks: string[];
  rules: string[];
  engine: Engine;
}

export interface MatrixResponse {
  tf: Timeframe;
  values: (number | null)[][];
  samples: number;
  sources: Record<AssetId, DataSource>;
}
