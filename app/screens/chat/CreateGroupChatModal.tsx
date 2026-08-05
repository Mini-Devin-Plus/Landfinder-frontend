import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Modal,
  Alert
} from 'react-native';
import { ChatService } from '../../shared/services/MockServices';
import { useUser } from '../../context/UserContext';

interface CreateGroupChatModalProps {
  visible: boolean;
  onClose: () => void;
  onGroupCreated: (chatRoomId: string) => void;
  propertyId?: string;
  dealId?: string;
}

const CreateGroupChatModal: React.FC<CreateGroupChatModalProps> = ({
  visible,
  onClose,
  onGroupCreated,
  propertyId,
  dealId
}) => {
  const { user } = useUser();
  const [groupName, setGroupName] = useState('');
  const [participantIds, setParticipantIds] = useState('');
  const [creating, setCreating] = useState(false);

  const handleCreateGroup = async () => {
    if (!user || !groupName.trim()) {
      Alert.alert('Error', 'Please enter a group name');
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

    setCreating(true);

    try {
      const chatRoom = await ChatService.createGroupChat(
        user.id,
        groupName.trim(),
        participantList,
        propertyId,
        dealId
      );

      onGroupCreated(chatRoom.id);
      resetForm();
      onClose();
    } catch (error) {
      console.error('Failed to create group:', error);
      Alert.alert('Error', 'Failed to create group chat');
    } finally {
      setCreating(false);
    }
  };

  const resetForm = () => {
    setGroupName('');
    setParticipantIds('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose}>
            <Text style={styles.cancelButton}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Group Chat</Text>
          <TouchableOpacity 
            onPress={handleCreateGroup}
            disabled={creating || !groupName.trim()}
          >
            <Text style={[
              styles.createButton,
              (creating || !groupName.trim()) && styles.createButtonDisabled
            ]}>
              {creating ? 'Creating...' : 'Create'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Group Name</Text>
            <TextInput
              style={styles.input}
              value={groupName}
              onChangeText={setGroupName}
              placeholder="Enter group name"
              maxLength={50}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Participants</Text>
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
            <Text style={styles.infoTitle}>Group Chat Features:</Text>
            <Text style={styles.infoText}>• All participants can send messages</Text>
            <Text style={styles.infoText}>• Creator becomes group admin</Text>
            <Text style={styles.infoText}>• Contact details remain private</Text>
            <Text style={styles.infoText}>• Real-time messaging</Text>
          </View>
        </View>
      </View>
    </Modal>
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
  createButton: {
    fontSize: 16,
    color: '#007bff',
    fontWeight: '600',
  },
  createButtonDisabled: {
    color: '#ccc',
  },
  form: {
    flex: 1,
    padding: 16,
  },
  inputGroup: {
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

export default CreateGroupChatModal;