import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert,
  ScrollView,
  Switch
} from 'react-native';
import { CallService } from '../../shared/services/MockServices';
import { useUser } from '../../context/UserContext';

interface ScheduleCallScreenProps {
  route: {
    params?: {
      propertyId?: string;
      dealId?: string;
      participants?: string[];
    };
  };
  navigation: any;
}

export const ScheduleCallScreen: React.FC<ScheduleCallScreenProps> = ({ route, navigation }) => {
  const { propertyId, dealId, participants = [] } = route.params || {};
  const { user } = useUser();
  const [title, setTitle] = useState('');
  const [participantIds, setParticipantIds] = useState(participants.join(', '));
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [notifyAdmin, setNotifyAdmin] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleScheduleCall = async () => {
    if (!user || !title.trim() || !scheduledDate || !scheduledTime) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const participantList = participantIds
      .split(',')
      .map(id => id.trim())
      .filter(id => id.length > 0);

    if (participantList.length === 0) {
      Alert.alert('Error', 'Please add at least one participant');
      return;
    }

    // Parse date and time
    const scheduledDateTime = new Date(`${scheduledDate}T${scheduledTime}`);
    if (scheduledDateTime <= new Date()) {
      Alert.alert('Error', 'Please select a future date and time');
      return;
    }

    setLoading(true);

    try {
      const result = await CallService.scheduleCall(
        user.id,
        scheduledDateTime,
        participantList,
        title.trim(),
        propertyId,
        dealId,
        notifyAdmin
      );

      if (result.success) {
        Alert.alert(
          'Success', 
          'Call scheduled successfully. Participants will be notified.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to schedule call');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to schedule call');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.cancelButton}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Schedule Call</Text>
        <TouchableOpacity 
          onPress={handleScheduleCall}
          disabled={loading || !title.trim()}
        >
          <Text style={[
            styles.scheduleButton,
            (loading || !title.trim()) && styles.scheduleButtonDisabled
          ]}>
            {loading ? 'Scheduling...' : 'Schedule'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Call Title *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Enter call title"
            maxLength={100}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Participants *</Text>
          <Text style={styles.helperText}>
            Enter user IDs separated by commas
          </Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={participantIds}
            onChangeText={setParticipantIds}
            placeholder="user1, user2, user3"
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Date *</Text>
          <TextInput
            style={styles.input}
            value={scheduledDate}
            onChangeText={setScheduledDate}
            placeholder="YYYY-MM-DD"
            maxLength={10}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Time *</Text>
          <TextInput
            style={styles.input}
            value={scheduledTime}
            onChangeText={setScheduledTime}
            placeholder="HH:MM (24-hour format)"
            maxLength={5}
          />
        </View>

        <View style={styles.switchGroup}>
          <Text style={styles.label}>Enable Reminders (Coming Soon)</Text>
          <Switch
            value={false}
            onValueChange={() => Alert.alert('Coming Soon', 'Call reminders will be available in a future update')}
            trackColor={{ false: '#ccc', true: '#007bff' }}
            thumbColor={'#f4f3f4'}
            disabled={true}
          />
        </View>

        <View style={styles.switchGroup}>
          <Text style={styles.label}>Notify Landfinder Admin</Text>
          <Switch
            value={notifyAdmin}
            onValueChange={setNotifyAdmin}
            trackColor={{ false: '#ccc', true: '#007bff' }}
            thumbColor={notifyAdmin ? '#fff' : '#f4f3f4'}
          />
        </View>

        {(propertyId || dealId) && (
          <View style={styles.contextInfo}>
            <Text style={styles.contextLabel}>Context:</Text>
            {propertyId && (
              <Text style={styles.contextText}>🏠 Property: {propertyId}</Text>
            )}
            {dealId && (
              <Text style={styles.contextText}>📋 Deal: {dealId}</Text>
            )}
          </View>
        )}

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>Call Scheduling:</Text>
          <Text style={styles.infoText}>• Only subscription users can schedule calls</Text>
          <Text style={styles.infoText}>• Participants will receive join notifications</Text>
          <Text style={styles.infoText}>• Calls start automatically at scheduled time</Text>
          <Text style={styles.infoText}>• Admin notification is optional</Text>
          <Text style={styles.infoText}>• Enhanced features coming soon</Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  cancelButton: {
    fontSize: 16,
    color: '#666',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  scheduleButton: {
    fontSize: 16,
    color: '#007bff',
    fontWeight: '600',
  },
  scheduleButtonDisabled: {
    color: '#ccc',
  },
  form: {
    flex: 1,
    padding: 16,
  },
  inputGroup: {
    marginBottom: 24,
  },
  switchGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  helperText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  contextInfo: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  contextLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  contextText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  infoBox: {
    backgroundColor: '#e3f2fd',
    padding: 16,
    borderRadius: 8,
    marginTop: 'auto',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#1976d2',
  },
  infoText: {
    fontSize: 12,
    color: '#1976d2',
    marginBottom: 4,
  },
});
