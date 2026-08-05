import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import HomeStack from './HomeStack';
import SavedScreen from '../screens/SavedScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { ChatNavigator } from './ChatNavigator';
import { CallNavigator } from './CallNavigator';
import { colors, borderRadius, spacing } from '../theme/colors';

export type AppTabsParamList = {
  Home: undefined;
  Chat: undefined;
  Calls: undefined;
  Admin: undefined;
  Saved: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<AppTabsParamList>();

interface TabIconProps {
  focused: boolean;
  color: string;
  size: number;
  iconName: keyof typeof Ionicons.glyphMap;
  label: string;
}

function TabIcon({ focused, color, iconName, label }: TabIconProps) {
  return (
    <View style={[styles.tabIconContainer, focused && styles.tabIconFocused]}>
      <View style={[styles.iconWrapper, focused && styles.iconWrapperFocused]}>
        <Ionicons 
          name={iconName} 
          size={focused ? 24 : 22} 
          color={focused ? colors.surface : color} 
        />
      </View>
      <Text style={[
        styles.tabLabel, 
        { color: focused ? colors.primary : color },
        focused && styles.tabLabelFocused
      ]}>
        {label}
      </Text>
    </View>
  );
}

export default function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.success, // Use app's success color
        tabBarInactiveTintColor: colors.text.secondary,
      }}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeStack}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon 
              focused={focused} 
              color={color} 
              size={size} 
              iconName="home" 
              label="Home" 
            />
          ),
        }}
      />
      <Tab.Screen 
        name="Chat" 
        component={ChatNavigator}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon 
              focused={focused} 
              color={color} 
              size={size} 
              iconName="chatbubbles" 
              label="Chat" 
            />
          ),
        }}
      />
      <Tab.Screen 
        name="Calls" 
        component={CallNavigator}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon 
              focused={focused} 
              color={color} 
              size={size} 
              iconName="call" 
              label="Calls" 
            />
          ),
        }}
      />
      <Tab.Screen 
        name="Saved" 
        component={SavedScreen}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon 
              focused={focused} 
              color={color} 
              size={size} 
              iconName="heart" 
              label="Saved" 
            />
          ),
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon 
              focused={focused} 
              color={color} 
              size={size} 
              iconName="person" 
              label="Profile" 
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.background, // Use app's background color
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    height: 85,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    minWidth: 60,
  },
  tabIconFocused: {
    backgroundColor: colors.success + '15', // Success color with 15% opacity
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  iconWrapperFocused: {
    backgroundColor: colors.success, // Use app's success color (emerald green)
    shadowColor: colors.success,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  tabLabelFocused: {
    fontWeight: '600',
  },
});