import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fenixon.coldvault',
  appName: 'FENIXON Cold Vault',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
