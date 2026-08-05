import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { ChatListScreen } from '../screens/chat/ChatListScreen';
import { ChatRoomScreen } from '../screens/chat/ChatRoomScreen';
import { CreateGroupChatScreen } from '../screens/chat/CreateGroupChatScreen';

const Stack = createStackNavigator();

export const ChatNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false, // Custom headers in components
      }}
    >
      <Stack.Screen 
        name="ChatList" 
        component={ChatListScreen}
        options={{ title: 'Chats' }}
      />
      <Stack.Screen 
        name="ChatRoom" 
        component={ChatRoomScreen}
        options={{ title: 'Chat' }}
      />
      <Stack.Screen 
        name="CreateGroupChat" 
        component={CreateGroupChatScreen}
        options={{ 
          presentation: 'modal',
          title: 'Create Group Chat'
        }}
      />
    </Stack.Navigator>
  );
};

// Chat-related navigation types
export type ChatStackParamList = {
  ChatList: undefined;
  ChatRoom: {
    chatRoomId: string;
    chatType: 'direct' | 'group';
    isPropertyLinked: boolean;
  };
  CreateGroupChat: {
    propertyId?: string;
    dealId?: string;
  };
};

// Navigation helpers for chat integration
export class ChatNavigationHelper {
  
  // Navigate to chat from property
  static navigateToPropertyChat(
    navigation: any,
    chatRoomId: string,
    isPropertyLinked: boolean = true
  ): void {
    navigation.navigate('Chat', {
      screen: 'ChatRoom',
      params: {
        chatRoomId,
        chatType: 'direct',
        isPropertyLinked
      }
    });
  }

  // Navigate to chat from deal
  static navigateToDealChat(
    navigation: any,
    chatRoomId: string,
    dealId: string
  ): void {
    navigation.navigate('Chat', {
      screen: 'ChatRoom',
      params: {
        chatRoomId,
        chatType: 'direct',
        isPropertyLinked: false
      }
    });
  }

  // Navigate to create group chat
  static navigateToCreateGroup(
    navigation: any,
    propertyId?: string,
    dealId?: string
  ): void {
    navigation.navigate('Chat', {
      screen: 'CreateGroupChat',
      params: {
        propertyId,
        dealId
      }
    });
  }

  // Navigate to chat list
  static navigateToChatList(navigation: any): void {
    navigation.navigate('Chat', {
      screen: 'ChatList'
    });
  }
}