import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Link, router } from 'expo-router';
import { api, getToken, type Report } from '@/lib/api';
import { colors, DISCLAIMER } from '@/lib/theme';

export default function HomeScreen() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    getToken().then(async (t) => {
      setLoggedIn(!!t);
      if (t) {
        try {
          const r = await api.listReports();
          setReports(r.slice(0, 3));
        } catch {
          /* ignore */
        }
      }
    });
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>VDD Mobile</Text>
        <Text style={styles.heroSub}>Vitamin Deficiency Detection</Text>
      </View>

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>{DISCLAIMER}</Text>
      </View>

      {!loggedIn ? (
        <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push('/login')}>
          <Text style={styles.primaryBtnText}>Sign In to Continue</Text>
        </TouchableOpacity>
      ) : (
        <>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push('/(tabs)/scan')}>
            <Text style={styles.primaryBtnText}>Scan Desktop QR Code</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.push('/capture')}>
            <Text style={styles.secondaryBtnText}>Quick Photo Analysis</Text>
          </TouchableOpacity>
        </>
      )}

      {reports.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Results</Text>
          {reports.map((r) => (
            <TouchableOpacity
              key={r.id}
              style={styles.card}
              onPress={() => router.push({ pathname: '/results', params: { data: JSON.stringify(r.results) } })}
            >
              <Text style={styles.cardTitle}>{r.input_type} — {new Date(r.created_at).toLocaleDateString()}</Text>
              <Text style={styles.score}>{r.overall_score}/100</Text>
            </TouchableOpacity>
          ))}
          <Link href="/(tabs)/history" asChild>
            <TouchableOpacity>
              <Text style={styles.link}>View all history →</Text>
            </TouchableOpacity>
          </Link>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 16 },
  hero: { marginTop: 8 },
  heroTitle: { fontSize: 28, fontWeight: '700', color: colors.primaryDark },
  heroSub: { fontSize: 14, color: colors.muted, marginTop: 4 },
  disclaimer: { backgroundColor: '#fef3c7', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#fcd34d' },
  disclaimerText: { fontSize: 11, color: '#92400e', lineHeight: 16 },
  primaryBtn: { backgroundColor: colors.primary, padding: 16, borderRadius: 12, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  secondaryBtn: { borderWidth: 1, borderColor: colors.primary, padding: 16, borderRadius: 12, alignItems: 'center' },
  secondaryBtnText: { color: colors.primary, fontWeight: '600', fontSize: 16 },
  section: { marginTop: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  card: { backgroundColor: colors.card, padding: 14, borderRadius: 10, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 13, color: colors.text, flex: 1 },
  score: { fontSize: 18, fontWeight: '700', color: colors.primary },
  link: { color: colors.primary, fontSize: 14, marginTop: 4 },
});
