import { GoogleGenAI } from '@google/genai';
import { LlmProvider } from './llm-provider.interface';

export class GeminiProvider implements LlmProvider {
  private readonly ai: GoogleGenAI;
  private readonly modelName: string;

  constructor(apiKey: string, modelName = 'gemini-2.5-flash') {
    this.ai = new GoogleGenAI({ apiKey });
    this.modelName = modelName;
  }

  async generateText(prompt: string): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: this.modelName,
      contents: prompt,
    });
    return response.text || '';
  }
}