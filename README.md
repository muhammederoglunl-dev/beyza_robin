# Beyza & Robin — Çeviri Köprüsü Botu

Türkçe ↔ Hollandaca otomatik çeviri yapan Telegram botu.

Herkes kendi dilinde yazar; bot çevirip karşı tarafa iletir.

---

## Nasıl çalışır?

1. İki kişi de Telegram'da botu başlatır
2. Her kişi kendi dilini seçer (`🌐 Dil seç`)
3. Biri `🔑 Kod oluştur` der, 4 haneli kodu diğerine gönderir
4. Diğeri `🤝 Kodla eşleş` der ve kodu girer
5. Artık her yazdıkları mesaj otomatik çevrilip karşı tarafa gider

---

## Kurulum

### 1. Gereksinimler

- [Node.js](https://nodejs.org/) v20+
- Telegram hesabı
- [DeepL](https://www.deepl.com/pro-api) ücretsiz API hesabı (opsiyonel)

### 2. Telegram botu oluştur

1. Telegram'da [@BotFather](https://t.me/BotFather) aç
2. `/newbot` yaz
3. Bot adı gir (örnek: `Beyza Robin Translate`)
4. Kullanıcı adı gir, sonu `_bot` olmalı (örnek: `beyza_robin_tr_nl_bot`)
5. Sana bir **token** verecek — onu kopyala

### 3. DeepL API anahtarı al (ücretsiz)

1. [deepl.com/pro-api](https://www.deepl.com/pro-api) adresine git
2. Ücretsiz hesap aç
3. API anahtarını kopyala

> DeepL yoksa bot çalışır ama çeviri yerine `[TR→NL] orijinal metin` formatında mock çıktı döner.

### 4. Projeyi kur

Terminali aç, proje klasörüne git ve şunları sırayla çalıştır:

```bash
npm install
```

### 5. .env dosyası oluştur

```bash
cp .env.example .env
```

`.env` dosyasını aç ve tokenları gir:

```
BOT_TOKEN=buraya_botfather_tokeni
DEEPL_API_KEY=buraya_deepl_keyi
```

### 6. Botu çalıştır

```bash
npm run dev
```

Terminalde `✅ Bot çalışıyor: @botkullaniciadiniz` yazısını görmelisin.

---

## Render'a Deploy (ücretsiz)

1. Kodu GitHub'a yükle
2. [render.com](https://render.com) hesabı aç
3. **New → Web Service** → GitHub reposunu seç
4. Ayarlar:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
5. Environment Variables bölümüne `BOT_TOKEN` ve `DEEPL_API_KEY` gir
6. Deploy et

---

## Komutlar

| Komut | Açıklama |
|-------|----------|
| `/start` | Botu başlat |
| `/status` | Mevcut durumu gör |
| `/reset` | Eşleşmeyi ve dil tercihini sıfırla |
| `/help` | Yardım mesajı |

---

## Notlar

- Bot yeniden başlatılırsa eşleşmeler sıfırlanır (in-memory storage)
- Kalıcı eşleşme için SQLite/PostgreSQL eklenebilir
- Sadece metin mesajları destekleniyor
