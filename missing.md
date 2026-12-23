# Missing

যা এখনো backend-এ বাকি আছে।

## Backend-এর জন্য বাকি কাজের list (Sidebar name সহ)

1. **[Messages]** Call end, decline বা cancel করার API নেই। Call শেষ হলে chat-এ entry যাওয়ার ব্যবস্থাও নেই। Message-এ `call` field আছে, কিন্তু সবসময় `null` আসে।
2. **[Messages]** `GET /api/messages` response-এ `unreadCount` সবসময় `null` আসে, তাই chat list-এ unread সংখ্যা দেখানো যায় না।
3. **[Messages / Patient Care]** Chat history-র জন্য backend-এ document entry API দরকার, যাতে `localStorage` copy লাগে না।
4. **[Patient Dashboard: Messages]** Patient-এর `GET /api/messages` response-এ doctor-এর না-পড়া message-এর সংখ্যা (যেমন `unreadCount`) নেই, তাই Messages menu-তে এখন কোনো unread badge দেখানো হয় না।
5. **[Dashboard]** `GET /api/dashboard`-এ `date` আর `range` একসাথে দিলে `range` বাদ যায় (optional)।
6. **[Appointments]** ভুল time দিলে `POST /api/appointments` 400 দেয়, কিন্তু response body খালি। কারণসহ error message দিলে ভালো হয়।
7. **[Appointments]** `chamberId` ছাড়া `GET /api/appointments/slots` যে slot দেয়, সেগুলো online-এর নিজের সময়সূচি থেকে আসে কিনা confirm করতে হবে।
8. **[Collections]** `GET /api/collections` response-এ `recordedBy` field নেই, তাই compounder নিজের recorded collection filter করতে পারে না।
9. **[Finance]** হাতে আয় যোগ করার (income entry) API নেই, তাই "All income entries" আর "Add income" বন্ধ রাখা আছে।
10. **[About Page / Services / Expertise]** বাংলা content backend-এ খালি (Services আর Expertise-এ ৩টার ৩টাই), তাই `/bn`-এ ইংরেজি দেখায়।
11. **[Home Page: Get in Touch]** Phone strip-এর জন্য কোনো endpoint নেই।
12. **[Services]** `GET /api/services` list-এ প্রতিটা service-এর included items-এর সংখ্যা (যেমন `includedCount`) নেই, তাই list page প্রতিটা service আলাদা করে আনে (N+1 request)।
13. **[Expertise]** `GET /api/expertise` list-এ প্রতিটা expertise-এর section-এর সংখ্যা (যেমন `sectionCount`) নেই, তাই list page প্রতিটা expertise আলাদা করে আনে (N+1 request)।
14. **[Patient Dashboard: Profile]** Profile photo upload করার কোনো API নেই। `PATCH /api/auth/profile` শুধু `photoUrl` (একটা URL) নেয়, ফাইল নেয় না। তাই photo এখন browser-এর `localStorage`-এ থাকে। Multipart দিয়ে photo file upload করার ব্যবস্থা দরকার।

## Page-wise End-to-End Test Report

প্রতিটা page test করার পর ফলাফল এখানে যোগ হবে: কী API থেকে আসে, কী static, কোন API নেই, আর product হিসেবে কোন জায়গায় API দিলে আরও professional হয়।

### Home (`/` ও `/bn`)

**API থেকে আসে (test-এ ঠিকমতো কাজ করেছে):**

- Why Choose Me, Areas of Expertise, My Services, Consultation Fees (Offline ও Online), Chambers ও Contact Info, Case Study, FAQ, Patient Review, Read Articles, Footer-এর social link।
- Booking form: chamber list, দিনের free slot (`GET /api/booking/slots`) আর booking জমা (`POST /api/appointments`), সব backend থেকে।

**Static / Missing Backend:**

- **Hero** (Dr. Alif-এর নাম, ডিগ্রি, stats, ছবি) আর **About intro**: code-এ লেখা, dashboard থেকে বদলানো যায় না।
- **Get in Touch (Phone strip)**: backend endpoint নেই (#11)।

**Backend data-তে ঠিক করতে হবে (code নয়, dashboard থেকে):**

- FAQ-তে "How do I book an appointment?" প্রশ্ন ২ বার আছে।
- Chamber list-এ `Popular Clinic11` test entry।

**Product হিসেবে আরও professional করতে API suggestion:**

1. **Hero API** (`GET/PATCH /api/site/hero`): নাম, ডিগ্রি, specialty, stats (যেমন "10+ years", "5000+ patients"), hero ছবি, EN ও BN দুটোই। প্রতিটা ডাক্তার নিজের hero নিজে বদলাতে পারবে; এখন প্রতিটা নতুন ডাক্তারের জন্য developer লাগবে।
2. **About intro API** (`GET/PATCH /api/site/about-intro`): Home-এর ছোট intro লেখা আর ছবি, EN ও BN।
3. **Callback request API** (`POST /api/callback-requests` + dashboard list): Get in Touch-এ দেওয়া phone নম্বর dashboard-এ জমা হবে, নতুন request এলে notification যাবে। এটা ডাক্তারের কাছে সরাসরি নতুন রোগী আনে, তাই বিক্রির সময় এটা বড় feature।
4. **Booking confirmation** (backend থেকে SMS / email): booking জমা হলে রোগী serial নম্বর আর সময়সহ SMS বা email পাবে, ডাক্তার পাবে notification।
5. **Review moderation** (`isPublished` field): রোগীর review ডাক্তার approve করলে তবেই website-এ দেখাবে, আর average rating (যেমন "4.9 ★, 120 reviews") home-এ দেখানো যাবে।
6. **Fee-র mode অনুযায়ী subtitle**: fee-তে `mode` (offline / online) থেকে subtitle নিজে থেকে আসবে, যাতে Online card-এ ভুল করে "In-person consultation" না দেখায়।
7. **Site settings API** (logo, brand নাম, SEO title ও description): প্রতিটা ডাক্তারের website-এ নিজের logo আর Google-এ দেখানোর লেখা dashboard থেকে বদলানো যাবে।
