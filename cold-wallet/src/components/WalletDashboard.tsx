import { useCallback, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  buildAndSignP2wpkhTx,
  clearEncryptedVaultFromDevice,
  decodeBech32Address,
  deriveHdAccount,
  deriveWalletFromPrivBytes,
  encryptVaultPayload,
  hexToBytes,
  saveEncryptedVaultToDevice,
  wifToPrivKey,
  type FnxUtxo,
} from '../utils/fnxCrypto';
import { FnxLogo } from './FnxLogo';
import type { UnlockedSession } from './OnboardingFlow';

declare global {
  interface Window {
    fnxNative?: {
      isElectron: boolean;
      getAirGap: () => Promise<boolean>;
      setAirGap: (val: boolean) => Promise<boolean>;
      saveFile: (name: string, content: string) => Promise<{ ok: boolean; filePath?: string }>;
      openFile: () => Promise<{ ok: boolean; content?: string }>;
    };
  }
}

type NavTab = 'overview' | 'receive' | 'send' | 'security';

interface DerivedDisplayAccount {
  index: number;
  path: string;
  address: string;
  wif: string;
  privHex: string;
}

interface WalletDashboardProps {
  lang: 'ru' | 'en';
  onSetLang: (lang: 'ru' | 'en') => void;
  session: UnlockedSession;
  onUpdateSession: (session: UnlockedSession) => void;
  onLock: () => void;
  onVaultReset: () => void;
}

export function WalletDashboard({
  lang,
  onSetLang,
  session,
  onUpdateSession,
  onLock,
  onVaultReset,
}: WalletDashboardProps) {
  const ru = lang === 'ru';
  const [tab, setTab] = useState<NavTab>('overview');
  const [airGap, setAirGap] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState('');

  const [loadingSync, setLoadingSync] = useState(false);
  const [balanceFnx, setBalanceFnx] = useState<number | null>(null);
  const [utxos, setUtxos] = useState<FnxUtxo[]>([]);
  const [utxoJson, setUtxoJson] = useState('');
  const [syncError, setSyncError] = useState('');
  const [priceUsd, setPriceUsd] = useState<number | null>(null);
  const [priceChange24h, setPriceChange24h] = useState<number | null>(null);

  const [qrAddr, setQrAddr] = useState('');
  const [qrWif, setQrWif] = useState('');
  const [qrSigned, setQrSigned] = useState('');

  const [toAddr, setToAddr] = useState('');
  const [amtFnx, setAmtFnx] = useState('');
  const [feeFnx, setFeeFnx] = useState<number>(0.0001);
  const [signedHex, setSignedHex] = useState('');
  const [signedTxid, setSignedTxid] = useState('');
  const [txMsg, setTxMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [broadcasting, setBroadcasting] = useState(false);

  const [secretUnlocked, setSecretUnlocked] = useState(false);
  const [secretCheckPass, setSecretCheckPass] = useState('');
  const [secretCheckErr, setSecretCheckErr] = useState('');
  const [showWif, setShowWif] = useState(false);
  const [backupStatus, setBackupStatus] = useState('');
  const [verifyAddrInput, setVerifyAddrInput] = useState('');
  const [verifyAddrResult, setVerifyAddrResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    window.fnxNative?.getAirGap().then(setAirGap).catch(() => undefined);
  }, []);

  const accounts: DerivedDisplayAccount[] = useMemo(() => {
    const p = session.payload;
    if (p.kind === 'hd-mnemonic' && p.mnemonic) {
      const count = Math.max(1, p.accountCount || 1);
      const list: DerivedDisplayAccount[] = [];
      for (let i = 0; i < count; i++) {
        const d = deriveHdAccount(p.mnemonic, i, p.bip39Passphrase || '');
        list.push({
          index: i,
          path: d.path,
          address: d.address,
          wif: d.wif,
          privHex: d.privHex,
        });
      }
      return list;
    }
    const raw = (p.wif || '').trim();
    const priv = /^[0-9a-fA-F]{64}$/.test(raw) ? hexToBytes(raw) : wifToPrivKey(raw);
    const d = deriveWalletFromPrivBytes(priv);
    return [
      {
        index: 0,
        path: 'Single Key (WIF)',
        address: d.address,
        wif: d.wif,
        privHex: d.privHex,
      },
    ];
  }, [session.payload]);

  const activeAccount = accounts[activeIndex] || accounts[0];

  useEffect(() => {
    if (!activeAccount) return;
    QRCode.toDataURL(activeAccount.address, { margin: 1, width: 220 })
      .then(setQrAddr)
      .catch(() => setQrAddr(''));
    QRCode.toDataURL(activeAccount.wif, { margin: 1, width: 180 })
      .then(setQrWif)
      .catch(() => setQrWif(''));
  }, [activeAccount]);

  useEffect(() => {
    if (!signedHex) {
      setQrSigned('');
      return;
    }
    QRCode.toDataURL(signedHex, { margin: 1, width: 220 })
      .then(setQrSigned)
      .catch(() => setQrSigned(''));
  }, [signedHex]);

  const copyVal = async (key: string, val: string) => {
    await navigator.clipboard?.writeText(val);
    setCopied(key);
    setTimeout(() => setCopied(''), 1600);
  };

  const toggleAirGap = async () => {
    const next = !airGap;
    if (window.fnxNative) {
      const updated = await window.fnxNative.setAirGap(next);
      setAirGap(updated);
    } else {
      setAirGap(next);
    }
  };

  const syncWatchOnly = useCallback(async () => {
    if (!activeAccount) return;
    if (airGap) {
      setSyncError(
        ru
          ? 'Включён Air-Gap (оффлайн-режим). Отключите Air-Gap для синхронизации баланса.'
          : 'Air-Gap offline mode is active. Switch to Online to sync balance.'
      );
      return;
    }
    setSyncError('');
    setLoadingSync(true);
    try {
      const cleanAddr = activeAccount.address.trim();
      const [r, pr] = await Promise.all([
        fetch(`https://fenixoncoin.xyz/api/address/${encodeURIComponent(cleanAddr)}/utxos`),
        fetch('https://fenixoncoin.xyz/api/price').catch(() => null),
      ]);
      const j = (await r.json()) as {
        ok?: boolean;
        balance?: number;
        balance_fnx?: number;
        utxos?: FnxUtxo[];
        error?: string;
      };
      if (!r.ok || !j.ok) throw new Error(j.error || 'Sync failed');
      const nextUtxos = j.utxos || [];
      const resolvedBalance =
        j.balance_fnx !== undefined
          ? Number(j.balance_fnx)
          : j.balance !== undefined
            ? Number(j.balance)
            : nextUtxos.reduce((acc, u) => acc + Number(u.amount || 0), 0);
      setBalanceFnx(Number.isFinite(resolvedBalance) ? resolvedBalance : 0);
      setUtxos(nextUtxos);
      setUtxoJson(JSON.stringify(nextUtxos, null, 2));

      if (pr && pr.ok) {
        const pj = (await pr.json().catch(() => null)) as {
          ok?: boolean;
          priceUsd?: number;
          priceChange24h?: number;
        } | null;
        if (pj?.ok && Number.isFinite(Number(pj.priceUsd)) && Number(pj.priceUsd) > 0) {
          setPriceUsd(Number(pj.priceUsd));
          setPriceChange24h(
            typeof pj.priceChange24h === 'number' && Number.isFinite(pj.priceChange24h)
              ? pj.priceChange24h
              : null
          );
        }
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoadingSync(false);
    }
  }, [activeAccount, airGap, ru]);

  useEffect(() => {
    if (!airGap) {
      syncWatchOnly();
    }
  }, [activeAccount.address, airGap, syncWatchOnly]);

  const addHdAddress = async () => {
    if (session.payload.kind !== 'hd-mnemonic') return;
    const nextCount = (session.payload.accountCount || 1) + 1;
    const nextPayload = { ...session.payload, accountCount: nextCount };
    const encrypted = await encryptVaultPayload(nextPayload, session.password);
    saveEncryptedVaultToDevice(encrypted);
    onUpdateSession({ ...session, payload: nextPayload });
    setActiveIndex(nextCount - 1);
  };

  const recipientStatus = useMemo(() => {
    const clean = toAddr.trim();
    if (!clean) return null;
    try {
      const prog = decodeBech32Address(clean, 'fnx');
      const kind = prog.length === 32 ? 'P2WSH' : 'P2WPKH';
      return { ok: true, text: ru ? `Адрес fnx1 валиден (${kind})` : `Valid fnx1 address (${kind})` };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'Invalid Bech32 prefix') {
        return { ok: false, text: ru ? 'Ожидается адрес fnx1...' : 'Expected fnx1... address' };
      }
      if (msg === 'Bech32 checksum failed') {
        return {
          ok: false,
          text: ru ? 'Ошибка контрольной суммы fnx1 (проверьте опечатку)' : 'Invalid fnx1 checksum (check for typo)',
        };
      }
      return { ok: false, text: ru ? 'Некорректный адрес fnx1...' : 'Invalid fnx1 address' };
    }
  }, [toAddr, ru]);

  const availableFromJson = useMemo(() => {
    try {
      const parsed = JSON.parse(utxoJson.trim() || '[]');
      const list: FnxUtxo[] = Array.isArray(parsed) ? parsed : parsed.utxos || [];
      return list.reduce((sum, u) => sum + Number(u.amount || 0), 0);
    } catch {
      return balanceFnx ?? 0;
    }
  }, [utxoJson, balanceFnx]);

  const setMaxAmount = () => {
    const max = Math.max(0, availableFromJson - feeFnx);
    setAmtFnx(max > 0 ? max.toFixed(6).replace(/\.?0+$/, '') : '0');
  };

  const signOffline = () => {
    if (!activeAccount) return;
    setTxMsg(null);
    setSignedHex('');
    setSignedTxid('');
    try {
      const parsed = JSON.parse(utxoJson.trim() || '[]');
      const list: FnxUtxo[] = Array.isArray(parsed) ? parsed : parsed.utxos || [];
      const res = buildAndSignP2wpkhTx({
        fromAddress: activeAccount.address,
        privHexOrWif: activeAccount.wif,
        utxos: list,
        toAddress: toAddr.trim(),
        amountFnx: Number(amtFnx),
        feeFnx,
      });
      setSignedHex(res.rawHex);
      setSignedTxid(res.txid);
      setTxMsg({
        ok: true,
        text: ru
          ? `Подписано оффлайн (${res.inputCount} вх., комиссия ${res.feeFnx} FNX).`
          : `Signed offline (${res.inputCount} inputs, fee ${res.feeFnx} FNX).`,
      });
    } catch (err) {
      setTxMsg({ ok: false, text: err instanceof Error ? err.message : 'Signing error' });
    }
  };

  const broadcastTx = async () => {
    if (!signedHex) return;
    if (airGap) {
      setTxMsg({
        ok: false,
        text: ru
          ? 'Отключите Air-Gap, чтобы отправить подписанную транзакцию в сеть.'
          : 'Switch off Air-Gap to broadcast the signed transaction.',
      });
      return;
    }
    setBroadcasting(true);
    try {
      const r = await fetch('https://fenixoncoin.xyz/api/tx/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawHex: signedHex }),
      });
      const j = (await r.json()) as { ok?: boolean; txid?: string; error?: string };
      if (!r.ok || !j.ok) throw new Error(j.error || 'Broadcast failed');
      setTxMsg({
        ok: true,
        text: ru ? `Транзакция отправлена в сеть! TXID: ${j.txid}` : `Broadcasted! TXID: ${j.txid}`,
      });
      syncWatchOnly();
    } catch (err) {
      setTxMsg({ ok: false, text: err instanceof Error ? err.message : 'Broadcast error' });
    } finally {
      setBroadcasting(false);
    }
  };

  const downloadVaultBackup = async () => {
    const encrypted = await encryptVaultPayload(session.payload, session.password);
    const filename = `fenixon-${activeAccount.address.slice(0, 12)}.fnxvault`;
    if (window.fnxNative) {
      const saved = await window.fnxNative.saveFile(filename, encrypted);
      if (saved.ok) {
        setBackupStatus(ru ? `Сохранено: ${saved.filePath}` : `Saved: ${saved.filePath}`);
      }
      return;
    }
    const blob = new Blob([encrypted], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupStatus(ru ? `Файл ${filename} скачан.` : `Downloaded ${filename}.`);
  };

  const printPaperWallet = () => {
    const win = window.open('', '_blank', 'width=760,height=600');
    if (!win) return;
    win.document.write(`
      <html><head><title>FENIXON Paper Wallet</title>
      <style>body{font-family:monospace;padding:24px;color:#111} .box{border:1px solid #333;padding:16px;margin-bottom:16px} img{width:140px;height:140px}</style>
      </head><body>
        <h2>FENIXON (FNX) Paper Wallet</h2>
        <div class="box"><strong>Public Address (fnx1...):</strong><br/>${activeAccount.address}<br/>${qrAddr ? `<img src="${qrAddr}" />` : ''}</div>
        <div class="box"><strong>Private Key (WIF):</strong><br/>${activeAccount.wif}<br/>${qrWif ? `<img src="${qrWif}" />` : ''}</div>
      </body></html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  const unlockSecretsInTab = (e: React.FormEvent) => {
    e.preventDefault();
    if (secretCheckPass === session.password) {
      setSecretUnlocked(true);
      setSecretCheckErr('');
      setSecretCheckPass('');
    } else {
      setSecretCheckErr(ru ? 'Неверный пароль от сейфа.' : 'Incorrect vault password.');
    }
  };

  const checkAnyAddress = () => {
    try {
      decodeBech32Address(verifyAddrInput.trim(), 'fnx');
      setVerifyAddrResult({
        ok: true,
        text: ru ? 'Корректный адрес FENIXON (Bech32 fnx1).' : 'Valid FENIXON Bech32 (fnx1) address.',
      });
    } catch {
      setVerifyAddrResult({
        ok: false,
        text: ru ? 'Ошибка: неверный адрес или контрольная сумма.' : 'Invalid address or checksum failed.',
      });
    }
  };

  const navItems: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: ru ? 'Обзор' : 'Overview', icon: LayoutDashboard },
    { id: 'receive', label: ru ? 'Получить' : 'Receive', icon: ArrowDownLeft },
    { id: 'send', label: ru ? 'Отправить' : 'Send', icon: ArrowUpRight },
    { id: 'security', label: ru ? 'Безопасность' : 'Security', icon: ShieldCheck },
  ];

  const seedWords = session.payload.mnemonic ? session.payload.mnemonic.split(' ') : [];

  return (
    <div className="min-h-screen bg-[#090A0F] text-zinc-100 flex flex-col lg:flex-row">
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-white/[0.08] bg-[#0B0D13] p-5 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <FnxLogo className="w-8 h-8" />
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-white truncate">
                {session.payload.walletName}
              </div>
              <div className="text-[11px] text-zinc-400">
                {session.payload.kind === 'hd-mnemonic' ? 'HD BIP39 · BIP84' : 'Single Key'}
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-500/12 text-amber-300 border border-amber-500/30'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={toggleAirGap}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
              airGap
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-[#11131A] border-white/[0.08] text-zinc-300 hover:border-amber-500/40'
            }`}
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              {airGap ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5 text-amber-400" />}
              <span>{airGap ? (ru ? 'Air-Gap Оффлайн' : 'Air-Gap Offline') : (ru ? 'Онлайн-сеть' : 'Online Network')}</span>
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onLock}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#11131A] border border-white/[0.08] hover:border-white/20 text-xs text-zinc-300 cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{ru ? 'Блок' : 'Lock'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSetLang(ru ? 'en' : 'ru')}
              className="py-2 px-3 rounded-xl bg-[#11131A] border border-white/[0.08] hover:border-white/20 text-xs text-zinc-300 cursor-pointer whitespace-nowrap"
            >
              {ru ? 'EN' : 'RU'}
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-white/[0.08] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <FnxLogo className="w-7 h-7" />
            </div>
            <div className="text-sm font-medium text-zinc-300 truncate">
              {session.payload.walletName} <span className="text-zinc-600 mx-1">/</span>{' '}
              <span className="text-white">{navItems.find((n) => n.id === tab)?.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => copyVal('hdr-addr', activeAccount.address)}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#11131A] border border-white/[0.08] hover:border-amber-500/40 text-xs font-mono text-zinc-300 cursor-pointer whitespace-nowrap"
            >
              <span>
                {activeAccount.address.slice(0, 10)}...{activeAccount.address.slice(-6)}
              </span>
              {copied === 'hdr-addr' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-zinc-400" />
              )}
            </button>

            <button
              type="button"
              onClick={syncWatchOnly}
              disabled={loadingSync}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingSync ? 'animate-spin' : ''}`} />
              <span>{ru ? 'Обновить' : 'Sync'}</span>
            </button>

            <button
              type="button"
              onClick={onLock}
              className="lg:hidden p-2 rounded-lg bg-[#11131A] border border-white/[0.08] text-zinc-300 cursor-pointer"
              aria-label="Lock"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="lg:hidden border-b border-white/[0.08] px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-amber-500 text-zinc-950 font-semibold' : 'text-zinc-400 bg-[#11131A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <main className="flex-1 max-w-[1120px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
          {tab === 'overview' && (
            <>
              <section className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="text-xs text-zinc-400 flex flex-wrap items-center gap-2">
                    <span>{ru ? 'Доступный баланс' : 'Available Balance'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-zinc-300">{activeAccount.path}</span>
                    <span aria-hidden="true">·</span>
                    <span className={airGap ? 'text-emerald-400' : 'text-amber-400'}>
                      {airGap ? (ru ? 'Оффлайн' : 'Offline') : 'FENIXON Mainnet'}
                    </span>
                  </div>
                  <div className="font-display text-3xl sm:text-5xl font-bold text-white tabular-nums tracking-tight">
                    {balanceFnx === null ? '—' : balanceFnx.toLocaleString('en-US', { maximumFractionDigits: 8 })}{' '}
                    <span className="text-amber-400 text-2xl sm:text-3xl font-semibold">FNX</span>
                  </div>
                  {priceUsd !== null && !airGap && (
                    <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono tabular-nums text-zinc-300">
                      {balanceFnx !== null && (
                        <span className="text-emerald-400 font-semibold">
                          ≈ ${(balanceFnx * priceUsd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                        </span>
                      )}
                      {balanceFnx !== null && <span className="text-zinc-600">·</span>}
                      <span className="text-zinc-400">
                        1 FNX ≈ ${priceUsd < 0.01 ? priceUsd.toFixed(5) : priceUsd.toFixed(4)}
                      </span>
                      {priceChange24h !== null && (
                        <span className={priceChange24h >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                          ({priceChange24h >= 0 ? '+' : ''}{priceChange24h.toFixed(2)}% 24h)
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center gap-2 pt-1">
                    <span className="font-mono text-xs text-zinc-400 break-all">{activeAccount.address}</span>
                    <button
                      type="button"
                      onClick={() => copyVal('hero-addr', activeAccount.address)}
                      className="text-zinc-400 hover:text-amber-400 shrink-0 cursor-pointer"
                    >
                      {copied === 'hero-addr' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  {syncError && <p className="text-xs text-amber-400 pt-1">{syncError}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setTab('send')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>{ru ? 'Отправить' : 'Send'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('receive')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#090A0F] border border-white/[0.12] hover:border-amber-500/50 text-white font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                    <span>{ru ? 'Получить' : 'Receive'}</span>
                  </button>
                </div>
              </section>

              <section className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-white">
                      {ru ? 'Счета кошелька (Native SegWit)' : 'Wallet Accounts (Native SegWit)'}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {session.payload.kind === 'hd-mnemonic'
                        ? ru
                          ? 'Все адреса выведены из вашей единой сид-фразы BIP39.'
                          : 'All addresses are deterministically derived from your BIP39 seed phrase.'
                        : ru
                        ? 'Одиночный импортированный ключ WIF.'
                        : 'Single imported WIF key.'}
                    </p>
                  </div>

                  {session.payload.kind === 'hd-mnemonic' && (
                    <button
                      type="button"
                      onClick={addHdAddress}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#090A0F] border border-white/[0.12] hover:border-amber-500/50 text-xs font-medium text-zinc-200 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber-400" />
                      <span>{ru ? 'Добавить адрес' : 'Add Address'}</span>
                    </button>
                  )}
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {accounts.map((acc) => {
                    const isActive = acc.index === activeIndex;
                    return (
                      <div
                        key={acc.index}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-semibold text-white">
                              {ru ? `Счёт #${acc.index + 1}` : `Account #${acc.index + 1}`}
                            </span>
                            <span className="text-zinc-600">·</span>
                            <span className="font-mono text-zinc-400">{acc.path}</span>
                          </div>
                          <div className="font-mono text-xs text-zinc-300 truncate">{acc.address}</div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => copyVal(`acc-${acc.index}`, acc.address)}
                            className="p-2 rounded-lg bg-[#090A0F] border border-white/[0.08] text-zinc-400 hover:text-white cursor-pointer"
                            title={ru ? 'Копировать адрес' : 'Copy address'}
                          >
                            {copied === `acc-${acc.index}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveIndex(acc.index)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                              isActive
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                                : 'bg-[#090A0F] text-zinc-300 border border-white/[0.08] hover:border-white/20'
                            }`}
                          >
                            {isActive ? (ru ? 'Активный' : 'Active') : (ru ? 'Выбрать' : 'Select')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-white">
                    {ru ? 'Неизрасходованные выходы (UTXO)' : 'Unspent Outputs (UTXO)'}
                  </h2>
                  <span className="text-xs font-mono text-zinc-400 tabular-nums">
                    {utxos.length} {ru ? 'записей' : 'entries'}
                  </span>
                </div>

                {loadingSync ? (
                  <div className="space-y-2 py-2">
                    <div className="h-10 bg-white/[0.04] rounded-lg" />
                    <div className="h-10 bg-white/[0.04] rounded-lg" />
                  </div>
                ) : utxos.length === 0 ? (
                  <div className="py-8 text-center space-y-3 border-t border-white/[0.06]">
                    <p className="text-sm text-zinc-400">
                      {airGap
                        ? ru
                          ? 'Оффлайн-режим: переключитесь на «Онлайн-сеть» для загрузки баланса или подпишите UTXO JSON во вкладке «Отправить».'
                          : 'Offline mode: switch to Online to fetch UTXOs or paste UTXO JSON in Send.'
                        : ru
                        ? 'На этом адресе пока нет входящих переводов FNX.'
                        : 'No incoming FNX transactions found on this address yet.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab('receive')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#090A0F] border border-white/[0.12] hover:border-amber-500/50 text-xs font-medium text-white cursor-pointer"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{ru ? 'Получить первые FNX' : 'Receive First FNX'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/[0.08] text-zinc-400">
                        <tr>
                          <th className="py-2.5 pr-4 font-medium">TXID</th>
                          <th className="py-2.5 px-3 font-medium">Vout</th>
                          <th className="py-2.5 px-3 font-medium">{ru ? 'Подтвержд.' : 'Conf.'}</th>
                          <th className="py-2.5 pl-3 font-medium text-right">{ru ? 'Сумма' : 'Amount'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] font-mono tabular-nums">
                        {utxos.map((u) => (
                          <tr key={`${u.txid}:${u.vout}`} className="hover:bg-white/[0.02]">
                            <td className="py-2.5 pr-4 text-zinc-300">
                              {u.txid.slice(0, 14)}...{u.txid.slice(-10)}
                            </td>
                            <td className="py-2.5 px-3 text-zinc-400">{u.vout}</td>
                            <td className="py-2.5 px-3 text-emerald-400">{u.confirmations ?? '—'}</td>
                            <td className="py-2.5 pl-3 text-right text-white font-semibold">
                              {Number(u.amount).toFixed(4)} FNX
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {tab === 'receive' && (
            <section className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-6 sm:p-8 max-w-2xl space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  {ru ? 'Получить FENIXON (FNX)' : 'Receive FENIXON (FNX)'}
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  {ru
                    ? 'Отправляйте на этот адрес только монеты основной сети FENIXON (Native SegWit fnx1...).'
                    : 'Send only FENIXON mainnet coins (Native SegWit fnx1...) to this address.'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="bg-white p-3 rounded-xl shrink-0">
                  {qrAddr && <img src={qrAddr} alt="FENIXON Address QR" className="w-44 h-44" />}
                </div>

                <div className="flex-1 min-w-0 space-y-4 w-full">
                  <div className="space-y-1.5">
                    <div className="text-xs text-zinc-400">
                      {ru ? `Адрес для получения (${activeAccount.path})` : `Receiving Address (${activeAccount.path})`}
                    </div>
                    <div className="bg-[#090A0F] border border-white/[0.1] rounded-xl p-3.5 font-mono text-xs text-white break-all">
                      {activeAccount.address}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => copyVal('recv-addr', activeAccount.address)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                    >
                      {copied === 'recv-addr' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>{copied === 'recv-addr' ? (ru ? 'Скопировано' : 'Copied') : (ru ? 'Копировать адрес' : 'Copy Address')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={printPaperWallet}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#090A0F] border border-white/[0.12] hover:border-white/25 text-zinc-200 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <Printer className="w-4 h-4" />
                      <span>{ru ? 'Печать Paper Wallet' : 'Print Paper Wallet'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {tab === 'send' && (
            <section className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-6 sm:p-8 max-w-3xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {ru ? 'Отправка FNX и Air-Gap подпись' : 'Send FNX & Air-Gap Signer'}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    {ru
                      ? 'Транзакция подписывается локально по RFC 6979. Приватный ключ никогда не покидает устройство.'
                      : 'Signed deterministically offline via RFC 6979. Private keys never leave your device.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={syncWatchOnly}
                  disabled={loadingSync}
                  className="px-3.5 py-2 rounded-lg bg-[#090A0F] border border-white/[0.12] hover:border-amber-500/50 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingSync ? 'animate-spin' : ''}`} />
                  <span>{ru ? 'Подтянуть UTXO' : 'Fetch UTXOs'}</span>
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-zinc-300">
                      {ru ? 'Адрес получателя (fnx1...)' : 'Recipient Address (fnx1...)'}
                    </label>
                    {recipientStatus && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs ${
                          recipientStatus.ok ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {recipientStatus.ok ? <Check className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                        <span>{recipientStatus.text}</span>
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={toAddr}
                    onChange={(e) => setToAddr(e.target.value)}
                    placeholder="fnx1q..."
                    className="w-full bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs font-mono text-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-medium text-zinc-300">{ru ? 'Сумма (FNX)' : 'Amount (FNX)'}</label>
                      <button
                        type="button"
                        onClick={setMaxAmount}
                        className="text-amber-400 hover:text-amber-300 font-mono cursor-pointer"
                      >
                        Max ({availableFromJson.toFixed(4)})
                      </button>
                    </div>
                    <input
                      type="number"
                      step="any"
                      value={amtFnx}
                      onChange={(e) => setAmtFnx(e.target.value)}
                      placeholder="0.0000"
                      className="w-full bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm font-mono text-white outline-none tabular-nums"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-zinc-300">
                      {ru ? 'Комиссия сети' : 'Network Fee'}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[0.0001, 0.0002, 0.0005].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setFeeFnx(f)}
                          className={`py-2.5 rounded-xl border text-xs font-mono tabular-nums cursor-pointer ${
                            feeFnx === f
                              ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                              : 'bg-[#090A0F] border-white/[0.1] text-zinc-400 hover:text-white'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-zinc-400">
                    {ru ? 'Входы UTXO JSON (заполняется автоматически или вручную для Air-Gap)' : 'UTXO JSON (auto-synced or pasted for Air-Gap)'}
                  </label>
                  <textarea
                    rows={4}
                    value={utxoJson}
                    onChange={(e) => setUtxoJson(e.target.value)}
                    placeholder='[{"txid":"...","vout":0,"amount":10.5}]'
                    className="w-full bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl p-3 text-xs font-mono text-zinc-200 outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={signOffline}
                  className="px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-semibold text-sm cursor-pointer whitespace-nowrap"
                >
                  {ru ? 'Подписать транзакцию оффлайн' : 'Sign Transaction Offline'}
                </button>
                {signedHex && (
                  <button
                    type="button"
                    disabled={broadcasting}
                    onClick={broadcastTx}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-4 h-4" />
                    <span>{broadcasting ? (ru ? 'Отправка...' : 'Sending...') : (ru ? 'Отправить в сеть' : 'Broadcast TX')}</span>
                  </button>
                )}
              </div>

              {txMsg && (
                <div
                  className={`flex items-start gap-2 text-xs font-mono break-all rounded-xl px-4 py-3 border ${
                    txMsg.ok
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-red-500/10 border-red-500/30 text-red-300'
                  }`}
                >
                  {txMsg.ok ? <Check className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{txMsg.text}</span>
                </div>
              )}

              {signedHex && (
                <div className="border-t border-white/[0.08] pt-5 flex flex-col sm:flex-row gap-5 items-start">
                  {qrSigned && (
                    <div className="bg-white p-2 rounded-xl shrink-0">
                      <img src={qrSigned} alt="Signed Raw TX QR" className="w-36 h-36" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0 space-y-2 w-full">
                    <div className="text-xs font-mono text-emerald-400 break-all">TXID: {signedTxid}</div>
                    <textarea
                      readOnly
                      rows={4}
                      value={signedHex}
                      className="w-full bg-[#090A0F] border border-white/[0.1] rounded-xl p-3 text-xs font-mono text-zinc-300"
                    />
                  </div>
                </div>
              )}
            </section>
          )}

          {tab === 'security' && (
            <div className="space-y-6 max-w-3xl">
              <section className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-6 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-white">
                      {ru ? 'Секретная сид-фраза и приватный ключ' : 'Secret Seed Phrase & Private Key'}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {ru
                        ? 'Никогда не вводите эти данные на сторонних сайтах.'
                        : 'Never enter your seed phrase or private key on untrusted sites.'}
                    </p>
                  </div>
                  {secretUnlocked && (
                    <button
                      type="button"
                      onClick={() => {
                        setSecretUnlocked(false);
                        setShowWif(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#090A0F] border border-white/[0.1] text-xs text-zinc-300 hover:text-white cursor-pointer"
                    >
                      {ru ? 'Скрыть секреты' : 'Hide Secrets'}
                    </button>
                  )}
                </div>

                {!secretUnlocked ? (
                  <form onSubmit={unlockSecretsInTab} className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="password"
                      value={secretCheckPass}
                      onChange={(e) => setSecretCheckPass(e.target.value)}
                      placeholder={ru ? 'Введите пароль от сейфа для просмотра' : 'Enter vault password to reveal'}
                      className="flex-1 bg-[#090A0F] border border-white/[0.12] focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                    >
                      {ru ? 'Показать сид-фразу и ключ' : 'Reveal Seed & Key'}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-5 border-t border-white/[0.08] pt-4">
                    {seedWords.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-amber-400">
                            {ru ? `BIP39 Сид-фраза (${seedWords.length} слов)` : `BIP39 Seed Phrase (${seedWords.length} words)`}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyVal('sec-seed', session.payload.mnemonic || '')}
                            className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                          >
                            {copied === 'sec-seed' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copied === 'sec-seed' ? (ru ? 'Скопировано' : 'Copied') : (ru ? 'Копировать' : 'Copy')}</span>
                          </button>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {seedWords.map((w, i) => (
                            <div
                              key={i}
                              className="bg-[#090A0F] border border-white/[0.08] rounded-lg px-3 py-2 flex items-center gap-2 text-xs font-mono"
                            >
                              <span className="text-zinc-500 w-5 tabular-nums">{i + 1}.</span>
                              <span className="text-white">{w}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2 border-t border-white/[0.08] pt-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-zinc-300">
                          {ru ? `Приватный ключ WIF (${activeAccount.path})` : `WIF Private Key (${activeAccount.path})`}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setShowWif((v) => !v)}
                            className="inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-white cursor-pointer"
                          >
                            {showWif ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{showWif ? (ru ? 'Скрыть' : 'Hide') : (ru ? 'Показать' : 'Show')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => copyVal('sec-wif', activeAccount.wif)}
                            className="inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-white cursor-pointer"
                          >
                            {copied === 'sec-wif' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{ru ? 'Копия' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>
                      <div className="bg-[#090A0F] border border-white/[0.08] rounded-xl px-4 py-3 font-mono text-xs text-zinc-200 break-all">
                        {showWif
                          ? activeAccount.wif
                          : `${activeAccount.wif.slice(0, 6)}••••••••••••••••••••••••••••••••••${activeAccount.wif.slice(-4)}`}
                      </div>
                    </div>
                  </div>
                )}

                {secretCheckErr && <p className="text-xs text-red-400">{secretCheckErr}</p>}
              </section>

              <section className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-white">
                      {ru ? 'Резервная копия .fnxvault' : 'Encrypted .fnxvault Backup'}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {ru
                        ? 'Экспортирует зашифрованный сейф (включая сид-фразу) под вашим текущим паролем.'
                        : 'Exports an AES-256-GCM encrypted backup file including your seed phrase.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={downloadVaultBackup}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-semibold text-xs cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    <span>{ru ? 'Скачать .fnxvault' : 'Download .fnxvault'}</span>
                  </button>
                </div>
                {backupStatus && <p className="text-xs text-emerald-400 font-mono">{backupStatus}</p>}

                <div className="border-t border-white/[0.08] pt-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <KeyRound className="w-4 h-4 text-amber-400" />
                    <span>{ru ? 'Проверка адреса FENIXON (Bech32)' : 'Verify FENIXON Bech32 Address'}</span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={verifyAddrInput}
                      onChange={(e) => setVerifyAddrInput(e.target.value)}
                      placeholder="fnx1..."
                      className="flex-1 bg-[#090A0F] border border-white/[0.12] rounded-xl px-4 py-2.5 text-xs font-mono text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={checkAnyAddress}
                      className="px-4 py-2.5 rounded-xl bg-[#090A0F] border border-white/[0.12] hover:border-amber-500/50 text-xs font-medium text-white cursor-pointer whitespace-nowrap"
                    >
                      {ru ? 'Проверить' : 'Verify'}
                    </button>
                  </div>
                  {verifyAddrResult && (
                    <p className={`text-xs ${verifyAddrResult.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                      {verifyAddrResult.text}
                    </p>
                  )}
                </div>

                <div className="border-t border-white/[0.08] pt-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-zinc-400">
                    {ru
                      ? 'Удаление сейфа сотрёт зашифрованный кошелёк только с этого устройства.'
                      : 'Removing the vault clears the encrypted wallet from this device only.'}
                  </div>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-medium cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{ru ? 'Удалить с устройства' : 'Remove from Device'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          clearEncryptedVaultFromDevice();
                          onVaultReset();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-red-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        {ru ? 'Подтвердить удаление' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-3 py-2 text-xs text-zinc-400 hover:text-white cursor-pointer"
                      >
                        {ru ? 'Отмена' : 'Cancel'}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
