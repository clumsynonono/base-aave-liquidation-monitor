import React, { useEffect, useState } from 'react';
import { LiquidationEvent, GeminiAnalysis } from '../types';
import { analyzeLiquidation } from '../services/geminiService';

interface AnalysisModalProps {
  event: LiquidationEvent | null;
  onClose: () => void;
}

export const AnalysisModal: React.FC<AnalysisModalProps> = ({ event, onClose }) => {
  const [analysis, setAnalysis] = useState<GeminiAnalysis | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (event) {
      setLoading(true);
      setAnalysis(null);
      analyzeLiquidation(event)
        .then(setAnalysis)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [event]);

  if (!event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#1A1F26] w-full max-w-2xl rounded-2xl border border-base-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 border-b border-base-border flex justify-between items-start bg-base-dark">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <span className="text-base-blue">✦</span> Gemini 智能分析
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              交易哈希: <span className="font-mono text-gray-300">{event.txHash}</span>
            </p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-base-dark p-4 rounded-lg border border-base-border">
              <p className="text-xs text-gray-500 uppercase">被清算资产</p>
              <p className="text-lg font-bold text-white mt-1">
                {event.collateralAmount.toFixed(4)} <span className="text-base-blue">{event.collateralAsset}</span>
              </p>
            </div>
            <div className="bg-base-dark p-4 rounded-lg border border-base-border">
              <p className="text-xs text-gray-500 uppercase">价值 (USD)</p>
              <p className="text-lg font-bold text-white mt-1">
                ${event.liquidatedValueUSD.toLocaleString()}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="w-8 h-8 border-4 border-base-blue border-t-transparent rounded-full animate-spin"></div>
              <p className="text-base-blue animate-pulse">Gemini 正在分析链上数据...</p>
            </div>
          ) : analysis ? (
            <div className="space-y-6 animate-fade-in">
              <div className="flex items-center gap-4">
                 <span className={`
                    px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide
                    ${analysis.riskLevel === 'CRITICAL' || analysis.riskLevel === 'HIGH' ? 'bg-danger/20 text-danger border border-danger/50' : 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/50'}
                 `}>
                   风险等级: {analysis.riskLevel}
                 </span>
              </div>

              <div>
                <h3 className="text-gray-300 font-semibold mb-2">事件摘要</h3>
                <p className="text-gray-400 leading-relaxed bg-base-dark p-4 rounded-lg border border-base-border">
                  {analysis.summary}
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                 <div>
                    <h3 className="text-gray-300 font-semibold mb-2 flex items-center gap-2">
                       🔍 原因推测
                    </h3>
                    <p className="text-sm text-gray-400 leading-relaxed">
                       {analysis.cause}
                    </p>
                 </div>
                 <div>
                    <h3 className="text-gray-300 font-semibold mb-2 flex items-center gap-2">
                       🛡️ 策略建议
                    </h3>
                    <p className="text-sm text-gray-400 leading-relaxed">
                       {analysis.strategy}
                    </p>
                 </div>
              </div>
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">无法获取分析结果</div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-base-dark border-t border-base-border text-xs text-gray-500 flex justify-between">
            <span>Powered by Gemini 2.5 Flash</span>
            <span>Base Network Mock Data Environment</span>
        </div>
      </div>
    </div>
  );
};