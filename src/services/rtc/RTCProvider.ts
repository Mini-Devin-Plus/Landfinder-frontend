// RTC Provider abstraction interface
export interface RTCRoom {
  roomId: string;
  roomName: string;
  url?: string;
  metadata?: Record<string, any>;
}

export interface RTCParticipant {
  id: string;
  userId: string;
  isLocal: boolean;
  audioEnabled: boolean;
  videoEnabled: boolean;
  joinedAt: Date;
}

export interface RTCCallMetadata {
  callId: string;
  roomName: string;
  participants: RTCParticipant[];
  startedAt: Date;
  endedAt?: Date;
  duration?: number;
  propertyId?: string;
  dealId?: string;
  scheduledCallId?: string;
  creatorUserId: string;
}

export interface RTCProviderCallbacks {
  onParticipantJoined?: (participant: RTCParticipant) => void;
  onParticipantLeft?: (participant: RTCParticipant) => void;
  onCallEnded?: () => void;
  onError?: (error: Error) => void;
  onNetworkQualityChanged?: (quality: 'good' | 'poor' | 'bad') => void;
}

export abstract class RTCProvider {
  abstract initialize(apiKey: string): Promise<void>;
  
  abstract createRoom(
    callId: string,
    creatorUserId: string,
    options?: {
      propertyId?: string;
      dealId?: string;
      scheduledCallId?: string;
      audioOnly?: boolean;
    }
  ): Promise<RTCRoom>;
  
  abstract joinRoom(
    roomName: string,
    userId: string,
    callbacks?: RTCProviderCallbacks
  ): Promise<{ authToken?: string; roomUrl?: string }>;
  
  abstract leaveRoom(): Promise<void>;
  
  abstract endRoom(roomName: string): Promise<void>;
  
  abstract toggleAudio(enabled: boolean): Promise<void>;
  
  abstract toggleVideo(enabled: boolean): Promise<void>;
  
  abstract getParticipants(): RTCParticipant[];
  
  abstract getCallMetadata(): RTCCallMetadata | null;
  
  abstract cleanup(): Promise<void>;
  
  // Optional enhanced features (foundation only)
  canScreenShare?(): boolean;
  startScreenShare?(): Promise<void>;
  stopScreenShare?(): Promise<void>;
}