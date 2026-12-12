import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import BLEService from '../services/BLEService';
const isUsbPreview = Platform.OS === 'web' && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('serial') === '1';
export const BLEContext = createContext(null);
export function BLEProvider({ children }) {
  const [isDemoMode, setMode] = useState(false);
  const mode = useRef(false), epoch = useRef(0), listeners = useRef(new Set());
  const [isScanning, setScanning] = useState(false), [discoveredDevices, setDevices] = useState([]), [error, setError] = useState(null);
  const [devices, setConnected] = useState({ L: null, R: null });
  const [statuses, setStatuses] = useState({ L: 'disconnected', R: 'disconnected' });
  const devicesRef = useRef(devices); devicesRef.current = devices;
  const statusRef = useRef(statuses); statusRef.current = statuses;
  const dispatch = useCallback(p => listeners.current.forEach(fn => fn(p)), []);
  const registerPacketListener = useCallback(fn => { listeners.current.add(fn); return () => listeners.current.delete(fn); }, []);
  const stopScan = useCallback(() => { BLEService.stopScan(); setScanning(false); }, []);
  const setDemoMode = useCallback(enabled => {
    epoch.current++; mode.current = Boolean(enabled); BLEService.disconnectAll();
    setMode(Boolean(enabled)); setScanning(false); setError(null); setDevices([]);
    setStatuses({ L: enabled ? 'connected' : 'disconnected', R: 'disconnected' });
    setConnected(enabled ? { L: { id: 'demo-L', name: 'Demo left', side: 'L' }, R: null } : { L: null, R: null });
  }, []);
  const startScan = useCallback(async () => {
    const token = epoch.current; setDevices([]); setError(null); setScanning(true);
    if (mode.current) { setDevices([{ id: 'demo-L', name: 'Demo L', side: 'L' }]); setScanning(false); return; }
    try {
      await BLEService.startScan(d => { if (token === epoch.current) setDevices(old => [...old.filter(x => x.id !== d.id), d]); },
        e => { if (token === epoch.current) setError(e.message); }, () => setScanning(false));
      if (token !== epoch.current) stopScan();
    } catch (e) { setError(e.message); setScanning(false); }
  }, [stopScan]);
  const connectDevice = useCallback(async (id, side) => {
    const token = epoch.current; stopScan(); setError(null);
    setConnected(old => ({ ...old, [side]: { id, side, name: `GaitInsole-${side}` } }));
    if (mode.current) { setStatuses(old => ({ ...old, [side]: 'connected' })); return true; }
    try {
      await BLEService.connect(id, side, p => { if (epoch.current === token) dispatch(p); }, (status, message) => {
        if (epoch.current !== token) return;
        setStatuses(old => old[side] === status ? old : { ...old, [side]: status });
        if (message) setError(message);
      }); return true;
    } catch (e) { setError(e.message); return false; }
  }, [dispatch, stopScan]);
  const disconnectDevice = useCallback(async side => { await BLEService.disconnectSide(side); setStatuses(old => ({ ...old, [side]: 'disconnected' })); }, []);
  const sendCommand = useCallback(async (side, object) => {
    try {
      if (isUsbPreview) throw new Error('USB test sketch does not support tare.');
      if ((object.type || object.cmd) !== 'calibrate') throw new Error('Unsupported hardware command');
      if (mode.current) return true;
      for (const s of side === 'both' ? ['L', 'R'] : [side]) {
        if (statusRef.current[s] !== 'connected') throw new Error(`Connect the ${s} insole first`);
        await BLEService.sendCommand(s, 'tare');
      }
      return true;
    } catch (e) { setError(e.message); throw e; }
  }, []);
  useEffect(() => {
    if (!isUsbPreview) return;
    setMode(false);
    setConnected({ L: { id: 'usb-preview', name: 'USB serial left', side: 'L' }, R: null });
    setStatuses({ L: 'connecting', R: 'disconnected' });
    const source = new EventSource('http://127.0.0.1:18765/events');
    let motion = null, motionAt = 0, seq = 0, lastFsr = 0;
    const boot = Date.now();
    source.onmessage = event => {
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      if (data.kind === 'motion' && data.values?.length === 6) { motion = data.values; motionAt = Date.now(); return; }
      if (data.kind === 'error') { setStatuses({ L: 'disconnected', R: 'disconnected' }); setError(data.message); return; }
      if (data.kind !== 'fsr' || data.values?.length !== 4) return;
      const now = Date.now(); lastFsr = now;
      const m = now - motionAt < 2000 ? motion : null;
      setStatuses(old => old.L === 'connected' ? old : { L: 'connected', R: 'disconnected' });
      setError(null);
      dispatch({ version: 1, side: 'L', seq: seq++ % 65536, boot, ts: now, receivedAt: now,
        deviceMs: now - boot, dropped: 0, calibrated: false, demo: false, source: 'usb-preview',
        fsrMv: data.values, fsr: data.values.map(v => Math.max(0, Math.min(4095, Math.round(v * 4095 / 3300)))),
        adc: [], ax: m?.[0] ?? null, ay: m?.[1] ?? null, az: m?.[2] ?? null,
        gx: m?.[3] ?? null, gy: m?.[4] ?? null, gz: m?.[5] ?? null, steps: 0 });
    };
    source.onerror = () => { setStatuses({ L: 'disconnected', R: 'disconnected' }); setError('USB preview bridge disconnected'); };
    const watchdog = setInterval(() => { if (lastFsr && Date.now() - lastFsr > 2500) setStatuses({ L: 'disconnected', R: 'disconnected' }); }, 1000);
    return () => { clearInterval(watchdog); source.close(); };
  }, [dispatch]);
  useEffect(() => {
    if (!isDemoMode) return;
    const start = Date.now(); let seq = 0;
    const timer = setInterval(() => {
      const now = Date.now(), t = (now - start) / 1000;
      for (const side of ['L', 'R']) {
        if (statusRef.current[side] !== 'connected') continue;
        const wave = Math.max(0, Math.sin(t * Math.PI * 2 + (side === 'R' ? Math.PI : 0)));
        dispatch({ version: 1, side, seq, boot: start, deviceMs: now - start, ts: now, receivedAt: now, dropped: 0, calibrated: true, demo: true,
          fsr: [3000, 1100, 2500, 2200].map(x => Math.round(x * wave)), adc: [0, 0, 0, 0],
          ax: wave * 0.4, ay: 0, az: 1, gx: wave * 30, gy: 0, gz: 0, steps: Math.floor(t), class: 'unknown', conf: 0, alert: false });
      }
      seq = (seq + 1) % 65536;
    }, 20);
    return () => clearInterval(timer);
  }, [isDemoMode, dispatch]);
  useEffect(() => () => { epoch.current++; BLEService.disconnectAll(); }, []);
  return <BLEContext.Provider value={{ isDemoMode, isUsbPreview, isScanning, discoveredDevices, error, leftDevice: devices.L, rightDevice: devices.R,
    leftStatus: statuses.L, rightStatus: statuses.R, isBleAvailable: BLEService.isSupported, startScan, stopScan, connectDevice, disconnectDevice,
    sendCommand, setDemoMode, toggleDemoMode: () => setDemoMode(!mode.current), registerPacketListener,
    reconnect: side => devicesRef.current[side] && connectDevice(devicesRef.current[side].id, side) }}>{children}</BLEContext.Provider>;
}
export function useBLE() { const value = useContext(BLEContext); if (!value) throw new Error('BLEProvider missing'); return value; }
export default BLEContext;
