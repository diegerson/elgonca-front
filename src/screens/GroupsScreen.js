import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, Modal, RefreshControl } from 'react-native';
import { groupsAPI } from '../api/client';
import Toast from 'react-native-toast-message';

export default function GroupsScreen({ navigation }) {
  const [groups, setGroups] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState('create'); // 'create' o 'join'
  const [inputValue, setInputValue] = useState('');

  const loadGroups = useCallback(async () => {
    try {
      const response = await groupsAPI.getMyGroups();
      setGroups(response.data);
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error cargando grupos' });
    }
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  async function onRefresh() {
    setRefreshing(true);
    await loadGroups();
    setRefreshing(false);
  }

  async function handleCreate() {
    if (!inputValue.trim()) return;
    try {
      const response = await groupsAPI.createGroup(inputValue.trim());
      Toast.show({ type: 'success', text1: 'Grupo creado', text2: `Código: ${response.data.code}` });
      setModalVisible(false);
      setInputValue('');
      loadGroups();
    } catch (error) {
      Toast.show({ type: 'error', text1: error.response?.data?.error || 'Error' });
    }
  }

  async function handleJoin() {
    if (!inputValue.trim()) return;
    try {
      await groupsAPI.joinGroup(inputValue.trim().toUpperCase());
      Toast.show({ type: 'success', text1: 'Te uniste al grupo' });
      setModalVisible(false);
      setInputValue('');
      loadGroups();
    } catch (error) {
      Toast.show({ type: 'error', text1: error.response?.data?.error || 'Error' });
    }
  }

  function renderGroup({ item }) {
    return (
      <TouchableOpacity
        style={styles.groupCard}
        onPress={() => navigation.navigate('GroupDetail', { groupId: item.id, groupName: item.name })}
        accessibilityRole="button"
        accessibilityLabel={`Grupo ${item.name}`}
      >
        <View style={styles.groupInfo}>
          <Text style={styles.groupName}>{item.name}</Text>
          <Text style={styles.groupCode}>Código: {item.code}</Text>
        </View>
        <View style={styles.memberBadge}>
          <Text style={styles.memberCount}>{item.member_count}</Text>
          <Text style={styles.memberLabel}>miembros</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Mis Grupos</Text>

      <FlatList
        data={groups}
        renderItem={renderGroup}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e94560" />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No estás en ningún grupo todavía. ¡Creá uno o unite!</Text>
        }
        contentContainerStyle={groups.length === 0 && styles.emptyContainer}
      />

      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[styles.actionButton, styles.createButton]}
          onPress={() => { setModalType('create'); setModalVisible(true); }}
          accessibilityRole="button"
          accessibilityLabel="Crear grupo"
        >
          <Text style={styles.actionButtonText}>+ Crear</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.joinButton]}
          onPress={() => { setModalType('join'); setModalVisible(true); }}
          accessibilityRole="button"
          accessibilityLabel="Unirse a grupo"
        >
          <Text style={styles.actionButtonText}>🔗 Unirse</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {modalType === 'create' ? 'Crear grupo' : 'Unirse a grupo'}
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder={modalType === 'create' ? 'Nombre del grupo' : 'Código del grupo'}
              placeholderTextColor="#666"
              value={inputValue}
              onChangeText={setInputValue}
              autoCapitalize={modalType === 'join' ? 'characters' : 'sentences'}
              accessibilityLabel={modalType === 'create' ? 'Nombre del grupo' : 'Código del grupo'}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => { setModalVisible(false); setInputValue(''); }}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirm}
                onPress={modalType === 'create' ? handleCreate : handleJoin}
              >
                <Text style={styles.modalConfirmText}>
                  {modalType === 'create' ? 'Crear' : 'Unirse'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e', padding: 16 },
  header: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 16, marginTop: 8 },
  groupCard: {
    backgroundColor: '#16213e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  groupInfo: { flex: 1 },
  groupName: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  groupCode: { fontSize: 13, color: '#888', marginTop: 4 },
  memberBadge: { alignItems: 'center', backgroundColor: '#0f3460', borderRadius: 8, padding: 8, minWidth: 60 },
  memberCount: { fontSize: 20, fontWeight: 'bold', color: '#e94560' },
  memberLabel: { fontSize: 11, color: '#aaa' },
  emptyText: { color: '#888', textAlign: 'center', fontSize: 16, marginTop: 60 },
  emptyContainer: { flex: 1, justifyContent: 'center' },
  buttonRow: { flexDirection: 'row', gap: 12, paddingVertical: 12 },
  actionButton: { flex: 1, borderRadius: 12, padding: 14, alignItems: 'center' },
  createButton: { backgroundColor: '#e94560' },
  joinButton: { backgroundColor: '#0f3460' },
  actionButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 24 },
  modalContent: { backgroundColor: '#16213e', borderRadius: 16, padding: 24 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 16 },
  modalInput: { backgroundColor: '#1a1a2e', borderRadius: 10, padding: 14, fontSize: 16, color: '#fff', borderWidth: 1, borderColor: '#0f3460', marginBottom: 20 },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  modalCancel: { padding: 12 },
  modalCancelText: { color: '#888', fontSize: 16 },
  modalConfirm: { backgroundColor: '#e94560', borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12 },
  modalConfirmText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
