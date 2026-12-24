# Emel Öğretmen Web Sitesi — Bulut Altyapısı ve Kullanım Rehberi

Bu proje, **Netlify Functions + Netlify Blobs** ile çalışan, öğretmen panelinden yüklenen tüm etkinlik ve dosyaların **anında herkese açık olarak yayınlandığı** web sitenizi içerir.

---

## 1. Yeni Etkinlik ve Dosya Nasıl Eklenir?
1. Canlı sitenizde (`emelogretmen.netlify.app`) sağ üst köşedeki **"+ Etkinlik Paylaş"** butonuna tıklayın.
2. Öğretmen PIN kodunuzu girin (varsayılan PIN: `1234`, aşağıda nasıl değiştireceğiniz anlatılmıştır).
3. Başlık, sınıf, ders, açıklama bilgilerini doldurun ve bilgisayarınızdan **4 MB'a kadar** PDF / Word / Sunum / Görsel / ZIP dosyası seçin (daha büyük dosyalar için **Google Drive / Dış İndirme Bağlantısı** seçeneğini kullanabilirsiniz).
4. **"Etkinliği Buluta Yükle ve Yayınla"** butonuna bastığınızda dosya **Netlify Blobs** bulut deposuna kaydedilir ve siteye giren herkes yeni etkinliği anında görebilir ve indirebilir.

---

## 2. Öğretmen Şifresini (PIN) Güvenli Şekilde Değiştirme
PIN kodu artık istemci kodlarında açık olarak saklanmaz; sunucu tarafında (`netlify/lib/auth.ts`) doğrulanır.

Şifrenizi değiştirmek için:
1. Netlify panelinde `emelogretmen` projenizi açın.
2. **Project configuration → Environment variables** bölümüne gidin.
3. `TEACHER_PIN` adında yeni bir değişken ekleyin (kapsam olarak **Functions** seçili olsun) ve yeni şifrenizi yazın.
4. Değişikliğin geçerli olması için yeni bir deploy (yeniden yayınlama) başlatın.

---

## 3. Klasör Yapısı
- `public/` — Ziyaretçilere sunulan statik site dosyaları (`index.html`, `css/`, `js/`, `data/`, `img/`, `dosyalar/`)
- `netlify/functions/` — Bulut API uç noktaları (`/api/auth`, `/api/activities`, `/api/files/:id`)
- `netlify/lib/` — Sunucu taraflı PIN doğrulama yardımcısı
- `netlify.toml` & `package.json` — Netlify derleme, yayınlama ve `@netlify/blobs` bağımlılık ayarları
