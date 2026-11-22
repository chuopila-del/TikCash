# Security Specification — TikCash

## 1. Data Invariants
1. **User Wallet Isolation**: Every `users/{userId}` document, its `submissions/{taskId}`, and its `transactions/{txId}` can only be read or modified by `request.auth.uid == userId` (with `email_verified == true`), or by a verified admin.
2. **Zero Initial Balance**: A newly created `users/{userId}` document MUST initialize with `balanceUsd == 0`, `totalEarnedUsd == 0`, and `totalWithdrawnUsd == 0`.
3. **Bounded Balance Mutations**:
   - Task claim updates on `users/{userId}` may only increase `balanceUsd` and `totalEarnedUsd` by `<= 2.5` USD per submission, keeping `delta(totalEarnedUsd) == delta(balanceUsd)`.
   - Referral claim updates on `users/{userId}` may only increase `balanceUsd` and `totalEarnedUsd` by exactly `3.0` USD.
   - Withdrawal updates on `users/{userId}` may only decrease `balanceUsd` by `>= 15.0` USD while maintaining `balanceUsd >= 0` and `delta(totalWithdrawnUsd) == -delta(balanceUsd)`.
4. **One Referral Per Invited User**: A `referrals/{referredUid}` document ID MUST equal `request.auth.uid`, cannot self-refer (`referrerId != request.auth.uid`), must reference an existing `referrers/{referrerId}`, and starts with `claimedByReferrer == false`.
5. **Terminal Referral Claim Lock**: Only the `referrerId` can transition `claimedByReferrer` from `false` to `true`, and once `true` no further updates are permitted.
6. **Admin-Only Task Management**: Only verified admin (`badelustre@gmail.com` with `email_verified == true`) can create, update, or delete `tasks/{taskId}`.
7. **Daily Video Cap (10 per 24 Hours)**: A user can create at most 10 new task proofs (`!exists(proof)`) within any 24-hour window (`dailyWindowStartAt + 24h`). Attempting an 11th new video before 24h elapses must fail with `PERMISSION_DENIED`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/userA`.
2. **Cross-user wallet read**: `userB` attempting `get` on `/users/userA`.
3. **Self-minted starting balance**: `userA` creating `/users/userA` with `balanceUsd: 500`.
4. **Infinite task payout inflation**: `userA` updating `/users/userA` with `balanceUsd: existing + 100`.
5. **Ghost field injection**: `userA` updating `/users/userA` with `{ isAdmin: true }`.
6. **Withdrawal below $15 minimum**: `userA` withdrawing `$5.00` from `/users/userA`.
7. **Negative wallet balance**: `userA` withdrawing more than `existing().balanceUsd`.
8. **Self-referral fraud**: `userA` creating `/referrals/userA` with `referrerId: "userA"`.
9. **Double referral creation**: `userB` creating `/referrals/fakeDocId` where ID != `userB`.
10. **Double referral claim**: `userA` updating `/referrals/userB` when `claimedByReferrer` is already `true`.
11. **Unverified email spoofing**: Unverified token (`email_verified: false`) attempting admin write to `/tasks/t1`.
12. **Client timestamp forgery**: Creating `/users/userA/transactions/tx1` with backdated `createdAt` != `request.time`.
13. **Daily video limit bypass**: `userA` claiming an 11th new video when `dailyVideosCount == 10` and `request.time < existing().dailyWindowStartAt + duration.value(24, 'h')`.
