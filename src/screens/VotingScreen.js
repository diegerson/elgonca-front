import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Image, RefreshControl } from 'react-native';
import { Video } from 'expo-av';
import { challengesAPI, fixMediaUrl } from '../api/client';
import Toast from 'react-native-toast-message';

export default function VotingScreen({ route }) {
  const { groupId } = route.params;
  const [disputes, setDisputes] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadDisputes = useCallback(async () => {
    try {
      const response = await challengesAPI.getDisputed(groupId);
      setDisputes(response.data);
    } catch (error) {
      console.error('Error cargando disputas:', error);
    }
  }, [groupId]);

  useEffect(() => {
    loadDisputes();
  }, [loadDisputes]);

  async function onRefresh() {
    setRefreshing(true);
    await loadDisputes();
    setRefreshing(false);
  }

  async function handleVote(challengeId, vote) {
    try {
      const response = await challengesAPI.voteChallenge(challengeId, vote);
      Toast.show({
        type: 'success',
        text1: 'Voto registrado',
        text2: response.data.result
          ? `Resultado: ${response.data.result}`
          : `${response.data.totalVotes}/${response.data.needed} votos`,
      });
      loadDisputes();
    } catch (error) {
      Toast.show({ type: 'error', text1: error.response?.data?.error || 'Error votando' });
    }
  }

  function isVideo(url) {
    if (!url) return false;
    const ext = url.split('.').pop().toLowerCase().split('?')[0];
    return ['mp4', 'mov', 'avi', 'webm'].includes(ext);
  }

  function renderMedia(photoUrl) {
    if (!photoUrl) return null;

    if (isVideo(photoUrl)) {
      return (
        <Video
          source={{ uri: photoUrl }}
          style={styles.disputeMedia}
          useNativeControls
          resizeMode="contain"
          isLooping={false}
        />
      );
    }

    return (
      <Image
        source={{ uri: photoUrl }}
        style={styles.disputeMedia}
        resizeMode="cover"
        accessibilityLabel="Foto del reto en disputa"
      />
    );
  }

  function renderDispute({ item }) {
    const aiResult = typeof item.ai_validation_result === 'string'
      ? JSON.parse(item.ai_validation_result)
      : item.ai_validation_result;

    return (
      <View style={styles.disputeCard}>
        <Text style={styles.challengerName}>Reto de: {item.challenger_username}</Text>
        <Text style={styles.disputeTitle}>{item.title}</Text>
        <Text style={styles.disputeDesc}>{item.description}</Text>

        {renderMedia(fixMediaUrl(item.photo_url))}

        {aiResult && (
          <View style={styles.aiResult}>
            {aiResult.reason === 'Video: requiere votación grupal' ? (
              <>
                <Text style={styles.aiLabel}>🎥 Video</Text>
                <Text style={styles.aiReason}>Al tratarse de un video se requiere una validación grupal</Text>
              </>
            ) : (
              <>
                <Text style={styles.aiLabel}>🤖 IA dice:</Text>
                <Text style={styles.aiReason}>{aiResult?.reason || 'Sin detalle'}</Text>
              </>
            )}
          </View>
        )}

        <View style={styles.voteButtons}>
          <TouchableOpacity
            style={[styles.voteButton, styles.approveButton]}
            onPress={() => handleVote(item.id, 'approve')}
            accessibilityRole="button"
            accessibilityLabel="Aprobar reto"
          >
            <Text style={styles.voteButtonText}>✅ Aprobado</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.voteButton, styles.rejectButton]}
            onPress={() => handleVote(item.id, 'reject')}
            accessibilityRole="button"
            accessibilityLabel="Rechazar reto"
          >
            <Text style={styles.voteButtonText}>❌ Rechazado</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={disputes}
        renderItem={renderDispute}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e94560" />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🗳️</Text>
            <Text style={styles.emptyText}>No hay retos para votar</Text>
            <Text style={styles.emptySubtext}>Cuando un reto no pueda ser validado por la IA, aparecerá acá</Text>
          </View>
        }
        contentContainerStyle={disputes.length === 0 && styles.emptyFlex}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e', padding: 16 },
  disputeCard: {
    backgroundColor: '#16213e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2196f3',
  },
  challengerName: { color: '#53a8b6', fontSize: 13, fontWeight: '600', marginBottom: 4 },
  disputeTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  disputeDesc: { fontSize: 14, color: '#aaa', marginBottom: 12 },
  disputeMedia: { width: '100%', height: 250, borderRadius: 8, marginBottom: 12, backgroundColor: '#000' },
  aiResult: { backgroundColor: '#1a1a2e', borderRadius: 8, padding: 10, marginBottom: 12 },
  aiLabel: { color: '#53a8b6', fontSize: 13, fontWeight: 'bold', marginBottom: 4 },
  aiReason: { color: '#ccc', fontSize: 13 },
  voteButtons: { flexDirection: 'row', gap: 12 },
  voteButton: { flex: 1, borderRadius: 8, padding: 12, alignItems: 'center' },
  approveButton: { backgroundColor: '#1b5e20' },
  rejectButton: { backgroundColor: '#b71c1c' },
  voteButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  emptyFlex: { flex: 1, justifyContent: 'center' },
  emptyContainer: { alignItems: 'center' },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: '#888', fontSize: 18, fontWeight: '600' },
  emptySubtext: { color: '#666', fontSize: 14, textAlign: 'center', marginTop: 8 },
});
