# Missing

শুধু বাকি থাকা backend কাজ ও product হিসেবে ভবিষ্যতে যোগ করার API suggestion।

## Backend-এর জন্য বাকি কাজের list (Sidebar name সহ)

### Home
1. **[Home Page: Get in Touch]** Phone strip-এর জন্য কোনো endpoint নেই।
2. **[Fees]** Fee API-তে `chamberId` নেই (POST, PATCH, GET)। Backend OFFLINE plan-এ `chamberId` রাখলে (আর প্রতি chamber-এ ১টা plan-এর বেশি না দিলে) website নিজে থেকেই সেটা ব্যবহার করবে, frontend-এ আর কিছু বদলাতে হবে না।

### About
3. **[Settings: Doctor Profile & BMDC]** `GET /api/settings` (public) ও `POST / PUT /api/settings` (doctor token)-এ নিচের optional field যোগ করতে হবে। নাম, ডিগ্রি, specialty ও BMDC-এর frontend আগে থেকেই ready। খালি থাকলে public page-এ এখনকার লেখাই থাকবে।
   - `doctorName`: `{ "en": "Dr. Alif", "bn": "ডা. আলিফ" }` (nullable)
   - `degrees`: `{ "en": "MBBS, FCPS (Medicine)", "bn": "এমবিবিএস, এফসিপিএস (মেডিসিন)" }` (nullable)
   - `specialty`: `{ "en": "Medicine Specialist", "bn": "মেডিসিন বিশেষজ্ঞ" }` (nullable)
   - `bmdcRegNo`: `"A-54321"` (`string | null`)
   - `doctorPhotoUrl`: ছবির URL (`string | null`)। Dashboard greeting, sidebar, login ও settings-এর ছবি এখান থেকে আসবে।
   - `doctorPhotoAlt`: `{ "en": "...", "bn": "..." }` (nullable)
4. **[Chambers]** Ibn Sina chamber-এর ঠিকানার বাংলা backend-এ খালি, তাই `/bn/about` ও `/bn/contact`-এ ইংরেজি দেখায়।

### Blog
5. **[Blog / Health Videos]** বাংলা title ও content backend-এ খালি (Blog post ৩টা, Health Videos ৩টা), তাই `/bn/blog`-এ ইংরেজি দেখায়।

### Services
6. **[Services]** বাংলা title ও content backend-এ খালি (৩টার ৩টাই), তাই `/bn/services`-এ ইংরেজি দেখায়।
7. **[Services]** `GET /api/services` list-এ প্রতিটা service-এর included items-এর সংখ্যা (যেমন `includedCount`) নেই, তাই list page প্রতিটা service আলাদা করে আনে (N+1 request)।

### Expertise
8. **[Expertise]** বাংলা title ও content backend-এ খালি (৩টার ৩টাই), তাই `/bn`-এ ইংরেজি দেখায়।
9. **[Expertise]** `GET /api/expertise` list-এ প্রতিটা expertise-এর section-এর সংখ্যা (যেমন `sectionCount`) নেই, তাই list page প্রতিটা expertise আলাদা করে আনে (N+1 request)।

### Dashboard
10. **[Dashboard]** `GET /api/dashboard`-এ `date` আর `range` একসাথে দিলে `range` বাদ যায় (optional)।
11. **[Dashboard]** `GET /api/dashboard` ও `GET /api/auth/profile`-এ `photoUrl` এখন `null`, `photoAlt`ও খালি। ছবি না আসা পর্যন্ত greeting, sidebar ও login-এর local ছবিই থাকবে। Settings-এর public ছবির জন্য উপরের item 3 (`doctorPhotoUrl`, `doctorPhotoAlt`)।

### Appointments
12. **[Appointments]** ভুল time দিলে `POST /api/appointments` 400 দেয়, কিন্তু response body খালি। কারণসহ error message দিলে ভালো হয়।
13. **[Appointments]** `GET /api/appointments`-এ `date` (`YYYY-MM-DD`) ও `chamberId` (`<id>` বা `online`) query filter backend এখন ignore করে (`status` ও `search` কাজ করে)। এগুলো যোগ করলে Dashboard-এর "Confirmed today" chip থেকে আজকের confirmed list খোলা যাবে ও চেম্বারভিত্তিক তালিকা filter করা যাবে।
14. **[Appointments]** `PATCH /api/appointments/:id`-এ `chamberId: null` পাঠিয়ে offline chamber থেকে Online video-তে বদলানোর support backend-এ নিশ্চিত করতে হবে।

### Patients
15. **[Patients]** `GET /api/appointments`-এ `patientId` query filter (অথবা `GET /api/patients/:id/appointments`) backend এখন ignore করে। এটা যোগ করলে Patient পেজে রোগীর আগের সব appointment/visit history দেখানো যাবে।
16. **[Patients]** `GET /api/patients` response-এ `counts` (`{ all, offline, online }`) নেই (শুধু `total` আসে)। Appointments-এর মতো `counts` দিলে ১ request-এ filter dropdown-এ Offline/Online সংখ্যা দেখানো যাবে।

### Patient Care
17. **[Patient Care]** Chat history-র জন্য backend-এ document entry API দরকার, যাতে `localStorage` copy লাগে না।
18. **[Patient Care]** `GET /api/documents` এখন `patientId` ছাড়া কল করলে `400 ("Choose a patient.")` দেয়, তাই সব রোগীর document দেখাতে প্রতিটা রোগীর জন্য আলাদা request (N+1) করতে হয়; আর `?type=` ও `?search=` query param ignore হয়। Doctor token-এ `patientId` optional করে `GET /api/documents?page=&limit=&type=&search=` (সাথে `patientName`) দিলে ১ request-এ সব documents আনা যাবে।

### Collections
19. **[Collections]** `GET /api/collections` response-এ `recordedBy` field নেই, তাই compounder নিজের recorded collection filter করতে পারে না।

### Messages
20. **[Messages]** Call end, decline বা cancel করার API নেই। Call শেষ হলে chat-এ entry যাওয়ার ব্যবস্থাও নেই। Message-এ `call` field আছে, কিন্তু সবসময় `null` আসে।
21. **[Messages]** Doctor ও patient দুই দিকেই `GET /api/messages` response-এ `unreadCount` সবসময় `null` আসে (বা নেই), তাই chat list-এ unread সংখ্যা বা Messages menu-তে unread badge দেখানো যায় না।

### Finance
22. **[Finance]** হাতে আয় যোগ করার (income entry) API নেই, তাই "All income entries" আর "Add income" বন্ধ রাখা আছে।

### Patient Dashboard
23. **[Patient Dashboard: Profile]** Profile photo upload করার কোনো API নেই। `PATCH /api/auth/profile` শুধু `photoUrl` (একটা URL) নেয়, ফাইল নেয় না। তাই photo এখন browser-এর `localStorage`-এ থাকে। Multipart দিয়ে photo file upload করার ব্যবস্থা দরকার।

## Product হিসেবে আরও professional করতে API suggestion (Page-wise)

### Home
1. **Hero API** (`GET / PATCH /api/site/hero`): শুধু Home-এর একদম উপরের অংশ। নাম, ডিগ্রি, specialty, stats ("10+ years", "5000+ patients"), hero ছবি (EN/BN)।
   - **সহজ ভাষায়:** এটা About intro বা button-এর লেখা না। Home খুললে রোগী প্রথমে যে নাম ও ছবি দেখে, সেটাই। এখন code-এ লেখা, তাই সরানো যায় না।
   - **Dashboard:** নতুন "Home → Hero" section (অথবা Settings-এর ভেতর)।
   - **Landing Page (`/` ও `/bn`):** Hero section সরাসরি API থেকে দেখাবে।
2. **About intro API** (`GET / PATCH /api/site/about-intro`): শুধু Home-এর Hero-র নিচের ছোট পরিচিতি। intro লেখা ও ছবি (EN/BN)।
   - **সহজ ভাষায়:** এটা Hero না, আর `/about` page-ও না। Home-এ "About" শিরোনামের নিচে যে ছোট লেখা আছে, সেটা। এখন code-এ লেখা।
   - **Dashboard:** Dashboard → About page-এর উপরে "Home Intro" অংশ।
   - **Landing Page (`/` ও `/bn`):** Home-এর About intro section।
3. **Callback request API** (`POST /api/callback-requests`, `GET / PATCH /api/callback-requests`): Get in Touch-এর phone নম্বর জমা হবে ও notification যাবে।
   - **Dashboard:** নতুন "Callback Requests" list (Pending / Called status)।
   - **Landing Page (`/` ও সব page):** Get in Touch phone strip।
4. **Booking confirmation** (SMS / email): booking হলে রোগী serial ও সময়সহ SMS/email পাবে, ডাক্তার পাবে notification।
   - **Dashboard:** Dashboard → Appointments-এ booking এলেই auto notification।
   - **Landing Page (`/` ও `/contact` ও `/book-appointment`):** Booking form submit।
5. **Review moderation** (`isPublished` field): ডাক্তার approve করলে তবেই review দেখাবে, আর average rating ("4.9 ★, 120 reviews") দেখানো যাবে।
   - **Dashboard → Reviews (`/dashboard/reviews`):** Approve / Hide toggle।
   - **Landing Page (`/` ও `/about`):** শুধু approved review ও average rating badge।
6. **Site settings: logo ও SEO**: প্রতিটা ডাক্তার নিজের logo ও Google SEO title/description বদলাতে পারবে।
   - **Dashboard → Settings (`/dashboard/settings`):** Logo upload ও SEO title/description field।
   - **Landing Page (সব page):** Navbar/Footer logo ও `<title>` / `<meta description>`।
7. **Chamber-এ follow-up fee** (`followUpFeeText`, `followUpValidDays`): ৭–১৪ দিনের মধ্যে follow-up / রিপোর্ট দেখানোর কম ফি।
   - **Dashboard → Chambers (`/dashboard/chambers`):** New/Edit Chamber form-এ Follow-up fee ও Valid days field।
   - **Landing Page (`/` ও `/book-appointment`):** Offline fee card-এ follow-up fee ও booking-এ New / Follow-up option।

### About
1. **Google Physician structured data (JSON-LD)**: Backend item 3-এর `doctorName`, `degrees`, `specialty` পেলে frontend-এ `Physician` schema যোগ করা যাবে।
   - **Dashboard → Settings (`/dashboard/settings`):** Doctor Name, Degrees, Specialty, BMDC Reg. No।
   - **Landing Page (`/about` ও `/bn/about`):** `<head>`-এ `Physician` JSON-LD ও Education-এ BMDC badge।

### Blog
1. **Category / Tag ও Search** (`GET /api/blog?category=&q=`):
   - **সহজ ভাষায়:** রোগী নির্দিষ্ট বিষয় (যেমন "ডায়াবেটিস") বেছে বা search করে সরাসরি article খুঁজে পাবে।
   - **Backend:** প্রতিটা post-এ `category` (`{ en, bn } | null`) বা `tags` (`string[]`), আর `GET /api/blog?category=&q=`।
   - **Dashboard → Blog:** New/Edit form-এ Category ও Tags field; list table-এ Category column ও search/filter।
   - **Landing Page → Blog:** Category filter chip, search box ও card/detail-এ category badge।
2. **Draft / Published status** (`isPublished`, `publishedAt`):
   - **সহজ ভাষায়:** ডাক্তার অর্ধেক লেখা Draft হিসেবে save করে পরে publish করতে পারবে; রোগী শুধু Published post দেখবে।
   - **Backend:** `isPublished` (`boolean`, default `true`), `publishedAt` (`string | null`)। Public GET শুধু Published দেবে; doctor token-এ সব।
   - **Dashboard → Blog:** Form-এ Published/Draft toggle; list-এ status badge ও filter tab।
   - **Landing Page → Blog:** Draft slug-এ `404`, আর card/detail-এ `publishedAt` তারিখ।

### Services
1. **Service-এ Booking CTA ও Duration / Starting fee** (`estimatedDuration`, `startingFeeText`):
   - **সহজ ভাষায়:** রোগী service পড়েই আনুমানিক সময় ও শুরুর ফি জেনে সরাসরি appointment নিতে পারবে।
   - **Backend (`GET / POST / PATCH /api/services`):** optional `estimatedDuration` ও `startingFeeText`।
   - **Dashboard → Services:** New/Edit form-এ Duration ও Starting fee field।
   - **Landing Page → Services (`/services/[slug]`):** ওই তথ্য ও সরাসরি "Book Appointment" button।

### Contact
1. **Direct Contact / Inquiry Message API** (`POST /api/contact-messages` + dashboard list):
   - **সহজ ভাষায়:** appointment না নিয়েও রোগী সাধারণ প্রশ্ন পাঠাতে পারবে, যা ডাক্তারের dashboard-এ জমা হবে।
   - **Backend:** `POST /api/contact-messages` (public) ও `GET / PATCH /api/contact-messages` (doctor token: read/replied)।
   - **Dashboard:** নতুন "Inquiries / Contact Messages" list।
   - **Landing Page → Contact:** সাধারণ প্রশ্ন পাঠানোর আলাদা tab/form।
2. **Chamber-এ Google Map link** (`mapUrl`):
   - **সহজ ভাষায়:** "Get Directions" চাপলেই সরাসরি Google Maps-এ চেম্বারের লোকেশন খুলবে।
   - **Backend (`GET / POST / PATCH /api/chambers`):** optional `mapUrl` (`string | null`)।
   - **Dashboard → Chambers:** New/Edit form-এ "Google Maps link" field।
   - **Landing Page → Contact & About:** Chamber card-এ "Get Directions" link।

### Patients
1. **Clinical Profile fields** (`bloodGroup`, `allergies`, `emergencyContact`):
   - **সহজ ভাষায়:** রোগীর রক্তের গ্রুপ, কোনো ওষুধে অ্যালার্জি, এবং জরুরি যোগাযোগের নম্বর সংরক্ষণ করলে প্রেসক্রিপশন লেখার সময় ঝুঁকি কমে।
   - **Backend (`GET / POST / PATCH /api/patients`):** optional `bloodGroup`, `allergies`, `emergencyContact` (`string | null`)।
   - **Dashboard → Patients:** New/Edit patient form ও Patient PDF export-এ দেখানো যাবে।

### সব page (Home, About, Blog, Services, Contact)
1. **Page-এর heading, ছবি ও button-এর লেখা** (`GET / PATCH /api/site/copy`): section heading (যেমন "Contact Info", "Blog", "Services"), section-এর ছবি, আর button লেখা (যেমন "Book Appointment", "Read More") EN/BN।
   - **সহজ ভাষায়:** এটা Hero বা About intro না। এগুলো page-এর শিরোনাম ও button, clinic data না। Product হিসেবে ডাক্তার নিজের ভাষায় বদলাতে চাইলে এই API লাগবে। খালি থাকলে এখনকার design লেখাই থাকবে।
   - **Dashboard:** নতুন "Site Text" বা Settings-এর ভেতর page অনুযায়ী heading, image ও button field (EN/BN)।
   - **Landing Page (Home, About, Blog, Services, Contact ও `/bn`):** heading, ছবি ও button API থেকে দেখাবে।
