import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { leaderboardAPI, groupsAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LeaderboardScreen({ route }) {
  const { groupId } = route.params;
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [week, setWeek] = useState(null);
  const [gonca, setGonca] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadLeaderboard = useCallback(async () => {
    try {
      const response = await leaderboardAPI.getLeaderboard(groupId);
      let board = response.data.leaderboard || [];
      setWeek(response.data.week);
      setGonca(response.data.gonca);

      // Si no hay leaderboard (no hay semana activa), mostrar miembros del grupo con 0 pts
      if (board.length === 0) {
        const groupRes = await groupsAPI.getGroup(groupId);
        const members = groupRes.data.members || [];
        board = members.map((m) => ({
          id: m.id,
          username: m.username,
          avatar_url: m.avatar_url,
          points_earned: 0,
        }));
      }

      setLeaderboard(board);
    } catch (error) {
      console.error('Error cargando leaderboard:', error);
    }
  }, [groupId]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  async function onRefresh() {
    setRefreshing(true);
    await loadLeaderboard();
    setRefreshing(false);
  }

  function getMedal(index) {
    switch (index) {
      case 0: return '🥇';
      case 1: return '🥈';
      case 2: return '🥉';
      default: return `${index + 1}.`;
    }
  }

  function renderPlayer({ item, index }) {
    const isMe = item.id === user?.id;
    const isLast = index === leaderboard.length - 1 && leaderboard.length > 1;

    return (
      <View style={[styles.playerRow, isMe && styles.myRow, isLast && styles.lastRow]}>
        <Text style={styles.medal}>{getMedal(index)}</Text>
        <View style={styles.playerInfo}>
          <Text style={[styles.playerName, isMe && styles.myName]}>
            {item.username} {isMe ? '(vos)' : ''}
          </Text>
        </View>
        <Text style={styles.playerPoints}>{item.points_earned} pts</Text>
        {isLast && <Text style={styles.goncaEmoji}>🫣</Text>}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {week ? (
        <View style={styles.weekInfo}>
          <Text style={styles.weekTitle}>Semana {week.week_number}</Text>
          <Text style={styles.weekDates}>
            {new Date(week.start_date).toLocaleDateString('es-AR')} - {new Date(week.end_date).toLocaleDateString('es-AR')}
          </Text>
        </View>
      ) : (
        <View style={styles.weekInfo}>
          <Text style={styles.weekTitle}>Sin semana activa</Text>
          <Text style={styles.weekDates}>La primera semana arranca el próximo lunes</Text>
        </View>
      )}

      {gonca && (
        <View style={styles.goncaBanner}>
          <Text style={styles.goncaTitle}>🫣 El Gonca de la semana</Text>
          <Text style={styles.goncaName}>{gonca.username}</Text>
          {gonca.challenge_title && (
            <Text style={styles.goncaChallenge}>Reto: {gonca.challenge_title}</Text>
          )}
        </View>
      )}

      <FlatList
        data={leaderboard}
        renderItem={renderPlayer}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e94560" />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No hay miembros en este grupo todavía</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e', padding: 16 },
  weekInfo: { alignItems: 'center', marginBottom: 16 },
  weekTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  weekDates: { fontSize: 14, color: '#888', marginTop: 4, textAlign: 'center' },
  goncaBanner: {
    backgroundColor: '#3d1f1f',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e94560',
  },
  goncaTitle: { fontSize: 16, color: '#e94560', fontWeight: 'bold' },
  goncaName: { fontSize: 24, color: '#fff', fontWeight: 'bold', marginTop: 4 },
  goncaChallenge: { fontSize: 14, color: '#aaa', marginTop: 8, textAlign: 'center' },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16213e',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  myRow: { borderColor: '#53a8b6', backgroundColor: '#1a2a3e' },
  lastRow: { borderColor: '#e94560', backgroundColor: '#2a1a1e' },
  medal: { fontSize: 22, marginRight: 12, minWidth: 32 },
  playerInfo: { flex: 1 },
  playerName: { fontSize: 16, color: '#fff', fontWeight: '600' },
  myName: { color: '#53a8b6' },
  playerPoints: { fontSize: 18, fontWeight: 'bold', color: '#e94560' },
  goncaEmoji: { fontSize: 20, marginLeft: 8 },
  emptyText: { color: '#888', textAlign: 'center', fontSize: 16, marginTop: 60 },
});
