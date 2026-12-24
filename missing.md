# Missing

যা এখনো backend-এ বাকি আছে।

## Backend-এর জন্য বাকি কাজের list (Sidebar name সহ)

1. **[Messages]** Call end, decline বা cancel করার API নেই। Call শেষ হলে chat-এ entry যাওয়ার ব্যবস্থাও নেই। Message-এ `call` field আছে, কিন্তু সবসময় `null` আসে।
2. **[Messages]** Doctor ও patient দুই দিকেই `GET /api/messages` response-এ `unreadCount` সবসময় `null` আসে (বা নেই), তাই chat list-এ unread সংখ্যা বা Messages menu-তে unread badge দেখানো যায় না।
3. **[Messages / Patient Care]** Chat history-র জন্য backend-এ document entry API দরকার, যাতে `localStorage` copy লাগে না।
4. **[Dashboard]** `GET /api/dashboard`-এ `date` আর `range` একসাথে দিলে `range` বাদ যায় (optional)।
5. **[Appointments]** ভুল time দিলে `POST /api/appointments` 400 দেয়, কিন্তু response body খালি। কারণসহ error message দিলে ভালো হয়।
6. **[Appointments]** `chamberId` ছাড়া `GET /api/appointments/slots` যে slot দেয়, সেগুলো online-এর নিজের সময়সূচি থেকে আসে কিনা confirm করতে হবে।
7. **[Collections]** `GET /api/collections` response-এ `recordedBy` field নেই, তাই compounder নিজের recorded collection filter করতে পারে না।
8. **[Finance]** হাতে আয় যোগ করার (income entry) API নেই, তাই "All income entries" আর "Add income" বন্ধ রাখা আছে।
9. **[About Page / Services / Expertise]** বাংলা content backend-এ খালি (Services আর Expertise-এ ৩টার ৩টাই), তাই `/bn`-এ ইংরেজি দেখায়।
10. **[Home Page: Get in Touch]** Phone strip-এর জন্য কোনো endpoint নেই।
11. **[Services]** `GET /api/services` list-এ প্রতিটা service-এর included items-এর সংখ্যা (যেমন `includedCount`) নেই, তাই list page প্রতিটা service আলাদা করে আনে (N+1 request)।
12. **[Expertise]** `GET /api/expertise` list-এ প্রতিটা expertise-এর section-এর সংখ্যা (যেমন `sectionCount`) নেই, তাই list page প্রতিটা expertise আলাদা করে আনে (N+1 request)।
13. **[Patient Dashboard: Profile]** Profile photo upload করার কোনো API নেই। `PATCH /api/auth/profile` শুধু `photoUrl` (একটা URL) নেয়, ফাইল নেয় না। তাই photo এখন browser-এর `localStorage`-এ থাকে। Multipart দিয়ে photo file upload করার ব্যবস্থা দরকার।
14. **[Fees]** Fee API-তে `chamberId` নেই (POST, PATCH, GET)। Offline plan কোন chamber-এর, সেটা এখন plan-এর নাম chamber-এর ইংরেজি নামের সাথে মিলিয়ে বোঝা হয়। তাই Chambers-এ নাম বদলালে plan-এর পাশে "No chamber" দেখায়, আর plan edit করে chamber আবার বেছে নিতে হয়। Backend OFFLINE plan-এ `chamberId` রাখলে (আর প্রতি chamber-এ ১টা plan-এর বেশি না দিলে) website নিজে থেকেই সেটা ব্যবহার করবে, frontend-এ আর কিছু বদলাতে হবে না।

## Page-wise End-to-End Test Report

প্রতিটা page test করার পর ফলাফল এখানে যোগ হবে: কী API থেকে আসে, কী static, কোন API নেই, আর product হিসেবে কোন জায়গায় API দিলে আরও professional হয়।

### Home (`/` ও `/bn`)

**API থেকে আসে (test-এ ঠিকমতো কাজ করেছে):**

- Why Choose Me, Areas of Expertise, My Services, Consultation Fees, Chambers ও Contact Info, Case Study, FAQ, Patient Review, Read Articles, Footer-এর social link।
- Booking form: chamber list, দিনের free slot (`GET /api/booking/slots`) আর booking জমা (`POST /api/appointments`), সব backend থেকে।
- **Consultation Fees (নতুন flow, E2E pass):** Online tab বাঁদিকে ও default, ৩টা ONLINE card (`GET /api/fees`)। Offline tab-এ chamber dropdown, আর প্রতি chamber-এর ১টা card: নাম, ঠিকানা, দিন ও সময়, দাম `GET /api/chambers`-এর `offlineFeeText` থেকে। Description, duration আর "What's included" আসে ওই chamber-এর নিজের Offline fee plan থেকে; plan না থাকলে card-এ শুধু দাম ও সময় দেখায়। Dashboard → Fees → New fee plan-এ Type = Offline দিলে Chamber dropdown আসে, chamber বাছলে plan-এর নাম ও দাম নিজে থেকে বসে (বদলানো যায় না)। Book Appointment চাপলে booking form-এ ওই chamber আগে থেকে বাছা থাকে। Hospital charge public-এ দেখানো হয় না (এটা ডাক্তারের আয় থেকে কাটা অংশ, রোগীর বাড়তি খরচ না)।

**Backend data-তে ঠিক করতে হবে (code নয়, dashboard থেকে):**

- ৪টা chamber-এর কোনোটার Offline plan নেই। Fees → Offline tab-এ "No plan yet for: ..." লেখায় chamber-এর নামে click করে প্রতিটার plan যোগ করুন।
- ৩টা Online plan-এর Short description-এ "In-person consultation" লেখা, এটা বদলে "Online video consultation" করুন।
- FAQ "What are the consultation fees?"-এর উত্তরে পুরোনো Offline দাম (৳600/৳800/৳1,000) লেখা, যা এখন chamber-এর দামের (৳1500–৳2500) সাথে মেলে না। উত্তরটা নতুন করে লিখুন।

**Static (code-এ লেখা):**

- **Hero** (Dr. Alif-এর নাম, ডিগ্রি, stats, ছবি) আর **About intro**: dashboard থেকে বদলানো যায় না।

**Product হিসেবে আরও professional করতে API suggestion:**

1. **Hero API** (`GET/PATCH /api/site/hero`): নাম, ডিগ্রি, specialty, stats (যেমন "10+ years", "5000+ patients"), hero ছবি, EN ও BN দুটোই। প্রতিটা ডাক্তার নিজের hero নিজে বদলাতে পারবে; এখন প্রতিটা নতুন ডাক্তারের জন্য developer লাগবে।
2. **About intro API** (`GET/PATCH /api/site/about-intro`): Home-এর ছোট intro লেখা আর ছবি, EN ও BN।
3. **Callback request API** (`POST /api/callback-requests` + dashboard list): Get in Touch-এ দেওয়া phone নম্বর dashboard-এ জমা হবে, নতুন request এলে notification যাবে। এটা ডাক্তারের কাছে সরাসরি নতুন রোগী আনে, তাই বিক্রির সময় এটা বড় feature।
4. **Booking confirmation** (backend থেকে SMS / email): booking জমা হলে রোগী serial নম্বর আর সময়সহ SMS বা email পাবে, ডাক্তার পাবে notification।
5. **Review moderation** (`isPublished` field): রোগীর review ডাক্তার approve করলে তবেই website-এ দেখাবে, আর average rating (যেমন "4.9 ★, 120 reviews") home-এ দেখানো যাবে।
6. **Fee-র mode অনুযায়ী subtitle**: fee-তে `mode` (offline / online) থেকে subtitle নিজে থেকে আসবে, যাতে Online card-এ ভুল করে "In-person consultation" না দেখায়।
7. **Site settings API** (logo, brand নাম, SEO title ও description): প্রতিটা ডাক্তারের website-এ নিজের logo আর Google-এ দেখানোর লেখা dashboard থেকে বদলানো যাবে।
8. **Chamber-এ follow-up fee** (`followUpFeeText`, `followUpValidDays`): বাংলাদেশে প্রায় সব chamber-এ "রিপোর্ট দেখানো / ৭–১৪ দিনের মধ্যে আবার দেখানো" কম দামে হয়। Chamber card-এ "Follow-up ৳1000 (14 দিনের মধ্যে)" দেখানো যাবে, booking-এ রোগী New / Follow-up বেছে নিতে পারবে।
