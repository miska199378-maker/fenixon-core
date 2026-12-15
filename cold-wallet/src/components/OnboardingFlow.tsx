import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileKey,
  KeyRound,
  Lock,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  clearEncryptedVaultFromDevice,
  decryptVaultPayload,
  deriveWalletFromPrivBytes,
  encryptVaultPayload,
  generateSeedMnemonic,
  getBip39Wordlist,
  hexToBytes,
  isValidMnemonic,
  normalizeMnemonic,
  saveEncryptedVaultToDevice,
  wifToPrivKey,
  type VaultSecretPayload,
} from '../utils/fnxCrypto';
import { FnxLogo } from './FnxLogo';

export interface UnlockedSession {
  payload: VaultSecretPayload;
  password: string;
}

interface OnboardingFlowProps {
  lang: 'ru' | 'en';
  onSetLang: (lang: 'ru' | 'en') => void;
  savedVaultJson: string | null;
  onUnlockSuccess: (session: UnlockedSession) => void;
  onVaultCleared: () => void;
}

type FlowMode = 'unlock' | 'welcome' | 'create' | 'recover-seed' | 'import-key';
type CreateStep = 1 | 2 | 3 | 4;

function pickQuizIndices(words: string[]): number[] {
  const pool = words.map((_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3).sort((a, b) => a - b);
}

function buildOptionsForWord(target: string, allWords: string[]): string[] {
  const dict = getBip39Wordlist();
  const distractors = new Set<string>([target]);
  for (const w of allWords) {
    if (distractors.size >= 4) break;
    if (w !== target) distractors.add(w);
  }
  while (distractors.size < 4) {
    const rand = dict[Math.floor(Math.random() * dict.length)];
    distractors.add(rand);
  }
  return Array.from(distractors).sort();
}

export function OnboardingFlow({
  lang,
  onSetLang,
  savedVaultJson,
  onUnlockSuccess,
  onVaultCleared,
}: OnboardingFlowProps) {
  const ru = lang === 'ru';

  const savedMeta = useMemo(() => {
    if (!savedVaultJson) return null;
    try {
      const parsed = JSON.parse(savedVaultJson) as { walletName?: string; kind?: string };
      return {
        walletName: parsed.walletName || 'FENIXON Vault',
        kind: parsed.kind || 'hd-mnemonic',
      };
    } catch {
      return { walletName: 'FENIXON Vault', kind: 'hd-mnemonic' };
    }
  }, [savedVaultJson]);

  const [mode, setMode] = useState<FlowMode>(savedVaultJson ? 'unlock' : 'welcome');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [unlockPass, setUnlockPass] = useState('');
  const [showUnlockPass, setShowUnlockPass] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [createStep, setCreateStep] = useState<CreateStep>(1);
  const [walletName, setWalletName] = useState('Main Vault');
  const [wordCount, setWordCount] = useState<12 | 24>(12);
  const [bip39Passphrase, setBip39Passphrase] = useState('');
  const [generatedMnemonic, setGeneratedMnemonic] = useState('');
  const [revealMnemonic, setRevealMnemonic] = useState(true);
  const [copiedSeed, setCopiedSeed] = useState(false);
  const [backedUpAck, setBackedUpAck] = useState(false);
  const [quizIndices, setQuizIndices] = useState<number[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);

  const [recoverSeedInput, setRecoverSeedInput] = useState('');
  const [recoverBip39Pass, setRecoverBip39Pass] = useState('');
  const [recoverWalletName, setRecoverWalletName] = useState('Recovered Vault');
  const [recoverPassword, setRecoverPassword] = useState('');
  const [recoverPassword2, setRecoverPassword2] = useState('');

  const [wifInput, setWifInput] = useState('');
  const [wifWalletName, setWifWalletName] = useState('Imported Key');
  const [wifPassword, setWifPassword] = useState('');
  const [wifPassword2, setWifPassword2] = useState('');
  const [fileVaultJson, setFileVaultJson] = useState<string | null>(null);
  const [filePassword, setFilePassword] = useState('');

  const mnemonicWords = useMemo(
    () => (generatedMnemonic ? generatedMnemonic.split(' ') : []),
    [generatedMnemonic]
  );

  const quizOptions = useMemo(() => {
    const map: Record<number, string[]> = {};
    for (const idx of quizIndices) {
      map[idx] = buildOptionsForWord(mnemonicWords[idx] || '', mnemonicWords);
    }
    return map;
  }, [quizIndices, mnemonicWords]);

  const recoverWordsList = useMemo(() => {
    const norm = normalizeMnemonic(recoverSeedInput);
    return norm ? norm.split(' ') : [];
  }, [recoverSeedInput]);

  const recoverValid = useMemo(() => isValidMnemonic(recoverSeedInput), [recoverSeedInput]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!savedVaultJson) return;
    setError('');
    setBusy(true);
    try {
      const payload = await decryptVaultPayload(savedVaultJson, unlockPass);
      onUnlockSuccess({ payload, password: unlockPass });
    } catch {
      setError(ru ? 'Неверный пароль или повреждённый сейф.' : 'Incorrect password or corrupted vault.');
    } finally {
      setBusy(false);
    }
  };

  const startCreateFlow = () => {
    setError('');
    const phrase = generateSeedMnemonic(wordCount);
    setGeneratedMnemonic(phrase);
    setBackedUpAck(false);
    setRevealMnemonic(true);
    setQuizIndices(pickQuizIndices(phrase.split(' ')));
    setQuizAnswers({});
    setCreateStep(2);
  };

  const regenerateSeed = () => {
    const phrase = generateSeedMnemonic(wordCount);
    setGeneratedMnemonic(phrase);
    setBackedUpAck(false);
    setQuizIndices(pickQuizIndices(phrase.split(' ')));
    setQuizAnswers({});
  };

  const copySeed = async () => {
    await navigator.clipboard?.writeText(generatedMnemonic);
    setCopiedSeed(true);
    setTimeout(() => setCopiedSeed(false), 1800);
  };

  const verifyQuizAndProceed = () => {
    setError('');
    for (const idx of quizIndices) {
      if (quizAnswers[idx] !== mnemonicWords[idx]) {
        setError(
          ru
            ? `Проверьте слово #${idx + 1} — выбор не совпадает с вашей сид-фразой.`
            : `Word #${idx + 1} does not match your seed phrase.`
        );
        return;
      }
    }
    setCreateStep(4);
  };

  const finishCreateWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError(ru ? 'Пароль должен содержать минимум 8 символов.' : 'Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(ru ? 'Пароли не совпадают.' : 'Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const payload: VaultSecretPayload = {
        kind: 'hd-mnemonic',
        walletName: walletName.trim() || 'Main Vault',
        mnemonic: generatedMnemonic,
        bip39Passphrase: bip39Passphrase,
        accountCount: 1,
        createdAt: Date.now(),
      };
      const encrypted = await encryptVaultPayload(payload, newPassword);
      saveEncryptedVaultToDevice(encrypted);
      onUnlockSuccess({ payload, password: newPassword });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Encryption error');
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverSeed = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const norm = normalizeMnemonic(recoverSeedInput);
    if (!isValidMnemonic(norm)) {
      setError(
        ru
          ? 'Неверная сид-фраза. Проверьте порядок, орфографию и количество слов (12 или 24).'
          : 'Invalid BIP39 seed phrase. Check word spelling and count (12 or 24).'
      );
      return;
    }
    if (recoverPassword.length < 8) {
      setError(ru ? 'Придумайте пароль защиты от 8 символов.' : 'Set a vault password (at least 8 characters).');
      return;
    }
    if (recoverPassword !== recoverPassword2) {
      setError(ru ? 'Пароли не совпадают.' : 'Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const payload: VaultSecretPayload = {
        kind: 'hd-mnemonic',
        walletName: recoverWalletName.trim() || 'Recovered Vault',
        mnemonic: norm,
        bip39Passphrase: recoverBip39Pass,
        accountCount: 1,
        createdAt: Date.now(),
      };
      const encrypted = await encryptVaultPayload(payload, recoverPassword);
      saveEncryptedVaultToDevice(encrypted);
      onUnlockSuccess({ payload, password: recoverPassword });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recovery error');
    } finally {
      setBusy(false);
    }
  };

  const handleImportWif = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const raw = wifInput.trim();
    if (!raw) {
      setError(ru ? 'Введите WIF или 64 hex-символа ключа.' : 'Enter WIF or 64-hex private key.');
      return;
    }
    let normalizedWif = raw;
    try {
      const priv = /^[0-9a-fA-F]{64}$/.test(raw) ? hexToBytes(raw) : wifToPrivKey(raw);
      normalizedWif = deriveWalletFromPrivBytes(priv).wif;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid WIF');
      return;
    }
    if (wifPassword.length < 8) {
      setError(ru ? 'Пароль защиты должен быть от 8 символов.' : 'Password must be at least 8 characters.');
      return;
    }
    if (wifPassword !== wifPassword2) {
      setError(ru ? 'Пароли не совпадают.' : 'Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const payload: VaultSecretPayload = {
        kind: 'single-wif',
        walletName: wifWalletName.trim() || 'Imported Key',
        wif: normalizedWif,
        createdAt: Date.now(),
      };
      const encrypted = await encryptVaultPayload(payload, wifPassword);
      saveEncryptedVaultToDevice(encrypted);
      onUnlockSuccess({ payload, password: wifPassword });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import error');
    } finally {
      setBusy(false);
    }
  };

  const handleFileSelected = async (file?: File) => {
    if (!file) return;
    setError('');
    const txt = await file.text();
    setFileVaultJson(txt);
  };

  const handleUnlockFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileVaultJson) return;
    setError('');
    setBusy(true);
    try {
      const payload = await decryptVaultPayload(fileVaultJson, filePassword);
      const reEncrypted = await encryptVaultPayload(payload, filePassword);
      saveEncryptedVaultToDevice(reEncrypted);
      onUnlockSuccess({ payload, password: filePassword });
    } catch {
      setError(ru ? 'Неверный пароль от файла .fnxvault.' : 'Incorrect password for .fnxvault file.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearVault = () => {
    clearEncryptedVaultFromDevice();
    onVaultCleared();
    setConfirmReset(false);
    setUnlockPass('');
    setMode('welcome');
  };

  return (
    <div className="min-h-screen bg-[#090A0F] text-zinc-100 flex flex-col">
      <header className="h-16 border-b border-white/[0.08] px-6 flex items-center justify-between gap-8 max-w-[1440px] w-full mx-auto">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <FnxLogo className="w-8 h-8" />
          <span className="font-display text-base font-bold tracking-tight text-white">FENIXON Vault</span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-400">
          <button
            type="button"
            onClick={() => {
              setError('');
              setMode('welcome');
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {ru ? 'Главная' : 'Home'}
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              setCreateStep(1);
              setMode('create');
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {ru ? 'Регистрация' : 'Create Wallet'}
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              setMode('recover-seed');
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {ru ? 'Восстановить' : 'Recover Seed'}
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              setMode('import-key');
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {ru ? 'Импорт WIF' : 'Import Key'}
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onSetLang(ru ? 'en' : 'ru')}
            className="px-3.5 py-1.5 text-xs font-medium text-zinc-300 border border-white/[0.12] hover:border-amber-500/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {ru ? 'EN' : 'RU'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <section className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-mono text-amber-400">
              Native SegWit fnx1 · BIP39 / BIP84 · AES-256-GCM
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
              {ru
                ? 'Некастодиальный кошелёк FENIXON с полной защитой сид-фразой'
                : 'Self-Custody FENIXON Wallet with Full Seed Phrase Recovery'}
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              {ru
                ? 'Создавайте новые HD-кошельки за 60 секунд, восстанавливайте доступ по 12 или 24 словам BIP39 и подписывайте транзакции оффлайн без передачи ключей в сеть.'
                : 'Register new HD vaults in 60 seconds, recover anytime with a 12 or 24-word BIP39 phrase, and sign transactions deterministically offline.'}
            </p>
          </div>

          <div className="border-t border-white/[0.08] pt-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-100">
                  {ru ? 'Стандарт BIP39 и деривация BIP84' : 'BIP39 Seed & BIP84 Derivation'}
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {ru
                    ? 'Единая фраза восстановления открывает неограниченное число адресов fnx1... по пути m/84\'/0\'/0\'/0/i.'
                    : 'One backup phrase derives unlimited fnx1... SegWit addresses along m/84\'/0\'/0\'/0/i.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-100">
                  {ru ? 'Локальное шифрование PBKDF2 + AES-256-GCM' : 'Local AES-256-GCM Encryption'}
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {ru
                    ? 'Сид-фраза шифруется вашим паролем (210 000 раундов) прямо на устройстве — без серверов и утечек.'
                    : 'Your seed phrase is encrypted locally with 210,000 PBKDF2 rounds and never leaves your device.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 bg-[#11131A] border border-white/[0.08] rounded-2xl p-6 sm:p-8">
          {mode === 'unlock' && savedVaultJson && (
            <form onSubmit={handleUnlock} className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-zinc-400">{ru ? 'Защищённый сейф найден на устройстве' : 'Encrypted vault found on device'}</p>
                  <h2 className="font-display text-2xl font-bold text-white mt-1">{savedMeta?.walletName}</h2>
                </div>
                <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5 text-amber-400" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-zinc-300">
                  {ru ? 'Введите пароль от кошелька' : 'Enter wallet password'}
                </label>
                <div className="relative">
                  <input
                    type={showUnlockPass ? 'text' : 'password'}
                    value={unlockPass}
                    onChange={(e) => setUnlockPass(e.target.value)}
                    placeholder={ru ? 'Пароль (минимум 8 символов)' : 'Password (min 8 chars)'}
                    autoFocus
                    className="w-full bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-3 pr-11 text-sm text-white outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowUnlockPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                    aria-label="Toggle password"
                  >
                    {showUnlockPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3.5 py-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy || !unlockPass}
                className="w-full py-3 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {busy
                  ? ru
                    ? 'Расшифровка...'
                    : 'Unlocking...'
                  : ru
                  ? 'Разблокировать кошелёк'
                  : 'Unlock Wallet'}
              </button>

              <div className="border-t border-white/[0.08] pt-5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('recover-seed');
                  }}
                  className="text-zinc-300 hover:text-amber-400 transition-colors cursor-pointer"
                >
                  {ru ? 'Восстановить по сид-фразе' : 'Recover via seed phrase'}
                </button>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    {ru ? 'Сменить / удалить сейф с устройства' : 'Switch / remove vault from device'}
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-red-400">{ru ? 'Точно удалить?' : 'Delete local vault?'}</span>
                    <button
                      type="button"
                      onClick={handleClearVault}
                      className="px-2.5 py-1 bg-red-500/20 text-red-300 rounded-md hover:bg-red-500/30 cursor-pointer"
                    >
                      {ru ? 'Да, сбросить' : 'Yes, reset'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-2.5 py-1 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      {ru ? 'Отмена' : 'Cancel'}
                    </button>
                  </div>
                )}
              </div>
            </form>
          )}

          {mode === 'welcome' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {ru ? 'Добро пожаловать в FENIXON Vault' : 'Welcome to FENIXON Vault'}
                </h2>
                <p className="text-sm text-zinc-400 mt-1">
                  {ru
                    ? 'Выберите способ входа: регистрация нового кошелька или восстановление существующего.'
                    : 'Choose how to get started: register a new vault or restore an existing wallet.'}
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setCreateStep(1);
                    setMode('create');
                  }}
                  className="w-full text-left p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 hover:border-amber-400 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-amber-500 text-zinc-950 flex items-center justify-center shrink-0">
                      <PlusCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-white text-sm">
                        {ru ? 'Создать новый кошелёк (Регистрация)' : 'Create New Wallet (Register)'}
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5">
                        {ru
                          ? 'Получите новую сид-фразу из 12 или 24 слов и установите пароль'
                          : 'Generate a new 12 or 24-word seed phrase and set a password'}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('recover-seed');
                  }}
                  className="w-full text-left p-4 rounded-xl bg-[#090A0F] border border-white/[0.1] hover:border-white/25 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-zinc-800 text-emerald-400 flex items-center justify-center shrink-0">
                      <RotateCcw className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-white text-sm">
                        {ru ? 'Восстановить через сид-фразу (12 / 24 слова)' : 'Recover with Seed Phrase (12 / 24 words)'}
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5">
                        {ru
                          ? 'Восстановите доступ ко всем адресам из резервной фразы BIP39'
                          : 'Restore full wallet access from your BIP39 backup phrase'}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-zinc-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('import-key');
                  }}
                  className="w-full text-left p-4 rounded-xl bg-[#090A0F] border border-white/[0.1] hover:border-white/25 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-zinc-800 text-zinc-300 flex items-center justify-center shrink-0">
                      <KeyRound className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-white text-sm">
                        {ru ? 'Импорт ключа WIF или файла .fnxvault' : 'Import WIF Key or .fnxvault File'}
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5">
                        {ru
                          ? 'Для пользователей со старым ключом WIF или сохранённым бэкапом'
                          : 'For existing single WIF keys or encrypted .fnxvault backups'}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-zinc-400 shrink-0" />
                </button>
              </div>
            </div>
          )}

          {mode === 'create' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    if (createStep > 1) setCreateStep((s) => (s - 1) as CreateStep);
                    else setMode(savedVaultJson ? 'unlock' : 'welcome');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{ru ? 'Назад' : 'Back'}</span>
                </button>
                <span className="text-xs font-mono text-zinc-400 tabular-nums">
                  {ru ? `Шаг ${createStep} из 4` : `Step ${createStep} of 4`}
                </span>
              </div>

              {createStep === 1 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">
                      {ru ? 'Создание нового кошелька' : 'Create New Wallet'}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      {ru
                        ? 'Задайте название и длину секретной сид-фразы.'
                        : 'Choose a wallet label and seed phrase length.'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-zinc-300">
                      {ru ? 'Название кошелька' : 'Wallet Name'}
                    </label>
                    <input
                      type="text"
                      value={walletName}
                      onChange={(e) => setWalletName(e.target.value)}
                      placeholder="Main Vault"
                      className="w-full bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-zinc-300">
                      {ru ? 'Длина сид-фразы (BIP39)' : 'Seed Phrase Length (BIP39)'}
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setWordCount(12)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          wordCount === 12
                            ? 'bg-amber-500/10 border-amber-500 text-white'
                            : 'bg-[#090A0F] border-white/[0.1] text-zinc-400 hover:text-white'
                        }`}
                      >
                        <div className="font-semibold text-sm">{ru ? '12 слов' : '12 Words'}</div>
                        <div className="text-xs text-zinc-400 mt-0.5">128-bit · {ru ? 'Стандарт' : 'Standard'}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setWordCount(24)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          wordCount === 24
                            ? 'bg-amber-500/10 border-amber-500 text-white'
                            : 'bg-[#090A0F] border-white/[0.1] text-zinc-400 hover:text-white'
                        }`}
                      >
                        <div className="font-semibold text-sm">{ru ? '24 слова' : '24 Words'}</div>
                        <div className="text-xs text-zinc-400 mt-0.5">256-bit · {ru ? 'Макс. защита' : 'Max security'}</div>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-zinc-300">
                      {ru ? 'Дополнительная кодовая фраза BIP39 (необязательно)' : 'Optional BIP39 Passphrase (Advanced)'}
                    </label>
                    <input
                      type="password"
                      value={bip39Passphrase}
                      onChange={(e) => setBip39Passphrase(e.target.value)}
                      placeholder={ru ? 'Оставьте пустым, если не требуется' : 'Leave empty if not needed'}
                      className="w-full bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={startCreateFlow}
                    className="w-full py-3 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
                  >
                    {ru ? 'Сгенерировать сид-фразу' : 'Generate Seed Phrase'}
                  </button>
                </div>
              )}

              {createStep === 2 && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-white">
                        {ru ? 'Запишите вашу сид-фразу' : 'Write Down Your Seed Phrase'}
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">
                        {ru
                          ? 'Это единственный способ восстановить доступ при потере устройства. Никому не показывайте эти слова.'
                          : 'This is the only way to restore your wallet. Never share these words with anyone.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setRevealMnemonic((v) => !v)}
                        className="px-3 py-1.5 text-xs bg-[#090A0F] border border-white/[0.12] rounded-lg text-zinc-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {revealMnemonic ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{revealMnemonic ? (ru ? 'Скрыть' : 'Hide') : (ru ? 'Показать' : 'Reveal')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={regenerateSeed}
                        className="px-3 py-1.5 text-xs bg-[#090A0F] border border-white/[0.12] rounded-lg text-zinc-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                        title={ru ? 'Сгенерировать новую фразу' : 'Generate new phrase'}
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className={`grid gap-2 ${wordCount === 24 ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'}`}>
                    {mnemonicWords.map((word, idx) => (
                      <div
                        key={idx}
                        className="bg-[#090A0F] border border-white/[0.08] rounded-lg px-3 py-2 flex items-center gap-2"
                      >
                        <span className="text-[11px] font-mono text-zinc-500 w-5 tabular-nums">{idx + 1}.</span>
                        <span className={`font-mono text-xs text-white ${revealMnemonic ? '' : 'blur-sm select-none'}`}>
                          {word}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={copySeed}
                      className="px-3.5 py-2 text-xs font-medium bg-[#090A0F] border border-white/[0.12] hover:border-amber-500/50 rounded-lg text-zinc-200 inline-flex items-center gap-2 cursor-pointer"
                    >
                      {copiedSeed ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedSeed ? (ru ? 'Скопировано' : 'Copied') : (ru ? 'Копировать фразу' : 'Copy Phrase')}</span>
                    </button>

                    <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={backedUpAck}
                        onChange={(e) => setBackedUpAck(e.target.checked)}
                        className="accent-amber-500 w-4 h-4 rounded"
                      />
                      <span>{ru ? 'Я сохранил(а) фразу в надёжном месте' : 'I safely backed up my phrase'}</span>
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={!backedUpAck}
                    onClick={() => {
                      setError('');
                      setCreateStep(3);
                    }}
                    className="w-full py-3 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
                  >
                    {ru ? 'Продолжить к проверке фразы' : 'Continue to Seed Verification'}
                  </button>
                </div>
              )}

              {createStep === 3 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">
                      {ru ? 'Подтверждение сид-фразы' : 'Verify Your Seed Phrase'}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      {ru
                        ? 'Выберите правильные слова для указанных позиций, чтобы убедиться в верности записи.'
                        : 'Select the matching words for each position to confirm your backup.'}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {quizIndices.map((idx) => (
                      <div key={idx} className="space-y-2">
                        <div className="text-xs font-medium text-zinc-300 font-mono">
                          {ru ? `Слово #${idx + 1}` : `Word #${idx + 1}`}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {(quizOptions[idx] || []).map((option) => {
                            const selected = quizAnswers[idx] === option;
                            return (
                              <button
                                key={option}
                                type="button"
                                onClick={() => setQuizAnswers((prev) => ({ ...prev, [idx]: option }))}
                                className={`py-2 px-3 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                                    : 'bg-[#090A0F] border-white/[0.1] text-zinc-300 hover:border-white/25'
                                }`}
                              >
                                {option}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {error && (
                    <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3.5 py-2.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={verifyQuizAndProceed}
                      className="flex-1 py-3 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
                    >
                      {ru ? 'Подтвердить слова' : 'Confirm Words'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setCreateStep(4);
                      }}
                      className="py-3 px-4 rounded-xl bg-[#090A0F] border border-white/[0.1] hover:border-white/25 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {ru ? 'Пропустить проверку' : 'Skip verification'}
                    </button>
                  </div>
                </div>
              )}

              {createStep === 4 && (
                <form onSubmit={finishCreateWallet} className="space-y-5">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">
                      {ru ? 'Установите пароль защиты' : 'Set Vault Password'}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      {ru
                        ? 'Пароль шифрует ваш кошелёк на устройстве и потребуется при каждом входе.'
                        : 'This password encrypts your wallet locally and unlocks your vault.'}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="relative">
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={ru ? 'Пароль (минимум 8 символов)' : 'Password (min 8 characters)'}
                        className="w-full bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-3 pr-11 text-sm text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                      >
                        {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={ru ? 'Повторите пароль' : 'Confirm password'}
                      className="w-full bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                    />
                  </div>

                  {error && (
                    <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3.5 py-2.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-3 px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
                  >
                    {busy
                      ? ru
                        ? 'Шифрование сейфа...'
                        : 'Encrypting vault...'
                      : ru
                      ? 'Завершить регистрацию и открыть кошелёк'
                      : 'Finish & Open Wallet'}
                  </button>
                </form>
              )}
            </div>
          )}

          {mode === 'recover-seed' && (
            <form onSubmit={handleRecoverSeed} className="space-y-5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode(savedVaultJson ? 'unlock' : 'welcome');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{ru ? 'Назад' : 'Back'}</span>
                </button>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    recoverValid ? 'text-emerald-400' : 'text-zinc-400'
                  }`}
                >
                  {recoverWordsList.length} {ru ? 'слов' : 'words'} ·{' '}
                  {recoverValid
                    ? ru
                      ? 'BIP39 валидна'
                      : 'Valid BIP39'
                    : ru
                    ? 'введите 12 или 24 слова'
                    : 'enter 12 or 24 words'}
                </span>
              </div>

              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  {ru ? 'Восстановление кошелька по сид-фразе' : 'Recover Wallet via Seed Phrase'}
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  {ru
                    ? 'Вставьте 12 или 24 слова через пробел. Ключи вычисляются локально по BIP84 (fnx1...).'
                    : 'Paste your 12 or 24 words separated by spaces. Keys are derived locally via BIP84.'}
                </p>
              </div>

              <textarea
                rows={4}
                value={recoverSeedInput}
                onChange={(e) => setRecoverSeedInput(e.target.value)}
                placeholder={
                  ru
                    ? 'word1 word2 word3 ... (12 или 24 слова BIP39)'
                    : 'word1 word2 word3 ... (12 or 24 BIP39 words)'
                }
                className="w-full bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl p-3.5 text-xs font-mono text-white outline-none leading-relaxed"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={recoverWalletName}
                  onChange={(e) => setRecoverWalletName(e.target.value)}
                  placeholder={ru ? 'Название кошелька' : 'Wallet name'}
                  className="bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                />
                <input
                  type="password"
                  value={recoverBip39Pass}
                  onChange={(e) => setRecoverBip39Pass(e.target.value)}
                  placeholder={ru ? 'BIP39 Passphrase (если была)' : 'BIP39 Passphrase (optional)'}
                  className="bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  value={recoverPassword}
                  onChange={(e) => setRecoverPassword(e.target.value)}
                  placeholder={ru ? 'Новый пароль (от 8 символов)' : 'New password (min 8 chars)'}
                  className="bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                />
                <input
                  type="password"
                  value={recoverPassword2}
                  onChange={(e) => setRecoverPassword2(e.target.value)}
                  placeholder={ru ? 'Повторите пароль' : 'Confirm password'}
                  className="bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3.5 py-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
              >
                {busy
                  ? ru
                    ? 'Восстановление...'
                    : 'Restoring...'
                  : ru
                  ? 'Восстановить и открыть кошелёк'
                  : 'Restore & Open Wallet'}
              </button>
            </form>
          )}

          {mode === 'import-key' && (
            <div className="space-y-6">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode(savedVaultJson ? 'unlock' : 'welcome');
                }}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{ru ? 'Назад' : 'Back'}</span>
              </button>

              <form onSubmit={handleUnlockFile} className="space-y-3 border-b border-white/[0.08] pb-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <FileKey className="w-4 h-4 text-amber-400" />
                  <span>{ru ? 'Открыть резервный файл .fnxvault' : 'Open Encrypted .fnxvault File'}</span>
                </div>

                <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#090A0F] border border-dashed border-white/20 hover:border-amber-500/60 cursor-pointer text-xs text-zinc-300">
                  <span className="truncate">
                    {fileVaultJson
                      ? ru
                        ? 'Файл .fnxvault загружен — введите пароль ниже'
                        : '.fnxvault loaded — enter password below'
                      : ru
                      ? 'Выбрать файл .fnxvault или .json'
                      : 'Choose .fnxvault or .json file'}
                  </span>
                  <Upload className="w-4 h-4 text-amber-400 shrink-0" />
                  <input
                    type="file"
                    accept=".fnxvault,.json"
                    className="hidden"
                    onChange={(e) => handleFileSelected(e.target.files?.[0])}
                  />
                </label>

                {fileVaultJson && (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="password"
                      value={filePassword}
                      onChange={(e) => setFilePassword(e.target.value)}
                      placeholder={ru ? 'Пароль от файла .fnxvault' : 'Password for .fnxvault'}
                      className="flex-1 bg-[#090A0F] border border-white/[0.12] rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                    >
                      {ru ? 'Расшифровать' : 'Decrypt'}
                    </button>
                  </div>
                )}
              </form>

              <form onSubmit={handleImportWif} className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <KeyRound className="w-4 h-4 text-zinc-300" />
                  <span>{ru ? 'Импорт приватного ключа (WIF или 64 hex)' : 'Import Private Key (WIF or 64-hex)'}</span>
                </div>

                <input
                  type="password"
                  value={wifInput}
                  onChange={(e) => setWifInput(e.target.value)}
                  placeholder={ru ? 'WIF (5.../K.../L...) или 64 hex-символа' : 'WIF (5.../K.../L...) or 64-hex key'}
                  className="w-full bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs font-mono text-white outline-none"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={wifWalletName}
                    onChange={(e) => setWifWalletName(e.target.value)}
                    placeholder={ru ? 'Название' : 'Name'}
                    className="bg-[#090A0F] border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                  <input
                    type="password"
                    value={wifPassword}
                    onChange={(e) => setWifPassword(e.target.value)}
                    placeholder={ru ? 'Пароль (8+ симв.)' : 'Password (8+ chars)'}
                    className="bg-[#090A0F] border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                  <input
                    type="password"
                    value={wifPassword2}
                    onChange={(e) => setWifPassword2(e.target.value)}
                    placeholder={ru ? 'Повтор пароля' : 'Confirm'}
                    className="bg-[#090A0F] border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3.5 py-2.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
                >
                  {ru ? 'Импортировать и зашифровать' : 'Import & Encrypt Vault'}
                </button>
              </form>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
