import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator, DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer';
import { useAuth } from '../context/AuthContext';
import { ActivityIndicator, View, Text, TouchableOpacity, StyleSheet } from 'react-native';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import GroupsScreen from '../screens/GroupsScreen';
import GroupDetailScreen from '../screens/GroupDetailScreen';

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

function CustomDrawerContent(props) {
  const { user, logout } = useAuth();

  return (
    <DrawerContentScrollView {...props} style={styles.drawerContainer}>
      <View style={styles.drawerHeader}>
        <View style={styles.drawerAvatar}>
          <Text style={styles.drawerAvatarText}>{user?.username?.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.drawerUsername}>{user?.username}</Text>
        <Text style={styles.drawerEmail}>{user?.email}</Text>
      </View>

      <DrawerItemList {...props} />

      <View style={styles.drawerFooter}>
        <TouchableOpacity style={styles.logoutButton} onPress={logout} accessibilityRole="button">
          <Text style={styles.logoutText}>🚪 Cerrar sesión</Text>
        </TouchableOpacity>
      </View>
    </DrawerContentScrollView>
  );
}

function DrawerNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: '#1a1a2e' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
        drawerStyle: {
          backgroundColor: '#16213e',
          width: 280,
        },
        drawerActiveTintColor: '#e94560',
        drawerInactiveTintColor: '#aaa',
        drawerLabelStyle: { fontSize: 15, marginLeft: -8 },
        drawerItemStyle: { borderRadius: 8, marginHorizontal: 8 },
        drawerActiveBackgroundColor: '#1a1a2e',
      }}
    >
      <Drawer.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'El Gonca 🫣',
          drawerLabel: '🏠  Home',
        }}
      />
      <Drawer.Screen
        name="Groups"
        component={GroupsScreen}
        options={{
          title: 'Mis Grupos',
          drawerLabel: '👥  Grupos',
        }}
      />
    </Drawer.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1a1a2e' }}>
        <ActivityIndicator size="large" color="#e94560" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#1a1a2e' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold' },
          contentStyle: { flex: 1, backgroundColor: '#1a1a2e' },
        }}
      >
        {user ? (
          <>
            <Stack.Screen
              name="Main"
              component={DrawerNavigator}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="GroupDetail"
              component={GroupDetailScreen}
              options={({ route }) => ({
                title: route.params?.groupName || 'Grupo',
              })}
            />
          </>
        ) : (
          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{ headerShown: false }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  drawerContainer: {
    backgroundColor: '#16213e',
  },
  drawerHeader: {
    padding: 20,
    paddingTop: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#0f3460',
    marginBottom: 8,
  },
  drawerAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#e94560',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  drawerAvatarText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  drawerUsername: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  drawerEmail: { color: '#888', fontSize: 13, marginTop: 2 },
  drawerFooter: {
    marginTop: 'auto',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#0f3460',
  },
  logoutButton: {
    backgroundColor: '#2a1a1e',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  logoutText: { color: '#e94560', fontSize: 15, fontWeight: '600' },
});
