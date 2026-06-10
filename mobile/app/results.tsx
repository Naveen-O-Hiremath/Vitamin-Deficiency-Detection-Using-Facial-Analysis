import { ScrollView, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { type AnalysisResult } from '@/lib/api';
import { colors, DISCLAIMER, riskColors } from '@/lib/theme';

export default function ResultsScreen() {
  const { data } = useLocalSearchParams<{ data: string }>();
  let result: AnalysisResult | null = null;
  try {
    result = data ? JSON.parse(data) : null;
  } catch {
    result = null;
  }

  if (!result) {
    return (
      <View style={styles.center}>
        <Text>No results available</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.link}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Analysis Results</Text>
      <View style={styles.scoreBox}>
        <Text style={styles.score}>{result.overall_score}</Text>
        <Text style={styles.scoreLabel}>Overall Risk Index</Text>
      </View>

      <View style={styles.qualityRow}>
        <QualityChip label="Lighting" value={result.face_quality.lighting} />
        <QualityChip label="Blur" value={result.face_quality.blur} />
        <QualityChip label="Face" value={result.face_quality.face_detected ? 'Yes' : 'No'} />
      </View>

      {result.deficiencies.map((d) => (
        <View key={d.vitamin} style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.vitamin}>{d.vitamin}</Text>
            <View style={[styles.badge, { backgroundColor: (riskColors[d.risk_level] || colors.muted) + '22' }]}>
              <Text style={[styles.badgeText, { color: riskColors[d.risk_level] || colors.muted }]}>
                {d.risk_level}
              </Text>
            </View>
          </View>
          <View style={styles.barBg}>
            <View style={[styles.barFill, { width: `${d.score}%` }]} />
          </View>
          <Text style={styles.meta}>Score: {d.score} · Confidence: {(d.confidence * 100).toFixed(0)}%</Text>
          {d.indicators.map((ind, i) => (
            <Text key={i} style={styles.indicator}>• {ind}</Text>
          ))}
        </View>
      ))}

      <Text style={styles.recTitle}>Recommendations</Text>
      {result.recommendations.map((r, i) => (
        <Text key={i} style={styles.rec}>• {r}</Text>
      ))}

      <Text style={styles.disclaimer}>{DISCLAIMER}</Text>

      <TouchableOpacity style={styles.doneBtn} onPress={() => router.back()}>
        <Text style={styles.doneText}>Done</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function QualityChip({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipLabel}>{label}</Text>
      <Text style={styles.chipValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  link: { color: colors.primary },
  title: { fontSize: 22, fontWeight: '700' },
  scoreBox: { alignItems: 'center', padding: 16, backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  score: { fontSize: 48, fontWeight: '800', color: colors.primary },
  scoreLabel: { fontSize: 12, color: colors.muted },
  qualityRow: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, backgroundColor: colors.card, padding: 10, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  chipLabel: { fontSize: 10, color: colors.muted },
  chipValue: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  card: { backgroundColor: colors.card, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  vitamin: { fontWeight: '600', fontSize: 15 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  barBg: { height: 6, backgroundColor: '#e2e8f0', borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, backgroundColor: colors.primary, borderRadius: 3 },
  meta: { fontSize: 11, color: colors.muted, marginTop: 4 },
  indicator: { fontSize: 12, color: colors.muted, marginTop: 2 },
  recTitle: { fontWeight: '600', marginTop: 8 },
  rec: { fontSize: 13, color: colors.text, lineHeight: 20 },
  disclaimer: { fontSize: 10, color: '#92400e', backgroundColor: '#fef3c7', padding: 10, borderRadius: 8, marginTop: 8 },
  doneBtn: { backgroundColor: colors.primary, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8, marginBottom: 24 },
  doneText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
