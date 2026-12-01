'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useSyncExternalStore,
} from 'react';
import {
  CASE_BASE,
  DEFAULT_PASIEN,
  DEFAULT_USER_CF,
  INITIAL_PATIENTS,
  MASTER_GEJALA,
} from '@/data/knowledge-base';
import {
  CurrentUser,
  Gejala,
  InferenceResult,
  KasusCBR,
  PasienInput,
  PatientRecord,
  UserCFMap,
} from '@/types/stunting';

interface RegisterPayload {
  namaIbu: string;
  umur: string | number;
  anakKe: string | number;
  email: string;
  password: string;
}

interface AuthResult {
  ok: boolean;
  user?: CurrentUser;
  message?: string;
}

interface StuntingContextValue {
  isAuthenticated: boolean;
  setIsAuthenticated: React.Dispatch<React.SetStateAction<boolean>>;
  currentUser: CurrentUser;
  setCurrentUser: React.Dispatch<React.SetStateAction<CurrentUser>>;
  patientsList: PatientRecord[];
  gejalaList: Gejala[];
  caseList: KasusCBR[];
  dbConnected: boolean | null;
  isLoadingData: boolean;
  refreshData: () => Promise<void>;
  pasien: PasienInput;
  setPasien: React.Dispatch<React.SetStateAction<PasienInput>>;
  userCF: UserCFMap;
  setUserCF: React.Dispatch<React.SetStateAction<UserCFMap>>;
  handleSelectCF: (kode: string, val: number) => void;
  handleResetForm: () => void;
  saveMedicalRecord: (inferenceResult: InferenceResult) => Promise<PatientRecord>;
  deleteMedicalRecord: (id: string) => Promise<boolean>;
  loginUser: (email: string, password: string) => Promise<AuthResult>;
  registerUser: (payload: RegisterPayload) => Promise<AuthResult>;
  toastMessage: string;
  triggerNotification: (msg: string) => void;
}

const DEFAULT_CURRENT_USER: CurrentUser = {
  nama: 'Ny. Siti Rahmawati',
  role: 'Ibu Hamil (Pasien)',
  umur: 24,
  anakKe: 1,
  instansi: 'Puskesmas Sleman - Unit KIA',
};

const STORAGE_KEYS = {
  AUTH: 'sp_stunting_auth_v1',
  USER: 'sp_stunting_user_v1',
};

interface AuthSessionState {
  isAuthenticated: boolean;
  currentUser: CurrentUser;
}

const SERVER_AUTH_SNAPSHOT: AuthSessionState = {
  isAuthenticated: false,
  currentUser: DEFAULT_CURRENT_USER,
};

let clientAuthSnapshot: AuthSessionState | null = null;
const authListeners = new Set<() => void>();

function readAuthFromStorage(): AuthSessionState {
  if (typeof window === 'undefined') {
    return SERVER_AUTH_SNAPSHOT;
  }

  let isAuthenticated = false;
  let currentUser = DEFAULT_CURRENT_USER;

  try {
    const savedAuth = localStorage.getItem(STORAGE_KEYS.AUTH);
    if (savedAuth === 'true') {
      isAuthenticated = true;
    }

    const savedUser = localStorage.getItem(STORAGE_KEYS.USER);
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      if (parsedUser && parsedUser.nama) {
        currentUser = parsedUser;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return { isAuthenticated, currentUser };
}

function getClientAuthSnapshot(): AuthSessionState {
  if (!clientAuthSnapshot) {
    clientAuthSnapshot = readAuthFromStorage();
  }
  return clientAuthSnapshot;
}

function getServerAuthSnapshot(): AuthSessionState {
  return SERVER_AUTH_SNAPSHOT;
}

function updateAuthSession(updater: (prev: AuthSessionState) => AuthSessionState) {
  const prev = getClientAuthSnapshot();
  const next = updater(prev);
  clientAuthSnapshot = next;

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEYS.AUTH, String(next.isAuthenticated));
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(next.currentUser));
    } catch {
      // Ignore storage write errors
    }
  }

  authListeners.forEach((listener) => listener());
}

function subscribeAuth(listener: () => void) {
  authListeners.add(listener);

  const handleStorage = () => {
    clientAuthSnapshot = readAuthFromStorage();
    listener();
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }

  return () => {
    authListeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
  };
}

const StuntingContext = createContext<StuntingContextValue | undefined>(undefined);

export function StuntingProvider({ children }: { children: React.ReactNode }) {
  const authSession = useSyncExternalStore(
    subscribeAuth,
    getClientAuthSnapshot,
    getServerAuthSnapshot
  );

  const [patientsList, setPatientsList] = useState<PatientRecord[]>(INITIAL_PATIENTS);
  const [gejalaList, setGejalaList] = useState<Gejala[]>(MASTER_GEJALA);
  const [caseList, setCaseList] = useState<KasusCBR[]>(CASE_BASE);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);

  const [pasien, setPasien] = useState<PasienInput>(DEFAULT_PASIEN);
  const [userCF, setUserCF] = useState<UserCFMap>(DEFAULT_USER_CF);
  const [toastMessage, setToastMessage] = useState<string>('');

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setIsAuthenticated: React.Dispatch<React.SetStateAction<boolean>> = useCallback(
    (action) => {
      updateAuthSession((prev) => ({
        ...prev,
        isAuthenticated: typeof action === 'function' ? action(prev.isAuthenticated) : action,
      }));
    },
    []
  );

  const setCurrentUser: React.Dispatch<React.SetStateAction<CurrentUser>> = useCallback(
    (action) => {
      updateAuthSession((prev) => ({
        ...prev,
        currentUser: typeof action === 'function' ? action(prev.currentUser) : action,
      }));
    },
    []
  );

  const triggerNotification = useCallback((msg: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
    }, 3500);
  }, []);

  const refreshData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [patientsRes, knowledgeRes] = await Promise.all([
        fetch('/api/patients', { cache: 'no-store' }),
        fetch('/api/knowledge', { cache: 'no-store' }),
      ]);

      const patientsJson = await patientsRes.json();
      const knowledgeJson = await knowledgeRes.json();

      if (patientsRes.ok && patientsJson.ok && Array.isArray(patientsJson.patients)) {
        setPatientsList(patientsJson.patients);
        setDbConnected(true);
      } else {
        setDbConnected(false);
      }

      if (knowledgeRes.ok && knowledgeJson.ok) {
        if (Array.isArray(knowledgeJson.gejala) && knowledgeJson.gejala.length > 0) {
          setGejalaList(knowledgeJson.gejala);
        }
        if (Array.isArray(knowledgeJson.cases) && knowledgeJson.cases.length > 0) {
          setCaseList(knowledgeJson.cases);
        }
      }
    } catch {
      setDbConnected(false);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    Promise.all([
      fetch('/api/patients', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/knowledge', { cache: 'no-store' }).then((r) => r.json()),
    ])
      .then(([patientsJson, knowledgeJson]) => {
        if (!active) return;

        if (patientsJson?.ok && Array.isArray(patientsJson.patients)) {
          setPatientsList(patientsJson.patients);
          setDbConnected(true);
        } else {
          setDbConnected(false);
        }

        if (knowledgeJson?.ok) {
          if (Array.isArray(knowledgeJson.gejala) && knowledgeJson.gejala.length > 0) {
            setGejalaList(knowledgeJson.gejala);
          }
          if (Array.isArray(knowledgeJson.cases) && knowledgeJson.cases.length > 0) {
            setCaseList(knowledgeJson.cases);
          }
        }
      })
      .catch(() => {
        if (active) setDbConnected(false);
      })
      .finally(() => {
        if (active) setIsLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSelectCF = useCallback((kode: string, val: number) => {
    setUserCF((prev) => {
      const updated = { ...prev };
      if (val === 0) {
        delete updated[kode];
      } else {
        updated[kode] = val;
      }
      return updated;
    });
  }, []);

  const handleResetForm = useCallback(() => {
    setUserCF({});
    setPasien({
      nama: '',
      usia: 25,
      usiaKehamilan: 12,
      beratBadan: 50,
      tinggiBadan: 153,
      lila: 24.0,
      hb: 11.5,
      keluhan: '',
    });
    triggerNotification('Formulir pemeriksaan telah direset.');
  }, [triggerNotification]);

  const saveMedicalRecord = useCallback(
    async (inferenceResult: InferenceResult): Promise<PatientRecord> => {
      const payload = {
        nama: pasien.nama.trim() || 'Ibu Hamil Anonim',
        usia: pasien.usia,
        usiaKehamilan: pasien.usiaKehamilan,
        beratBadan: pasien.beratBadan,
        tinggiBadan: pasien.tinggiBadan,
        lila: pasien.lila,
        hb: pasien.hb,
        keluhan: pasien.keluhan,
        userCF,
        kategori: inferenceResult.finalKategori,
        cfPercent: inferenceResult.finalCFPercent,
        cf: `${inferenceResult.finalCFPercent}%`,
        cbrSimilarity: `${inferenceResult.cbrSimilarityPercent}%`,
        kasusRujukanId: inferenceResult.mostSimilarCase.id,
        solusi: inferenceResult.mostSimilarCase.solusi,
      };

      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.message || 'Gagal menyimpan rekam medis ke database MongoDB.');
      }

      const savedRecord: PatientRecord = data.patient;
      setPatientsList((prev) => [savedRecord, ...prev]);
      setDbConnected(true);
      return savedRecord;
    },
    [pasien, userCF]
  );

  const deleteMedicalRecord = useCallback(async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/patients/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setPatientsList((prev) => prev.filter((item) => item.id !== id));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const loginUser = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, message: data.message || 'Login gagal.' };
        }
        setCurrentUser(data.user);
        setIsAuthenticated(true);
        setDbConnected(true);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, message: 'Gagal menghubungi server autentikasi.' };
      }
    },
    [setCurrentUser, setIsAuthenticated]
  );

  const registerUser = useCallback(
    async (payload: RegisterPayload): Promise<AuthResult> => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, message: data.message || 'Pendaftaran gagal.' };
        }
        setCurrentUser(data.user);
        setIsAuthenticated(true);
        setDbConnected(true);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, message: 'Gagal menghubungi server pendaftaran.' };
      }
    },
    [setCurrentUser, setIsAuthenticated]
  );

  return (
    <StuntingContext.Provider
      value={{
        isAuthenticated: authSession.isAuthenticated,
        setIsAuthenticated,
        currentUser: authSession.currentUser,
        setCurrentUser,
        patientsList,
        gejalaList,
        caseList,
        dbConnected,
        isLoadingData,
        refreshData,
        pasien,
        setPasien,
        userCF,
        setUserCF,
        handleSelectCF,
        handleResetForm,
        saveMedicalRecord,
        deleteMedicalRecord,
        loginUser,
        registerUser,
        toastMessage,
        triggerNotification,
      }}
    >
      {children}
    </StuntingContext.Provider>
  );
}

export function useStunting() {
  const ctx = useContext(StuntingContext);
  if (!ctx) {
    throw new Error('useStunting must be used within a StuntingProvider');
  }
  return ctx;
}
