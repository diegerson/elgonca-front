import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Animated, Easing, Modal, Dimensions, ScrollView, RefreshControl } from 'react-native';
import { spinAPI, groupsAPI } from '../api/client';
import Toast from 'react-native-toast-message';

const { width } = Dimensions.get('window');
const WHEEL_SIZE = Math.min(width * 0.65, 260);

const RARITY_COLORS = {
  comun: '#666',
  raro: '#1565c0',
  epico: '#7b1fa2',
  legendario: '#e65100',
};

const SEGMENT_COLORS = [
  '#e94560', '#0f3460', '#53a8b6', '#ff9800',
  '#4caf50', '#9c27b0', '#2196f3', '#f44336',
  '#00bcd4', '#ff5722', '#8bc34a', '#673ab7',
];

export default function PerksScreen({ route }) {
  const { groupId } = route.params;
  const [spinning, setSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState(null);
  const [alreadySpun, setAlreadySpun] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [inventory, setInventory] = useState({ available: [], used: [] });
  const [members, setMembers] = useState([]);
  const [targetModal, setTargetModal] = useState(false);
  const [selectedPerk, setSelectedPerk] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const rotateAnim = useRef(new Animated.Value(0)).current;
  const resultOpacity = useRef(new Animated.Value(0)).current;
  const resultScale = useRef(new Animated.Value(0.5)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    loadAll();
    animateButton();
  }, []);

  function animateButton() {
    Animated.loop(
      Animated.sequence([
        Animated.timing(buttonScale, { toValue: 1.06, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(buttonScale, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }

  const loadAll = useCallback(async () => {
    try {
      const [todayRes, invRes, groupRes] = await Promise.all([
        spinAPI.getToday(groupId),
        spinAPI.getInventory(groupId),
        groupsAPI.getGroup(groupId),
      ]);
      if (todayRes.data.spun) {
        setAlreadySpun(true);
        setSpinResult(todayRes.data.result);
      }
      setInventory(invRes.data);
      setMembers(groupRes.data.members || []);
    } catch (error) {
      console.error('Error loading perks data:', error);
    }
  }, [groupId]);

  async function onRefresh() {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }

  async function handleSpin() {
    if (spinning || alreadySpun) return;
    setSpinning(true);
    setShowResult(false);
    resultOpacity.setValue(0);
    resultScale.setValue(0.5);

    let wonPerk = null;
    try {
      const response = await spinAPI.spin(groupId);
      if (response.data.alreadySpun) {
        setAlreadySpun(true);
        setSpinResult(response.data.perk);
        setShowResult(true);
        setSpinning(false);
        return;
      }
      wonPerk = response.data.perk;
    } catch (error) {
      if (error.response?.data?.alreadySpun) {
        setAlreadySpun(true);
        setSpinResult(error.response.data.perk);
        setShowResult(true);
      } else {
        Toast.show({ type: 'error', text1: 'Error al tirar' });
      }
      setSpinning(false);
      return;
    }

    const extraRotations = 6 + Math.random() * 4;
    Animated.timing(rotateAnim, {
      toValue: extraRotations,
      duration: 5000,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setSpinResult(wonPerk);
      setAlreadySpun(true);
      setSpinning(false);

      setTimeout(() => {
        setShowResult(true);
        Animated.parallel([
          Animated.spring(resultScale, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
          Animated.timing(resultOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        ]).start();
        loadAll(); // Refresh inventory
      }, 400);
    });
  }

  function handleUsePerk(item) {
    if (item.type === 'attack') {
      setSelectedPerk(item);
      setTargetModal(true);
    } else {
      executeUsePerk(item.inventory_id, null);
    }
  }

  async function executeUsePerk(inventoryId, targetUserId) {
    try {
      const response = await spinAPI.usePerk(groupId, inventoryId, targetUserId);
      setTargetModal(false);
      setSelectedPerk(null);
      Toast.show({
        type: response.data.blocked || response.data.reflected ? 'info' : 'success',
        text1: response.data.message,
      });
      loadAll();
    } catch (error) {
      Toast.show({ type: 'error', text1: error.response?.data?.error || 'Error' });
    }
  }

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  function renderInventoryItem({ item }) {
    const color = RARITY_COLORS[item.rarity] || '#888';
    const typeIcon = item.type === 'attack' ? '⚔️' : item.type === 'defense' ? '🛡️' : '✨';

    return (
      <View style={[styles.invCard, { borderLeftColor: color, borderLeftWidth: 4 }]}>
        <View style={styles.invInfo}>
          <Text style={styles.invIcon}>{typeIcon}</Text>
          <View style={styles.invText}>
            <Text style={[styles.invName, { color }]}>{item.name}</Text>
            <Text style={styles.invDesc}>{item.description}</Text>
            <Text style={[styles.invRarity, { color }]}>{item.rarity}</Text>
          </View>
        </View>
        <TouchableOpacity
          style={[styles.useBtn, { backgroundColor: color }]}
          onPress={() => handleUsePerk(item)}
        >
          <Text style={styles.useBtnText}>Usar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  function renderUsedItem({ item }) {
    return (
      <View style={[styles.invCard, styles.invCardUsed]}>
        <View style={styles.invInfo}>
          <Text style={styles.invIcon}>✓</Text>
          <View style={styles.invText}>
            <Text style={styles.invNameUsed}>{item.name}</Text>
            {item.target_username && <Text style={styles.invTarget}>→ {item.target_username}</Text>}
          </View>
        </View>
        <Text style={styles.usedLabel}>Usado</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e94560" />}
    >
      {/* RULETA */}
      <View style={styles.spinSection}>
        <Text style={styles.sectionTitle}>🎰 Ruleta Diaria</Text>

        <View style={styles.wheelWrapper}>
          <View style={styles.arrowContainer}>
            <View style={styles.arrow} />
          </View>

          <Animated.View style={[styles.wheel, { transform: [{ rotate: spin }] }]}>
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 360) / 12;
              const icons = ['⚔️', '✨', '🛡️', '💀', '⚔️', '✨', '🛡️', '🎯', '⚔️', '❄️', '🪞', '😐'];
              return (
                <View key={i} style={[styles.segment, {
                  transform: [{ rotate: `${angle}deg` }, { translateY: -WHEEL_SIZE / 4 }],
                  backgroundColor: SEGMENT_COLORS[i],
                }]}>
                  <Text style={styles.segmentText}>{icons[i]}</Text>
                </View>
              );
            })}
            <View style={styles.wheelCenter}>
              <Text style={styles.wheelCenterText}>🎰</Text>
            </View>
            {Array.from({ length: 20 }).map((_, i) => (
              <View key={`d${i}`} style={[styles.wheelDot, {
                transform: [{ rotate: `${(i * 360) / 20}deg` }, { translateY: -(WHEEL_SIZE / 2 - 6) }],
              }]} />
            ))}
          </Animated.View>
        </View>

        {/* Resultado del spin */}
        {showResult && spinResult && (
          <Animated.View style={[styles.spinResultCard, {
            borderColor: RARITY_COLORS[spinResult.rarity] || '#888',
            opacity: resultOpacity,
            transform: [{ scale: resultScale }],
          }]}>
            <Text style={[styles.spinResultName, { color: RARITY_COLORS[spinResult.rarity] || '#fff' }]}>
              {spinResult.name || spinResult.perk_name}
            </Text>
            <Text style={styles.spinResultDesc}>{spinResult.description}</Text>
          </Animated.View>
        )}

        {/* Botón tirar */}
        {!alreadySpun ? (
          <Animated.View style={{ transform: [{ scale: spinning ? 1 : buttonScale }] }}>
            <TouchableOpacity
              style={[styles.spinButton, spinning && styles.spinButtonDisabled]}
              onPress={handleSpin}
              disabled={spinning}
              activeOpacity={0.8}
            >
              <Text style={styles.spinButtonText}>{spinning ? '🌀 Girando...' : '🎰 TIRAR'}</Text>
            </TouchableOpacity>
          </Animated.View>
        ) : (
          <Text style={styles.cooldownText}>Volve maniana para otra tirada 🫡</Text>
        )}
      </View>

      {/* INVENTARIO */}
      <View style={styles.invSection}>
        <Text style={styles.sectionTitle}>🎒 Mis Perks ({inventory.available?.length || 0})</Text>

        {inventory.available?.length === 0 ? (
          <Text style={styles.emptyText}>No tenes perks disponibles. Tira la ruleta!</Text>
        ) : (
          inventory.available?.map((item) => (
            <View key={item.inventory_id}>{renderInventoryItem({ item })}</View>
          ))
        )}

        {inventory.used?.length > 0 && (
          <>
            <Text style={styles.usedTitle}>Usados ({inventory.used.length})</Text>
            {inventory.used.slice(0, 5).map((item) => (
              <View key={item.inventory_id}>{renderUsedItem({ item })}</View>
            ))}
          </>
        )}
      </View>

      {/* Modal target */}
      <Modal visible={targetModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>⚔️ A quien se lo tiras?</Text>
            <Text style={styles.modalSubtitle}>{selectedPerk?.name}</Text>
            <FlatList
              data={members}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.targetRow} onPress={() => executeUsePerk(selectedPerk?.inventory_id, item.id)}>
                  <Text style={styles.targetName}>{item.username}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.modalCancel} onPress={() => setTargetModal(false)}>
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e' },

  // Spin section
  spinSection: { alignItems: 'center', paddingTop: 12, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#0f3460' },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 10, alignSelf: 'flex-start', paddingHorizontal: 16 },

  wheelWrapper: { width: WHEEL_SIZE, height: WHEEL_SIZE, alignItems: 'center', justifyContent: 'center' },
  wheel: {
    width: WHEEL_SIZE,
    height: WHEEL_SIZE,
    borderRadius: WHEEL_SIZE / 2,
    backgroundColor: '#0f3460',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: '#e94560',
  },
  segment: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    top: '50%',
    left: '50%',
    marginLeft: -18,
    marginTop: -18,
  },
  segmentText: { fontSize: 16 },
  wheelCenter: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1a1a2e',
    borderWidth: 3,
    borderColor: '#e94560',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  wheelCenterText: { fontSize: 18 },
  wheelDot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ffd700',
    top: '50%',
    left: '50%',
    marginLeft: -3,
    marginTop: -3,
  },
  arrowContainer: { position: 'absolute', top: -2, zIndex: 100 },
  arrow: {
    width: 0, height: 0,
    borderLeftWidth: 12, borderRightWidth: 12, borderTopWidth: 24,
    borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#ffd700',
  },

  spinResultCard: {
    backgroundColor: '#16213e',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    width: '90%',
    alignItems: 'center',
    borderWidth: 2,
  },
  spinResultName: { fontSize: 18, fontWeight: 'bold' },
  spinResultDesc: { fontSize: 12, color: '#aaa', textAlign: 'center', marginTop: 4 },

  spinButton: {
    backgroundColor: '#e94560',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 36,
    marginTop: 14,
    shadowColor: '#e94560',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  spinButtonDisabled: { backgroundColor: '#555', shadowOpacity: 0 },
  spinButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  cooldownText: { color: '#666', fontSize: 13, marginTop: 12 },

  // Inventory
  invSection: { padding: 16 },
  invCard: {
    backgroundColor: '#16213e',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  invCardUsed: { opacity: 0.5 },
  invInfo: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  invIcon: { fontSize: 22, marginRight: 10 },
  invText: { flex: 1 },
  invName: { fontSize: 15, fontWeight: 'bold' },
  invDesc: { fontSize: 12, color: '#888', marginTop: 2 },
  invRarity: { fontSize: 10, fontWeight: 'bold', marginTop: 2, textTransform: 'uppercase' },
  invNameUsed: { fontSize: 14, color: '#666' },
  invTarget: { fontSize: 12, color: '#888' },
  useBtn: { borderRadius: 6, paddingHorizontal: 14, paddingVertical: 8 },
  useBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  usedLabel: { color: '#666', fontSize: 12 },
  usedTitle: { fontSize: 15, color: '#666', marginTop: 16, marginBottom: 8 },
  emptyText: { color: '#888', fontSize: 14, textAlign: 'center', marginTop: 12 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 24 },
  modalContent: { backgroundColor: '#16213e', borderRadius: 16, padding: 24, maxHeight: '60%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  modalSubtitle: { fontSize: 14, color: '#e94560', marginBottom: 16 },
  targetRow: { backgroundColor: '#1a1a2e', borderRadius: 8, padding: 14, marginBottom: 8 },
  targetName: { color: '#fff', fontSize: 16 },
  modalCancel: { marginTop: 12, padding: 12, alignItems: 'center' },
  modalCancelText: { color: '#888', fontSize: 15 },
});
