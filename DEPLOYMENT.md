# 🚀 Deployment Guide

هذا الدليل يشرح كيفية نشر التطبيق على منصات مختلفة.

## ✅ قبل النشر

1. **اختبر التطبيق محلياً:**
   ```bash
   npm install
   npm run build
   npm run preview
   ```

2. **تحقق من المتغيرات البيئية:**
   - أنشئ ملف `.env` بناءً على `.env.example`
   - غيّر `JWT_SECRET` إلى قيمة عشوائية آمنة
   - حدّث `NODE_ENV=production`

3. **تأكد من عدم وجود أخطاء:**
   ```bash
   npm run lint
   npm run build
   ```

---

## 🔧 خيارات النشر

### 1️⃣ **Vercel** (الأسهل والمجاني)

#### الخطوات:
1. اذهب إلى [Vercel](https://vercel.com)
2. اختر "New Project"
3. استورد مشروعك من GitHub
4. في الإعدادات:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variables:** أضِف من `.env.example`

5. اضغط "Deploy"

#### تفاصيل أكثر:
```bash
# تثبيت Vercel CLI
npm install -g vercel

# تسجيل الدخول
vercel login

# نشر التطبيق
vercel
```

---

### 2️⃣ **Heroku**

#### المتطلبات:
- حساب [Heroku](https://www.heroku.com)
- Heroku CLI

#### الخطوات:
```bash
# تثبيت Heroku CLI
npm install -g heroku-cli

# تسجيل الدخول
heroku login

# إنشاء تطبيق
heroku create your-app-name

# إضافة المتغيرات البيئية
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-random-secret-key

# نشر التطبيق
git push heroku main

# فتح التطبيق
heroku open
```

#### ملف `Procfile` (اختياري):
```
web: node dist/server.js
```

---

### 3️⃣ **Netlify**

#### الخطوات:
1. اذهب إلى [Netlify](https://netlify.com)
2. اختر "New site from Git"
3. استورد من GitHub
4. في الإعدادات:
   - **Build Command:** `npm run build`
   - **Publish Directory:** `dist`
5. أضِف المتغيرات البيئية في Site Settings
6. اضغط "Deploy"

#### ملف `netlify.toml`:
```toml
[build]
  command = "npm run build"
  publish = "dist"

[functions]
  directory = "functions"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

---

### 4️⃣ **AWS (EC2)**

#### المتطلبات:
- حساب AWS
- Instance EC2 مع Node.js

#### الخطوات:
```bash
# تسجيل الدخول للـ EC2
ssh -i your-key.pem ec2-user@your-instance-ip

# تثبيت Node.js و npm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18

# استنساخ المشروع
git clone your-repo-url
cd your-repo

# تثبيت المكتبات
npm install

# بناء التطبيق
npm run build

# تثبيت PM2 (لتشغيل البرنامج في الخلفية)
npm install -g pm2

# تشغيل التطبيق
pm2 start "npm start" --name "lumina-store"
pm2 save
pm2 startup

# التحقق من الحالة
pm2 status
```

---

### 5️⃣ **DigitalOcean**

#### الخطوات:
1. أنشئ Droplet نظيف
2. تسجيل الدخول عبر SSH
3. تثبيت Node.js و npm
4. استنساخ وتشغيل المشروع (نفس الخطوات أعلاه)
5. استخدم Nginx كـ reverse proxy:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 🔒 أمان الـ Production

### المتطلبات الأساسية:

1. **HTTPS/SSL:**
   ```bash
   # استخدم Let's Encrypt مع Certbot
   sudo apt-get install certbot python3-certbot-nginx
   sudo certbot certonly --nginx -d your-domain.com
   ```

2. **محتويات `.env` الآمنة:**
   ```
   JWT_SECRET=use-random-32-char-string-here
   NODE_ENV=production
   PORT=3000
   ```

3. **إضافة CORS آمن** في `server.ts`:
   ```typescript
   app.use(cors({
     origin: 'https://your-domain.com',
     credentials: true,
   }));
   ```

4. **تفعيل Helmet للحماية:**
   ```typescript
   import helmet from 'helmet';
   app.use(helmet());
   ```

---

## 📊 المراقبة والصيانة

### PM2 للـ Production:
```bash
# تشغيل التطبيق
pm2 start "npm start" --name "store"

# عرض السجلات
pm2 logs

# إعادة تشغيل
pm2 restart all

# حفظ الإعدادات
pm2 save && pm2 startup
```

### مثال `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [{
    name: "lumina-store",
    script: "npm start",
    instances: 2,
    exec_mode: "cluster",
    env: {
      NODE_ENV: "production",
      PORT: 3000
    }
  }]
};

// تشغيل
// pm2 start ecosystem.config.js
```

---

## 🐛 استكشاف الأخطاء

### المشكلة: "Port already in use"
```bash
# ابحث عن العملية
lsof -i :3000
# اقتل العملية
kill -9 <PID>
```

### المشكلة: "Cannot connect to database"
- تحقق من متغيرات البيئة
- تحقق من الاتصال بالشبكة
- تأكد من firewall مفتوح

### المشكلة: "Build fails"
```bash
# امسح cache وأعد التثبيت
rm -rf node_modules package-lock.json
npm install
npm run build
```

---

## ✨ الخطوات النهائية

1. **اختبر على الـ Production:**
   ```bash
   NODE_ENV=production npm start
   ```

2. **تحقق من الأداء:**
   - استخدم [GTmetrix](https://gtmetrix.com) أو [PageSpeed](https://pagespeed.web.dev)

3. **راقب الأخطاء:**
   - استخدم [Sentry](https://sentry.io) أو [Rollbar](https://rollbar.com)

4. **اعداد النسخ الاحتياطية:**
   - نسخ احتياطية يومية للبيانات

---

## 🎯 الملخص السريع

| المنصة | الوقت | التكلفة | الصعوبة |
|--------|------|--------|--------|
| **Vercel** | 2 دقيقة | مجاني | سهل جداً |
| **Netlify** | 2 دقيقة | مجاني | سهل جداً |
| **Heroku** | 5 دقائق | $7+/شهر | سهل |
| **AWS** | 15 دقيقة | متغير | متوسط |
| **DigitalOcean** | 15 دقيقة | $4+/شهر | متوسط |

---

## 📞 الدعم

إذا واجهت مشكلة:
1. تحقق من السجلات: `npm run build` يجب أن ينجح
2. تحقق من المتغيرات البيئية في `.env`
3. تأكد من أن `Node.js v16+` مثبت

**استمتع بالنشر! 🚀**
