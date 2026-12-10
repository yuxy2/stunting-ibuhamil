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
  getTrimesterFromWeeks,
  MASTER_GEJALA,
  MASTER_RULES,
  SAMPLE_DEMO_PASIEN,
  SAMPLE_DEMO_USER_CF,
} from '@/data/knowledge-base';
import { calculatePrePregnancyBMI } from '@/lib/inference';
import { isStaffRole } from '@/lib/roles';
import {
  CurrentUser,
  DiagnosisCode,
  Gejala,
  InferenceResult,
  KasusCBR,
  PasienInput,
  PatientRecord,
  ProductionRule,
  TrimesterType,
  UserCFMap,
  ViewMode,
} from '@/types/stunting';

interface RegisterPayload {
  namaIbu: string;
  umur: string | number;
  anakKe: string | number;
  role?: string;
  email: string;
  password: string;
}

interface AuthResult {
  ok: boolean;
  user?: CurrentUser;
  message?: string;
}

export interface RetainCasePayload {
  namaKasus?: string;
  usiaIbu: number;
  trimester?: TrimesterType;
  usiaKehamilan: number;
  lila: number;
  hb: number;
  gejalaIds: string[];
  kelas: DiagnosisCode;
  solusi?: string;
  patientRecordId?: string;
}

interface StuntingContextValue {
  viewMode: ViewMode;
  setViewMode: React.Dispatch<React.SetStateAction<ViewMode>>;
  isAuthenticated: boolean;
  isStaff: boolean;
  authReady: boolean;
  currentUser: CurrentUser;
  patientsList: PatientRecord[];
  gejalaList: Gejala[];
  caseList: KasusCBR[];
  rulesList: ProductionRule[];
  dbConnected: boolean | null;
  isLoadingData: boolean;
  refreshData: () => Promise<void>;
  pasien: PasienInput;
  setPasien: React.Dispatch<React.SetStateAction<PasienInput>>;
  userCF: UserCFMap;
  setUserCF: React.Dispatch<React.SetStateAction<UserCFMap>>;
  handleSelectCF: (kode: string, val: number) => void;
  handleResetForm: () => void;
  handleFillDemoData: () => void;
  saveMedicalRecord: (inferenceResult: InferenceResult) => Promise<PatientRecord>;
  deleteMedicalRecord: (id: string) => Promise<boolean>;
  retainCaseToCBR: (payload: RetainCasePayload) => Promise<KasusCBR>;
  deleteRetainedCase: (id: string) => Promise<{ ok: boolean; message?: string }>;
  loginUser: (email: string, password: string) => Promise<AuthResult>;
  registerUser: (payload: RegisterPayload) => Promise<AuthResult>;
  logoutUser: () => Promise<void>;
  toastMessage: string;
  triggerNotification: (msg: string) => void;
}

const GUEST_USER: CurrentUser = {
  nama: 'Tamu',
  role: 'Belum Login',
  umur: 25,
  anakKe: 1,
  instansi: 'Puskesmas Sleman - Unit KIA',
};

const StuntingContext = createContext<StuntingContextValue | undefined>(undefined);

export function StuntingProvider({ children }: { children: React.ReactNode }) {
  const [viewMode, setViewMode] = useState<ViewMode>('awam');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<CurrentUser>(GUEST_USER);

  const [patientsList, setPatientsList] = useState<PatientRecord[]>([]);
  const [gejalaList, setGejalaList] = useState<Gejala[]>(MASTER_GEJALA);
  const [caseList, setCaseList] = useState<KasusCBR[]>(CASE_BASE);
  const [rulesList, setRulesList] = useState<ProductionRule[]>(MASTER_RULES);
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
    }, 3800);
  }, []);

  const syncPasienFromUser = useCallback((user: CurrentUser) => {
    if (!isStaffRole(user.role)) {
      setPasien((prev) => ({
        ...prev,
        nama: prev.nama || user.nama,
        usia: user.umur || prev.usia,
      }));
    }
  }, []);

  const loadAuthenticatedData = useCallback(async () => {
    try {
      const [patientsRes, knowledgeRes] = await Promise.all([
        fetch('/api/patients', { cache: 'no-store' }),
        fetch('/api/knowledge', { cache: 'no-store' }),
      ]);

      const [patientsJson, knowledgeJson] = await Promise.all([
        patientsRes.json(),
        knowledgeRes.json(),
      ]);

      if (patientsRes.ok && patientsJson?.ok && Array.isArray(patientsJson.patients)) {
        setPatientsList(patientsJson.patients);
        setDbConnected(true);
      } else {
        setDbConnected(false);
      }

      if (knowledgeRes.ok && knowledgeJson?.ok) {
        if (Array.isArray(knowledgeJson.gejala) && knowledgeJson.gejala.length > 0) {
          setGejalaList(knowledgeJson.gejala);
        }
        if (Array.isArray(knowledgeJson.cases) && knowledgeJson.cases.length > 0) {
          setCaseList(knowledgeJson.cases);
        }
        if (Array.isArray(knowledgeJson.rules) && knowledgeJson.rules.length > 0) {
          setRulesList(knowledgeJson.rules);
        }
        setDbConnected(true);
      }
    } catch {
      setDbConnected(false);
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoadingData(true);
    try {
      await loadAuthenticatedData();
    } finally {
      setIsLoadingData(false);
    }
  }, [isAuthenticated, loadAuthenticatedData]);

  useEffect(() => {
    let active = true;

    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => r.json())
      .then(async (meJson) => {
        if (!active) return;

        if (meJson?.authenticated && meJson.user) {
          setCurrentUser(meJson.user);
          setIsAuthenticated(true);
          syncPasienFromUser(meJson.user);
          await loadAuthenticatedData();
        } else {
          setIsAuthenticated(false);
          setPatientsList([]);
        }
      })
      .catch(() => {
        if (active) {
          setIsAuthenticated(false);
        }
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
  }, [loadAuthenticatedData, syncPasienFromUser]);

  const handleSelectCF = useCallback((kode: string, val: number) => {
    setUserCF((prev) => {
      const updated = { ...prev };
      if (val === 0) {
        delete updated[kode];
      } else {
        updated[kode] = val;
        // Cegah gejala anemia berbeda derajat aktif bersamaan
        if (kode === 'G02') delete updated.G03;
        if (kode === 'G03') delete updated.G02;
      }
      return updated;
    });
  }, []);

  const handleResetForm = useCallback(() => {
    setUserCF({});
    const isMother = !isStaffRole(currentUser.role);
    setPasien({
      ...DEFAULT_PASIEN,
      nama: isAuthenticated && isMother ? currentUser.nama : '',
      usia: isAuthenticated && isMother ? currentUser.umur : DEFAULT_PASIEN.usia,
    });
    triggerNotification('Formulir pemeriksaan telah dikosongkan.');
  }, [currentUser, isAuthenticated, triggerNotification]);

  const handleFillDemoData = useCallback(() => {
    setPasien(SAMPLE_DEMO_PASIEN);
    setUserCF(SAMPLE_DEMO_USER_CF);
    triggerNotification('Contoh data kasus uji (Komplikasi KEK + Anemia) dimuat.');
  }, [triggerNotification]);

  const saveMedicalRecord = useCallback(
    async (inferenceResult: InferenceResult): Promise<PatientRecord> => {
      const imtPra = calculatePrePregnancyBMI(
        pasien.beratBadanPraHamil,
        pasien.tinggiBadan
      );
      const gejalaAktif = Object.keys(userCF)
        .filter((k) => (userCF[k] ?? 0) > 0)
        .sort();

      const payload = {
        nama: pasien.nama.trim() || 'Ibu Hamil Anonim',
        usia: pasien.usia,
        trimester: getTrimesterFromWeeks(pasien.usiaKehamilan),
        usiaKehamilan: pasien.usiaKehamilan,
        beratBadanPraHamil: pasien.beratBadanPraHamil,
        beratBadan: pasien.beratBadan,
        tinggiBadan: pasien.tinggiBadan,
        imtPraHamil: imtPra ?? undefined,
        jarakKehamilan: pasien.jarakKehamilan,
        lila: pasien.lila,
        hb: pasien.hb,
        keluhan: pasien.keluhan,
        userCF,
        gejalaAktif,
        activeRules: inferenceResult.targetRulesFired.map((r) => r.kode),
        escalatedR13: inferenceResult.escalation.triggered,
        kodeDiagnosis: inferenceResult.finalKode,
        kategori: inferenceResult.finalKategori,
        cfPercent: inferenceResult.finalCFPercent,
        cf: `${inferenceResult.finalCFPercent}%`,
        cbrSimilarity: `${inferenceResult.cbrSimilarityPercent}%`,
        kasusRujukanId: inferenceResult.mostSimilarCase.id,
        solusi: inferenceResult.protokolTindakLanjut,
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

  const retainCaseToCBR = useCallback(
    async (payload: RetainCasePayload): Promise<KasusCBR> => {
      const res = await fetch('/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.message || 'Gagal melakukan Retain kasus baru ke basis kasus CBR.');
      }
      const createdCase: KasusCBR = data.newCase;
      setCaseList((prev) => [...prev, createdCase]);
      if (payload.patientRecordId) {
        setPatientsList((prev) =>
          prev.map((p) =>
            p.id === payload.patientRecordId ? { ...p, retainedCaseId: createdCase.id } : p
          )
        );
      }
      return createdCase;
    },
    []
  );

  const deleteRetainedCase = useCallback(
    async (id: string): Promise<{ ok: boolean; message?: string }> => {
      try {
        const res = await fetch(`/api/cases/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, message: data.message || 'Gagal menghapus kasus.' };
        }
        setCaseList((prev) => prev.filter((c) => c.id !== id));
        return { ok: true };
      } catch {
        return { ok: false, message: 'Gagal menghubungi server.' };
      }
    },
    []
  );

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
        syncPasienFromUser(data.user);
        await loadAuthenticatedData();
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, message: 'Gagal menghubungi server autentikasi.' };
      }
    },
    [loadAuthenticatedData, syncPasienFromUser]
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
        syncPasienFromUser(data.user);
        await loadAuthenticatedData();
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, message: 'Gagal menghubungi server pendaftaran.' };
      }
    },
    [loadAuthenticatedData, syncPasienFromUser]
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
    setPasien(DEFAULT_PASIEN);
    setUserCF(DEFAULT_USER_CF);
  }, []);

  const isStaff = isAuthenticated && isStaffRole(currentUser.role);

  return (
    <StuntingContext.Provider
      value={{
        viewMode,
        setViewMode,
        isAuthenticated,
        isStaff,
        authReady,
        currentUser,
        patientsList,
        gejalaList,
        caseList,
        rulesList,
        dbConnected,
        isLoadingData,
        refreshData,
        pasien,
        setPasien,
        userCF,
        setUserCF,
        handleSelectCF,
        handleResetForm,
        handleFillDemoData,
        saveMedicalRecord,
        deleteMedicalRecord,
        retainCaseToCBR,
        deleteRetainedCase,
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
