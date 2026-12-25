import type { CapacitorConfig } from '@capacitor/cli';

const liveServerUrl = process.env.CAP_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: 'org.grsei.talentunbound',
  appName: 'Talent Unbound',
  webDir: 'dist',
  backgroundColor: '#06020A',
  android: {
    backgroundColor: '#06020A',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  server: liveServerUrl
    ? {
        url: liveServerUrl,
        cleartext: false,
        androidScheme: 'https',
      }
    : {
        androidScheme: 'https',
        cleartext: false,
      },
};

export default config;
