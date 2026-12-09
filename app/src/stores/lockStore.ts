import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

const PIN_KEY = 'lifelog.pinHash';
const PIN_LEN_KEY = 'lifelog.pinLength';

type LockState = {
  pinEnabled: boolean;
  biometricEnabled: boolean;
  isLocked: boolean;
  autoLockMs: number;
  pinSet: boolean;
  /** Digits expected on unlock pad (4–6). */
  pinLength: number;
  /** When true, AppState background (camera/gallery) must not auto-lock. */
  suppressAutoLock: boolean;
  hydratePinFlag: () => Promise<void>;
  setPin: (pin: string) => Promise<void>;
  verifyPin: (pin: string) => Promise<boolean>;
  clearPin: () => Promise<void>;
  setBiometricEnabled: (value: boolean) => void;
  setAutoLockMs: (ms: number) => void;
  setSuppressAutoLock: (value: boolean) => void;
  lock: () => void;
  unlock: () => void;
};

async function hashPin(pin: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `lifelog:${pin}`);
}

export const useLockStore = create<LockState>()(
  persist(
    (set, get) => ({
      pinEnabled: false,
      biometricEnabled: true,
      isLocked: false,
      autoLockMs: 30_000,
      pinSet: false,
      pinLength: 4,
      suppressAutoLock: false,

      hydratePinFlag: async () => {
        const existing = await AsyncStorage.getItem(PIN_KEY);
        const hasPin = Boolean(existing);
        const lenRaw = await AsyncStorage.getItem(PIN_LEN_KEY);
        const parsed = Number(lenRaw);
        const pinLength =
          Number.isFinite(parsed) && parsed >= 4 && parsed <= 6 ? parsed : 4;
        set({
          pinSet: hasPin,
          pinEnabled: hasPin,
          pinLength,
          // Cold start always requires unlock when a PIN exists.
          isLocked: hasPin,
        });
      },

      setPin: async (pin) => {
        const hash = await hashPin(pin);
        const pinLength = Math.min(6, Math.max(4, pin.length));
        await AsyncStorage.setItem(PIN_KEY, hash);
        await AsyncStorage.setItem(PIN_LEN_KEY, String(pinLength));
        set({ pinSet: true, pinEnabled: true, isLocked: false, pinLength });
      },

      verifyPin: async (pin) => {
        const stored = await AsyncStorage.getItem(PIN_KEY);
        if (!stored) return false;
        return (await hashPin(pin)) === stored;
      },

      clearPin: async () => {
        await AsyncStorage.multiRemove([PIN_KEY, PIN_LEN_KEY]);
        set({ pinSet: false, pinEnabled: false, pinLength: 4 });
      },

      setBiometricEnabled: (value) => set({ biometricEnabled: value }),
      setAutoLockMs: (ms) => set({ autoLockMs: ms }),
      setSuppressAutoLock: (value) => set({ suppressAutoLock: value }),
      lock: () => {
        if (get().suppressAutoLock) return;
        if (get().pinEnabled) set({ isLocked: true });
      },
      unlock: () => set({ isLocked: false }),
    }),
    {
      name: 'lifelog-lock',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        pinEnabled: s.pinEnabled,
        biometricEnabled: s.biometricEnabled,
        autoLockMs: s.autoLockMs,
        pinSet: s.pinSet,
        pinLength: s.pinLength,
      }),
    },
  ),
);
