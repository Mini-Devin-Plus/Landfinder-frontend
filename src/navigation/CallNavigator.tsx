import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { CallListScreen } from '../screens/call/CallListScreen';
import { CallRoomScreen } from '../screens/call/CallRoomScreen';
import { ScheduleCallScreen } from '../screens/call/ScheduleCallScreen';

const Stack = createStackNavigator();

export const CallNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false, // Custom headers in components
      }}
    >
      <Stack.Screen 
        name="CallList" 
        component={CallListScreen}
        options={{ title: 'Calls' }}
      />
      <Stack.Screen 
        name="CallRoom" 
        component={CallRoomScreen}
        options={{ 
          title: 'Call',
          gestureEnabled: false, // Prevent swipe back during call
        }}
      />
      <Stack.Screen 
        name="ScheduleCall" 
        component={ScheduleCallScreen}
        options={{ 
          presentation: 'modal',
          title: 'Schedule Call'
        }}
      />
    </Stack.Navigator>
  );
};

// Call-related navigation types
export type CallStackParamList = {
  CallList: undefined;
  CallRoom: {
    callSessionId: string;
    callType: string;
  };
  ScheduleCall: {
    propertyId?: string;
    dealId?: string;
    participants?: string[];
  };
};

// Navigation helpers for call integration
export class CallNavigationHelper {
  
  // Navigate to call room
  static navigateToCall(
    navigation: any,
    callSessionId: string,
    callType: string
  ): void {
    navigation.navigate('Call', {
      screen: 'CallRoom',
      params: {
        callSessionId,
        callType
      }
    });
  }

  // Navigate to call list
  static navigateToCallList(navigation: any): void {
    navigation.navigate('Call', {
      screen: 'CallList'
    });
  }

  // Navigate to schedule call
  static navigateToScheduleCall(
    navigation: any,
    propertyId?: string,
    dealId?: string,
    participants?: string[]
  ): void {
    navigation.navigate('Call', {
      screen: 'ScheduleCall',
      params: {
        propertyId,
        dealId,
        participants
      }
    });
  }

  // Navigate to call from property
  static navigateToPropertyCall(
    navigation: any,
    callSessionId: string,
    callType: string
  ): void {
    this.navigateToCall(navigation, callSessionId, callType);
  }

  // Navigate to call from deal
  static navigateToDealCall(
    navigation: any,
    callSessionId: string,
    callType: string
  ): void {
    this.navigateToCall(navigation, callSessionId, callType);
  }
}