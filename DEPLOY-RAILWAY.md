# النشر على Railway — خطة Hobby

الموقع كله (واجهة React + API Express + قاعدة PostgreSQL) على Railway:

| الخدمة | الدور |
| --- | --- |
| **web** (من GitHub) | `node server/src/index.js` — يخدم `/api` و`client/dist` معًا |
| **Postgres** | قاعدة البيانات، مربوطة بـ `DATABASE_URL` |

الميزانية المتوقعة: خطة Hobby = **5$ شهريًا كحد أدنى، وتشمل 5$ استخدام**. تطبيق بهذا الحجم عادة 5–9$ شهريًا.

---

## 1) قبل البدء

1. ارفع كل التعديلات إلى GitHub (`J10MO/massamarket`):

```bash
git add -A
git commit -m "Deploy prep: pin Node 22, ignore db dumps"
git push
```

2. **لا ترفع `Dockerfile`** إن كنت ستستخدم بناء Railway الافتراضي (Railpack). Railway يفضّل أي `Dockerfile` يجده في الجذر ويستخدمه بدلًا من إعدادات Node. اتركه محليًا لخطة الـVPS، أو استخدمه بوعي (انظر «استخدام Dockerfile» أدناه).

> `.env` و`uploads/` و`client/dist/` مستثناة من git، لذا Railway يبني الواجهة بنفسه ولا يحتاج أسرارك.

---

## 2) إنشاء الحساب والمشروع

1. اذهب إلى <https://railway.com> → **Login with GitHub**.
2. من إعدادات الـWorkspace → **Upgrade to Hobby** (يتطلب بطاقة، 5$ شهريًا).
3. **New Project** → **Deploy from GitHub repo** → اختر `massamarket`
   (إن لم يظهر: **Configure GitHub App** وامنح Railway صلاحية الوصول للمستودع).
4. سيبدأ أول نشر — لا تقلق إن فشل، سنضيف قاعدة البيانات والمتغيرات.

---

## 3) إضافة قاعدة البيانات

1. على صفحة المشروع (Canvas): **+ New** → **Database** → **Add PostgreSQL**.
2. انتظر حتى تصبح الخدمة `Active`.
3. اسم الخدمة الافتراضي **Postgres** — سنستخدمه في المتغيرات.

---

## 4) متغيرات خدمة الموقع

افتح خدمة الموقع (التي أُنشئت من GitHub) → تبويب **Variables** → **RAW Editor** والصق:

```env
DATABASE_URL=${{Postgres.DATABASE_URL}}
JWT_SECRET=ضع-هنا-سلسلة-عشوائية-طويلة
NODE_ENV=production
ADMIN_EMAIL=admin@dressshop.com
ADMIN_PASSWORD=كلمة-مرور-المدير
```

- `DATABASE_URL` عبر **Add Reference → Postgres → DATABASE_URL** (أو الصيغة أعلاه حرفيًا).
- لتوليد `JWT_SECRET`: `openssl rand -hex 32` أو أي سلسلة عشوائية ٦٤ حرفًا.
- `ADMIN_EMAIL`/`ADMIN_PASSWORD` تُستخدم فقط عند إنشاء حساب المدير من جديد (سكربت `db:setup`). عند استرجاع قاعدة بياناتك الحالية، حسابك القديم يبقى كما هو.
- **لا تضبط `PORT`** — Railway يضبطه تلقائيًا والخادم يقرأه من `process.env.PORT`.

اضغط **Deploy** بعد إضافة المتغيرات.

---

## 5) إعدادات الخدمة (Settings)

| الحقل | القيمة |
| --- | --- |
| **Build Command** | `npm run build` (الافتراضي — يثبّت الحزم ويبني الواجهة إلى `client/dist`) |
| **Start Command** | `npm start` (يشغّل `server/src/index.js`) |
| **Healthcheck Path** | `/api/health` |
| **Restart Policy** | `On Failure` |
| **Region** | أقرب منطقة لك (مثل EU West / Frankfurt) — اخترها قبل أول نشر |

ملاحظات:
- عند كل إقلاع يطبّق الخادم `schema.sql` (idempotent) وينشئ إعدادات المتجر الافتراضية.
- البناء يثبّت حزم `server` و`client` ثم يبني Vite إلى `client/dist`، والخادم يخدمها تلقائيًا.

---

## 6) نقل قاعدة البيانات الحالية

### أ) صدّر القاعدة من جهازك

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" `
  --clean --if-exists --no-owner --no-privileges `
  -d "postgres://postgres:0000@localhost:5432/dress_shop" `
  -f "$env:USERPROFILE\Desktop\dump.sql"
```

### ب) افتح اتصالًا خارجيًا لقاعدة Railway

Postgres → **Settings** → **Networking** → **Public Access** (TCP Proxy) →
تبويب **Variables** → انسخ **`DATABASE_PUBLIC_URL`**.

### ج) استورد إلى Railway

```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" `
  "ضع-هنا-قيمة-DATABASE_PUBLIC_URL" `
  -v ON_ERROR_STOP=1 -f "$env:USERPROFILE\Desktop\dump.sql"
```

### د) أعد النشر

Deployments → **Redeploy** (لتفريغ كاش الإعدادات وإعادة تطبيق المخطط).

> بديل عبر CLI: `npm i -g @railway/cli` → `railway login` → `railway link` → `railway connect Postgres` ثم داخل psql: `\i 'C:/Users/lenovo/Desktop/dump.sql'`.

**إن أردت بدءًا نظيفًا بدل النقل:** بعد النشر نفّذ من جهازك مع رابط عام:

```powershell
$env:DATABASE_URL="<DATABASE_PUBLIC_URL>"
npm run db:setup --prefix server   # ينشئ المدير + الأقسام + يستورد الفساتين
```

أو كتالوج جاهز فقط: `npm run db:seed --prefix server`.

---

## 7) الصور المرفوعة (Volume)

الصور التي ترفعها من لوحة التحكم تُحفظ في `server/uploads` داخل الحاوية — وبلا Volume تُفقد عند كل نشر.

1. خدمة الموقع → **Settings** → **Volumes** → **Add Volume**.
2. **Mount path**: `/app/server/uploads`
3. أعد النشر. (خطة Hobby تسمح بمساحة تصل إلى 5GB.)

أي صور رفعتها سابقًا على جهازك (إن وُجدت) يمكنك إعادة رفعها من لوحة التحكم.

---

## 8) الدومين

1. خدمة الموقع → **Settings** → **Networking** → **Generate Domain** → ستحصل على `xxx.up.railway.app`.
2. لدومين خاص: **Custom Domain** → أدخل `shop.example.com` → أضف سجل `CNAME` عند مزوّد الدومين إلى القيمة المعروضة.
3. بعد تغيير الدومين، حدّث روابط إنستغرام/واتساب من لوحة التحكم → الإعدادات.

---

## 9) التحقق بعد النشر

```text
https://<domain>/            → الموقع
https://<domain>/api/health  → {"ok":true}
https://<domain>/admin       → لوحة التحكم (بحساب المدير)
```

- جرّب تبديل الوضع الليلي (تأثير الحبر) وسلة/طلب للتأكد من عمل الـAPI.
- راقب **Deploy Logs** عند أي فشل.

---

## 10) التحديثات لاحقًا

- أي `git push` إلى `main` → نشر تلقائي.
- قاعدة البيانات تبقى كما هي بين النشرات (ليست داخل الحاوية).
- خذ نسخة احتياطية دوريًا:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" --no-owner -d "<DATABASE_PUBLIC_URL>" -f "backup-$(Get-Date -Format yyyy-MM-dd).sql"
```

أو من Railway: Postgres → **Backups** (إن كانت متاحة في خطتك).

---

## 11) استخدام Dockerfile (اختياري)

Railway يبني بـ Dockerfile تلقائيًا إن وجده في الجذر. الملف الحالي في المشروع معدّ لـ docker-compose على VPS:
- عدّل `HEALTHCHECK` ليقرأ `$PORT` بدل 5000،
- أو أضف متغير `PORT=5000` للخدمة،
- واضبط **Healthcheck Path** = `/api/health` في Railway.

بخلاف ذلك، الحل الأبسط هو تركه خارج git والاعتماد على Railpack (القسم 5).

---

## 12) مشاكل شائعة

| العرض | السبب / الحل |
| --- | --- |
| Build failed: `npm ci` أو lockfile | تأكد أن `package-lock.json` مرفوع ومتزامن (`npm install` محليًا ثم push) |
| التطبيق يعمل محليًا ويفشل هنا: `ECONNREFUSED` | `DATABASE_URL` غير مضبوط أو لا يشير إلى `${{Postgres.DATABASE_URL}}` |
| 502 / Application failed to respond | لا تضبط `PORT` يدويًا؛ الخادم يستمع على `process.env.PORT` |
| الواجهة تفتح لكن الـAPI لا | تأكد أن البناء أنتج `client/dist` (Build Command = `npm run build`) |
| الصور تختفي بعد النشر | لا يوجد Volume على `/app/server/uploads` |
| 500 عند `/api/...` بعد نقل القاعدة | أعد النشر لتطبيق المخطط، وتأكد أن الاستيراد انتهى بلا أخطاء (`ON_ERROR_STOP=1`) |
