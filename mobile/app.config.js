export default {
  expo: {
    name: 'VDD Mobile',
    slug: 'vdd-mobile',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'automatic',
    scheme: 'vdd',
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.vdd.mobile',
    },
    android: {
      package: 'com.vdd.mobile',
    },
    plugins: [
      'expo-router',
      [
        'expo-camera',
        {
          cameraPermission:
            'Allow VDD to access your camera for facial analysis and QR scanning.',
        },
      ],
    ],
    extra: {
      apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000',
      router: {
        origin: false,
      },
    },
  },
};
