import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { api, clearTokens, getToken, setTokens } from '@/lib/api';
import { colors, DISCLAIMER } from '@/lib/theme';

export default function ProfileScreen() {
  const [email, setEmail] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    getToken().then((t) => setLoggedIn(!!t));
  }, []);

  const logout = async () => {
    await clearTokens();
    setLoggedIn(false);
    Alert.alert('Signed out');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.disclaimer}>{DISCLAIMER}</Text>

      {loggedIn ? (
        <>
          <Text style={styles.label}>Signed in</Text>
          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </>
      ) : (
        <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/login')}>
          <Text style={styles.loginText}>Sign In</Text>
        </TouchableOpacity>
      )}

      <View style={styles.info}>
        <Text style={styles.infoTitle}>About VDD Mobile</Text>
        <Text style={styles.infoText}>Version 1.0.0</Text>
        <Text style={styles.infoText}>Pair with desktop via QR code for synchronized analysis.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: colors.bg, gap: 16 },
  disclaimer: { fontSize: 10, color: '#92400e', backgroundColor: '#fef3c7', padding: 10, borderRadius: 8 },
  label: { fontSize: 16, fontWeight: '600' },
  loginBtn: { backgroundColor: colors.primary, padding: 14, borderRadius: 10, alignItems: 'center' },
  loginText: { color: '#fff', fontWeight: '600' },
  logoutBtn: { borderWidth: 1, borderColor: colors.danger, padding: 14, borderRadius: 10, alignItems: 'center' },
  logoutText: { color: colors.danger, fontWeight: '600' },
  info: { marginTop: 24, padding: 16, backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  infoTitle: { fontWeight: '600', marginBottom: 8 },
  infoText: { fontSize: 13, color: colors.muted, marginBottom: 4 },
});
