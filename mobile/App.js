import React from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AppProvider, useApp } from './src/context/AppContext';
import { COLORS } from './src/config';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import CategoriesScreen from './src/screens/CategoriesScreen';
import CategoryScreen from './src/screens/CategoryScreen';
import SearchScreen from './src/screens/SearchScreen';
import ProductScreen from './src/screens/ProductScreen';
import CartScreen from './src/screens/CartScreen';
import AddressesScreen from './src/screens/AddressesScreen';
import AddressFormScreen from './src/screens/AddressFormScreen';
import PaymentScreen from './src/screens/PaymentScreen';
import TrackOrderScreen from './src/screens/TrackOrderScreen';
import OrdersScreen from './src/screens/OrdersScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import RiderScreen from './src/screens/RiderScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: COLORS.bg, primary: COLORS.primary } };

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.faint,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: COLORS.border },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = { Home: 'home', OrderAgain: 'bag-handle', Categories: 'grid' };
          return <Ionicons name={focused ? icons[route.name] : `${icons[route.name]}-outline`} size={size - 2} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="OrderAgain" component={OrdersScreen} options={{ title: 'Order Again' }} />
      <Tab.Screen name="Categories" component={CategoriesScreen} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready, user } = useApp();

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary }}>
        <Text style={{ fontSize: 56 }}>🛒</Text>
        <ActivityIndicator color="#fff" style={{ marginTop: 16 }} />
      </View>
    );
  }

  const needsLogin = !user || !user.name; // new users finish sign-up by entering their name

  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
        headerTintColor: COLORS.text,
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      {needsLogin ? (
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      ) : user.role === 'rider' ? (
        <Stack.Screen name="RiderHome" component={RiderScreen} options={{ headerShown: false }} />
      ) : (
        <>
          <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
          <Stack.Screen name="Category" component={CategoryScreen} />
          <Stack.Screen name="Search" component={SearchScreen} options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="Product" component={ProductScreen} options={{ title: '' }} />
          <Stack.Screen name="Cart" component={CartScreen} options={{ title: 'Checkout' }} />
          <Stack.Screen name="Addresses" component={AddressesScreen} options={({ route }) => ({ title: route.params?.select ? 'Select delivery address' : 'My addresses' })} />
          <Stack.Screen name="AddressForm" component={AddressFormScreen} options={({ route }) => ({ title: route.params?.address ? 'Edit address' : 'Add address' })} />
          <Stack.Screen name="Payment" component={PaymentScreen} options={{ title: 'Payment', gestureEnabled: false }} />
          <Stack.Screen name="Track" component={TrackOrderScreen} options={{ title: 'Order details' }} />
          <Stack.Screen name="Orders" component={OrdersScreen} options={{ title: 'Your orders' }} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Account' }} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <NavigationContainer theme={theme}>
          <StatusBar style="dark" />
          <Root />
        </NavigationContainer>
      </AppProvider>
    </SafeAreaProvider>
  );
}
