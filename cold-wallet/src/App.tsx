import { useState } from 'react';
import { OnboardingFlow, type UnlockedSession } from './components/OnboardingFlow';
import { WalletDashboard } from './components/WalletDashboard';
import { loadEncryptedVaultFromDevice } from './utils/fnxCrypto';

export default function App() {
  const [lang, setLang] = useState<'ru' | 'en'>('ru');
  const [savedVaultJson, setSavedVaultJson] = useState<string | null>(() => loadEncryptedVaultFromDevice());
  const [session, setSession] = useState<UnlockedSession | null>(null);

  if (!session) {
    return (
      <OnboardingFlow
        lang={lang}
        onSetLang={setLang}
        savedVaultJson={savedVaultJson}
        onUnlockSuccess={(unlocked) => {
          setSavedVaultJson(loadEncryptedVaultFromDevice());
          setSession(unlocked);
        }}
        onVaultCleared={() => setSavedVaultJson(null)}
      />
    );
  }

  return (
    <WalletDashboard
      lang={lang}
      onSetLang={setLang}
      session={session}
      onUpdateSession={setSession}
      onLock={() => {
        setSavedVaultJson(loadEncryptedVaultFromDevice());
        setSession(null);
      }}
      onVaultReset={() => {
        setSavedVaultJson(null);
        setSession(null);
      }}
    />
  );
}
