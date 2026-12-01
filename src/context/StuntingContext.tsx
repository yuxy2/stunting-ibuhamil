'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import {
  CASE_BASE,
  DEFAULT_PASIEN,
  DEFAULT_USER_CF,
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
  authReady: boolean;
  currentUser: CurrentUser;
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
  logoutUser: () => Promise<void>;
  toastMessage: string;
  triggerNotification: (msg: string) => void;
}

const GUEST_USER: CurrentUser = {
  nama: 'Tamu',
  role: 'Belum Login',
  umur: 24,
  anakKe: 1,
  instansi: 'Puskesmas Sleman - Unit KIA',
};

const StuntingContext = createContext<StuntingContextValue | undefined>(undefined);

export function StuntingProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<CurrentUser>(GUEST_USER);

  const [patientsList, setPatientsList] = useState<PatientRecord[]>([]);
  const [gejalaList, setGejalaList] = useState<Gejala[]>(MASTER_GEJALA);
  const [caseList, setCaseList] = useState<KasusCBR[]>(CASE_BASE);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);

  const [pasien, setPasien] = useState<PasienInput>(DEFAULT_PASIEN);
  const [userCF, setUserCF] = useState<UserCFMap>(DEFAULT_USER_CF);
  const [toastMessage, setToastMessage] = useState<string>('');

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerNotification = useCallback((msg: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
    }, 3500);
  }, []);

  const fetchPatients = useCallback(async () => {
    try {
      const patientsRes = await fetch('/api/patients', { cache: 'no-store' });
      const patientsJson = await patientsRes.json();
      if (patientsRes.ok && patientsJson.ok && Array.isArray(patientsJson.patients)) {
        setPatientsList(patientsJson.patients);
        setDbConnected(true);
      }
    } catch {
      // Ignore network errors
    }
  }, []);

  const refreshData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const knowledgeRes = await fetch('/api/knowledge', { cache: 'no-store' });
      const knowledgeJson = await knowledgeRes.json();

      if (knowledgeRes.ok && knowledgeJson.ok) {
        if (Array.isArray(knowledgeJson.gejala) && knowledgeJson.gejala.length > 0) {
          setGejalaList(knowledgeJson.gejala);
        }
        if (Array.isArray(knowledgeJson.cases) && knowledgeJson.cases.length > 0) {
          setCaseList(knowledgeJson.cases);
        }
        setDbConnected(true);
      } else {
        setDbConnected(false);
      }

      if (isAuthenticated) {
        await fetchPatients();
      }
    } catch {
      setDbConnected(false);
    } finally {
      setIsLoadingData(false);
    }
  }, [fetchPatients, isAuthenticated]);

  useEffect(() => {
    let active = true;

    Promise.all([
      fetch('/api/auth/me', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/knowledge', { cache: 'no-store' }).then((r) => r.json()),
    ])
      .then(async ([meJson, knowledgeJson]) => {
        if (!active) return;

        if (knowledgeJson?.ok) {
          if (Array.isArray(knowledgeJson.gejala) && knowledgeJson.gejala.length > 0) {
            setGejalaList(knowledgeJson.gejala);
          }
          if (Array.isArray(knowledgeJson.cases) && knowledgeJson.cases.length > 0) {
            setCaseList(knowledgeJson.cases);
          }
          setDbConnected(true);
        } else {
          setDbConnected(false);
        }

        if (meJson?.authenticated && meJson.user) {
          setCurrentUser(meJson.user);
          setIsAuthenticated(true);
          const pRes = await fetch('/api/patients', { cache: 'no-store' });
          const pJson = await pRes.json();
          if (active && pRes.ok && pJson?.ok && Array.isArray(pJson.patients)) {
            setPatientsList(pJson.patients);
          }
        } else {
          setIsAuthenticated(false);
          setPatientsList([]);
        }
      })
      .catch(() => {
        if (active) setDbConnected(false);
      })
      .finally(() => {
        if (active) {
          setAuthReady(true);
          setIsLoadingData(false);
        }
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
        setAuthReady(true);
        setDbConnected(true);
        await fetchPatients();
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, message: 'Gagal menghubungi server autentikasi.' };
      }
    },
    [fetchPatients]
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
        setAuthReady(true);
        setDbConnected(true);
        await fetchPatients();
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, message: 'Gagal menghubungi server pendaftaran.' };
      }
    },
    [fetchPatients]
  );

  const logoutUser = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout network error
    }
    setIsAuthenticated(false);
    setCurrentUser(GUEST_USER);
    setPatientsList([]);
  }, []);

  return (
    <StuntingContext.Provider
      value={{
        isAuthenticated,
        authReady,
        currentUser,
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
        logoutUser,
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
