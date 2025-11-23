import { ethers } from 'ethers';
import { LiquidationEvent } from '../types';

// Base Mainnet Public RPC
const RPC_URL = 'https://mainnet.base.org';

// Aave V3 Pool Proxy on Base
const POOL_ADDRESS = '0xA238Dd80C259a72e81d7e4664a9801593F98d1c5';

// ABI for LiquidationCall event
const ABI = [
  "event LiquidationCall(address indexed collateralAsset, address indexed debtAsset, address indexed user, uint256 debtToCover, uint256 liquidatedCollateralAmount, address liquidator, bool receiveAToken)"
];

// Token Mapping for Base (Address -> Info)
// Prices are hardcoded estimations for demo purposes as we don't have an Oracle API key here.
const TOKEN_MAP: Record<string, { symbol: string; decimals: number; price: number }> = {
  // WETH
  '0x4200000000000000000000000000000000000006': { symbol: 'WETH', decimals: 18, price: 2900 },
  // USDC
  '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913': { symbol: 'USDC', decimals: 6, price: 1 },
  // USDbC (Bridged)
  '0xd9aAEc86B65D86f6A7B5B1b0c42FFA531710b6CA': { symbol: 'USDbC', decimals: 6, price: 1 },
  // cbETH
  '0x2Ae3F1Ec7F1F5012CFEab0185bfc7aa3cf0DEc22': { symbol: 'cbETH', decimals: 18, price: 3100 },
  // DAI
  '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb': { symbol: 'DAI', decimals: 18, price: 1 },
  // AAVE
  '0x4e65fE4DbA92790696d040ac24Aa414708F5c0AB': { symbol: 'AAVE', decimals: 18, price: 95 },
  // EURC
  '0x60a3E35Cc302bFA443010C1eC814d48884ebD4b5': { symbol: 'EURC', decimals: 6, price: 1.08 },
};

const getTokenInfo = (address: string) => {
  const normalized = address.toLowerCase();
  // Find key case-insensitive
  const key = Object.keys(TOKEN_MAP).find(k => k.toLowerCase() === normalized);
  if (key) return TOKEN_MAP[key];
  
  // Fallback for unknown tokens
  return { symbol: `${address.slice(0, 4)}..${address.slice(-2)}`, decimals: 18, price: 0 };
};

export const setupBlockchainListener = async (
  onEvent: (event: LiquidationEvent) => void,
  onHistoryLoaded: (events: LiquidationEvent[]) => void,
  onError: (error: string) => void
) => {
  try {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(POOL_ADDRESS, ABI, provider);

    // 1. Get History (Last 5000 blocks ~ 2.5 hours on Base)
    const currentBlock = await provider.getBlockNumber();
    const fromBlock = currentBlock - 5000;
    
    // Filter: LiquidationCall
    const filter = contract.filters.LiquidationCall();
    const logs = await contract.queryFilter(filter, fromBlock);
    
    const processedHistory = await Promise.all(logs.map(async (log) => {
      // @ts-ignore - Ethers types are tricky in pure JS/TS without full compilation
      return processLog(log, await log.getBlock());
    }));

    // Sort descending by time
    onHistoryLoaded(processedHistory.reverse());

    // 2. Subscribe to new events
    contract.on('LiquidationCall', async (...args) => {
      const eventPayload = args[args.length - 1]; // The EventLog object
      const block = await eventPayload.getBlock();
      const event = processLog(eventPayload, block);
      onEvent(event);
    });

    return () => {
      contract.removeAllListeners();
    };

  } catch (err: any) {
    console.error("Blockchain Error:", err);
    onError(err.message || "Failed to connect to Base RPC");
    return () => {};
  }
};

const processLog = (log: any, block: any): LiquidationEvent => {
  const { collateralAsset, debtAsset, user, debtToCover, liquidatedCollateralAmount, liquidator } = log.args;
  
  const collateralInfo = getTokenInfo(collateralAsset);
  const debtInfo = getTokenInfo(debtAsset);

  const collateralFloat = parseFloat(ethers.formatUnits(liquidatedCollateralAmount, collateralInfo.decimals));
  const debtFloat = parseFloat(ethers.formatUnits(debtToCover, debtInfo.decimals));
  
  // Estimate USD Value
  const estimatedValue = collateralFloat * collateralInfo.price;

  return {
    id: log.transactionHash + log.index,
    timestamp: block.timestamp * 1000,
    txHash: log.transactionHash,
    borrower: user,
    liquidator: liquidator,
    collateralAsset: collateralInfo.symbol,
    debtAsset: debtInfo.symbol,
    collateralAmount: collateralFloat,
    debtAmount: debtFloat,
    liquidatedValueUSD: estimatedValue > 0 ? parseFloat(estimatedValue.toFixed(2)) : 0,
    blockNumber: log.blockNumber,
    status: 'CONFIRMED'
  };
};