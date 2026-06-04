import React, { useState, useEffect, useCallback } from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { Text, View } from 'react-native';
import { challengesAPI } from '../api/client';
import ChallengesScreen from './ChallengesScreen';
import LeaderboardScreen from './LeaderboardScreen';
import PerksScreen from './PerksScreen';
import VotingScreen from './VotingScreen';
import RewardsScreen from './RewardsScreen';
import GroupInfoScreen from './GroupInfoScreen';

const Tab = createMaterialTopTabNavigator();

export default function GroupDetailScreen({ route, navigation }) {
  const { groupId, groupName } = route.params;
  const [disputeCount, setDisputeCount] = useState(0);

  const loadDisputeCount = useCallback(async () => {
    try {
      const response = await challengesAPI.getDisputedCount(groupId);
      setDisputeCount(response.data.count);
    } catch (error) {
      // silenciar
    }
  }, [groupId]);

  useEffect(() => {
    loadDisputeCount();
    const interval = setInterval(loadDisputeCount, 30000);
    return () => clearInterval(interval);
  }, [loadDisputeCount]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadDisputeCount);
    return unsubscribe;
  }, [navigation, loadDisputeCount]);

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: {
          backgroundColor: '#16213e',
        },
        tabBarActiveTintColor: '#e94560',
        tabBarInactiveTintColor: '#888',
        tabBarIndicatorStyle: {
          backgroundColor: '#e94560',
          height: 3,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          textTransform: 'none',
        },
        tabBarScrollEnabled: true,
        tabBarItemStyle: {
          width: 'auto',
          paddingHorizontal: 12,
        },
        swipeEnabled: true,
        lazy: true,
      }}
    >
      <Tab.Screen
        name="Retos"
        component={ChallengesScreen}
        initialParams={{ groupId }}
        options={{ tabBarLabel: '🎯 Retos' }}
      />
      <Tab.Screen
        name="Perks"
        component={PerksScreen}
        initialParams={{ groupId }}
        options={{ tabBarLabel: '🎰 Perks' }}
      />
      <Tab.Screen
        name="Tabla"
        component={LeaderboardScreen}
        initialParams={{ groupId }}
        options={{ tabBarLabel: '🏆 Tabla' }}
      />
      <Tab.Screen
        name="Votar"
        component={VotingScreen}
        initialParams={{ groupId }}
        listeners={{
          blur: () => loadDisputeCount(),
          focus: () => loadDisputeCount(),
        }}
        options={{
          tabBarLabel: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ color: '#888', fontSize: 11, fontWeight: '700' }}>🗳️ Votar</Text>
              {disputeCount > 0 && (
                <View style={{
                  backgroundColor: '#e94560',
                  borderRadius: 8,
                  minWidth: 16,
                  height: 16,
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginLeft: 4,
                }}>
                  <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>{disputeCount}</Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="Premios"
        component={RewardsScreen}
        initialParams={{ groupId }}
        options={{ tabBarLabel: '🎁 Premios' }}
      />
      <Tab.Screen
        name="Info"
        component={GroupInfoScreen}
        initialParams={{ groupId, groupName }}
        options={{ tabBarLabel: 'ℹ️ Info' }}
      />
    </Tab.Navigator>
  );
}
