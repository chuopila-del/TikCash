import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { CheckCircle2, Plus, Gift, ShieldCheck, Search, Lock, Clock, Wallet, Download } from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  writeBatch,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  OperationType,
  handleFirestoreError,
} from './firebase';
import {
  AppTab,
  TikTokTask,
  ProofSubmission,
  Transaction,
  RewardToast,
  UserProfile,
  ReferralRecord,
} from './types';
import {
  INITIAL_TASKS,
  MIN_WITHDRAWAL_USD,
  REFERRAL_BONUS_USD,
  DAILY_VIDEO_LIMIT,
  DAILY_LOCK_WINDOW_MS,
} from './data/tasks';
import { Navbar } from './components/Navbar';
import { LoginScreen } from './components/LoginScreen';
import { TaskCard } from './components/TaskCard';
import { InviteFriendsView } from './components/InviteFriendsView';
import { WalletView } from './components/WalletView';
import { ManageLinksView } from './components/ManageLinksView';
import { AdminReviewView } from './components/AdminReviewView';
import { playRewardChime } from './utils/sound';
import { formatUsd } from './utils/format';

const PENDING_REF_KEY = 'tikcash_pending_ref';
const ADMIN_EMAIL = 'badelustre@gmail.com';
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function formatTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return 'Agora';
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  return Date.now();
}

function sanitizeDisplayName(raw: string | null | undefined): string {
  const clean = (raw || 'Usuário TikCash').trim();
  return clean.slice(0, 80) || 'Usuário TikCash';
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [pendingRef, setPendingRef] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    const urlRef = params.get('ref')?.trim() || '';
    if (urlRef && VALID_ID_REGEX.test(urlRef)) {
      window.localStorage.setItem(PENDING_REF_KEY, urlRef);
      return urlRef;
    }
    return window.localStorage.getItem(PENDING_REF_KEY) || '';
  });

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [dbTasks, setDbTasks] = useState<TikTokTask[]>([]);
  const [tasksLoadedFromDb, setTasksLoadedFromDb] = useState(false);
  const [myProofs, setMyProofs] = useState<ProofSubmission[]>([]);
  const [adminProofs, setAdminProofs] = useState<ProofSubmission[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>('tasks');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [toasts, setToasts] = useState<RewardToast[]>([]);
  const [cooldownRemainingSec, setCooldownRemainingSec] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [zipFeedback, setZipFeedback] = useState('');

  const claimingRefIds = useRef<Set<string>>(new Set());
  const seededTasksRef = useRef(false);

  const isAdmin = Boolean(
    currentUser?.email === ADMIN_EMAIL && currentUser?.emailVerified
  );

  const pushToast = useCallback((amount: number, title: string, subtitle: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, amount, title, subtitle }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const handlePendingRefChange = useCallback((code: string) => {
    setPendingRef(code);
    try {
      if (code) {
        window.localStorage.setItem(PENDING_REF_KEY, code);
      } else {
        window.localStorage.removeItem(PENDING_REF_KEY);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  // Auth listener & user account bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setAuthReady(true);

      if (!user) {
        setProfile(null);
        setMyProofs([]);
        setAdminProofs([]);
        setTransactions([]);
        setReferrals([]);
        setDbTasks([]);
        setTasksLoadedFromDb(false);
        return;
      }

      const uid = user.uid;
      const cleanName = sanitizeDisplayName(user.displayName);

      // 1. Ensure /referrers/{uid} public invite card exists
      try {
        const referrerRef = doc(db, 'referrers', uid);
        const referrerSnap = await getDoc(referrerRef);
        if (!referrerSnap.exists()) {
          await setDoc(referrerRef, {
            uid,
            displayName: cleanName,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `referrers/${uid}`);
      }

      // 2. Ensure /users/{uid} private wallet profile exists
      const storedRef =
        (typeof window !== 'undefined' && window.localStorage.getItem(PENDING_REF_KEY)) ||
        pendingRef ||
        '';
      const validReferrerUid =
        storedRef && storedRef !== uid && VALID_ID_REGEX.test(storedRef) ? storedRef : '';

      try {
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          const payload: Record<string, unknown> = {
            uid,
            displayName: cleanName,
            balanceUsd: 0,
            totalEarnedUsd: 0,
            totalWithdrawnUsd: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (validReferrerUid) {
            payload.referredBy = validReferrerUid;
          }
          await setDoc(userRef, payload);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }

      // 3. Create /referrals/{uid} if invited by another user and not yet recorded
      if (validReferrerUid) {
        try {
          const referralRef = doc(db, 'referrals', uid);
          const referralSnap = await getDoc(referralRef);
          if (!referralSnap.exists()) {
            const inviterSnap = await getDoc(doc(db, 'referrers', validReferrerUid));
            if (inviterSnap.exists()) {
              await setDoc(referralRef, {
                referredUid: uid,
                referrerId: validReferrerUid,
                referredName: cleanName,
                rewardUsd: REFERRAL_BONUS_USD,
                claimedByReferrer: false,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }
          if (typeof window !== 'undefined') {
            window.localStorage.removeItem(PENDING_REF_KEY);
          }
          setPendingRef('');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `referrals/${uid}`);
        }
      }
    });

    return () => unsub();
  }, [pendingRef]);

  // Firestore real-time listeners (only when authenticated)
  useEffect(() => {
    if (!currentUser) return;
    const uid = currentUser.uid;

    // Profile listener
    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setProfile({
            uid: String(data.uid || uid),
            displayName: String(data.displayName || 'Usuário'),
            savedUserHandle: data.savedUserHandle ? String(data.savedUserHandle) : '',
            balanceUsd: Number(data.balanceUsd ?? 0),
            totalEarnedUsd: Number(data.totalEarnedUsd ?? 0),
            totalWithdrawnUsd: Number(data.totalWithdrawnUsd ?? 0),
            referredBy: data.referredBy ? String(data.referredBy) : undefined,
            dailyVideosCount: Number(data.dailyVideosCount ?? 0),
            dailyWindowStartAtMs:
              data.dailyWindowStartAt instanceof Timestamp
                ? data.dailyWindowStartAt.toMillis()
                : undefined,
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    // Current user's proofs listener
    const myProofsQuery = query(
      collection(db, 'proofs'),
      where('userId', '==', uid)
    );
    const unsubMyProofs = onSnapshot(
      myProofsQuery,
      (snap) => {
        const list: ProofSubmission[] = [];
        snap.forEach((d) => {
          const data = d.data();
          list.push({
            id: d.id,
            taskId: String(data.taskId || ''),
            userId: String(data.userId || uid),
            userName: String(data.userName || 'Usuário'),
            tiktokUserHandle: String(data.tiktokUserHandle || ''),
            commentVerified: Boolean(data.commentVerified),
            claimedCore: Boolean(data.claimedCore),
            claimedFollow: Boolean(data.claimedFollow),
            approvedCore: Boolean(data.approvedCore),
            approvedFollow: Boolean(data.approvedFollow),
            depositedUsd: Number(data.depositedUsd ?? 0),
            status: data.status === 'revoked' ? 'revoked' : 'auto_approved',
            adminNote: data.adminNote ? String(data.adminNote) : undefined,
            createdAtLabel: formatTimestamp(data.createdAt),
            createdAtMs: toMillis(data.createdAt),
          });
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setMyProofs(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'proofs')
    );

    // Admin global audit proofs listener
    let unsubAdminProofs: (() => void) | undefined;
    if (isAdmin) {
      unsubAdminProofs = onSnapshot(
        collection(db, 'proofs'),
        (snap) => {
          const list: ProofSubmission[] = [];
          snap.forEach((d) => {
            const data = d.data();
            list.push({
              id: d.id,
              taskId: String(data.taskId || ''),
              userId: String(data.userId || ''),
              userName: String(data.userName || 'Usuário'),
              tiktokUserHandle: String(data.tiktokUserHandle || ''),
              commentVerified: Boolean(data.commentVerified),
              claimedCore: Boolean(data.claimedCore),
              claimedFollow: Boolean(data.claimedFollow),
              approvedCore: Boolean(data.approvedCore),
              approvedFollow: Boolean(data.approvedFollow),
              depositedUsd: Number(data.depositedUsd ?? 0),
              status: data.status === 'revoked' ? 'revoked' : 'auto_approved',
              adminNote: data.adminNote ? String(data.adminNote) : undefined,
              createdAtLabel: formatTimestamp(data.createdAt),
              createdAtMs: toMillis(data.createdAt),
            });
          });
          list.sort((a, b) => b.createdAtMs - a.createdAtMs);
          setAdminProofs(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'proofs')
      );
    }

    // Transactions listener
    const txQuery = query(
      collection(db, 'users', uid, 'transactions'),
      where('userId', '==', uid)
    );
    const unsubTx = onSnapshot(
      txQuery,
      (snap) => {
        const rawList: { tx: Transaction; ms: number }[] = [];
        snap.forEach((d) => {
          const data = d.data();
          const ts = data.createdAt;
          rawList.push({
            ms: toMillis(ts),
            tx: {
              id: d.id,
              type: data.type as Transaction['type'],
              title: String(data.title || ''),
              detail: String(data.detail || ''),
              amount: Number(data.amount ?? 0),
              timestamp: formatTimestamp(ts),
              status: (data.status as Transaction['status']) || 'Concluído',
            },
          });
        });
        rawList.sort((a, b) => b.ms - a.ms);
        setTransactions(rawList.map((item) => item.tx));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/transactions`)
    );

    // Referrals listener
    const refQuery = query(
      collection(db, 'referrals'),
      where('referrerId', '==', uid)
    );
    const unsubRefs = onSnapshot(
      refQuery,
      (snap) => {
        const list: ReferralRecord[] = [];
        snap.forEach((d) => {
          const data = d.data();
          list.push({
            referredUid: String(data.referredUid || d.id),
            referrerId: String(data.referrerId || uid),
            referredName: String(data.referredName || 'Amigo convidado'),
            rewardUsd: Number(data.rewardUsd ?? REFERRAL_BONUS_USD),
            claimedByReferrer: Boolean(data.claimedByReferrer),
            createdAtLabel: formatTimestamp(data.createdAt),
          });
        });
        setReferrals(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'referrals')
    );

    // Tasks listener
    const tasksQuery = query(
      collection(db, 'tasks'),
      where('baseRewardUsd', '>=', 0)
    );
    const unsubTasks = onSnapshot(
      tasksQuery,
      (snap) => {
        const list: TikTokTask[] = [];
        snap.forEach((d) => {
          const data = d.data();
          list.push({
            id: d.id,
            creatorHandle: String(data.creatorHandle || ''),
            creatorName: String(data.creatorName || ''),
            creatorInitials: String(data.creatorInitials || 'TK'),
            creatorAccent: String(data.creatorAccent || '#FE2C55'),
            verified: Boolean(data.verified),
            category: String(data.category || 'TikTok'),
            title: String(data.title || ''),
            tiktokUrl: String(data.tiktokUrl || ''),
            requiredComment: String(data.requiredComment || ''),
            thumbnailUrl: data.thumbnailUrl ? String(data.thumbnailUrl) : undefined,
            baseRewardUsd: Number(data.baseRewardUsd ?? 0.5),
            followBonusUsd: Number(data.followBonusUsd ?? 2.0),
            createdBy: data.createdBy ? String(data.createdBy) : undefined,
            createdAt: formatTimestamp(data.createdAt),
          });
        });
        setDbTasks(list);
        setTasksLoadedFromDb(true);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'tasks')
    );

    return () => {
      unsubProfile();
      unsubMyProofs();
      if (unsubAdminProofs) unsubAdminProofs();
      unsubTx();
      unsubRefs();
      unsubTasks();
    };
  }, [currentUser, isAdmin]);

  // Seed the 50 TikTok tasks into Firestore automatically when admin logs in
  useEffect(() => {
    if (!currentUser || !isAdmin || !tasksLoadedFromDb || seededTasksRef.current) {
      return;
    }
    const hasNewTasks = dbTasks.some((t) => t.id.startsWith('tk_'));
    const legacyIds = ['task-01', 'task-02', 'task-03', 'task-04', 'task-05'];
    const legacyPresent = dbTasks.filter((t) => legacyIds.includes(t.id));

    if (hasNewTasks && legacyPresent.length === 0) {
      return;
    }

    seededTasksRef.current = true;
    const syncTasks = async () => {
      try {
        const batch = writeBatch(db);
        for (const oldTask of legacyPresent) {
          batch.delete(doc(db, 'tasks', oldTask.id));
        }
        if (!hasNewTasks) {
          for (const t of INITIAL_TASKS) {
            const ref = doc(db, 'tasks', t.id);
            batch.set(ref, {
              id: t.id,
              creatorHandle: t.creatorHandle,
              creatorName: t.creatorName,
              creatorInitials: t.creatorInitials,
              creatorAccent: t.creatorAccent,
              verified: t.verified,
              category: t.category,
              title: t.title,
              tiktokUrl: t.tiktokUrl,
              requiredComment: t.requiredComment,
              ...(t.thumbnailUrl ? { thumbnailUrl: t.thumbnailUrl } : {}),
              baseRewardUsd: t.baseRewardUsd,
              followBonusUsd: t.followBonusUsd,
              createdBy: currentUser.uid,
              createdAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'tasks');
      }
    };
    syncTasks();
  }, [currentUser, isAdmin, tasksLoadedFromDb, dbTasks]);

  // Claim a pending $3.00 referral reward atomically
  const handleClaimReferral = useCallback(
    async (referral: ReferralRecord) => {
      if (!currentUser || !profile || referral.claimedByReferrer) return;
      if (claimingRefIds.current.has(referral.referredUid)) return;
      claimingRefIds.current.add(referral.referredUid);

      const uid = currentUser.uid;
      const txId = `tx_ref_${referral.referredUid.slice(0, 20)}_${Date.now()}`;
      const newBalance = Number((profile.balanceUsd + REFERRAL_BONUS_USD).toFixed(2));
      const newTotalEarned = Number((profile.totalEarnedUsd + REFERRAL_BONUS_USD).toFixed(2));

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'referrals', referral.referredUid), {
          claimedByReferrer: true,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', uid), {
          balanceUsd: newBalance,
          totalEarnedUsd: newTotalEarned,
          lastReferralId: referral.referredUid,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'users', uid, 'transactions', txId), {
          id: txId,
          userId: uid,
          type: 'referral_bonus',
          title: `Convite confirmado · ${referral.referredName.slice(0, 60)}`,
          detail: 'Bônus por amigo convidado via link',
          amount: REFERRAL_BONUS_USD,
          status: 'Concluído',
          createdAt: serverTimestamp(),
        });
        await batch.commit();

        playRewardChime(true);
        pushToast(
          REFERRAL_BONUS_USD,
          '+$3,00 por convite!',
          `${referral.referredName} entrou pelo seu link`
        );
      } catch (err) {
        claimingRefIds.current.delete(referral.referredUid);
        handleFirestoreError(err, OperationType.UPDATE, `referrals/${referral.referredUid}`);
      }
    },
    [currentUser, profile, pushToast]
  );

  // Auto-claim unclaimed referrals
  useEffect(() => {
    if (!currentUser || !profile) return;
    const unclaimed = referrals.find(
      (r) => !r.claimedByReferrer && !claimingRefIds.current.has(r.referredUid)
    );
    if (unclaimed) {
      handleClaimReferral(unclaimed);
    }
  }, [currentUser, profile, referrals, handleClaimReferral]);

  // Global anti-spam cooldown countdown between automatic task claims
  useEffect(() => {
    if (cooldownRemainingSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownRemainingSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownRemainingSec]);

  // Live clock for the 24h daily video limit countdown
  useEffect(() => {
    const startMs = profile?.dailyWindowStartAtMs;
    if (!startMs || Date.now() >= startMs + DAILY_LOCK_WINDOW_MS) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [profile?.dailyWindowStartAtMs]);

  const dailyWindowActive = Boolean(
    profile?.dailyWindowStartAtMs && nowMs < profile.dailyWindowStartAtMs + DAILY_LOCK_WINDOW_MS
  );
  const usedVideosToday = dailyWindowActive
    ? Math.min(DAILY_VIDEO_LIMIT, Math.max(0, profile?.dailyVideosCount ?? 0))
    : 0;
  const remainingDailySlots = Math.max(0, DAILY_VIDEO_LIMIT - usedVideosToday);
  const unlockRemainingMs =
    dailyWindowActive && profile?.dailyWindowStartAtMs
      ? Math.max(0, profile.dailyWindowStartAtMs + DAILY_LOCK_WINDOW_MS - nowMs)
      : 0;
  const unlockCountdownLabel =
    unlockRemainingMs > 0 ? formatCountdown(unlockRemainingMs) : '';

  const activeTasks = useMemo(() => {
    const cleanedDb = dbTasks.filter(
      (t) => !['task-01', 'task-02', 'task-03', 'task-04', 'task-05'].includes(t.id)
    );
    const hasSyncedNew = cleanedDb.some((t) => t.id.startsWith('tk_'));
    const list = hasSyncedNew ? cleanedDb : [...cleanedDb, ...INITIAL_TASKS];
    return [...list].sort((a, b) => a.creatorInitials.localeCompare(b.creatorInitials));
  }, [dbTasks]);

  const proofByTaskId = useMemo(() => {
    const map: Record<string, ProofSubmission> = {};
    for (const p of myProofs) {
      map[p.taskId] = p;
    }
    return map;
  }, [myProofs]);

  const availableTasks = useMemo(
    () =>
      activeTasks.filter((t) => {
        const p = proofByTaskId[t.id];
        if (!p) return true;
        if (p.status === 'revoked') return false;
        return !(p.approvedCore && p.approvedFollow);
      }),
    [activeTasks, proofByTaskId]
  );

  // Enforce max 10 unstarted videos per 24h cycle; lock all remaining videos until next 24h
  const lockedTaskIds = useMemo(() => {
    const locked = new Set<string>();
    let unlockedUnstarted = 0;
    for (const t of availableTasks) {
      if (proofByTaskId[t.id]) {
        // Partially completed video already counted in a slot -> keep unlocked for follow bonus
        continue;
      }
      if (unlockedUnstarted < remainingDailySlots) {
        unlockedUnstarted += 1;
      } else {
        locked.add(t.id);
      }
    }
    return locked;
  }, [availableTasks, proofByTaskId, remainingDailySlots]);

  const unlockedAvailableCount = Math.max(0, availableTasks.length - lockedTaskIds.size);

  const submittedTasks = useMemo(
    () => activeTasks.filter((t) => Boolean(proofByTaskId[t.id])),
    [activeTasks, proofByTaskId]
  );

  const categories = useMemo(() => {
    const set = new Set(availableTasks.map((t) => t.category));
    return ['Todas', ...Array.from(set)];
  }, [availableTasks]);

  const filteredAvailableTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableTasks.filter((t) => {
      if (selectedCategory !== 'Todas' && t.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.requiredComment.toLowerCase().includes(q) ||
        t.creatorHandle.toLowerCase().includes(q)
      );
    });
  }, [availableTasks, selectedCategory, searchQuery]);

  const remainingPotentialUsd = useMemo(
    () =>
      activeTasks.reduce((sum, t) => {
        const p = proofByTaskId[t.id];
        if (p?.status === 'revoked') return sum;
        return (
          sum +
          (p?.approvedCore ? 0 : t.baseRewardUsd) +
          (p?.approvedFollow ? 0 : t.followBonusUsd)
        );
      }, 0),
    [activeTasks, proofByTaskId]
  );

  const autoApprovedAuditCount = useMemo(
    () => adminProofs.filter((p) => p.status === 'auto_approved').length,
    [adminProofs]
  );

  const handleSignInWithGoogle = async () => {
    setAuthError('');
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Login cancelado antes da conclusão.');
      } else {
        setAuthError('Não foi possível entrar com o Google. Tente novamente.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('tasks');
  };

  const handleSaveUserHandle = useCallback(
    async (handle: string) => {
      if (!currentUser) return;
      const clean = handle.trim().slice(0, 64);
      if (!clean) return;
      try {
        await updateDoc(doc(db, 'users', currentUser.uid), {
          savedUserHandle: clean,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
      }
    },
    [currentUser]
  );

  // Controlled automatic deposit backed by deterministic proofId + comment match + watch timer + cooldown
  const handleAutoClaimTask = useCallback(
    async (
      task: TikTokTask,
      claimCore: boolean,
      claimFollow: boolean,
      userHandle: string,
      commentVerified: boolean
    ) => {
      if (!currentUser || !profile) return;
      if (!claimCore && !claimFollow) return;
      if (cooldownRemainingSec > 0) return;

      const existingProof = proofByTaskId[task.id];
      if (existingProof?.status === 'revoked') return;

      const currentNow = Date.now();
      const activeWindow = Boolean(
        profile.dailyWindowStartAtMs &&
          currentNow < profile.dailyWindowStartAtMs + DAILY_LOCK_WINDOW_MS
      );
      const currentDailyUsed = activeWindow ? Number(profile.dailyVideosCount ?? 0) : 0;

      if (!existingProof && currentDailyUsed >= DAILY_VIDEO_LIMIT) {
        pushToast(
          0,
          'Limite diário de 10 vídeos atingido',
          `Aguarde o próximo ciclo de 24h (${unlockCountdownLabel || '24h'}) para assistir mais vídeos.`
        );
        return;
      }

      const doCore = claimCore && !existingProof?.approvedCore;
      const doFollow = claimFollow && !existingProof?.approvedFollow;
      if (!doCore && !doFollow) return;
      if (doCore && !commentVerified) return;

      const uid = currentUser.uid;
      const proofId = `${uid}_${task.id}`;
      const cleanHandle = userHandle.trim().slice(0, 64);
      const cleanName = sanitizeDisplayName(profile.displayName || currentUser.displayName);

      const coreUsd = doCore ? task.baseRewardUsd : 0;
      const followUsd = doFollow ? task.followBonusUsd : 0;
      const addAmount = Number((coreUsd + followUsd).toFixed(2));
      if (addAmount <= 0) return;

      const nextApprovedCore = Boolean(existingProof?.approvedCore || doCore);
      const nextApprovedFollow = Boolean(existingProof?.approvedFollow || doFollow);
      const nextCommentVerified = Boolean(existingProof?.commentVerified || (doCore && commentVerified));
      const nextDeposited = Number(((existingProof?.depositedUsd ?? 0) + addAmount).toFixed(2));

      const newBal = Number((profile.balanceUsd + addAmount).toFixed(2));
      const newEarned = Number((profile.totalEarnedUsd + addAmount).toFixed(2));

      try {
        const batch = writeBatch(db);
        const proofRef = doc(db, 'proofs', proofId);

        if (existingProof) {
          batch.update(proofRef, {
            tiktokUserHandle: cleanHandle,
            commentVerified: nextCommentVerified,
            claimedCore: Boolean(existingProof.claimedCore || doCore),
            claimedFollow: Boolean(existingProof.claimedFollow || doFollow),
            approvedCore: nextApprovedCore,
            approvedFollow: nextApprovedFollow,
            depositedUsd: nextDeposited,
            updatedAt: serverTimestamp(),
          });

          batch.update(doc(db, 'users', uid), {
            balanceUsd: newBal,
            totalEarnedUsd: newEarned,
            savedUserHandle: cleanHandle,
            lastProofId: proofId,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(proofRef, {
            id: proofId,
            taskId: task.id,
            userId: uid,
            userName: cleanName,
            tiktokUserHandle: cleanHandle,
            commentVerified: nextCommentVerified,
            claimedCore: doCore,
            claimedFollow: doFollow,
            approvedCore: nextApprovedCore,
            approvedFollow: nextApprovedFollow,
            depositedUsd: nextDeposited,
            status: 'auto_approved',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          const userUpdate: Record<string, unknown> = {
            balanceUsd: newBal,
            totalEarnedUsd: newEarned,
            savedUserHandle: cleanHandle,
            lastProofId: proofId,
            dailyVideosCount: activeWindow ? currentDailyUsed + 1 : 1,
            updatedAt: serverTimestamp(),
          };
          if (!activeWindow) {
            userUpdate.dailyWindowStartAt = serverTimestamp();
          }
          batch.update(doc(db, 'users', uid), userUpdate);
        }

        const now = Date.now();
        if (doCore) {
          const txCoreId = `tx_core_${task.id}_${now}`;
          batch.set(doc(db, 'users', uid, 'transactions', txCoreId), {
            id: txCoreId,
            userId: uid,
            type: 'core_task',
            title: `Assistir + Like + Comentário · ${task.creatorHandle}`.slice(0, 120),
            detail: `Validação automática (${cleanHandle})`.slice(0, 180),
            amount: coreUsd,
            status: 'Concluído',
            createdAt: serverTimestamp(),
          });
        }

        if (doFollow) {
          const txFollowId = `tx_follow_${task.id}_${now + 1}`;
          batch.set(doc(db, 'users', uid, 'transactions', txFollowId), {
            id: txFollowId,
            userId: uid,
            type: 'follow_bonus',
            title: `Bônus seguir conta · ${task.creatorHandle}`.slice(0, 120),
            detail: `Validação automática (${cleanHandle})`.slice(0, 180),
            amount: followUsd,
            status: 'Concluído',
            createdAt: serverTimestamp(),
          });
        }

        await batch.commit();
        setCooldownRemainingSec(15);
        playRewardChime(doFollow);
        pushToast(
          addAmount,
          `Depósito liberado (${formatUsd(addAmount)})`,
          `${cleanHandle} · Validação automática concluída`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `proofs/${proofId}`);
      }
    },
    [currentUser, profile, cooldownRemainingSec, proofByTaskId, pushToast]
  );

  // Admin revokes an automatic payout during audit
  const handleRevokeProof = useCallback(
    async (proof: ProofSubmission, adminNote: string) => {
      if (!currentUser || !isAdmin || proof.status !== 'auto_approved') return;

      try {
        const targetUserRef = doc(db, 'users', proof.userId);
        const targetUserSnap = await getDoc(targetUserRef);
        if (!targetUserSnap.exists()) return;

        const targetData = targetUserSnap.data();
        const curBal = Number(targetData.balanceUsd ?? 0);
        const revokeUsd = Number(proof.depositedUsd ?? 0);
        const newBal = Number(Math.max(0, curBal - revokeUsd).toFixed(2));

        const batch = writeBatch(db);
        batch.update(doc(db, 'proofs', proof.id), {
          approvedCore: false,
          approvedFollow: false,
          depositedUsd: 0,
          status: 'revoked',
          adminNote: adminNote.trim().slice(0, 200) || 'Estornado na auditoria.',
          updatedAt: serverTimestamp(),
        });

        batch.update(targetUserRef, {
          balanceUsd: newBal,
          lastProofId: proof.id,
          updatedAt: serverTimestamp(),
        });

        if (revokeUsd > 0) {
          const txRevokeId = `tx_rev_${proof.taskId}_${Date.now()}`;
          batch.set(doc(db, 'users', proof.userId, 'transactions', txRevokeId), {
            id: txRevokeId,
            userId: proof.userId,
            type: 'revoke',
            title: `Estorno na auditoria · ${proof.taskId}`.slice(0, 120),
            detail: (adminNote.trim() || 'Ação não localizada no TikTok').slice(0, 180),
            amount: -revokeUsd,
            status: 'Estornado',
            createdAt: serverTimestamp(),
          });
        }

        await batch.commit();
        pushToast(
          0,
          'Depósito estornado',
          `${formatUsd(revokeUsd)} removido da carteira de ${proof.tiktokUserHandle}`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `proofs/${proof.id}`);
      }
    },
    [currentUser, isAdmin, pushToast]
  );

  const handleWithdraw = useCallback(
    async (amount: number, method: string, destination: string) => {
      if (!currentUser || !profile) return;
      if (amount < MIN_WITHDRAWAL_USD || amount > profile.balanceUsd + 0.001) return;

      const uid = currentUser.uid;
      const txId = `tx_wd_${Date.now()}`;
      const newBalance = Number(Math.max(0, profile.balanceUsd - amount).toFixed(2));
      const newWithdrawn = Number((profile.totalWithdrawnUsd + amount).toFixed(2));

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid), {
          balanceUsd: newBalance,
          totalWithdrawnUsd: newWithdrawn,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'users', uid, 'transactions', txId), {
          id: txId,
          userId: uid,
          type: 'withdraw',
          title: `Saque via ${method}`.slice(0, 120),
          detail: destination.slice(0, 180),
          amount: -amount,
          status: 'Concluído',
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/transactions/${txId}`);
      }
    },
    [currentUser, profile]
  );

  const handleAddTask = useCallback(
    async (newTask: TikTokTask) => {
      if (!currentUser || !isAdmin) return;
      try {
        await setDoc(doc(db, 'tasks', newTask.id), {
          id: newTask.id,
          creatorHandle: newTask.creatorHandle.slice(0, 64),
          creatorName: newTask.creatorName.slice(0, 80),
          creatorInitials: newTask.creatorInitials.slice(0, 4),
          creatorAccent: newTask.creatorAccent.slice(0, 16),
          verified: newTask.verified,
          category: newTask.category.slice(0, 40),
          title: newTask.title.slice(0, 120),
          tiktokUrl: newTask.tiktokUrl.slice(0, 500),
          requiredComment: newTask.requiredComment.slice(0, 300),
          ...(newTask.thumbnailUrl ? { thumbnailUrl: newTask.thumbnailUrl.slice(0, 300) } : {}),
          baseRewardUsd: newTask.baseRewardUsd,
          followBonusUsd: newTask.followBonusUsd,
          createdBy: currentUser.uid,
          createdAt: serverTimestamp(),
        });
        pushToast(0, 'Nova tarefa publicada!', `${newTask.creatorHandle} · ${newTask.title}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `tasks/${newTask.id}`);
      }
    },
    [currentUser, isAdmin, pushToast]
  );

  const handleRemoveTask = useCallback(
    async (taskId: string) => {
      if (!currentUser || !isAdmin) return;
      try {
        await deleteDoc(doc(db, 'tasks', taskId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `tasks/${taskId}`);
      }
    },
    [currentUser, isAdmin]
  );

  const handleResetDefaults = useCallback(async () => {
    if (!currentUser || !isAdmin) return;
    try {
      const batch = writeBatch(db);
      for (const t of INITIAL_TASKS) {
        batch.set(doc(db, 'tasks', t.id), {
          id: t.id,
          creatorHandle: t.creatorHandle,
          creatorName: t.creatorName,
          creatorInitials: t.creatorInitials,
          creatorAccent: t.creatorAccent,
          verified: t.verified,
          category: t.category,
          title: t.title,
          tiktokUrl: t.tiktokUrl,
          requiredComment: t.requiredComment,
          ...(t.thumbnailUrl ? { thumbnailUrl: t.thumbnailUrl } : {}),
          baseRewardUsd: t.baseRewardUsd,
          followBonusUsd: t.followBonusUsd,
          createdBy: currentUser.uid,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setSelectedCategory('Todas');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'tasks');
    }
  }, [currentUser, isAdmin]);

  const handleDownloadZip = useCallback(async () => {
    if (isDownloadingZip) return;
    setIsDownloadingZip(true);
    setZipFeedback('');
    try {
      const res = await fetch(`/download-tikcash.zip?t=${Date.now()}`, {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const isZipHeader = bytes.length > 50000 && bytes[0] === 0x50 && bytes[1] === 0x4b;
      if (!isZipHeader) {
        throw new Error('Arquivo recebido não é o ZIP completo');
      }

      const blob = new Blob([buf], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'tikcash-site.zip';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 15000);

      const mb = (bytes.length / (1024 * 1024)).toFixed(2);
      setZipFeedback(`Download iniciado: tikcash-site.zip (${mb} MB)`);
      pushToast(0, 'ZIP baixado!', `tikcash-site.zip (${mb} MB)`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido';
      setZipFeedback(`Falha no download (${msg}). Atualize a página (↻) e tente novamente.`);
      pushToast(
        0,
        'Erro ao baixar ZIP',
        'Recarregue a tela do preview (↻) e tente novamente.'
      );
    } finally {
      setIsDownloadingZip(false);
    }
  }, [isDownloadingZip, pushToast]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <p className="text-sm text-white/60">Carregando TikCash...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        pendingRef={pendingRef}
        onChangePendingRef={handlePendingRefChange}
        onSignInWithGoogle={handleSignInWithGoogle}
        isSigningIn={isSigningIn}
        authError={authError}
      />
    );
  }

  const balanceUsd = profile?.balanceUsd ?? 0;
  const totalEarnedUsd = profile?.totalEarnedUsd ?? 0;
  const totalWithdrawnUsd = profile?.totalWithdrawnUsd ?? 0;
  const savedUserHandle = profile?.savedUserHandle ?? '';
  const withdrawProgressPct = Math.min(
    100,
    Math.round((balanceUsd / MIN_WITHDRAWAL_USD) * 100)
  );

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        balanceUsd={balanceUsd}
        availableTasksCount={unlockedAvailableCount}
        completedTasksCount={submittedTasks.length}
        referralsCount={referrals.length}
        auditCount={autoApprovedAuditCount}
        isAdmin={isAdmin}
        userName={profile?.displayName || currentUser.displayName || 'Conta'}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {activeTab === 'tasks' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:py-10 space-y-8">
            {/* Hero Freelancer Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/[0.08] pb-7">
              <div className="space-y-2 max-w-2xl">
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                  Trabalhos de Engajamento no TikTok
                </h1>
                <p className="text-sm sm:text-base text-white/65 leading-relaxed">
                  Você pode assistir até <strong className="text-white">10 vídeos por dia (24h)</strong> — os demais links ficam trancados até o próximo ciclo. Abra o link, aguarde 20s, deixe Like e comente (<strong className="font-mono-num text-[#25F4EE]">$0,50</strong>) e siga a conta (<strong className="font-mono-num text-[#FE2C55]">+$2,00</strong>).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('wallet')}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-bold text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Wallet className="w-4 h-4 text-[#FE2C55]" />
                  <span>Formulário de Saque</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('referrals')}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#25F4EE]/15 hover:bg-[#25F4EE]/25 border border-[#25F4EE]/30 text-xs font-bold text-[#25F4EE] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Gift className="w-4 h-4" />
                  <span>Convidar amigos (+$3,00)</span>
                </button>

                {import.meta.env.DEV && (
                  <button
                    type="button"
                    disabled={isDownloadingZip}
                    onClick={handleDownloadZip}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-white text-black hover:bg-white/90 disabled:opacity-60 text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isDownloadingZip ? 'Gerando .zip...' : 'Baixar código (.zip)'}</span>
                  </button>
                )}

                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveTab('review')}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FE2C55] hover:bg-[#E0244A] text-xs font-bold text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Auditoria ({autoApprovedAuditCount})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('manage')}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-4 h-4 text-[#FE2C55]" />
                      <span>Links</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {import.meta.env.DEV && zipFeedback && (
              <div className="rounded-xl bg-[#111115] border border-[#25F4EE]/35 px-4 py-3 text-xs font-semibold text-[#25F4EE]">
                {zipFeedback}
              </div>
            )}

            {/* 4-Column Freelancer KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-4 sm:p-5">
                <span className="text-xs text-white/55">Saldo confirmado</span>
                <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-white mt-1.5">
                  {formatUsd(balanceUsd)}
                </p>
              </div>

              <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-4 sm:p-5">
                <span className="text-xs text-white/55">Meta para saque ($15,00)</span>
                <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-[#25F4EE] mt-1.5">
                  {withdrawProgressPct}%
                </p>
              </div>

              <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-4 sm:p-5">
                <span className="text-xs text-white/55">Limite diário (24h)</span>
                <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-white mt-1.5">
                  {usedVideosToday} / {DAILY_VIDEO_LIMIT}
                </p>
              </div>

              <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-4 sm:p-5">
                <span className="text-xs text-white/55">Disponível nas tarefas</span>
                <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-[#FE2C55] mt-1.5">
                  {formatUsd(remainingPotentialUsd)}
                </p>
              </div>
            </div>

            {/* Daily 10-Video / 24h Lock Status Banner */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                remainingDailySlots === 0
                  ? 'bg-[#FE2C55]/10 border-[#FE2C55]/30'
                  : 'bg-[#111115] border-white/[0.08]'
              }`}
            >
              <div className="flex items-start sm:items-center gap-3">
                <Lock
                  className={`w-5 h-5 shrink-0 mt-0.5 sm:mt-0 ${
                    remainingDailySlots === 0 ? 'text-[#FE2C55]' : 'text-[#25F4EE]'
                  }`}
                />
                <div className="text-xs sm:text-sm space-y-0.5">
                  <p className="font-bold text-white">
                    {remainingDailySlots === 0
                      ? 'Você atingiu o limite de 10 vídeos de hoje!'
                      : `Liberados agora: ${remainingDailySlots} de ${DAILY_VIDEO_LIMIT} vídeos para este ciclo de 24h`}
                  </p>
                  <p className="text-white/60">
                    {remainingDailySlots === 0
                      ? `Todos os ${lockedTaskIds.size} vídeos restantes estão trancados até completar 24h.`
                      : `${lockedTaskIds.size} vídeos restantes da lista ficam trancados até as próximas 24h.`}
                  </p>
                </div>
              </div>

              {unlockCountdownLabel && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-black/50 border border-white/10 font-mono-num text-xs font-bold text-white whitespace-nowrap shrink-0 self-start sm:self-auto">
                  <Clock className="w-4 h-4 text-[#FE2C55]" />
                  <span>Próximo desbloqueio: {unlockCountdownLabel}</span>
                </div>
              )}
            </div>

            {/* Search & Category Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selectedCategory === cat
                        ? 'bg-white text-black'
                        : 'bg-white/[0.06] text-white/70 hover:text-white hover:bg-white/[0.12]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar tarefa ou comentário..."
                  className="w-full min-h-[40px] pl-10 pr-3.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#25F4EE]"
                />
              </div>
            </div>

            {/* Freelancer Task Cards */}
            {filteredAvailableTasks.length === 0 ? (
              <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-12 text-center space-y-3">
                <h2 className="font-display text-xl font-bold text-white">
                  {searchQuery
                    ? 'Nenhuma tarefa encontrada com esse filtro'
                    : 'Todas as tarefas disponíveis foram concluídas'}
                </h2>
                <p className="text-sm text-white/60 max-w-md mx-auto">
                  Veja o histórico na aba Concluídas ou convide amigos para ganhar $3,00 por cadastro.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('completed')}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-[#FE2C55] hover:bg-[#E0244A] text-xs font-bold text-white transition-colors"
                  >
                    Ver Concluídas
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('referrals')}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-bold text-white transition-colors"
                  >
                    Convidar amigos (+$3,00)
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredAvailableTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    proof={proofByTaskId[task.id]}
                    savedUserHandle={savedUserHandle}
                    cooldownRemainingSec={cooldownRemainingSec}
                    lockedByDailyLimit={lockedTaskIds.has(task.id)}
                    dailyLimitReached={remainingDailySlots === 0}
                    unlockCountdownLabel={unlockCountdownLabel}
                    onSaveUserHandle={handleSaveUserHandle}
                    onAutoClaimTask={handleAutoClaimTask}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'completed' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:py-10 space-y-8">
            <div className="border-b border-white/[0.08] pb-6">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Tarefas Concluídas & Depósitos
              </h1>
              <p className="text-sm text-white/60 mt-1">
                Histórico dos links validados automaticamente na sua conta e status da auditoria.
              </p>
            </div>

            {submittedTasks.length === 0 ? (
              <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-12 text-center space-y-3">
                <p className="text-sm font-medium text-white/75">
                  Você ainda não concluiu nenhuma tarefa
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#FE2C55] hover:bg-[#E0244A] text-xs font-bold text-white transition-colors"
                >
                  Ver tarefas disponíveis
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {submittedTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    proof={proofByTaskId[task.id]}
                    savedUserHandle={savedUserHandle}
                    cooldownRemainingSec={cooldownRemainingSec}
                    onSaveUserHandle={handleSaveUserHandle}
                    onAutoClaimTask={handleAutoClaimTask}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'referrals' && (
          <InviteFriendsView
            userUid={currentUser.uid}
            referrals={referrals}
            onClaimReferral={handleClaimReferral}
          />
        )}

        {activeTab === 'wallet' && (
          <WalletView
            balanceUsd={balanceUsd}
            totalEarnedUsd={totalEarnedUsd}
            totalWithdrawnUsd={totalWithdrawnUsd}
            transactions={transactions}
            onWithdraw={handleWithdraw}
          />
        )}

        {activeTab === 'review' && isAdmin && (
          <AdminReviewView
            proofs={adminProofs}
            tasks={activeTasks}
            onRevokeProof={handleRevokeProof}
          />
        )}

        {activeTab === 'manage' && isAdmin && (
          <ManageLinksView
            tasks={activeTasks}
            onAddTask={handleAddTask}
            onRemoveTask={handleRemoveTask}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>

      {/* Reward Toasts */}
      <div
        aria-live="polite"
        className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto rounded-2xl bg-[#14141A]/95 backdrop-blur-md border border-white/15 px-4 py-3 shadow-2xl flex items-center gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-[#25F4EE] shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-white truncate">{toast.title}</p>
                {toast.amount > 0 && (
                  <span className="font-mono-num text-xs font-extrabold text-[#25F4EE] shrink-0">
                    +{formatUsd(toast.amount)}
                  </span>
                )}
              </div>
              <p className="text-xs text-white/65 truncate">{toast.subtitle}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
