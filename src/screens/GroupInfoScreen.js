import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, Share } from 'react-native';
import { groupsAPI } from '../api/client';
import Toast from 'react-native-toast-message';

export default function GroupInfoScreen({ route }) {
  const { groupId, groupName } = route.params;
  const [group, setGroup] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadGroup = useCallback(async () => {
    try {
      const response = await groupsAPI.getGroup(groupId);
      setGroup(response.data);
    } catch (error) {
      console.error('Error cargando grupo:', error);
    }
  }, [groupId]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  async function onRefresh() {
    setRefreshing(true);
    await loadGroup();
    setRefreshing(false);
  }

  async function handleShare() {
    try {
      await Share.share({
        message: `Unite a mi grupo "${groupName}" en El Gonca 🫣\n\nCódigo: ${group?.code}\n\n¿Sos cagón o te animás?`,
      });
    } catch (error) {
      console.error('Error compartiendo:', error);
    }
  }

  function handleCopyCode() {
    // En React Native no hay clipboard nativo sin librería extra, usamos Share
    Toast.show({ type: 'success', text1: 'Código', text2: group?.code });
  }

  function renderMember({ item }) {
    return (
      <View style={styles.memberRow}>
        <View style={styles.memberAvatar}>
          <Text style={styles.memberAvatarText}>{item.username?.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.memberName}>{item.username}</Text>
        <Text style={styles.memberPoints}>{item.total_earned || 0} pts</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />

      {/* Código del grupo */}
      <View style={styles.codeCard}>
        <Text style={styles.codeLabel}>Código del grupo</Text>
        <Text style={styles.codeValue}>{group?.code || '...'}</Text>
        <Text style={styles.codeHint}>Compartí este código para que se unan tus amigos</Text>

        <View style={styles.codeButtons}>
          <TouchableOpacity style={styles.copyButton} onPress={handleCopyCode} accessibilityRole="button">
            <Text style={styles.copyButtonText}>📋 Copiar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareButton} onPress={handleShare} accessibilityRole="button">
            <Text style={styles.shareButtonText}>📤 Compartir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Miembros */}
      <Text style={styles.sectionTitle}>Miembros ({group?.members?.length || 0})</Text>

      <FlatList
        data={group?.members || []}
        renderItem={renderMember}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e94560" />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e', padding: 16 },
  codeCard: {
    backgroundColor: '#0f3460',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  codeLabel: { color: '#aaa', fontSize: 14 },
  codeValue: { color: '#e94560', fontSize: 36, fontWeight: 'bold', letterSpacing: 4, marginVertical: 8 },
  codeHint: { color: '#888', fontSize: 13, textAlign: 'center' },
  codeButtons: { flexDirection: 'row', gap: 12, marginTop: 16 },
  copyButton: { backgroundColor: '#16213e', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  copyButtonText: { color: '#fff', fontWeight: '600' },
  shareButton: { backgroundColor: '#e94560', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  shareButtonText: { color: '#fff', fontWeight: '600' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 12 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16213e',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  memberAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0f3460',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  memberAvatarText: { color: '#e94560', fontSize: 16, fontWeight: 'bold' },
  memberName: { flex: 1, color: '#fff', fontSize: 15, fontWeight: '500' },
  memberPoints: { color: '#888', fontSize: 13 },
});
