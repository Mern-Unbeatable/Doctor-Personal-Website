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
9. **[Services / Expertise / Blog / Health Videos]** বাংলা title ও content backend-এ খালি (Services ৩টা, Expertise ৩টা, Blog post ৩টা, Health Videos ৩টা), তাই `/bn`-এ ইংরেজি দেখায়।
10. **[Home Page: Get in Touch]** Phone strip-এর জন্য কোনো endpoint নেই।
11. **[Services]** `GET /api/services` list-এ প্রতিটা service-এর included items-এর সংখ্যা (যেমন `includedCount`) নেই, তাই list page প্রতিটা service আলাদা করে আনে (N+1 request)।
12. **[Expertise]** `GET /api/expertise` list-এ প্রতিটা expertise-এর section-এর সংখ্যা (যেমন `sectionCount`) নেই, তাই list page প্রতিটা expertise আলাদা করে আনে (N+1 request)।
13. **[Patient Dashboard: Profile]** Profile photo upload করার কোনো API নেই। `PATCH /api/auth/profile` শুধু `photoUrl` (একটা URL) নেয়, ফাইল নেয় না। তাই photo এখন browser-এর `localStorage`-এ থাকে। Multipart দিয়ে photo file upload করার ব্যবস্থা দরকার।
14. **[Fees]** Fee API-তে `chamberId` নেই (POST, PATCH, GET)। Offline plan কোন chamber-এর, সেটা এখন plan-এর নাম chamber-এর ইংরেজি নামের সাথে মিলিয়ে বোঝা হয়। তাই Chambers-এ নাম বদলালে plan-এর পাশে "No chamber" দেখায়, আর plan edit করে chamber আবার বেছে নিতে হয়। Backend OFFLINE plan-এ `chamberId` রাখলে (আর প্রতি chamber-এ ১টা plan-এর বেশি না দিলে) website নিজে থেকেই সেটা ব্যবহার করবে, frontend-এ আর কিছু বদলাতে হবে না।
15. **[Settings: Doctor Profile & BMDC]** `GET /api/settings` (public) ও `POST / PUT /api/settings` (doctor token)-এ নিচের ৪টা optional field যোগ করতে হবে। Frontend-এ integration করা হয়ে গেছে; backend এগুলো পাঠালেই website নিজে থেকে দেখাবে, frontend-এ আর কাজ লাগবে না।
    - `doctorName`: `{ "en": "Dr. Alif", "bn": "ডা. আলিফ" }` (nullable) — page `<title>` ও `og:site_name`-এ নিজে থেকে বসবে।
    - `degrees`: `{ "en": "MBBS, FCPS (Medicine)", "bn": "এমবিবিএস, এফসিপিএস (মেডিসিন)" }` (nullable)
    - `specialty`: `{ "en": "Medicine Specialist", "bn": "মেডিসিন বিশেষজ্ঞ" }` (nullable)
    - `bmdcRegNo`: `"A-54321"` (`string | null`) — About page-এর Education & Credentials অংশে `BMDC Reg. No: A-54321` (BN: `বিএমডিসি রেজি. নং: A-54321`) badge হিসেবে নিজে থেকে দেখাবে।

## Page-wise End-to-End Test Report

প্রতিটা page test করার পর ফলাফল এখানে যোগ হবে। প্রতিটা page-এর অংশ একই ভাবে লেখা: API থেকে কী আসে, কী static, আর product হিসেবে কী API দিলে আরও professional হয়।

### Home (`/` ও `/bn`)

**API থেকে আসে (test-এ ঠিকমতো কাজ করেছে):**

- Why Choose Me, Areas of Expertise, My Services, Consultation Fees, Chambers ও Contact Info, Case Study, FAQ, Patient Review, Read Articles, Footer-এর social link।
- Booking form: chamber list, দিনের free slot (`GET /api/booking/slots`) আর booking জমা (`POST /api/appointments`), সব backend থেকে।
- Consultation Fees (নতুন flow, E2E pass):
  - Online tab বাঁদিকে ও default, ৩টা ONLINE card (`GET /api/fees`)।
  - Offline tab-এ chamber dropdown, আর প্রতি chamber-এর ১টা card: নাম, ঠিকানা, দিন ও সময়, দাম `GET /api/chambers`-এর `offlineFeeText` থেকে।
  - Description, duration আর "What's included" আসে ওই chamber-এর নিজের Offline fee plan থেকে; plan না থাকলে card-এ শুধু দাম ও সময় দেখায়।
  - Dashboard → Fees → New fee plan-এ Type = Offline দিলে Chamber dropdown আসে, chamber বাছলে plan-এর নাম ও দাম নিজে থেকে বসে (বদলানো যায় না)।
  - Book Appointment চাপলে booking form-এ ওই chamber আগে থেকে বাছা থাকে।
  - Hospital charge public-এ দেখানো হয় না (এটা ডাক্তারের আয় থেকে কাটা অংশ, রোগীর বাড়তি খরচ না)।

**Static (code-এ লেখা):**

- Hero (Dr. Alif-এর নাম, ডিগ্রি, stats, ছবি) আর About intro: dashboard থেকে বদলানো যায় না।

**Industry standard:** আগের যাচাইয়ে confirm করা হয়েছে।

**Product হিসেবে আরও professional করতে API suggestion:**

1. **Hero API** (`GET/PATCH /api/site/hero`): নাম, ডিগ্রি, specialty, stats (যেমন "10+ years", "5000+ patients"), hero ছবি, EN ও BN দুটোই। প্রতিটা ডাক্তার নিজের hero নিজে বদলাতে পারবে; এখন প্রতিটা নতুন ডাক্তারের জন্য developer লাগবে।
2. **About intro API** (`GET/PATCH /api/site/about-intro`): Home-এর ছোট intro লেখা আর ছবি, EN ও BN।
3. **Callback request API** (`POST /api/callback-requests` + dashboard list): Get in Touch-এ দেওয়া phone নম্বর dashboard-এ জমা হবে, নতুন request এলে notification যাবে। এটা ডাক্তারের কাছে সরাসরি নতুন রোগী আনে, তাই বিক্রির সময় এটা বড় feature।
4. **Booking confirmation** (backend থেকে SMS / email): booking জমা হলে রোগী serial নম্বর আর সময়সহ SMS বা email পাবে, ডাক্তার পাবে notification।
5. **Review moderation** (`isPublished` field): রোগীর review ডাক্তার approve করলে তবেই website-এ দেখাবে, আর average rating (যেমন "4.9 ★, 120 reviews") home-এ দেখানো যাবে।
6. **Site settings: logo ও SEO** (logo, SEO title ও description): প্রতিটা ডাক্তারের website-এ নিজের logo আর Google-এ দেখানোর লেখা dashboard থেকে বদলানো যাবে। (Doctor-এর নাম, degrees, specialty আগেই Backend item 15-এ আছে, তাই এখানে বাদ দেওয়া হয়েছে।)
7. **Chamber-এ follow-up fee** (`followUpFeeText`, `followUpValidDays`): বাংলাদেশে প্রায় সব chamber-এ "রিপোর্ট দেখানো / ৭–১৪ দিনের মধ্যে আবার দেখানো" কম দামে হয়। Chamber card-এ "Follow-up ৳1000 (14 দিনের মধ্যে)" দেখানো যাবে, booking-এ রোগী New / Follow-up বেছে নিতে পারবে।

### About (`/about` ও `/bn/about`)

**API থেকে আসে (E2E: 37/37 pass):**

- পুরো page-এর লেখা ও ছবি `GET /api/about` থেকে আসে: Hero, Education & Credentials, Areas of Expertise, Why Choose Me, Treatment Approach, "Where I See Patients"-এর লেখা আর online card। API-র ৪১টা লেখা আর ৭টা ছবির সবকটাই page-এ দেখায় (EN ও BN দুটোই)।
- Chamber list `GET /api/chambers` থেকে আসে (৪টা), Patient Review `GET /api/reviews` থেকে আসে (৭টা)। Hospital charge public page-এ দেখায় না।
- SEO: প্রতিটা page-এ ১টা `<h1>`, title, meta description, canonical, hreflang (EN/BN) আর Open Graph আছে, আর সব ছবিতে `alt` আছে।
- `GET /api/settings`-এ `doctorName`, `degrees`, `specialty`, `bmdcRegNo` (Backend item 15) এলে title ও Education-এর BMDC badge নিজে থেকে দেখাবে।

**Static (code-এ লেখা):**

- Fallback page title ও meta description (`About | Dr. Alif`, BN: `পরিচিতি | ডা. আলিফ`)।

**Industry standard:** ছোট ঘাটতি আছে (নিচে suggestion 1)।

**Product হিসেবে আরও professional করতে API suggestion:**

1. **Google-এর জন্য Physician structured data**: About-এ এখন JSON-LD নেই। Backend item 15-এর `doctorName`, `degrees`, `specialty` পেলে frontend-এ `Physician` schema যোগ করা যাবে (Google-এ rating ও ঠিকানাসহ দেখায়)।

### Blog (`/blog`, `/bn/blog` ও `/blog/[slug]`)

**API থেকে আসে (E2E: 80/80 pass):**

- Blog list `GET /api/blog` থেকে আসে (৩টা post), প্রতিটা post-এর detail ও সব text section `GET /api/blog/:slug` থেকে আসে। ভুল slug দিলে সঠিকভাবে `404` দেখায়।
- Health Videos অংশ `GET /api/health-videos` থেকে আসে (৩টা YouTube video card, নতুন tab-এ খোলে)।
- SEO: list ও সব detail page-এ ১টা `<h1>`, title, meta description, canonical, hreflang (EN/BN), Open Graph ও সব ছবিতে `alt` আছে।
**Static (code-এ লেখা):**

- List page-এর heading ("Blog" / "ব্লগ"), video section heading ও fallback meta title/description।

**Industry standard:** ঠিক আছে।

**Product হিসেবে আরও professional করতে API suggestion:**

1. **Category / Tag ও Search**
   - **সহজ ভাষায়:** এখন blog-এর সব post একটা লম্বা list-এ আসে, রোগী নির্দিষ্ট বিষয় খুঁজে পায় না। Category হলো post-এর মূল বিষয় (যেমন "ডায়াবেটিস"), আর Tag হলো ছোট কীওয়ার্ড (যেমন "ইনসুলিন", "খাবার")। Search মানে রোগী বক্সে লিখে সরাসরি post খুঁজতে পারবে। এগুলো থাকলে রোগী নিজে সঠিক article পাবে, আর ডাক্তারের কাছে একই প্রশ্ন বারবার আসবে না।
   - **Backend (`GET /api/blog`, `POST / PATCH /api/blog`):** প্রতিটা post-এ `category` (`{ en: string, bn: string } | null`, যেমন `"Diabetes"` / `"ডায়াবেটিস"`) বা `tags` (`string[]`) যোগ করতে হবে, আর `GET /api/blog?category=&q=` query parameter দিয়ে filter ও search support দিতে হবে।
   - **Dashboard → Blog (`/dashboard/blog`):**
     - New / Edit Blog form-এ **Category (EN/BN)** dropdown বা input আর **Tags** field যোগ হবে।
     - Blog list table-এ Category column ও filter/search bar যোগ হবে।
   - **Landing Page → Blog (`/blog`, `/bn/blog`, `/blog/[slug]`):**
     - `/blog` grid-এর উপরে category filter chip ("All", "Diabetes", "Blood Pressure", ...) ও search box থাকবে।
     - প্রতিটা blog card ও `/blog/[slug]` detail page-এর header-এ category badge দেখাবে।
2. **Draft / Published status**
   - **সহজ ভাষায়:** এখন blog post সরাসরি website-এ চলে যায়, ডাক্তার অর্ধেক লেখা থাকলেও তা রোগী দেখে ফেলতে পারে। Draft মানে post লেখা চলছে কিন্তু কেউ দেখতে পাবে না। Published হলে তবেই website-এ দেখাবে। এতে ডাক্তার নিরাপদে আগে লিখে রাখতে ও পরে নির্দিষ্ট দিনে publish করতে পারবে।
   - **Backend (`GET /api/blog`, `POST / PATCH /api/blog`):** প্রতিটা post-এ `isPublished` (`boolean`, default `true`) ও `publishedAt` (`string | null`, ISO date) field যোগ করতে হবে। Public `GET /api/blog` (token ছাড়া) শুধু `isPublished: true` post দেবে; doctor token সহ দিলে Draft + Published সব দেবে।
   - **Dashboard → Blog (`/dashboard/blog`):**
     - New / Edit Blog form-এ **Status** toggle (`Published` / `Draft`) যোগ হবে (ডাক্তার লেখা অসম্পূর্ণ অবস্থায় Draft হিসেবে save করে পরে publish করতে পারবে)।
     - Blog list table-এ `Published` / `Draft` status badge ও filter tab (`All`, `Published`, `Draft`) যোগ হবে।
   - **Landing Page → Blog (`/blog`, `/bn/blog`, `/blog/[slug]`):**
     - শুধু Published post দেখাবে; Draft post-এর slug-এ কেউ গেলে `404` দেখাবে, আর card ও detail page-এ `publishedAt` তারিখ দেখাবে।

### Services (`/services`, `/bn/services` ও `/services/[slug]`)

**API থেকে আসে (E2E: 73/73 pass):**

- Service list `GET /api/services` থেকে আসে (৩টা service), আর প্রতিটা service-এর detail ও ৭টা করে included item `GET /api/services/:slug` থেকে আসে। ভুল slug দিলে সঠিকভাবে `404` দেখায়।
- SEO: list ও সব detail page-এ ১টা `<h1>`, title, meta description, canonical, hreflang (EN/BN), Open Graph ও সব ছবিতে `alt` আছে।

**Static (code-এ লেখা):**

- List page-এর intro heading/text ও fallback meta title/description।

**Industry standard:** ঠিক আছে।

**Product হিসেবে আরও professional করতে API suggestion:**

1. **Service-এ সরাসরি Booking CTA ও Fee link** (`feeId` বা `estimatedDuration` / `startingFeeText`):
   - **সহজ ভাষায়:** রোগী কোনো service পড়ে সরাসরি ওই service-এর জন্য appointment নিতে চায়। Service-এর সাথে আনুমানিক সময় বা শুরুর ফি থাকলে রোগী আগে থেকেই ধারণা পাবে।
   - **Backend (`GET /api/services`, `POST / PATCH /api/services`):** প্রতিটা service-এ optional `estimatedDuration` (যেমন `"20 min"`) বা `startingFeeText` (যেমন `"৳800"`) যোগ করা।
   - **Dashboard → Services (`/dashboard/services`):** New / Edit Service form-এ optional Duration / Starting fee field।
   - **Landing Page → Services (`/services/[slug]`):** Detail page-এ ওই তথ্য আর সরাসরি "Book Appointment" button।
