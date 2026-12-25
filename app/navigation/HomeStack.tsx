import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import HomeScreen from '../screens/HomeScreen';
import PropertyDetailsScreen from '../screens/PropertyDetailsScreen';
import AgentProfileScreen from '../screens/AgentProfileScreen';
import RentNowInfoScreen from '../screens/RentNowInfoScreen';
import BuyPropertyInfoScreen from '../screens/BuyPropertyInfoScreen';
import CreatePropertyScreen from '../screens/CreatePropertyScreen';
import SubscriptionScreen from '../screens/SubscriptionScreen';
import DealSelectionScreen from '../screens/DealSelectionScreen';
import KYCConsentScreen from '../screens/KYCConsentScreen';
import KYCVerificationScreen from '../screens/KYCVerificationScreen';
import KYCStatusScreen from '../screens/KYCStatusScreen';
import PropertyVerificationScreen from '../screens/PropertyVerificationScreen';
import DealStatusScreen from '../screens/DealStatusScreen';
import RentVerificationScreen from '../screens/RentVerificationScreen';
import { ChatListScreen } from '../screens/chat/ChatListScreen';
import SubmitReviewScreen from '../screens/SubmitReviewScreen';
import BankAccountScreen from '../screens/BankAccountScreen';
import AgentDashboardScreen from '../screens/AgentDashboardScreen';
import EditPropertyScreen from '../screens/EditPropertyScreen';

export type HomeStackParamList = {
  HomeMain: undefined;
  PropertyDetails: { property: Property; };
  AgentProfile: { agentId: string; agentName?: string; trustLevel?: string; };
  RentNowInfo: undefined;
  BuyPropertyInfo: undefined;
  CreateProperty: undefined;
  Subscription: undefined;
  DealSelection: { propertyId: string; propertyTitle: string; propertyPrice: number; sellerId: string };
  DealStatus: { dealId: string; payment?: string };
  BankAccount: undefined;
  AgentDashboard: undefined;
  EditProperty: { propertyId: string };
  RentVerification: { propertyId: string; propertyTitle: string; propertyAddress: string };
  ChatRoom: { chatRoomId: string; chatType: string; roomTitle: string; propertyId?: string };
  SubmitReview: { dealId: string; agentId: string; agentName: string };
  KYCConsent: undefined;
  KYCVerification: undefined;
  KYCStatus: undefined;
  PropertyVerification: { propertyId: string; propertyAddress: string; verifierType: 'agent' | 'buyer' };
};

const Stack = createStackNavigator<HomeStackParamList>();

export default function HomeStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="HomeMain" 
        component={HomeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="PropertyDetails" 
        component={PropertyDetailsScreen}
        options={{ 
          title: 'Property Details',
          headerStyle: {
            backgroundColor: '#fff',
          },
          headerTintColor: '#374151',
          headerTitleStyle: {
            fontWeight: '600',
          },
        }}
      />
      <Stack.Screen 
        name="AgentProfile" 
        component={AgentProfileScreen}
        options={{ 
          title: 'Agent Profile',
          headerStyle: {
            backgroundColor: '#fff',
          },
          headerTintColor: '#374151',
          headerTitleStyle: {
            fontWeight: '600',
          },
        }}
      />
      <Stack.Screen 
        name="RentNowInfo" 
        component={RentNowInfoScreen}
        options={{ 
          title: 'Rent Now',
          headerStyle: {
            backgroundColor: '#fff',
          },
          headerTintColor: '#374151',
          headerTitleStyle: {
            fontWeight: '600',
          },
        }}
      />
      <Stack.Screen 
        name="BuyPropertyInfo" 
        component={BuyPropertyInfoScreen}
        options={{ 
          title: 'Buy Property',
          headerStyle: {
            backgroundColor: '#fff',
          },
          headerTintColor: '#374151',
          headerTitleStyle: {
            fontWeight: '600',
          },
        }}
      />
      <Stack.Screen 
        name="CreateProperty" 
        component={CreatePropertyScreen}
        options={{ 
          title: 'Create Listing',
          headerStyle: {
            backgroundColor: '#fff',
          },
          headerTintColor: '#374151',
          headerTitleStyle: {
            fontWeight: '600',
          },
        }}
      />
      <Stack.Screen 
        name="Subscription" 
        component={SubscriptionScreen}
        options={{ 
          title: 'Subscription Plans',
          headerStyle: {
            backgroundColor: '#fff',
          },
          headerTintColor: '#374151',
          headerTitleStyle: {
            fontWeight: '600',
          },
        }}
      />
      <Stack.Screen 
        name="DealSelection" 
        component={DealSelectionScreen}
        options={{ 
          title: 'Choose Deal Type',
          headerStyle: {
            backgroundColor: '#fff',
          },
          headerTintColor: '#374151',
          headerTitleStyle: {
            fontWeight: '600',
          },
        }}
      />
      <Stack.Screen name="DealStatus" component={DealStatusScreen}
        options={{ title: 'Deal Status', headerStyle: { backgroundColor: '#fff' }, headerTintColor: '#374151', headerTitleStyle: { fontWeight: '600' } }}
      />
      <Stack.Screen name="RentVerification" component={RentVerificationScreen}
        options={{ title: 'Rent Verification', headerStyle: { backgroundColor: '#fff' }, headerTintColor: '#374151', headerTitleStyle: { fontWeight: '600' } }}
      />
      <Stack.Screen name="ChatRoom" component={ChatRoomScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="SubmitReview" component={SubmitReviewScreen}
        options={{ title: 'Leave a Review', headerStyle: { backgroundColor: '#fff' }, headerTintColor: '#374151', headerTitleStyle: { fontWeight: '600' } }}
      />
      <Stack.Screen name="BankAccount" component={BankAccountScreen}
        options={{ title: 'Bank Account', headerStyle: { backgroundColor: '#fff' }, headerTintColor: '#374151', headerTitleStyle: { fontWeight: '600' } }}
      />
      <Stack.Screen name="AgentDashboard" component={AgentDashboardScreen}
        options={{ title: 'My Dashboard', headerStyle: { backgroundColor: '#fff' }, headerTintColor: '#374151', headerTitleStyle: { fontWeight: '600' } }}
      />
      <Stack.Screen name="EditProperty" component={EditPropertyScreen}
        options={{ title: 'Edit Listing', headerStyle: { backgroundColor: '#fff' }, headerTintColor: '#374151', headerTitleStyle: { fontWeight: '600' } }}
      />
      <Stack.Screen name="KYCConsent" component={KYCConsentScreen}
        options={{ title: 'Identity Verification', headerStyle: { backgroundColor: '#fff' }, headerTintColor: '#374151', headerTitleStyle: { fontWeight: '600' } }}
      />
      <Stack.Screen name="KYCVerification" component={KYCVerificationScreen}
        options={{ title: 'Verify Identity', headerStyle: { backgroundColor: '#fff' }, headerTintColor: '#374151', headerTitleStyle: { fontWeight: '600' } }}
      />
      <Stack.Screen name="KYCStatus" component={KYCStatusScreen}
        options={{ title: 'Verification Status', headerStyle: { backgroundColor: '#fff' }, headerTintColor: '#374151', headerTitleStyle: { fontWeight: '600' } }}
      />
      <Stack.Screen name="PropertyVerification" component={PropertyVerificationScreen}
        options={{ title: 'Property Verification', headerStyle: { backgroundColor: '#fff' }, headerTintColor: '#374151', headerTitleStyle: { fontWeight: '600' } }}
      />
    </Stack.Navigator>
  );
}