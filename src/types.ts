export type Lang = "tr" | "nl";

export type UserState = {
  userId: number;
  username?: string;
  firstName?: string;
  /** Kullanıcının kendi yazdığı dil */
  sourceLang?: Lang;
  /** Mesajın çevrileceği hedef dil */
  targetLang?: Lang;
  /** Bu kullanıcının ürettiği eşleşme kodu */
  myPairCode?: string;
  /** Eşleşilen partner'ın user_id'si */
  partnerUserId?: number;
  /** Paylaşılan telefon numarası (sadece bilgi) */
  phoneNumber?: string;
};
