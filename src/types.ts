export type AppTab = 'tasks' | 'completed' | 'referrals' | 'wallet' | 'review' | 'manage';

export interface UserProfile {
  uid: string;
  displayName: string;
  savedUserHandle?: string;
  balanceUsd: number;
  totalEarnedUsd: number;
  totalWithdrawnUsd: number;
  referredBy?: string;
  dailyVideosCount?: number;
  dailyWindowStartAtMs?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TikTokTask {
  id: string;
  creatorHandle: string;
  creatorName: string;
  creatorInitials: string;
  creatorAccent: string;
  verified: boolean;
  category: string;
  title: string;
  tiktokUrl: string;
  requiredComment: string;
  thumbnailUrl?: string;
  baseRewardUsd: number; // $0.50 for watch + like + comment
  followBonusUsd: number; // $2.00 for following the account
  createdBy?: string;
  createdAt: string;
}

export type ProofStatus = 'auto_approved' | 'revoked';

export interface ProofSubmission {
  id: string;
  taskId: string;
  userId: string;
  userName: string;
  tiktokUserHandle: string;
  commentVerified: boolean;
  claimedCore: boolean;
  claimedFollow: boolean;
  approvedCore: boolean;
  approvedFollow: boolean;
  depositedUsd: number;
  status: ProofStatus;
  adminNote?: string;
  createdAtLabel: string;
  createdAtMs: number;
}

export interface ReferralRecord {
  referredUid: string;
  referrerId: string;
  referredName: string;
  rewardUsd: number;
  claimedByReferrer: boolean;
  createdAtLabel: string;
}

export type TransactionType = 'core_task' | 'follow_bonus' | 'referral_bonus' | 'withdraw' | 'revoke';

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  detail: string;
  amount: number;
  timestamp: string;
  status: 'Concluído' | 'Estornado';
}

export interface RewardToast {
  id: string;
  amount: number;
  title: string;
  subtitle: string;
}
