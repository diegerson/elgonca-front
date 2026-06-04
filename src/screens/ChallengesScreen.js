import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Image, Alert, RefreshControl } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Video } from 'expo-av';
import { challengesAPI, fixMediaUrl } from '../api/client';
import Toast from 'react-native-toast-message';

export default function ChallengesScreen({ route }) {
  const { groupId } = route.params;
  const [challenges, setChallenges] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [cameraVisible, setCameraVisible] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);

  const loadChallenges = useCallback(async () => {
    try {
      const response = await challengesAPI.getDailyChallenges(groupId);
      setChallenges(response.data);
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error cargando retos' });
    }
  }, [groupId]);

  useEffect(() => {
    loadChallenges();
  }, [loadChallenges]);

  async function onRefresh() {
    setRefreshing(true);
    await loadChallenges();
    setRefreshing(false);
  }

  async function handleCompletePress(challenge) {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permiso necesario', 'Necesitamos acceso a la cámara para validar tus retos');
        return;
      }
    }
    setSelectedChallenge(challenge);
    setCameraVisible(true);
  }

  async function takePicture() {
    if (!cameraRef.current) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      setCameraVisible(false);
      submitMedia(photo.uri, false);
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'No se pudo tomar la foto' });
    }
  }

  async function toggleRecording() {
    if (!cameraRef.current) return;

    if (isRecording) {
      cameraRef.current.stopRecording();
      setIsRecording(false);
    } else {
      setIsRecording(true);
      try {
        const video = await cameraRef.current.recordAsync({ maxDuration: 15 });
        setCameraVisible(false);
        setIsRecording(false);
        submitMedia(video.uri, true);
      } catch (error) {
        setIsRecording(false);
        Toast.show({ type: 'error', text1: 'Error', text2: 'No se pudo grabar el video' });
      }
    }
  }

  async function submitMedia(uri, isVideo) {
    Toast.show({ type: 'info', text1: 'Validando reto...', text2: 'Esto puede tardar unos segundos' });

    try {
      const response = await challengesAPI.completeChallenge(selectedChallenge.id, uri, isVideo);

      if (response.data.status === 'completed') {
        Toast.show({ type: 'success', text1: '🎉 ¡Reto completado!', text2: response.data.message });
      } else if (response.data.status === 'disputed') {
        Toast.show({ type: 'info', text1: '🤔 En votación', text2: response.data.message });
      } else {
        Toast.show({ type: 'error', text1: '❌ No validado', text2: response.data.validation?.reason });
      }

      loadChallenges();
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'No se pudo completar el reto' });
    }
  }

  function getDifficultyColor(difficulty) {
    switch (difficulty) {
      case 'facil': return '#4caf50';
      case 'medio': return '#ff9800';
      case 'dificil': return '#f44336';
      case 'extremo': return '#9c27b0';
      default: return '#888';
    }
  }

  function getStatusBadge(status) {
    switch (status) {
      case 'pending': return { text: 'Pendiente', color: '#ff9800' };
      case 'completed': return { text: '✅ Completado', color: '#4caf50' };
      case 'failed': return { text: '❌ Fallido', color: '#f44336' };
      case 'disputed': return { text: '🗳️ En votación', color: '#2196f3' };
      case 'voted_approved': return { text: '✅ Aprobado', color: '#4caf50' };
      case 'voted_rejected': return { text: '❌ Rechazado', color: '#f44336' };
      default: return { text: status, color: '#888' };
    }
  }

  function isVideoUrl(url) {
    if (!url) return false;
    const ext = url.split('.').pop().toLowerCase().split('?')[0];
    return ['mp4', 'mov', 'avi', 'webm'].includes(ext);
  }

  function renderMedia(url) {
    if (!url) return null;
    if (isVideoUrl(url)) {
      return (
        <Video
          source={{ uri: url }}
          style={styles.proofImage}
          useNativeControls
          resizeMode="contain"
          isLooping={false}
        />
      );
    }
    return <Image source={{ uri: url }} style={styles.proofImage} accessibilityLabel="Foto de prueba del reto" />;
  }

  function renderChallenge({ item }) {
    const statusBadge = getStatusBadge(item.status);

    return (
      <View style={styles.challengeCard}>
        <View style={styles.challengeHeader}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(item.difficulty) }]}>
              <Text style={styles.difficultyText}>{item.difficulty}</Text>
            </View>
            <View style={[styles.difficultyBadge, { backgroundColor: item.media_type === 'video' ? '#9c27b0' : '#2196f3' }]}>
              <Text style={styles.difficultyText}>{item.media_type === 'video' ? '🎥 Video' : '📸 Foto'}</Text>
            </View>
          </View>
          <Text style={styles.points}>{item.points} pts</Text>
        </View>

        <Text style={styles.challengeTitle}>{item.title}</Text>
        <Text style={styles.challengeDesc}>{item.description}</Text>

        <View style={styles.challengeFooter}>
          <Text style={[styles.statusText, { color: statusBadge.color }]}>{statusBadge.text}</Text>

          {item.status === 'pending' && (
            <TouchableOpacity
              style={styles.completeButton}
              onPress={() => handleCompletePress(item)}
              accessibilityRole="button"
              accessibilityLabel={`Completar reto: ${item.title}`}
            >
              <Text style={styles.completeButtonText}>
                {item.media_type === 'video' ? '🎥 Grabar' : '📸 Foto'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {item.photo_url && renderMedia(fixMediaUrl(item.photo_url))}
      </View>
    );
  }

  if (cameraVisible) {
    const isVideoChallenge = selectedChallenge?.media_type === 'video';

    return (
      <View style={styles.cameraContainer}>
        <CameraView style={styles.camera} ref={cameraRef} facing="back" mode={isVideoChallenge ? 'video' : 'picture'}>
          <View style={styles.cameraOverlay}>
            <Text style={styles.cameraTitle}>
              {isVideoChallenge ? '🎥' : '📸'} {selectedChallenge?.title}
            </Text>
            <Text style={styles.cameraHint}>
              {isVideoChallenge
                ? (isRecording ? '🔴 Grabando... tocá para parar (max 15s)' : 'Tocá el botón rojo para grabar')
                : 'Sacá la foto como prueba del reto'}
            </Text>
            <View style={styles.cameraButtons}>
              <TouchableOpacity
                style={styles.cancelCameraButton}
                onPress={() => { setCameraVisible(false); setIsRecording(false); }}
              >
                <Text style={styles.cancelCameraText}>Cancelar</Text>
              </TouchableOpacity>

              {isVideoChallenge ? (
                <TouchableOpacity
                  style={[styles.takePictureButton, isRecording && { borderColor: '#e94560' }]}
                  onPress={toggleRecording}
                  accessibilityRole="button"
                  accessibilityLabel={isRecording ? 'Parar grabación' : 'Grabar video'}
                >
                  <View style={[styles.shutterButton, isRecording && { borderRadius: 8, width: 30, height: 30 }]} />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.takePictureButton}
                  onPress={takePicture}
                  accessibilityRole="button"
                  accessibilityLabel="Tomar foto"
                >
                  <View style={styles.shutterButton} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </CameraView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={challenges}
        renderItem={renderChallenge}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e94560" />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No tenés retos asignados hoy. ¡Volvé mañana!</Text>
        }
        contentContainerStyle={challenges.length === 0 && styles.emptyContainer}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e', padding: 16 },
  challengeCard: {
    backgroundColor: '#16213e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  challengeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  difficultyBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  difficultyText: { color: '#fff', fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase' },
  points: { color: '#e94560', fontSize: 16, fontWeight: 'bold' },
  challengeTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  challengeDesc: { fontSize: 14, color: '#aaa', marginBottom: 12 },
  challengeFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusText: { fontSize: 14, fontWeight: '600' },
  completeButton: { backgroundColor: '#e94560', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  completeButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  proofImage: { width: '100%', height: 180, borderRadius: 8, marginTop: 12, backgroundColor: '#000' },
  emptyText: { color: '#888', textAlign: 'center', fontSize: 16, marginTop: 60 },
  emptyContainer: { flex: 1, justifyContent: 'center' },
  // Camera
  cameraContainer: { flex: 1 },
  camera: { flex: 1 },
  cameraOverlay: { flex: 1, justifyContent: 'space-between', padding: 24, backgroundColor: 'rgba(0,0,0,0.3)' },
  cameraTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginTop: 60 },
  cameraHint: { color: '#ddd', fontSize: 14, textAlign: 'center' },
  cameraButtons: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 30, marginBottom: 40 },
  cancelCameraButton: { padding: 12 },
  cancelCameraText: { color: '#fff', fontSize: 16 },
  takePictureButton: { width: 72, height: 72, borderRadius: 36, borderWidth: 4, borderColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  shutterButton: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#e94560' },
  shutterDisabled: { backgroundColor: '#666' },
  videoButton: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  videoButtonRecording: { backgroundColor: '#e94560', borderColor: '#e94560' },
  videoButtonText: { fontSize: 22 },
});
