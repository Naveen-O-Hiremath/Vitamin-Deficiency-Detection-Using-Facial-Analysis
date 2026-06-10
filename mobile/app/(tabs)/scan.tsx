import { useState } from 'react';
import { View, Text, StyleSheet, Alert, Platform } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { api, getToken, parseQRData } from '@/lib/api';
import { colors } from '@/lib/theme';

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  if (!permission) {
    return <View style={styles.center}><Text>Requesting camera permission…</Text></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.msg}>Camera access is required to scan QR codes</Text>
        <Text style={styles.link} onPress={requestPermission}>Grant Permission</Text>
      </View>
    );
  }

  const handleScan = async ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);

    const parsed = parseQRData(data);
    if (!parsed) {
      Alert.alert('Invalid QR', 'This is not a VDD session QR code.');
      setScanned(false);
      return;
    }

    const token = await getToken();
    if (!token) {
      Alert.alert('Sign in required', 'Please sign in first.', [
        { text: 'Sign In', onPress: () => router.push('/login') },
        { text: 'Cancel', onPress: () => setScanned(false) },
      ]);
      return;
    }

    try {
      const deviceId = Platform.OS + '-' + Date.now();
      const join = await api.joinSession(parsed.sessionId, parsed.token, deviceId);
      router.push({
        pathname: '/capture',
        params: { sessionId: join.session_id, wsUrl: join.ws_url },
      });
    } catch (e) {
      Alert.alert('Join failed', e instanceof Error ? e.message : 'Could not join session');
      setScanned(false);
    }
  };

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : handleScan}
      />
      <View style={styles.overlay}>
        <Text style={styles.title}>Scan Desktop QR Code</Text>
        <Text style={styles.sub}>Point your camera at the QR code on the VDD web dashboard</Text>
        <View style={styles.frame} />
        {scanned && (
          <Text style={styles.processing} onPress={() => setScanned(false)}>Tap to scan again</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  msg: { textAlign: 'center', color: colors.muted, marginBottom: 12 },
  link: { color: colors.primary, fontWeight: '600' },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.4)' },
  title: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 8 },
  sub: { color: '#e2e8f0', fontSize: 13, textAlign: 'center', paddingHorizontal: 32, marginBottom: 32 },
  frame: { width: 240, height: 240, borderWidth: 2, borderColor: '#fff', borderRadius: 16 },
  processing: { color: '#fff', marginTop: 24, fontSize: 14 },
});
