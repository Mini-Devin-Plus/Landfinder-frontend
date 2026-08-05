import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface DailyVideoViewProps {
  participantId: string;
  isLocal: boolean;
  audioEnabled: boolean;
  videoEnabled: boolean;
  userRole: string;
  style?: any;
}

export const DailyVideoView: React.FC<DailyVideoViewProps> = ({
  participantId,
  isLocal,
  audioEnabled,
  videoEnabled,
  userRole,
  style
}) => {
  // In production, this would render actual Daily video track
  // For now, show participant avatar with media status
  
  return (
    <View style={[styles.container, style]}>
      {videoEnabled ? (
        <View style={styles.videoContainer}>
          {/* In production: <DailyMediaView participantId={participantId} videoTrack={true} /> */}
          <View style={styles.mockVideo}>
            <Text style={styles.mockVideoText}>📹 Video</Text>
          </View>
        </View>
      ) : (
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {userRole.charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>
      )}
      
      <View style={styles.statusOverlay}>
        <View style={styles.mediaStatus}>
          <Text style={[styles.mediaIcon, { color: audioEnabled ? '#28a745' : '#dc3545' }]}>
            {audioEnabled ? '🎤' : '🔇'}
          </Text>
          {videoEnabled && (
            <Text style={[styles.mediaIcon, { color: '#28a745' }]}>
              📹
            </Text>
          )}
        </View>
        
        <Text style={styles.participantLabel}>
          {isLocal ? 'You' : userRole}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    backgroundColor: '#333',
    borderRadius: 12,
    overflow: 'hidden',
  },
  videoContainer: {
    flex: 1,
    minHeight: 150,
  },
  mockVideo: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  mockVideoText: {
    color: '#fff',
    fontSize: 16,
  },
  avatarContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 150,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007bff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  statusOverlay: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mediaStatus: {
    flexDirection: 'row',
    gap: 4,
  },
  mediaIcon: {
    fontSize: 14,
  },
  participantLabel: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
});