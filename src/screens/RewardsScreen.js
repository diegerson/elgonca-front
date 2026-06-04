import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, Modal, RefreshControl, ScrollView } from 'react-native';
import { rewardsAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Toast from 'react-native-toast-message';

export default function RewardsScreen({ route }) {
  const { groupId } = route.params;
  const { user } = useAuth();
  const [approved, setApproved] = useState([]);
  const [proposed, setProposed] = useState([]);
  const [claims, setClaims] = useState([]);
  const [leaderPoints, setLeaderPoints] = useState({ balance: 0, total_earned: 0 });
  const [totalMembers, setTotalMembers] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCost, setNewCost] = useState('');
  const [tab, setTab] = useState('rewards'); // 'rewards' | 'proposed' | 'claims'

  const loadData = useCallback(async () => {
    try {
      const [rewardsRes, claimsRes, lpRes] = await Promise.all([
        rewardsAPI.getRewards(groupId),
        rewardsAPI.getClaims(groupId),
        rewardsAPI.getLeaderPoints(groupId),
      ]);
      setApproved(rewardsRes.data.approved || []);
      setProposed(rewardsRes.data.proposed || []);
      setTotalMembers(rewardsRes.data.totalMembers || 0);
      setClaims(claimsRes.data);
      setLeaderPoints(lpRes.data);
    } catch (error) {
      console.error('Error cargando premios:', error);
    }
  }, [groupId]);

  useEffect(() => { loadData(); }, [loadData]);

  async function onRefresh() {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }

  async function handleCreate() {
    if (!newName || !newCost) {
      Toast.show({ type: 'error', text1: 'Completa nombre y costo' });
      return;
    }
    try {
      await rewardsAPI.createReward(groupId, newName, newDesc, parseInt(newCost));
      Toast.show({ type: 'success', text1: 'Premio propuesto!', text2: 'El grupo tiene que votarlo' });
      setCreateModal(false);
      setNewName(''); setNewDesc(''); setNewCost('');
      loadData();
    } catch (error) {
      Toast.show({ type: 'error', text1: error.response?.data?.error || 'Error' });
    }
  }

  async function handleVoteReward(rewardId, vote) {
    try {
      const response = await rewardsAPI.voteReward(groupId, rewardId, vote);
      if (response.data.result === 'approved') {
        Toast.show({ type: 'success', text1: 'Premio aprobado por el grupo!' });
      } else if (response.data.result === 'rejected') {
        Toast.show({ type: 'info', text1: 'Premio rechazado por el grupo' });
      } else {
        Toast.show({ type: 'success', text1: 'Voto registrado' });
      }
      loadData();
    } catch (error) {
      Toast.show({ type: 'error', text1: error.response?.data?.error || 'Error' });
    }
  }

  async function handleClaim(rewardId) {
    try {
      const response = await rewardsAPI.claimReward(groupId, rewardId);
      Toast.show({ type: 'success', text1: response.data.message });
      loadData();
    } catch (error) {
      Toast.show({ type: 'error', text1: error.response?.data?.error || 'No tenes suficientes puntos' });
    }
  }

  async function handleFulfill(claimId) {
    try {
      await rewardsAPI.fulfillClaim(groupId, claimId);
      Toast.show({ type: 'success', text1: 'Premio marcado como cumplido!' });
      loadData();
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error' });
    }
  }

  const majority = Math.ceil(totalMembers / 2);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e94560" />}
    >
      {/* Leader Points */}
      <View style={styles.pointsCard}>
        <Text style={styles.pointsLabel}>Tus puntos de lider</Text>
        <Text style={styles.pointsValue}>{leaderPoints.balance} ⭐</Text>
        <Text style={styles.pointsHint}>Gana siendo 1ro (+3), 2do (+2) o 3ro (+1) del dia</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity style={[styles.tabBtn, tab === 'rewards' && styles.tabActive]} onPress={() => setTab('rewards')}>
          <Text style={[styles.tabText, tab === 'rewards' && styles.tabTextActive]}>🎁 Premios</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabBtn, tab === 'proposed' && styles.tabActive]} onPress={() => setTab('proposed')}>
          <Text style={[styles.tabText, tab === 'proposed' && styles.tabTextActive]}>
            🗳️ Votar {proposed.length > 0 ? `(${proposed.length})` : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabBtn, tab === 'claims' && styles.tabActive]} onPress={() => setTab('claims')}>
          <Text style={[styles.tabText, tab === 'claims' && styles.tabTextActive]}>
            📋 Canjes {claims.length > 0 ? `(${claims.length})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {/* PREMIOS APROBADOS */}
      {tab === 'rewards' && (
        <View style={styles.section}>
          {approved.length === 0 ? (
            <Text style={styles.emptyText}>No hay premios aprobados. Propone uno!</Text>
          ) : (
            approved.map((item) => {
              const canAfford = leaderPoints.balance >= item.cost;
              return (
                <View key={item.id} style={styles.rewardCard}>
                  <View style={styles.rewardInfo}>
                    <Text style={styles.rewardName}>{item.name}</Text>
                    {item.description ? <Text style={styles.rewardDesc}>{item.description}</Text> : null}
                  </View>
                  <View style={styles.rewardRight}>
                    <Text style={[styles.rewardCost, !canAfford && { color: '#666' }]}>{item.cost} ⭐</Text>
                    <TouchableOpacity
                      style={[styles.claimBtn, !canAfford && { backgroundColor: '#444' }]}
                      onPress={() => handleClaim(item.id)}
                      disabled={!canAfford}
                    >
                      <Text style={styles.claimBtnText}>Canjear</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
          <TouchableOpacity style={styles.proposeBtn} onPress={() => setCreateModal(true)}>
            <Text style={styles.proposeBtnText}>+ Proponer Premio</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* PROPUESTOS (VOTACION) */}
      {tab === 'proposed' && (
        <View style={styles.section}>
          {proposed.length === 0 ? (
            <Text style={styles.emptyText}>No hay premios pendientes de votacion</Text>
          ) : (
            proposed.map((item) => {
              const alreadyVoted = !!item.my_vote;
              return (
                <View key={item.id} style={styles.proposedCard}>
                  <View style={styles.proposedHeader}>
                    <Text style={styles.proposedName}>{item.name}</Text>
                    <Text style={styles.proposedCost}>{item.cost} ⭐</Text>
                  </View>
                  {item.description ? <Text style={styles.proposedDesc}>{item.description}</Text> : null}
                  <Text style={styles.proposedBy}>Propuesto por: {item.proposed_by}</Text>

                  {/* Barra de votos */}
                  <View style={styles.voteBar}>
                    <View style={[styles.voteBarFill, styles.voteBarApprove, { flex: item.approve_count || 0.1 }]} />
                    <View style={[styles.voteBarFill, styles.voteBarReject, { flex: item.reject_count || 0.1 }]} />
                  </View>
                  <Text style={styles.voteCount}>
                    ✅ {item.approve_count} / ❌ {item.reject_count} (necesita {majority} para aprobar)
                  </Text>

                  {/* Botones de voto */}
                  {!alreadyVoted ? (
                    <View style={styles.voteButtons}>
                      <TouchableOpacity
                        style={[styles.voteBtn, styles.voteBtnApprove]}
                        onPress={() => handleVoteReward(item.id, 'approve')}
                      >
                        <Text style={styles.voteBtnText}>✅ Aprobar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.voteBtn, styles.voteBtnReject]}
                        onPress={() => handleVoteReward(item.id, 'reject')}
                      >
                        <Text style={styles.voteBtnText}>❌ Rechazar</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <Text style={styles.votedLabel}>
                      Ya votaste: {item.my_vote === 'approve' ? '✅' : '❌'}
                    </Text>
                  )}
                </View>
              );
            })
          )}
        </View>
      )}

      {/* CANJES PENDIENTES */}
      {tab === 'claims' && (
        <View style={styles.section}>
          {claims.length === 0 ? (
            <Text style={styles.emptyText}>No hay canjes pendientes</Text>
          ) : (
            claims.map((item) => (
              <View key={item.id} style={styles.claimCard}>
                <View style={styles.claimInfo}>
                  <Text style={styles.claimUser}>{item.username}</Text>
                  <Text style={styles.claimReward}>{item.reward_name}</Text>
                  <Text style={styles.claimDate}>{new Date(item.claimed_at).toLocaleDateString('es-AR')}</Text>
                </View>
                <TouchableOpacity style={styles.fulfillBtn} onPress={() => handleFulfill(item.id)}>
                  <Text style={styles.fulfillBtnText}>✅ Cumplido</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      )}

      {/* Modal crear premio */}
      <Modal visible={createModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Proponer Premio</Text>
            <Text style={styles.modalHint}>El grupo vota si lo acepta. Necesita mayoria simple ({majority} votos).</Text>
            <TextInput style={styles.input} placeholder="Nombre (ej: Invitar una birra)" placeholderTextColor="#666" value={newName} onChangeText={setNewName} />
            <TextInput style={styles.input} placeholder="Descripcion (opcional)" placeholderTextColor="#666" value={newDesc} onChangeText={setNewDesc} />
            <TextInput style={styles.input} placeholder="Costo en puntos de lider" placeholderTextColor="#666" value={newCost} onChangeText={setNewCost} keyboardType="numeric" />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setCreateModal(false)}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirm} onPress={handleCreate}>
                <Text style={styles.modalConfirmText}>Proponer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e', padding: 16 },
  pointsCard: { backgroundColor: '#0f3460', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 16 },
  pointsLabel: { color: '#aaa', fontSize: 13 },
  pointsValue: { color: '#ff9800', fontSize: 30, fontWeight: 'bold', marginVertical: 4 },
  pointsHint: { color: '#666', fontSize: 11 },

  tabRow: { flexDirection: 'row', marginBottom: 12, gap: 6 },
  tabBtn: { flex: 1, padding: 9, borderRadius: 8, alignItems: 'center', backgroundColor: '#16213e' },
  tabActive: { backgroundColor: '#e94560' },
  tabText: { color: '#888', fontSize: 12, fontWeight: '600' },
  tabTextActive: { color: '#fff' },

  section: { marginTop: 4 },

  // Premios aprobados
  rewardCard: { backgroundColor: '#16213e', borderRadius: 10, padding: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#0f3460' },
  rewardInfo: { flex: 1 },
  rewardName: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  rewardDesc: { color: '#888', fontSize: 12, marginTop: 2 },
  rewardRight: { alignItems: 'center' },
  rewardCost: { color: '#ff9800', fontSize: 15, fontWeight: 'bold', marginBottom: 4 },
  claimBtn: { backgroundColor: '#e94560', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6 },
  claimBtnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },

  proposeBtn: { backgroundColor: '#0f3460', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 8 },
  proposeBtnText: { color: '#53a8b6', fontSize: 14, fontWeight: 'bold' },

  // Propuestos
  proposedCard: { backgroundColor: '#16213e', borderRadius: 10, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#ff9800' },
  proposedHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  proposedName: { color: '#fff', fontSize: 16, fontWeight: 'bold', flex: 1 },
  proposedCost: { color: '#ff9800', fontSize: 14, fontWeight: 'bold' },
  proposedDesc: { color: '#888', fontSize: 13, marginTop: 4 },
  proposedBy: { color: '#666', fontSize: 12, marginTop: 6 },

  voteBar: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 10, backgroundColor: '#333' },
  voteBarFill: { height: '100%' },
  voteBarApprove: { backgroundColor: '#4caf50' },
  voteBarReject: { backgroundColor: '#f44336' },
  voteCount: { color: '#888', fontSize: 11, marginTop: 4 },

  voteButtons: { flexDirection: 'row', gap: 10, marginTop: 10 },
  voteBtn: { flex: 1, borderRadius: 8, padding: 10, alignItems: 'center' },
  voteBtnApprove: { backgroundColor: '#1b5e20' },
  voteBtnReject: { backgroundColor: '#b71c1c' },
  voteBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  votedLabel: { color: '#888', fontSize: 13, marginTop: 10 },

  // Canjes
  claimCard: { backgroundColor: '#16213e', borderRadius: 10, padding: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ff9800' },
  claimInfo: { flex: 1 },
  claimUser: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  claimReward: { color: '#ff9800', fontSize: 13, marginTop: 2 },
  claimDate: { color: '#666', fontSize: 11, marginTop: 2 },
  fulfillBtn: { backgroundColor: '#1b5e20', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 8 },
  fulfillBtnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },

  emptyText: { color: '#888', fontSize: 14, textAlign: 'center', marginTop: 20 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 24 },
  modalContent: { backgroundColor: '#16213e', borderRadius: 16, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  modalHint: { fontSize: 12, color: '#888', marginBottom: 16 },
  input: { backgroundColor: '#1a1a2e', borderRadius: 10, padding: 14, fontSize: 15, color: '#fff', borderWidth: 1, borderColor: '#0f3460', marginBottom: 12 },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 8 },
  modalCancel: { padding: 12 },
  modalCancelText: { color: '#888', fontSize: 15 },
  modalConfirm: { backgroundColor: '#e94560', borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12 },
  modalConfirmText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
});
