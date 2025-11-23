import { LiquidationEvent } from '../types';

const ASSETS = {
  WETH: 'WETH',
  cbETH: 'cbETH',
  USDC: 'USDC',
  USDbC: 'USDbC',
  DAI: 'DAI',
  AAVE: 'AAVE',
};

const ASSET_PRICES: Record<string, number> = {
  [ASSETS.WETH]: 2800,
  [ASSETS.cbETH]: 2950,
  [ASSETS.USDC]: 1,
  [ASSETS.USDbC]: 1,
  [ASSETS.DAI]: 1,
  [ASSETS.AAVE]: 90,
};

const randomAddress = () => `0x${Array(40).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join('')}`;
const randomTxHash = () => `0x${Array(64).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join('')}`;

export const generateLiquidationEvent = (): LiquidationEvent => {
  const assets = Object.values(ASSETS);
  const collateralAsset = assets[Math.floor(Math.random() * assets.length)];
  let debtAsset = assets[Math.floor(Math.random() * assets.length)];
  
  // Ensure debt is different from collateral and typically stable vs volatile pairs
  while (debtAsset === collateralAsset) {
    debtAsset = assets[Math.floor(Math.random() * assets.length)];
  }

  const isWhale = Math.random() > 0.95; // 5% chance of whale liquidation
  const baseAmount = Math.random() * 5;
  const multiplier = isWhale ? 100 : 1;
  
  const collateralAmount = parseFloat((baseAmount * multiplier).toFixed(4));
  const debtAmount = parseFloat((collateralAmount * 0.8 * (ASSET_PRICES[collateralAsset] / ASSET_PRICES[debtAsset])).toFixed(4));
  const valueUSD = collateralAmount * ASSET_PRICES[collateralAsset];

  return {
    id: Math.random().toString(36).substr(2, 9),
    timestamp: Date.now(),
    txHash: randomTxHash(),
    borrower: randomAddress(),
    liquidator: randomAddress(),
    collateralAsset,
    debtAsset,
    collateralAmount,
    debtAmount,
    liquidatedValueUSD: parseFloat(valueUSD.toFixed(2)),
    blockNumber: Math.floor(Date.now() / 1000), // Mock block number based on timestamp
    status: 'CONFIRMED'
  };
};