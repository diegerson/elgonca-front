import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing, Modal, FlatList, Dimensions } from 'react-native';
import { spinAPI, groupsAPI } from '../api/client';
import Toast from 'react-native-toast-message';

const { width } = Dimensions.get('window');
const WHEEL_SIZE = width * 0.75;

const RARITY_COLORS = {
  comun: '#4a4a4a',
  raro: '#1565c0',
  epico: '#7b1fa2',
  legendario: '#e65100',
};

const SEGMENT_COLORS = [
  '#e94560', '#0f3460', '#53a8b6', '#ff9800',
  '#4caf50', '#9c27b0', '#2196f3', '#f44336',
  '#00bcd4', '#ff5722', '#8bc34a', '#673ab7',
];

export default function SpinScreen({ route }) {
  const { groupId } = route.params;
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [alreadySpun, setAlreadySpun] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [targetModal, setTargetModal] = useState(false);
  const [requiresTarget, setRequiresTarget] = useState(false);
  const [members, setMembers] = useState([]);
  const [perks, setPerks] = useState([]);

  const rotateAnim = useRef(new Animated.Value(0)).current;
  const resultOpacity = useRef(new Animated.Value(0)).current;
  const resultScale = useRef(new Animated.Value(0.5)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    checkTodaySpin();
    loadMembers();
    loadPerks();
    animateButton();
  }, []);

  function animateButton() {
    Animated.loop(
      Animated.sequence([
        Animated.timing(buttonScale, { toValue: 1.05, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(buttonScale, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }

  async function checkTodaySpin() {
    try {
      const response = await spinAPI.getToday(groupId);
      if (response.data.spun) {
        setAlreadySpun(true);
        setResult(response.data.result);
        setShowResult(true);
      }
    } catch (error) {
      console.error('Error checking spin:', error);
    }
  }

  async function loadMembers() {
    try {
      const response = await groupsAPI.getGroup(groupId);
      setMembers(response.data.members || []);
    } catch (error) {
      console.error('Error loading members:', error);
    }
  }

  async function loadPerks() {
    try {
      const response = await spinAPI.getToday(groupId);
      // We just need perks for display, get from the API
    } catch (error) {}
  }

  async function handleSpin() {
    if (spinning || alreadySpun) return;
    setSpinning(true);
    setShowResult(false);
    resultOpacity.setValue(0);
    resultScale.setValue(0.5);

    // Hacer el request
    let wonPerk = null;
    let needsTarget = false;
    try {
      const response = await spinAPI.spin(groupId);
      if (response.data.alreadySpun) {
        setAlreadySpun(true);
        setResult(response.data.perk);
        setShowResult(true);
        setSpinning(false);
        return;
      }
      wonPerk = response.data.perk;
      needsTarget = response.data.requiresTarget;
    } catch (error) {
      if (error.response?.data?.alreadySpun) {
        setAlreadySpun(true);
        setResult(error.response.data.perk);
        setShowResult(true);
      } else {
        Toast.show({ type: 'error', text1: 'Error al tirar la ruleta' });
      }
      setSpinning(false);
      return;
    }

    // Animación: giro con desaceleración dramática
    // Random extra rotation para que no siempre pare en el mismo lugar
    const extraRotations = 5 + Math.random() * 3; // 5-8 vueltas

    Animated.timing(rotateAnim, {
      toValue: extraRotations,
      duration: 4500,
      easing: Easing.out(Easing.cubic), // Desacelera naturalmente
      useNativeDriver: true,
    }).start(() => {
      // Terminó de girar
      setResult(wonPerk);
      setRequiresTarget(needsTarget);
      setAlreadySpun(true);
      setSpinning(false);

      // Reveal animado
      setTimeout(() => {
        setShowResult(true);
        Animated.parallel([
          Animated.spring(resultScale, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
          Animated.timing(resultOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        ]).start();

        if (needsTarget) {
          setTimeout(() => setTargetModal(true), 1500);
        }
      }, 300);
    });
  }

  async function handleUsePerk(targetUserId) {
    try {
      const response = await spinAPI.usePerk(groupId, result.id, targetUserId);
      setTargetModal(false);
      Toast.show({
        type: response.data.blocked || response.data.reflected ? 'info' : 'success',
        text1: response.data.message,
      });
    } catch (error) {
      Toast.show({ type: 'error', text1: error.response?.data?.error || 'Error' });
    }
  }

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const rarityColor = result ? (RARITY_COLORS[result.rarity] || '#888') : '#e94560';

  function renderWheel() {
    // Dibujamos segmentos como un reloj con textos
    const segments = 12;
    const labels = ['⚔️', '✨', '🛡️', '💀', '⚔️', '✨', '🛡️', '🎯', '⚔️', '❄️', '🪞', '😐'];

    return (
      <View style={styles.wheelWrapper}>
        {/* Flecha indicadora */}
        <View style={styles.arrowContainer}>
          <View style={styles.arrow} />
        </View>

        <Animated.View style={[styles.wheel, { transform: [{ rotate: spin }] }]}>
          {/* Segmentos */}
          {Array.from({ length: segments }).map((_, i) => {
            const angle = (i * 360) / segments;
            return (
              <View
                key={i}
                style={[
                  styles.segment,
                  {
                    transform: [
                      { rotate: `${angle}deg` },
                      { translateY: -WHEEL_SIZE / 4 },
                    ],
                    backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
                  },
                ]}
              >
                <Text style={styles.segmentText}>{labels[i]}</Text>
              </View>
            );
          })}

          {/* Centro */}
          <View style={styles.wheelCenter}>
            <Text style={styles.wheelCenterText}>🎰</Text>
          </View>

          {/* Borde decorativo */}
          {Array.from({ length: 24 }).map((_, i) => {
            const angle = (i * 360) / 24;
            return (
              <View
                key={`dot-${i}`}
                style={[
                  styles.wheelDot,
                  {
                    transform: [
                      { rotate: `${angle}deg` },
                      { translateY: -(WHEEL_SIZE / 2 - 8) },
                    ],
                  },
                ]}
              />
            );
          })}
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🎰 Ruleta Diaria</Text>
      <Text style={styles.subtitle}>1 tirada gratis por dia</Text>

      {/* Rueda */}
      {renderWheel()}

      {/* Resultado */}
      {showResult && result && (
        <Animated.View style={[styles.resultCard, {
          borderColor: rarityColor,
          opacity: resultOpacity,
          transform: [{ scale: resultScale }],
        }]}>
          <View style={[styles.rarityDot, { backgroundColor: rarityColor }]} />
          <Text style={[styles.resultName, { color: rarityColor }]}>{result.name || result.perk_name}</Text>
          <Text style={styles.resultDesc}>{result.description}</Text>
          <Text style={[styles.rarityLabel, { color: rarityColor }]}>
            {(result.rarity || '').toUpperCase()}
          </Text>
          {requiresTarget && !targetModal && (
            <TouchableOpacity style={[styles.useButton, { backgroundColor: rarityColor }]} onPress={() => setTargetModal(true)}>
              <Text style={styles.useButtonText}>Elegir victima ⚔️</Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      )}

      {/* Botón */}
      {!alreadySpun && (
        <Animated.View style={{ transform: [{ scale: spinning ? 1 : buttonScale }] }}>
          <TouchableOpacity
            style={[styles.spinButton, spinning && styles.spinButtonDisabled]}
            onPress={handleSpin}
            disabled={spinning}
            activeOpacity={0.8}
          >
            <Text style={styles.spinButtonText}>
              {spinning ? '🌀 Girando...' : '🎰 TIRAR LA RULETA'}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {alreadySpun && !spinning && !showResult && (
        <View style={styles.cooldown}>
          <Text style={styles.cooldownText}>Ya tiraste hoy. Volve maniana 🫡</Text>
        </View>
      )}

      {alreadySpun && showResult && !requiresTarget && (
        <View style={styles.cooldown}>
          <Text style={styles.cooldownText}>Volve maniana para otra tirada 🫡</Text>
        </View>
      )}

      {/* Modal target */}
      <Modal visible={targetModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>⚔️ A quien se lo tiras?</Text>
            <Text style={styles.modalSubtitle}>{result?.name}</Text>
            <FlatList
              data={members}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.targetRow} onPress={() => handleUsePerk(item.id)}>
                  <Text style={styles.targetName}>{item.username}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.modalCancel} onPress={() => setTargetModal(false)}>
              <Text style={styles.modalCancelText}>Guardar para despues</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e', alignItems: 'center', paddingTop: 10 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#fff' },
  subtitle: { fontSize: 13, color: '#888', marginBottom: 10 },

  // Wheel
  wheelWrapper: { width: WHEEL_SIZE, height: WHEEL_SIZE, alignItems: 'center', justifyContent: 'center', marginVertical: 10 },
  wheel: {
    width: WHEEL_SIZE,
    height: WHEEL_SIZE,
    borderRadius: WHEEL_SIZE / 2,
    backgroundColor: '#0f3460',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 6,
    borderColor: '#e94560',
    overflow: 'hidden',
  },
  segment: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    top: '50%',
    left: '50%',
    marginLeft: -22,
    marginTop: -22,
  },
  segmentText: { fontSize: 20 },
  wheelCenter: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#1a1a2e',
    borderWidth: 3,
    borderColor: '#e94560',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  wheelCenterText: { fontSize: 22 },
  wheelDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ffd700',
    top: '50%',
    left: '50%',
    marginLeft: -4,
    marginTop: -4,
  },
  arrowContainer: {
    position: 'absolute',
    top: -5,
    zIndex: 100,
    alignItems: 'center',
  },
  arrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderTopWidth: 28,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#ffd700',
  },

  // Result
  resultCard: {
    backgroundColor: '#16213e',
    borderRadius: 16,
    padding: 16,
    width: '90%',
    alignItems: 'center',
    borderWidth: 2,
    marginTop: 10,
  },
  rarityDot: { width: 10, height: 10, borderRadius: 5, marginBottom: 6 },
  resultName: { fontSize: 22, fontWeight: 'bold', marginBottom: 4 },
  resultDesc: { fontSize: 13, color: '#aaa', textAlign: 'center', marginBottom: 8 },
  rarityLabel: { fontSize: 11, fontWeight: 'bold', letterSpacing: 2 },
  useButton: { marginTop: 12, borderRadius: 8, paddingHorizontal: 20, paddingVertical: 10 },
  useButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  // Button
  spinButton: {
    backgroundColor: '#e94560',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 40,
    marginTop: 16,
    shadowColor: '#e94560',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  spinButtonDisabled: { backgroundColor: '#555', shadowOpacity: 0 },
  spinButtonText: { color: '#fff', fontSize: 20, fontWeight: 'bold' },

  cooldown: { marginTop: 16 },
  cooldownText: { color: '#666', fontSize: 14 },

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
