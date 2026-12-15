import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Printer,
  Send,
  ShieldCheck,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  buildAndSignP2wpkhTx,
  decodeBech32Address,
  decryptWifKeystore,
  deriveWalletFromPrivBytes,
  encryptWifKeystore,
  generateNewFnxWallet,
  hexToBytes,
  wifToPrivKey,
  type FnxUtxo,
} from './utils/fnxCrypto';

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

export default function App() {
  const [lang, setLang] = useState<'ru' | 'en'>('ru');
  const ru = lang === 'ru';
  const [airGap, setAirGap] = useState(true);
  const [wallet, setWallet] = useState<{ address: string; wif: string; privHex: string } | null>(null);
  const [showWif, setShowWif] = useState(false);
  const [qrAddr, setQrAddr] = useState('');
  const [qrWif, setQrWif] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [importKey, setImportKey] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState('');

  // Watch-only & Air-gap signing
  const [balanceFnx, setBalanceFnx] = useState<string>('—');
  const [utxoJson, setUtxoJson] = useState('');
  const [toAddr, setToAddr] = useState('');
  const [amtFnx, setAmtFnx] = useState('');
  const [signedHex, setSignedHex] = useState('');
  const [signedTxid, setSignedTxid] = useState('');
  const [txMsg, setTxMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    window.fnxNative?.getAirGap().then(setAirGap).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!wallet) {
      setQrAddr('');
      setQrWif('');
      return;
    }
    QRCode.toDataURL(wallet.address, { margin: 1, width: 180 }).then(setQrAddr).catch(() => setQrAddr(''));
    QRCode.toDataURL(wallet.wif, { margin: 1, width: 180 }).then(setQrWif).catch(() => setQrWif(''));
  }, [wallet]);

  const toggleAirGap = async () => {
    const next = !airGap;
    if (window.fnxNative) {
      const updated = await window.fnxNative.setAirGap(next);
      setAirGap(updated);
    } else {
      setAirGap(next);
    }
  };

  const copyVal = async (k: string, v: string) => {
    await navigator.clipboard?.writeText(v);
    setCopied(k);
    setTimeout(() => setCopied(''), 1500);
  };

  const createCold = () => {
    const nw = generateNewFnxWallet();
    setShowWif(false);
    setWallet({ address: nw.address, wif: nw.wif, privHex: nw.privHex });
    setStatus({ ok: true, text: ru ? 'Создан новый холодный адрес в RAM.' : 'Generated fresh cold wallet in RAM.' });
  };

  const importWif = () => {
    const clean = importKey.trim();
    if (!clean) return;
    try {
      const priv = /^[0-9a-fA-F]{64}$/.test(clean) ? hexToBytes(clean) : wifToPrivKey(clean);
      const d = deriveWalletFromPrivBytes(priv);
      setShowWif(false);
      setWallet({ address: d.address, wif: d.wif, privHex: d.privHex });
      setImportKey('');
      setStatus({ ok: true, text: ru ? `Загружен адрес: ${d.address}` : `Loaded: ${d.address}` });
    } catch (e) {
      setStatus({ ok: false, text: e instanceof Error ? e.message : 'Invalid key' });
    }
  };

  const saveVault = async () => {
    if (!wallet || passphrase.length < 8) {
      setStatus({ ok: false, text: ru ? 'Нужен ключ и пароль от 8 символов.' : 'Need key & min 8-char passphrase.' });
      return;
    }
    const enc = await encryptWifKeystore(wallet.wif, passphrase);
    const payload = JSON.stringify({ ...JSON.parse(enc), address: wallet.address, network: 'FENIXON-MAINNET' }, null, 2);
    const fname = `fnx-cold-${wallet.address.slice(0, 12)}.fnxvault`;
    if (window.fnxNative) {
      const res = await window.fnxNative.saveFile(fname, payload);
      if (res.ok) setStatus({ ok: true, text: ru ? `Сейф сохранён: ${res.filePath}` : `Saved: ${res.filePath}` });
    } else {
      const blob = new Blob([payload], { type: 'application/json' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = fname;
      a.click();
      URL.revokeObjectURL(u);
      setStatus({ ok: true, text: ru ? 'Сейф .fnxvault скачан.' : 'Saved .fnxvault.' });
    }
  };

  const openVault = async (file?: File) => {
    if (!passphrase) {
      setStatus({ ok: false, text: ru ? 'Введите пароль для расшифровки.' : 'Enter passphrase first.' });
      return;
    }
    try {
      let raw = '';
      if (file) {
        raw = await file.text();
      } else if (window.fnxNative) {
        const res = await window.fnxNative.openFile();
        if (!res.ok || !res.content) return;
        raw = res.content;
      }
      const wifOrHex = await decryptWifKeystore(raw, passphrase);
      const priv = /^[0-9a-fA-F]{64}$/.test(wifOrHex) ? hexToBytes(wifOrHex) : wifToPrivKey(wifOrHex);
      const d = deriveWalletFromPrivBytes(priv);
      setShowWif(false);
      setWallet({ address: d.address, wif: d.wif, privHex: d.privHex });
      setStatus({ ok: true, text: ru ? `Сейф открыт: ${d.address}` : `Unlocked: ${d.address}` });
    } catch {
      setStatus({ ok: false, text: ru ? 'Неверный пароль или файл.' : 'Wrong passphrase or file.' });
    }
  };

  const syncWatchOnly = async () => {
    if (airGap || !wallet) {
      setTxMsg({ ok: false, text: ru ? 'Отключите режим Air-Gap (кнопка наверху) для запроса баланса.' : 'Switch to Watch-Only Online first.' });
      return;
    }
    try {
      const [balResp, utxoResp] = await Promise.all([
        fetch(`https://fenixoncoin.xyz/api/address/${encodeURIComponent(wallet.address)}`),
        fetch(`https://fenixoncoin.xyz/api/address/${encodeURIComponent(wallet.address)}/utxos`),
      ]);
      const b = await balResp.json();
      const u = await utxoResp.json();
      setBalanceFnx(Number(b.balance || 0).toFixed(4));
      if (Array.isArray(u.utxos)) {
        setUtxoJson(JSON.stringify(u.utxos, null, 2));
      }
      setTxMsg({ ok: true, text: ru ? 'Баланс и UTXO обновлены.' : 'Synced balance & UTXOs.' });
    } catch {
      setTxMsg({ ok: false, text: ru ? 'Сетевой запрос заблокирован или недоступен.' : 'Network request blocked or offline.' });
    }
  };

  const signOffline = () => {
    if (!wallet) return;
    try {
      decodeBech32Address(toAddr.trim(), 'fnx');
      const parsed = JSON.parse(utxoJson.trim());
      const utxos: FnxUtxo[] = Array.isArray(parsed) ? parsed : parsed.utxos;
      const res = buildAndSignP2wpkhTx({
        fromAddress: wallet.address,
        privHexOrWif: wallet.privHex,
        utxos,
        toAddress: toAddr.trim().toLowerCase(),
        amountFnx: parseFloat(amtFnx),
        feeFnx: 0.0001,
      });
      setSignedHex(res.rawHex);
      setSignedTxid(res.txid);
      setTxMsg({ ok: true, text: ru ? `Подписано оффлайн! TXID: ${res.txid}` : `Signed offline! TXID: ${res.txid}` });
    } catch (e) {
      setTxMsg({ ok: false, text: e instanceof Error ? e.message : 'Sign failed' });
    }
  };

  const broadcastTx = async () => {
    if (airGap || !signedHex) {
      setTxMsg({ ok: false, text: ru ? 'Для отправки в сеть переключите режим на Watch-Only Online.' : 'Enable Watch-Only Online to broadcast.' });
      return;
    }
    try {
      const r = await fetch('https://fenixoncoin.xyz/api/tx/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hex: signedHex }),
      });
      const d = await r.json();
      if (!r.ok || (!d.ok && !d.txid)) throw new Error(d.error || 'Broadcast error');
      setTxMsg({ ok: true, text: ru ? `Отправлено в сеть! TXID: ${d.txid}` : `Broadcasted! TXID: ${d.txid}` });
    } catch (e) {
      setTxMsg({ ok: false, text: e instanceof Error ? e.message : 'Broadcast error' });
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F4F4F5] p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-zinc-950 font-extrabold flex items-center justify-center">
            FNX
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white">FENIXON Cold Vault</h1>
            <p className="text-xs font-mono text-zinc-400">Native Desktop & Mobile Vault · RFC 6979 + AES-256-GCM</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleAirGap}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
              airGap
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                : 'bg-amber-500/15 border-amber-500/50 text-amber-300'
            }`}
          >
            {airGap ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
            <span>{airGap ? (ru ? 'Air-Gap: Сеть заблокирована' : 'Air-Gap: Offline') : (ru ? 'Watch-Only Online' : 'Watch-Only Online')}</span>
          </button>
          <button
            type="button"
            onClick={() => setLang(ru ? 'en' : 'ru')}
            className="px-3 py-2 text-xs font-mono bg-[#111216] border border-white/10 rounded-lg text-amber-300 cursor-pointer"
          >
            {ru ? 'EN' : 'RU'}
          </button>
        </div>
      </header>

      <section className="bg-[#111216] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={createCold} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 rounded-lg cursor-pointer">
            <KeyRound className="w-3.5 h-3.5" />
            <span>{ru ? 'Создать холодный ключ' : 'Create Cold Key'}</span>
          </button>
          {wallet && (
            <button type="button" onClick={() => { setShowWif(true); setTimeout(() => window.print(), 100); }} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#0A0A0C] border border-white/15 rounded-lg text-zinc-200 cursor-pointer">
              <Printer className="w-3.5 h-3.5" />
              <span>{ru ? 'Печать Paper Wallet' : 'Print Paper Wallet'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="password"
            value={importKey}
            onChange={(e) => setImportKey(e.target.value)}
            placeholder={ru ? 'Импорт WIF или 64 hex ключа...' : 'Import WIF or 64-hex key...'}
            className="sm:col-span-9 bg-[#0A0A0C] border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white outline-none"
          />
          <button type="button" onClick={importWif} className="sm:col-span-3 py-2 text-xs font-semibold bg-[#0A0A0C] border border-white/15 hover:border-amber-500 rounded-lg cursor-pointer">
            {ru ? 'Импортировать' : 'Import'}
          </button>
        </div>

        {wallet && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="bg-[#0A0A0C] border border-emerald-500/30 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-emerald-400">{ru ? 'Адрес (fnx1...)' : 'Address (fnx1...)'}</span>
                <span className="text-xs font-mono text-zinc-400">{balanceFnx} FNX</span>
              </div>
              <div className="flex items-center justify-between gap-2 font-mono text-xs break-all">
                <span>{wallet.address}</span>
                <button type="button" onClick={() => copyVal('addr', wallet.address)} className="text-zinc-400 hover:text-amber-400 cursor-pointer">
                  {copied === 'addr' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              {qrAddr && <img src={qrAddr} alt="Address QR" className="w-32 h-32 bg-white p-1 rounded" />}
            </div>

            <div className="bg-[#0A0A0C] border border-amber-500/30 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-amber-400">{ru ? 'Приватный ключ (WIF)' : 'Private Key (WIF)'}</span>
                <button type="button" onClick={() => setShowWif((s) => !s)} className="text-xs text-zinc-300 inline-flex items-center gap-1 cursor-pointer">
                  {showWif ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showWif ? (ru ? 'Скрыть' : 'Hide') : (ru ? 'Показать' : 'Reveal')}</span>
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 font-mono text-xs break-all">
                <span>{showWif ? wallet.wif : `${wallet.wif.slice(0, 6)}••••••••••••••••••••••••${wallet.wif.slice(-4)}`}</span>
                <button type="button" onClick={() => copyVal('wif', wallet.wif)} className="text-zinc-400 hover:text-amber-400 cursor-pointer">
                  {copied === 'wif' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              {showWif && qrWif && <img src={qrWif} alt="WIF QR" className="w-32 h-32 bg-white p-1 rounded" />}
            </div>
          </div>
        )}

        <div className="border-t border-white/10 pt-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            placeholder={ru ? 'Пароль для .fnxvault (AES-256-GCM)...' : 'Passphrase for .fnxvault...'}
            className="sm:col-span-6 bg-[#0A0A0C] border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white outline-none"
          />
          <button type="button" onClick={saveVault} className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold bg-emerald-400 text-zinc-950 rounded-lg cursor-pointer">
            <Download className="w-3.5 h-3.5" />
            <span>{ru ? 'Сохранить .fnxvault' : 'Save .fnxvault'}</span>
          </button>
          {window.fnxNative ? (
            <button type="button" onClick={() => openVault()} className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold bg-[#0A0A0C] border border-white/15 rounded-lg cursor-pointer">
              <Lock className="w-3.5 h-3.5" />
              <span>{ru ? 'Открыть .fnxvault' : 'Open .fnxvault'}</span>
            </button>
          ) : (
            <label className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold bg-[#0A0A0C] border border-white/15 rounded-lg cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{ru ? 'Открыть .fnxvault' : 'Open .fnxvault'}</span>
              <input type="file" accept=".fnxvault,.json" className="hidden" onChange={(e) => openVault(e.target.files?.[0])} />
            </label>
          )}
        </div>
        {status && <p className={`text-xs ${status.ok ? 'text-emerald-400' : 'text-red-400'}`}>{status.text}</p>}
      </section>

      <section className="bg-[#111216] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>{ru ? 'Подпись и отправка FNX (Air-Gap / Watch-Only)' : 'Offline Sign & Broadcast'}</span>
          </h2>
          <button type="button" onClick={syncWatchOnly} className="px-3 py-1.5 text-xs font-medium bg-[#0A0A0C] border border-white/15 hover:border-amber-400 rounded-lg cursor-pointer">
            {ru ? 'Загрузить баланс & UTXO' : 'Sync Balance & UTXOs'}
          </button>
        </div>

        <textarea
          rows={4}
          value={utxoJson}
          onChange={(e) => setUtxoJson(e.target.value)}
          placeholder={ru ? 'Вставьте UTXO JSON...' : 'Paste UTXO JSON...'}
          className="w-full bg-[#0A0A0C] border border-white/15 rounded-lg p-3 text-xs font-mono text-white outline-none"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input type="text" value={toAddr} onChange={(e) => setToAddr(e.target.value)} placeholder="fnx1..." className="sm:col-span-2 bg-[#0A0A0C] border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white outline-none" />
          <input type="number" step="any" value={amtFnx} onChange={(e) => setAmtFnx(e.target.value)} placeholder="FNX" className="bg-[#0A0A0C] border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white outline-none" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={signOffline} className="px-4 py-2 text-xs font-semibold bg-emerald-400 text-zinc-950 rounded-lg cursor-pointer">
            {ru ? 'Подписать оффлайн' : 'Sign Offline'}
          </button>
          {signedHex && (
            <button type="button" onClick={broadcastTx} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-amber-500 text-zinc-950 rounded-lg cursor-pointer">
              <Send className="w-3.5 h-3.5" />
              <span>{ru ? 'Отправить TX в сеть' : 'Broadcast TX'}</span>
            </button>
          )}
        </div>
        {signedHex && (
          <div className="space-y-1.5">
            <div className="text-xs font-mono text-emerald-400 break-all">TXID: {signedTxid}</div>
            <textarea readOnly rows={3} value={signedHex} className="w-full bg-[#0A0A0C] border border-white/15 rounded-lg p-2 text-xs font-mono text-zinc-200" />
          </div>
        )}
        {txMsg && <p className={`text-xs font-mono break-all ${txMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>{txMsg.text}</p>}
      </section>
    </div>
  );
}
