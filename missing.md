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
