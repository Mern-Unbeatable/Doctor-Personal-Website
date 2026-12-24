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
9. **[Services / Expertise]** বাংলা content backend-এ খালি (Services আর Expertise-এ ৩টার ৩টাই), তাই `/bn`-এ ইংরেজি দেখায়।
10. **[Home Page: Get in Touch]** Phone strip-এর জন্য কোনো endpoint নেই।
11. **[Services]** `GET /api/services` list-এ প্রতিটা service-এর included items-এর সংখ্যা (যেমন `includedCount`) নেই, তাই list page প্রতিটা service আলাদা করে আনে (N+1 request)।
12. **[Expertise]** `GET /api/expertise` list-এ প্রতিটা expertise-এর section-এর সংখ্যা (যেমন `sectionCount`) নেই, তাই list page প্রতিটা expertise আলাদা করে আনে (N+1 request)।
13. **[Patient Dashboard: Profile]** Profile photo upload করার কোনো API নেই। `PATCH /api/auth/profile` শুধু `photoUrl` (একটা URL) নেয়, ফাইল নেয় না। তাই photo এখন browser-এর `localStorage`-এ থাকে। Multipart দিয়ে photo file upload করার ব্যবস্থা দরকার।
14. **[Fees]** Fee API-তে `chamberId` নেই (POST, PATCH, GET)। Offline plan কোন chamber-এর, সেটা এখন plan-এর নাম chamber-এর ইংরেজি নামের সাথে মিলিয়ে বোঝা হয়। তাই Chambers-এ নাম বদলালে plan-এর পাশে "No chamber" দেখায়, আর plan edit করে chamber আবার বেছে নিতে হয়। Backend OFFLINE plan-এ `chamberId` রাখলে (আর প্রতি chamber-এ ১টা plan-এর বেশি না দিলে) website নিজে থেকেই সেটা ব্যবহার করবে, frontend-এ আর কিছু বদলাতে হবে না।
15. **[Settings: Doctor Profile & BMDC]** `GET /api/settings` (public) ও `POST / PUT /api/settings` (doctor token)-এ নিচের ৪টা optional field যোগ করতে হবে (frontend-এ integration করা হয়ে গেছে; backend এগুলো পাঠালেই website নিজে থেকে দেখাবে, frontend-এ আর কাজ লাগবে না):
    - `doctorName`: `{ "en": "Dr. Alif", "bn": "ডা. আলিফ" }` (nullable) — page `<title>` ও `og:site_name`-এ নিজে থেকে বসবে।
    - `degrees`: `{ "en": "MBBS, FCPS (Medicine)", "bn": "এমবিবিএস, এফসিপিএস (মেডিসিন)" }` (nullable)
    - `specialty`: `{ "en": "Medicine Specialist", "bn": "মেডিসিন বিশেষজ্ঞ" }` (nullable)
    - `bmdcRegNo`: `"A-54321"` (`string | null`) — About page-এর Education & Credentials অংশে `BMDC Reg. No: A-54321` (BN: `বিএমডিসি রেজি. নং: A-54321`) badge হিসেবে নিজে থেকে দেখাবে।

## Page-wise End-to-End Test Report

প্রতিটা page test করার পর ফলাফল এখানে যোগ হবে: কী API থেকে আসে, কী static, কোন API নেই, আর product হিসেবে কোন জায়গায় API দিলে আরও professional হয়।

### Home (`/` ও `/bn`)

**API থেকে আসে (test-এ ঠিকমতো কাজ করেছে):**

- Why Choose Me, Areas of Expertise, My Services, Consultation Fees, Chambers ও Contact Info, Case Study, FAQ, Patient Review, Read Articles, Footer-এর social link।
- Booking form: chamber list, দিনের free slot (`GET /api/booking/slots`) আর booking জমা (`POST /api/appointments`), সব backend থেকে।
- **Consultation Fees (নতুন flow, E2E pass):** Online tab বাঁদিকে ও default, ৩টা ONLINE card (`GET /api/fees`)। Offline tab-এ chamber dropdown, আর প্রতি chamber-এর ১টা card: নাম, ঠিকানা, দিন ও সময়, দাম `GET /api/chambers`-এর `offlineFeeText` থেকে। Description, duration আর "What's included" আসে ওই chamber-এর নিজের Offline fee plan থেকে; plan না থাকলে card-এ শুধু দাম ও সময় দেখায়। Dashboard → Fees → New fee plan-এ Type = Offline দিলে Chamber dropdown আসে, chamber বাছলে plan-এর নাম ও দাম নিজে থেকে বসে (বদলানো যায় না)। Book Appointment চাপলে booking form-এ ওই chamber আগে থেকে বাছা থাকে। Hospital charge public-এ দেখানো হয় না (এটা ডাক্তারের আয় থেকে কাটা অংশ, রোগীর বাড়তি খরচ না)।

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

### About (`/about` ও `/bn/about`)

**API থেকে আসে (E2E: 37/37 pass):**

- পুরো page-এর লেখা ও ছবি `GET /api/about` থেকে আসে: Hero, Education & Credentials, Areas of Expertise, Why Choose Me, Treatment Approach, "Where I See Patients"-এর লেখা আর online card। API-র ৪১টা লেখা আর ৭টা ছবির সবকটাই page-এ দেখায় (EN ও BN দুটোই)।
- Chamber list `GET /api/chambers` থেকে আসে (৪টা), Patient Review `GET /api/reviews` থেকে আসে (৭টা)। Hospital charge public page-এ দেখায় না।
- SEO: প্রতিটা page-এ ১টা `<h1>`, title, meta description, canonical, hreflang (EN/BN) আর Open Graph আছে, আর সব ছবিতে `alt` আছে।
- `GET /api/settings`-এ `doctorName`, `degrees`, `specialty`, `bmdcRegNo` (উপরের item 15) এলে title ও Education-এর BMDC badge নিজে থেকে দেখাবে।

**Static (code-এ লেখা):**

- Fallback page title ও meta description (`About | Dr. Alif`, BN: `পরিচিতি | ডা. আলিফ`)।

**Product হিসেবে আরও professional করতে suggestion:**

1. **Google-এর জন্য Physician structured data**: About-এ এখন JSON-LD নেই। Item 15-এর `doctorName`, `degrees`, `specialty` পেলে frontend-এ `Physician` schema যোগ করা যাবে (Google-এ rating ও ঠিকানাসহ দেখায়)।
