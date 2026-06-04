import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { groupsAPI, perksAPI } from '../api/client';

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const groupsRes = await groupsAPI.getMyGroups();
      const groupsData = groupsRes.data;

      // Cargar wallet de cada grupo
      const groupsWithWallet = await Promise.all(
        groupsData.map(async (group) => {
          try {
            const walletRes = await perksAPI.getWallet(group.id);
            return { ...group, wallet: walletRes.data };
          } catch {
            return { ...group, wallet: { balance: 0, total_earned: 0 } };
          }
        })
      );

      setGroups(groupsWithWallet);
    } catch (error) {
      console.error('Error cargando datos:', error);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  async function onRefresh() {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }

  function getTotalPoints() {
    return groups.reduce((sum, g) => sum + (g.wallet?.total_earned || 0), 0);
  }

  function getTotalBalance() {
    return groups.reduce((sum, g) => sum + (g.wallet?.balance || 0), 0);
  }

  function renderGroupStats({ item }) {
    return (
      <TouchableOpacity
        style={styles.groupCard}
        onPress={() => navigation.navigate('GroupDetail', { groupId: item.id, groupName: item.name })}
        accessibilityRole="button"
        accessibilityLabel={`Ver grupo ${item.name}`}
      >
        <View style={styles.groupHeader}>
          <Text style={styles.groupName}>{item.name}</Text>
          <Text style={styles.groupMembers}>{item.member_count} 👥</Text>
        </View>
        <View style={styles.groupStats}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{item.wallet?.total_earned || 0}</Text>
            <Text style={styles.statLabel}>Ganados</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{item.wallet?.balance || 0}</Text>
            <Text style={styles.statLabel}>Disponibles</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      {/* Perfil */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.username?.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.username}>{user?.username}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>
      </View>

      {/* Resumen de puntos */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{getTotalPoints()}</Text>
          <Text style={styles.summaryLabel}>Puntos totales</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{getTotalBalance()}</Text>
          <Text style={styles.summaryLabel}>Balance total</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{groups.length}</Text>
          <Text style={styles.summaryLabel}>Grupos</Text>
        </View>
      </View>

      {/* Puntos por grupo */}
      <Text style={styles.sectionTitle}>Mis Grupos</Text>

      <FlatList
        data={groups}
        renderItem={renderGroupStats}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e94560" />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No estás en ningún grupo. ¡Andá a Grupos y creá o unite a uno!</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e', padding: 16 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16213e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e94560',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  profileInfo: { flex: 1 },
  username: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  email: { color: '#888', fontSize: 13, marginTop: 2 },
  logoutButton: { backgroundColor: '#2a1a1e', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  logoutText: { color: '#e94560', fontSize: 13, fontWeight: '600' },
  summaryRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  summaryCard: {
    flex: 1,
    backgroundColor: '#0f3460',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  summaryValue: { color: '#e94560', fontSize: 22, fontWeight: 'bold' },
  summaryLabel: { color: '#aaa', fontSize: 11, marginTop: 4 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 12 },
  groupCard: {
    backgroundColor: '#16213e',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  groupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  groupName: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  groupMembers: { color: '#888', fontSize: 13 },
  groupStats: { flexDirection: 'row', gap: 16 },
  statItem: { alignItems: 'center' },
  statValue: { color: '#53a8b6', fontSize: 18, fontWeight: 'bold' },
  statLabel: { color: '#666', fontSize: 11, marginTop: 2 },
  emptyText: { color: '#888', textAlign: 'center', fontSize: 15, marginTop: 40 },
});
