import type { UserState } from "../types.js";

/** Tüm kullanıcı durumları: userId → UserState */
export const users = new Map<number, UserState>();

/** Aktif eşleşme kodları: kod → userId */
export const pairCodes = new Map<string, number>();

/** Kod bekleyen kullanıcılar seti */
export const waitingForCode = new Set<number>();

export function getOrCreateUser(
  userId: number,
  username?: string,
  firstName?: string
): UserState {
  let user = users.get(userId);
  if (!user) {
    user = { userId, username, firstName };
    users.set(userId, user);
  } else {
    user.username = username;
    user.firstName = firstName;
  }
  return user;
}

export function generatePairCode(): string {
  let code: string;
  do {
    code = String(Math.floor(1000 + Math.random() * 9000));
  } while (pairCodes.has(code));
  return code;
}

export function resetUser(user: UserState): void {
  if (user.myPairCode) {
    pairCodes.delete(user.myPairCode);
    user.myPairCode = undefined;
  }

  if (user.partnerUserId) {
    const partner = users.get(user.partnerUserId);
    if (partner) {
      partner.partnerUserId = undefined;
    }
    user.partnerUserId = undefined;
  }

  user.sourceLang = undefined;
  user.targetLang = undefined;
  user.phoneNumber = undefined;
}
