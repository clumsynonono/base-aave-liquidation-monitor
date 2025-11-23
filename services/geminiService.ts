import { GoogleGenAI, Type } from '@google/genai';
import { LiquidationEvent, GeminiAnalysis } from '../types';

export const analyzeLiquidation = async (event: LiquidationEvent): Promise<GeminiAnalysis> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    作为一位DeFi风险控制专家，请分析以下发生在Base链上的Aave V3真实清算事件。
    
    事件详情:
    - 交易哈希: ${event.txHash} (Base Network)
    - 抵押品: ${event.collateralAmount} ${event.collateralAsset}
    - 债务: ${event.debtAmount} ${event.debtAsset}
    - 估算清算价值: $${event.liquidatedValueUSD.toLocaleString()}
    - 时间: ${new Date(event.timestamp).toLocaleString()}

    请提供JSON格式的分析，包含以下字段：
    1. riskLevel: 风险等级 (LOW, MEDIUM, HIGH, CRITICAL)，基于金额大小和资产类型。
    2. summary: 一句简短的事件总结 (中文)。
    3. cause: 推测清算原因 (例如：ETH价格波动或稳定币脱锚)。
    4. strategy: 此时对被清算用户的建议。
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskLevel: { type: Type.STRING, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
            summary: { type: Type.STRING },
            cause: { type: Type.STRING },
            strategy: { type: Type.STRING }
          },
          required: ['riskLevel', 'summary', 'cause', 'strategy']
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as GeminiAnalysis;
    }
    
    throw new Error("No response text");
  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return {
      riskLevel: 'MEDIUM',
      summary: '无法连接AI服务进行详细分析。',
      cause: '数据分析服务暂时不可用。',
      strategy: '请手动检查抵押率。'
    };
  }
};