import React from 'react';
import { LiquidationEvent } from '../types';

interface LiveFeedItemProps {
  event: LiquidationEvent;
  onClick: (event: LiquidationEvent) => void;
}

export const LiveFeedItem: React.FC<LiveFeedItemProps> = ({ event, onClick }) => {
  const isWhale = event.liquidatedValueUSD > 10000;

  return (
    <div 
      onClick={() => onClick(event)}
      className={`
        group flex items-center justify-between p-4 mb-2 rounded-lg 
        border-l-4 cursor-pointer transition-all duration-200 animate-fade-in
        hover:bg-base-border
        ${isWhale ? 'bg-indigo-900/20 border-indigo-500' : 'bg-base-card border-base-border'}
      `}
    >
      <div className="flex items-center gap-4">
        <div className="flex flex-col">
          <span className="text-xs text-gray-500 font-mono">
            {new Date(event.timestamp).toLocaleTimeString()}
          </span>
          <span className="text-xs text-base-blue font-mono bg-base-blue/10 px-1 rounded mt-1 w-fit">
            {event.txHash.substr(0, 6)}...
          </span>
        </div>
        
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-white font-bold">{event.collateralAmount.toFixed(4)}</span>
            <span className="text-xs bg-gray-700 px-1.5 py-0.5 rounded text-gray-200">{event.collateralAsset}</span>
          </div>
          <div className="text-xs text-gray-400">抵押品</div>
        </div>

        <div className="text-gray-600">→</div>

        <div className="flex flex-col">
           <div className="flex items-center gap-2">
            <span className="text-danger font-bold">{event.debtAmount.toFixed(4)}</span>
            <span className="text-xs bg-gray-700 px-1.5 py-0.5 rounded text-gray-200">{event.debtAsset}</span>
          </div>
          <div className="text-xs text-gray-400">偿还债务</div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="text-white font-mono font-bold">
            ${event.liquidatedValueUSD.toLocaleString()}
          </div>
          {isWhale && (
            <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-wide">
              WHALE ALERT 🐋
            </div>
          )}
        </div>
        <div className="text-gray-500 group-hover:text-base-blue transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </div>
  );
};