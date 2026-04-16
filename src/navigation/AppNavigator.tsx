import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import MapScreen from '../screens/MapScreen';
import SearchScreen from '../screens/SearchScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import AdminScreen from '../screens/AdminScreen';
import PharmacyDetail from '../screens/PharmacyDetail';
import { Pharmacy } from '../types';

export type RootStackParamList = {
  Main: undefined;
  PharmacyDetail: { pharmacy: Pharmacy };
};

export type TabParamList = {
  MapTab: undefined;
  SearchTab: undefined;
  AnalyticsTab: undefined;
  AdminTab: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function Tabs() {
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#1565C0',
        tabBarInactiveTintColor: '#90A4AE',
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'ellipse';

          if (route.name === 'MapTab') iconName = 'map-outline';
          if (route.name === 'SearchTab') iconName = 'search-outline';
          if (route.name === 'AnalyticsTab') iconName = 'bar-chart-outline';
          if (route.name === 'AdminTab') iconName = 'settings-outline';

          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="MapTab"
        component={MapScreen}
        options={{ tabBarLabel: t('map.title') }}
      />
      <Tab.Screen
        name="SearchTab"
        component={SearchScreen}
        options={{ tabBarLabel: t('common.search') }}
      />
      <Tab.Screen
        name="AnalyticsTab"
        component={AnalyticsScreen}
        options={{ tabBarLabel: t('common.analytics') }}
      />
      <Tab.Screen
        name="AdminTab"
        component={AdminScreen}
        options={{ tabBarLabel: t('common.admin') }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main" component={Tabs} />
        <Stack.Screen name="PharmacyDetail" component={PharmacyDetail} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}