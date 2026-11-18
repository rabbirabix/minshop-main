# Rabix Style — R2 ছাড়া ফ্রি হোস্টিং

`rabbirabix/minshop-main`-এর `e02240e` কমিট ও `rabix-style` Worker-এর জন্য। এটি মূল রেপোর ওপর বসানোর আপডেট, আলাদা সম্পূর্ণ প্রজেক্ট নয়। পণ্য, অর্ডার ও মিডিয়ার তালিকা D1-এ থাকবে। আপলোড করা ছবির বাইট `SHOP_IMAGES` KV-তে এবং ব্যক্তিগত ডিজিটাল ফাইল `SHOP_FILES` KV-তে থাকবে। আগের অ্যাডমিন আপলোড ও পেইড ডাউনলোডের নিয়ম বদলাতে হবে না। Astro সেশনের জন্য `SESSION` নামে আলাদা KV আছে।

## ১। অ্যাকাউন্ট ও ডেটাবেস

- Cloudflare **Workers Free** প্ল্যানেই থাকুন। R2 checkout সম্পন্ন করবেন না। নতুন ডোমেইন না কিনে Worker-এর `workers.dev` ঠিকানা ব্যবহার করুন।
- নতুন দোকান হলে **Storage & databases → D1 → Create database**। নাম দিন **`rabix-style-db`**। একই নামের *আপনার এই দোকানের* ডেটাবেস ইতিমধ্যে থাকলে নতুনটি বানাবেন না।
- **পুরোনো অর্ডার বা পণ্য থাকলে:** কোন D1-এ সেগুলো আছে আগে নিশ্চিত করুন। নতুন/খালি ডেটাবেসে সুইচ করবেন না। ZIP-এর `wrangler.jsonc`-এর `DB` অংশে সেই ডেটাবেসের `database_name` ও তার আসল `database_id` দিন। ডেটা থাকলে আগে ব্যাকআপ/Time Travel পুনরুদ্ধার পয়েন্ট যাচাই করুন। পুরোনো R2 অবজেক্ট স্বয়ংক্রিয়ভাবে KV-তে কপি হয় না; ফাইল থাকলে প্রথমে স্থানান্তর ও যাচাই করুন। কোনো রিসোর্স ডিলিট করার দরকার নেই।

## ২। Cloudflare-এ একবার সেটিংস দিন

**Workers & Pages → rabix-style → Settings → Build** (কখনও *Builds / Build configuration*)। Production branch `main`।

| সেটিং | মান |
|---|---|
| Root directory | `/` |
| Build command | `npm run build` |
| Deploy command | `npm run deploy:ci` |

`deploy:ci` রেপোর নিজস্ব কমান্ড: বিল্ড পরীক্ষা করে, নির্বাচিত D1-এ বাকি migration চালায়, তারপর Worker প্রকাশ করে। এটি **আগেই থাকা D1** ব্যবহার করে। Wrangler ডিপ্লয়ের সময় KV namespace-গুলো যোগ করে; নতুন দোকানে KV ID বসানোর দরকার নেই। Node 22.12+ ব্যবহার করুন (রেপোর `.nvmrc`-এ `22`)।

**Settings → Variables and Secrets → Production**-এ `AUTH_SECRET` ও `SECRETS_KEK` দুটিকে **Secret** হিসেবে দিন, build variable হিসেবে নয়। পুরোনো দোকানে বিদ্যমান মানগুলো রাখুন—বিশেষত `SECRETS_KEK` বদলালে পুরোনো এনক্রিপ্ট করা কিগুলো পড়া যাবে না। নতুন দোকানে একটি password manager দিয়ে দুইটি **আলাদা** দীর্ঘ random মান বানান; টার্মিনাল থাকলে `openssl rand -base64 32` দুইবার চালাতে পারেন। কোনো মান চ্যাটে, কোডে বা গিটে দেবেন না।

## ৩। ফাইল আপলোড ও ডিপ্লয়

1. ZIP খুলুন। **ফাইল ও ফোল্ডারগুলো ভেতর থেকে** (যেমন `wrangler.jsonc`, `src`, `scripts`, `test`) আগের রেপোর **root**-এ রাখুন। ZIP ফাইল বা তার বাইরের ফোল্ডারটি আপলোড করবেন না। `wrangler.jsonc` যেন বিদ্যমান `package.json`-এর পাশে থাকে।
2. ব্রাউজার দিয়ে: `rabbirabix/minshop-main` → **Add file → Upload files**। Extract করা ভেতরের ফাইল ও ফোল্ডার একসঙ্গে টেনে দিন। পরিবর্তন দেখে `main`-এ commit করুন, অথবা আলাদা branch থেকে review করে merge করুন। অন্য ফাইল মুছবেন না।
3. নতুন commit-এর Deployments দেখুন। অটো-বিল্ড বন্ধ থাকলে **নতুন commit দিয়ে** ম্যানুয়াল ডিপ্লয় শুরু করুন। পুরোনো ব্যর্থ বিল্ডের *Retry* চাপলে পুরোনো R2 কনফিগই আবার চলতে পারে। মূল টেমপ্লেটের **Deploy to Cloudflare** বোতাম, `provision:cf` বা R2 তৈরি করার কমান্ড এই পথে ব্যবহার করবেন না।
4. ডিপ্লয় হলে সঙ্গে সঙ্গে Worker-এর `workers.dev` ঠিকানায় `/admin/setup` খুলে অ্যাডমিন পাসওয়ার্ড দিন। জনসাধারণের সঙ্গে ঠিকানা শেয়ার করার আগে সেটআপ শেষ করুন। `Admin → Media` থেকে একটি ছোট WebP/JPEG আপলোড করে পণ্য পাতায় দেখুন। `IMAGE_BASE_URL` পুরোনো R2 ডোমেইনে পয়েন্ট করলে সেটি সরান। Paid Images/AI/email চালু করার প্রয়োজন নেই।

### প্রয়োজনে সমস্যা চিহ্নিত করুন

- `D1 DB ... not found`: প্রথম ধাপের নাম ও অ্যাকাউন্ট মিলিয়ে নিন। `no such table`: deploy command-এ `npm run deploy:ci` আছে কি না এবং ওই DB-তে migrations সফল হয়েছে কি না দেখুন।
- KV/D1 `permission denied`: সেই Worker-এর **build token**-এ ওই অ্যাকাউন্টের D1 Edit, Workers KV Storage Edit ও Worker deploy-এর অনুমতি দিন। Global API key বা Billing access দেওয়ার দরকার নেই।
- `R2` চাওয়ার বার্তা: নতুন commit-এ root `wrangler.jsonc` আছে কি না দেখুন। তার `kv_namespaces`-এ `SHOP_IMAGES`, `SHOP_FILES`, `SESSION` থাকবে, `r2_buckets` থাকবে না।
- অন্য error হলে ব্যর্থ **Deploying** ধাপের শেষ `ERROR`-সহ ১০–১৫ লাইন সংরক্ষণ করুন। Secret/token আড়াল করুন; সম্পূর্ণ environment dump শেয়ার করবেন না।

## ‘ফ্রি’ কতটুকু?

Workers Free-তে দৈনিক ১ লক্ষ dynamic request। Standard Workers KV Free-তে পুরো অ্যাকাউন্টে **১ GB** স্টোরেজ, দিনে **১ লক্ষ read** ও **১,০০০ write**। D1-এ দিনে ৫০ লক্ষ row read, ১ লক্ষ row write। Free plan-এ সীমা ছাড়ালে সংশ্লিষ্ট কাজ ব্যর্থ হতে পারে; তা unlimited hosting নয়। ছোট ক্যাটালগ ও ছোট WebP ব্যবহার করুন। KV অন্য অঞ্চলে আপডেট দেখাতে কিছু সময় নিতে পারে। থার্ড-পার্টি পেমেন্ট, SMS, কুরিয়ার, বা নিজস্ব ডোমেইনের ফি এই হোস্টিংয়ের অংশ নয়। এই পরিবর্তন COD/স্থানীয় পেমেন্ট যোগ করে না বা কোনো বিদ্যমান সাবস্ক্রিপশন বাতিল করে না।

অফিশিয়াল তথ্য: [Workers](https://developers.cloudflare.com/workers/platform/pricing/) · [KV](https://developers.cloudflare.com/kv/platform/pricing/) · [D1](https://developers.cloudflare.com/d1/platform/pricing/) · [R2 চালু করার শর্ত](https://developers.cloudflare.com/r2/get-started/)
