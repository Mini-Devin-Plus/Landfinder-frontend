import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';

interface MVPComplianceNoticeProps {
  type: 'escrow_vs_standard' | 'call_recording' | 'admin_moderation';
  onDismiss?: () => void;
}

export const MVPComplianceNotice: React.FC<MVPComplianceNoticeProps> = ({ type, onDismiss }) => {
  const getNoticeContent = () => {
    switch (type) {
      case 'escrow_vs_standard':
        return {
          title: 'Deal Protection Options',
          content: [
            '🔒 Escrow Deal: Funds held securely until completion (Recommended)',
            '🤝 Standard Deal: Direct agreement between parties',
            '📋 Both options include full audit trails and admin oversight'
          ],
          action: 'Learn More'
        };
      
      case 'call_recording':
        return {
          title: 'Call Privacy Notice',
          content: [
            '🔐 No audio or video is recorded or stored',
            '📊 Only call metadata is logged for audit purposes',
            '👥 All participants are notified of call monitoring',
            '🛡️ Your privacy is fully protected'
          ],
          action: 'Understood'
        };
      
      case 'admin_moderation':
        return {
          title: 'Trust & Safety',
          content: [
            '👨💼 Landfinder admins monitor for safety and compliance',
            '🚨 Report inappropriate behavior anytime during calls',
            '📞 Admins can terminate calls if needed for safety',
            '🔍 All actions are logged and auditable'
          ],
          action: 'Got It'
        };
      
      default:
        return {
          title: 'Notice',
          content: ['Information not available'],
          action: 'OK'
        };
    }
  };

  const notice = getNoticeContent();

  const handleAction = () => {
    if (type === 'escrow_vs_standard') {
      Alert.alert(
        'Deal Types Explained',
        'Escrow Deal: Landfinder holds funds securely until both parties confirm completion. Recommended for maximum protection.\n\nStandard Deal: Direct agreement with audit trail. Lower fees but less protection.',
        [{ text: 'OK' }]
      );
    }
    onDismiss?.();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{notice.title}</Text>
      </View>
      
      <View style={styles.content}>
        {notice.content.map((item, index) => (
          <Text key={index} style={styles.contentText}>
            {item}
          </Text>
        ))}
      </View>
      
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionButton} onPress={handleAction}>
          <Text style={styles.actionButtonText}>{notice.action}</Text>
        </TouchableOpacity>
        
        {onDismiss && (
          <TouchableOpacity style={styles.dismissButton} onPress={onDismiss}>
            <Text style={styles.dismissButtonText}>Dismiss</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
    marginVertical: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#007bff',
  },
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  content: {
    marginBottom: 16,
  },
  contentText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 1,
    marginRight: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  dismissButton: {
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  dismissButtonText: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
  },
});
