import { RTCProvider, RTCRoom, RTCParticipant, RTCCallMetadata, RTCProviderCallbacks } from './RTCProvider';

// Daily.co SDK import (replace with actual SDK)
// import DailyIframe from '@daily-co/react-native-daily-js';

// Mock Daily.co client for development - replace with real SDK
class DailyCallObject {
  private participants: Map<string, any> = new Map();
  private room: any = null;
  private callbacks: Map<string, Function> = new Map();
  private localParticipant: any = null;

  async join(options: any): Promise<any> {
    console.log('[DAILY SDK] Joining room:', options.url);
    
    this.room = {
      name: options.url.split('/').pop(),
      url: options.url,
      id: `room_${Date.now()}`
    };

    // Create local participant
    this.localParticipant = {
      session_id: `local_${Date.now()}`,
      user_id: options.userName || 'unknown',
      local: true,
      audio: true,
      video: !options.startVideoOff,
      joined_at: new Date().toISOString(),
      tracks: {
        audio: { state: 'playable' },
        video: { state: options.startVideoOff ? 'off' : 'playable' }
      }
    };

    this.participants.set(this.localParticipant.session_id, this.localParticipant);

    // Simulate join event
    setTimeout(() => {
      this.callbacks.get('participant-joined')?.({
        participant: this.localParticipant
      });
    }, 100);

    return this.localParticipant;
  }

  async leave(): Promise<void> {
    console.log('[DAILY SDK] Leaving room');
    
    if (this.localParticipant) {
      this.callbacks.get('participant-left')?.({
        participant: this.localParticipant
      });
    }

    this.participants.clear();
    this.room = null;
    this.localParticipant = null;
  }

  async destroy(): Promise<void> {
    console.log('[DAILY SDK] Destroying call object');
    await this.leave();
    this.callbacks.clear();
  }

  async setLocalAudio(enabled: boolean): Promise<void> {
    console.log('[DAILY SDK] Set local audio:', enabled);
    if (this.localParticipant) {
      this.localParticipant.audio = enabled;
      this.localParticipant.tracks.audio.state = enabled ? 'playable' : 'off';
      
      this.callbacks.get('track-stopped')?.({
        participant: this.localParticipant,
        track: { kind: 'audio', state: enabled ? 'playable' : 'off' }
      });
    }
  }

  async setLocalVideo(enabled: boolean): Promise<void> {
    console.log('[DAILY SDK] Set local video:', enabled);
    if (this.localParticipant) {
      this.localParticipant.video = enabled;
      this.localParticipant.tracks.video.state = enabled ? 'playable' : 'off';
      
      this.callbacks.get('track-stopped')?.({
        participant: this.localParticipant,
        track: { kind: 'video', state: enabled ? 'playable' : 'off' }
      });
    }
  }

  participants(): Record<string, any> {
    const result: Record<string, any> = {};
    this.participants.forEach((participant, id) => {
      result[id] = participant;
    });
    return result;
  }

  room(): any {
    return this.room;
  }

  on(event: string, callback: Function): void {
    this.callbacks.set(event, callback);
  }

  off(event: string): void {
    this.callbacks.delete(event);
  }
}

// Factory function to create Daily call object
function createCallObject(): DailyCallObject {
  // In production: return DailyIframe.createCallObject();
  return new DailyCallObject();
}

export class DailyRTCProvider extends RTCProvider {
  private dailyCallObject: DailyCallObject | null = null;
  private apiKey: string = '';
  private currentRoom: RTCRoom | null = null;
  private callMetadata: RTCCallMetadata | null = null;
  private callbacks: RTCProviderCallbacks = {};

  constructor() {
    super();
  }

  async initialize(apiKey: string): Promise<void> {
    this.apiKey = apiKey;
    console.log('[DAILY RTC] Initialized');
  }

  async createRoom(
    callId: string,
    creatorUserId: string,
    options?: {
      propertyId?: string;
      dealId?: string;
      scheduledCallId?: string;
      audioOnly?: boolean;
    }
  ): Promise<RTCRoom> {
    try {
      // In production, create room via Daily REST API
      // For now, generate room URL directly
      const roomName = `verifyhome-${callId}-${Date.now()}`;
      const roomUrl = `https://verifyhome.daily.co/${roomName}`;
      
      this.currentRoom = {
        roomId: `room_${Date.now()}`,
        roomName,
        url: roomUrl,
        metadata: {
          callId,
          creatorUserId,
          propertyId: options?.propertyId,
          dealId: options?.dealId,
          scheduledCallId: options?.scheduledCallId,
          audioOnly: options?.audioOnly || false,
          createdAt: new Date().toISOString()
        }
      };

      this.callMetadata = {
        callId,
        roomName,
        participants: [],
        startedAt: new Date(),
        propertyId: options?.propertyId,
        dealId: options?.dealId,
        scheduledCallId: options?.scheduledCallId,
        creatorUserId
      };

      return this.currentRoom;
    } catch (error) {
      throw new Error(`Failed to create Daily room: ${error}`);
    }
  }

  async joinRoom(
    roomName: string,
    userId: string,
    callbacks?: RTCProviderCallbacks
  ): Promise<{ authToken?: string; roomUrl?: string }> {
    try {
      this.callbacks = callbacks || {};
      
      // Create Daily call object
      this.dailyCallObject = createCallObject();
      
      // Setup Daily event listeners
      this.dailyCallObject.on('participant-joined', (event: any) => {
        const participant = this.mapDailyParticipant(event.participant);
        if (this.callMetadata && !participant.isLocal) {
          this.callMetadata.participants.push(participant);
        }
        this.callbacks.onParticipantJoined?.(participant);
      });

      this.dailyCallObject.on('participant-left', (event: any) => {
        const participant = this.mapDailyParticipant(event.participant);
        if (this.callMetadata) {
          this.callMetadata.participants = this.callMetadata.participants.filter(
            p => p.id !== participant.id
          );
        }
        this.callbacks.onParticipantLeft?.(participant);
      });

      this.dailyCallObject.on('left-meeting', () => {
        this.callbacks.onCallEnded?.();
      });

      this.dailyCallObject.on('error', (error: any) => {
        this.callbacks.onError?.(new Error(error.message || 'Daily error'));
      });

      this.dailyCallObject.on('track-started', (event: any) => {
        console.log('[DAILY RTC] Track started:', event.track?.kind);
      });

      this.dailyCallObject.on('track-stopped', (event: any) => {
        console.log('[DAILY RTC] Track stopped:', event.track?.kind);
      });

      const roomUrl = `https://verifyhome.daily.co/${roomName}`;
      const audioOnly = this.currentRoom?.metadata?.audioOnly || false;
      
      await this.dailyCallObject.join({
        url: roomUrl,
        userName: userId,
        startVideoOff: audioOnly
      });

      return { roomUrl };
    } catch (error) {
      throw new Error(`Failed to join Daily room: ${error}`);
    }
  }

  async leaveRoom(): Promise<void> {
    try {
      if (this.dailyCallObject) {
        await this.dailyCallObject.leave();
      }
      
      if (this.callMetadata) {
        this.callMetadata.endedAt = new Date();
        this.callMetadata.duration = Math.floor(
          (this.callMetadata.endedAt.getTime() - this.callMetadata.startedAt.getTime()) / 1000
        );
      }
    } catch (error) {
      console.error('Failed to leave Daily room:', error);
    }
  }

  async endRoom(roomName: string): Promise<void> {
    try {
      if (this.dailyCallObject) {
        await this.dailyCallObject.destroy();
      }
      
      if (this.callMetadata) {
        this.callMetadata.endedAt = new Date();
        this.callMetadata.duration = Math.floor(
          (this.callMetadata.endedAt.getTime() - this.callMetadata.startedAt.getTime()) / 1000
        );
      }
    } catch (error) {
      console.error('Failed to end Daily room:', error);
    }
  }

  async toggleAudio(enabled: boolean): Promise<void> {
    try {
      if (this.dailyCallObject) {
        await this.dailyCallObject.setLocalAudio(enabled);
      }
    } catch (error) {
      throw new Error(`Failed to toggle audio: ${error}`);
    }
  }

  async toggleVideo(enabled: boolean): Promise<void> {
    try {
      if (this.dailyCallObject) {
        await this.dailyCallObject.setLocalVideo(enabled);
      }
    } catch (error) {
      throw new Error(`Failed to toggle video: ${error}`);
    }
  }

  getParticipants(): RTCParticipant[] {
    if (!this.dailyCallObject) return [];
    
    const dailyParticipants = this.dailyCallObject.participants();
    return Object.values(dailyParticipants).map(p => this.mapDailyParticipant(p));
  }

  getCallMetadata(): RTCCallMetadata | null {
    return this.callMetadata;
  }

  async cleanup(): Promise<void> {
    try {
      if (this.dailyCallObject) {
        await this.dailyCallObject.destroy();
        this.dailyCallObject = null;
      }
      this.currentRoom = null;
      this.callMetadata = null;
      this.callbacks = {};
    } catch (error) {
      console.error('Failed to cleanup Daily provider:', error);
    }
  }

  // Optional enhanced features (foundation only - disabled by default)
  canScreenShare(): boolean {
    // Foundation only - always return false for MVP safety
    return false;
  }

  async startScreenShare(): Promise<void> {
    // Foundation only - no implementation for MVP safety
    console.log('[DAILY RTC] Screen sharing not enabled in MVP');
    throw new Error('Screen sharing not available in current configuration');
  }

  async stopScreenShare(): Promise<void> {
    // Foundation only - no implementation for MVP safety
    console.log('[DAILY RTC] Screen sharing not enabled in MVP');
  }

  private mapDailyParticipant(dailyParticipant: any): RTCParticipant {
    return {
      id: dailyParticipant.session_id || dailyParticipant.id,
      userId: dailyParticipant.user_id || dailyParticipant.userId,
      isLocal: dailyParticipant.local || false,
      audioEnabled: dailyParticipant.audio !== false && dailyParticipant.tracks?.audio?.state === 'playable',
      videoEnabled: dailyParticipant.video !== false && dailyParticipant.tracks?.video?.state === 'playable',
      joinedAt: dailyParticipant.joined_at ? new Date(dailyParticipant.joined_at) : new Date()
    };
  }
}