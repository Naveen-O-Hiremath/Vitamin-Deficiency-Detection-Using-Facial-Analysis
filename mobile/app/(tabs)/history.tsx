import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { api, getToken, type Report } from '@/lib/api';
import { colors, DISCLAIMER, riskColors } from '@/lib/theme';

export default function HistoryScreen() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getToken().then(async (t) => {
      if (!t) {
        setLoading(false);
        return;
      }
      try {
        setReports(await api.listReports());
      } catch {
        /* ignore */
      } finally {
        setLoading(false);
      }
    });
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.disclaimer}>{DISCLAIMER}</Text>
      {reports.length === 0 ? (
        <Text style={styles.empty}>No reports yet. Scan a QR code or capture a photo.</Text>
      ) : (
        reports.map((r) => (
          <TouchableOpacity
            key={r.id}
            style={styles.card}
            onPress={() => router.push({ pathname: '/results', params: { data: JSON.stringify(r.results) } })}
          >
            <View>
              <Text style={styles.cardTitle}>{r.input_type.toUpperCase()}</Text>
              <Text style={styles.date}>{new Date(r.created_at).toLocaleString()}</Text>
            </View>
            <Text style={styles.score}>{r.overall_score}</Text>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  disclaimer: { fontSize: 10, color: '#92400e', backgroundColor: '#fef3c7', padding: 10, borderRadius: 8 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
  card: { backgroundColor: colors.card, padding: 16, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontWeight: '600', fontSize: 14 },
  date: { fontSize: 12, color: colors.muted, marginTop: 2 },
  score: { fontSize: 24, fontWeight: '700', color: colors.primary },
});

export { riskColors };
