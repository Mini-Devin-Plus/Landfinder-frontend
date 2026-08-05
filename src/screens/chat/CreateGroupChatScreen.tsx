import React from 'react';
import CreateGroupChatModal from './CreateGroupChatModal';

interface CreateGroupChatScreenProps {
  route: {
    params?: {
      propertyId?: string;
      dealId?: string;
    };
  };
  navigation: any;
}

export const CreateGroupChatScreen: React.FC<CreateGroupChatScreenProps> = ({ route, navigation }) => {
  const { propertyId, dealId } = route.params || {};

  const handleClose = () => {
    navigation.goBack();
  };

  const handleGroupCreated = (chatRoomId: string) => {
    navigation.navigate('ChatRoom', {
      chatRoomId,
      chatType: 'group',
      isPropertyLinked: !!propertyId
    });
  };

  return (
    <CreateGroupChatModal
      visible={true}
      onClose={handleClose}
      onGroupCreated={handleGroupCreated}
      propertyId={propertyId}
      dealId={dealId}
    />
  );
};