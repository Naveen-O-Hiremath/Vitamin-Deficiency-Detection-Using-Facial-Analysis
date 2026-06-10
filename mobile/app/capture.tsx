import { useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { api, type AnalysisResult } from '@/lib/api';
import { colors } from '@/lib/theme';

export default function CaptureScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId?: string; wsUrl?: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [loading, setLoading] = useState(false);

  if (!permission?.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.msg}>Camera permission required</Text>
        <TouchableOpacity onPress={requestPermission}>
          <Text style={styles.link}>Grant access</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const takePhoto = async () => {
    if (!cameraRef.current || loading) return;
    setLoading(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.85 });
      if (!photo?.uri) throw new Error('Failed to capture photo');
      const result = await api.analyzePhoto(photo.uri, sessionId);
      router.replace({ pathname: '/results', params: { data: JSON.stringify(result) } });
    } catch (e) {
      Alert.alert('Analysis failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFillObject} facing="front" />
      <View style={styles.overlay}>
        {sessionId && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>● Paired with desktop</Text>
          </View>
        )}
        <Text style={styles.hint}>Position your face in the frame</Text>
        <TouchableOpacity style={styles.captureBtn} onPress={takePhoto} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <View style={styles.captureInner} />
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.cancel}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  msg: { color: colors.muted, marginBottom: 12 },
  link: { color: colors.primary, fontWeight: '600' },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 48, backgroundColor: 'rgba(0,0,0,0.2)' },
  badge: { position: 'absolute', top: 60, backgroundColor: colors.success, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  hint: { color: '#fff', marginBottom: 24, fontSize: 14 },
  captureBtn: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  captureInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#fff' },
  cancel: { color: '#fff', fontSize: 16 },
});
