export type AssetType = string;

export interface LiquidationEvent {
  id: string;
  timestamp: number;
  txHash: string;
  borrower: string;
  liquidator: string;
  collateralAsset: AssetType;
  debtAsset: AssetType;
  collateralAmount: number;
  debtAmount: number;
  liquidatedValueUSD: number;
  blockNumber: number;
  status: 'PENDING' | 'CONFIRMED';
}

export interface ChartDataPoint {
  time: string;
  value: number;
  count: number;
}

export interface GeminiAnalysis {
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  summary: string;
  cause: string;
  strategy: string;
}