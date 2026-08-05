import { RTCProvider } from './RTCProvider';
import { DailyRTCProvider } from './DailyRTCProvider';

export class RTCService {
  private static provider: RTCProvider | null = null;
  private static initialized = false;

  static async initialize(): Promise<void> {
    if (this.initialized) return;

    // Use Daily.co as the RTC provider
    this.provider = new DailyRTCProvider();
    
    // In production, get API key from environment/config
    const apiKey = process.env.DAILY_API_KEY || 'mock-daily-api-key';
    
    await this.provider.initialize(apiKey);
    this.initialized = true;
  }

  static getProvider(): RTCProvider {
    if (!this.provider) {
      throw new Error('RTC Service not initialized. Call RTCService.initialize() first.');
    }
    return this.provider;
  }

  static async cleanup(): Promise<void> {
    if (this.provider) {
      await this.provider.cleanup();
      this.provider = null;
      this.initialized = false;
    }
  }
}