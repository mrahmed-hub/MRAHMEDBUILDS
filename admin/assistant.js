/* =========================================================
   ADMIN PANEL AI ASSISTANT
   - Built-in help: always works, free, no internet key.
     Understands English, Roman Urdu, Urdu (اردو) and Hindi
     (हिंदी) words; answers in Roman Urdu or English.
   - Gemini AI (optional, free key from Google AI Studio):
     understands any question and answers in your language.
     On the live website the key is kept on your server only.
   Only loaded inside the Admin Panel.
   ========================================================= */
(function () {
  'use strict';

  var B = function () { return window.AdminBridge; };
  var DEFAULT_MODEL = 'gemini-flash-latest';
  var history = [];            // [{role:'user'|'model', text}]
  var aiStatus = { configured: false, model: DEFAULT_MODEL, last4: '' };

  /* ---------------- knowledge base (built-in help) ---------------- */
  // keys: words in English, Roman Urdu, Urdu script and Hindi script
  var KB = [
    { id: 'add-project', go: 'projects',
      keys: ['add project', 'new project', 'naya project', 'project add', 'project dal', 'project lag', 'portfolio', 'پروجیکٹ', 'پراجیکٹ', 'प्रोजेक्ट', 'पोर्टफोलियो'],
      ru: '**Naya project kaise daalein:**\n1. Baayein menu mein **Portfolio projects** kholein.\n2. **Add project** dabayein (naya project sab se upar aata hai).\n3. Naam, category, tasveer (Upload), one-line description aur baqi khane bharein.\n4. Upar daayein **Save changes** dabayein. Website par foran aa jayega.',
      en: '**How to add a project:**\n1. Open **Portfolio projects** in the left menu.\n2. Click **Add project** (it appears at the top).\n3. Fill in the name, category, picture (Upload), one-line description and the other boxes.\n4. Click **Save changes** (top right). It shows on your website straight away.' },
    { id: 'delete', go: 'projects',
      keys: ['delete', 'remove', 'hatao', 'hatana', 'hata', 'mitao', 'khatam', 'nikal', 'ڈیلیٹ', 'ہٹا', 'डिलीट', 'हटा'],
      ru: '**Koi cheez hataani ho (project, service, award, review, video):**\n1. Us section mein jayein.\n2. Item ki line par daayein taraf **🗑 (kooṛa daan)** icon dabayein.\n3. "Delete" confirm karein.\n4. **Save changes** dabayein. Galti ho jaye to save na karein aur page refresh kar dein, cheez wapas aa jayegi.',
      en: '**To remove something (project, service, award, review, video):**\n1. Open that section.\n2. Click the **🗑 bin** icon on the right of the item.\n3. Confirm "Delete".\n4. Click **Save changes**. If it was a mistake, don\'t save; refresh the page and it comes back.' },
    { id: 'order', go: 'projects',
      keys: ['order', 'upar', 'neeche', 'move', 'tarteeb', 'pehle', 'first', 'sequence', 'arrow', 'ترتیب', 'क्रम'],
      ru: '**Tarteeb (order) badalna:** har item ki line par **⌃ (upar)** aur **⌄ (neeche)** teer hain. Unse item ko upar neeche karein, phir **Save changes** dabayein. Website par bhi isi tarteeb se dikhega.',
      en: '**Change the order:** each item has **⌃ (up)** and **⌄ (down)** arrows. Move it, then click **Save changes**. The website shows the same order.' },
    { id: 'featured', go: 'projects',
      keys: ['featured', 'home page project', 'feature', 'khaas', 'top project', 'فیچر', 'फीचर'],
      ru: '**Featured work (Home page par projects):**\n1. **Portfolio projects** kholein.\n2. Project par click karke kholein.\n3. Upar **"Show in Featured work"** ka switch on karein.\n4. **Save changes**. Zyada se zyada 6 projects Home par dikhte hain.',
      en: '**Featured work (projects on the Home page):**\n1. Open **Portfolio projects**.\n2. Open a project.\n3. Turn on **"Show in Featured work"**.\n4. **Save changes**. Up to 6 projects show on Home.' },
    { id: 'video-link', go: 'projects',
      keys: ['video', 'youtube', 'instagram', 'tiktok', 'vimeo', 'reel', 'reels', 'shorts', 'facebook video', 'google drive', 'ad', 'ads', 'preview', 'ویڈیو', 'یوٹیوب', 'ریل', 'वीडियो', 'यूट्यूब', 'रील', 'इंस्टाग्राम'],
      ru: '**Project mein video (ya Instagram ad) lagana:**\n1. YouTube / Instagram / TikTok / Facebook par video kholein aur **link copy** karein ("Share → Copy link").\n2. **Portfolio projects** mein project kholein.\n3. **"Video or preview"** khane mein link paste karein. Neeche hara **✓ … detected** aaye to theek hai.\n4. **Save changes**. Video website ke andar hi chalegi, download karne ki zaroorat nahi.\n\nInstagram post aur Google Drive file **public** honi chahiye.',
      en: '**Adding a video (or an Instagram ad) to a project:**\n1. Open the video on YouTube / Instagram / TikTok / Facebook and **copy the link** ("Share → Copy link").\n2. Open the project in **Portfolio projects**.\n3. Paste it in **"Video or preview"**. A green **✓ … detected** means it works.\n4. **Save changes**. It plays on your website, nothing to download.\n\nInstagram posts and Google Drive files must be **public**.' },
    { id: 'backup', go: 'backup',
      keys: ['backup', 'back up', 'restore', 'download', 'save copy', 'laptop reset', 'transfer', 'بیک اپ', 'ڈاؤنلوڈ', 'बैकअप', 'डाउनलोड'],
      ru: '**Backup lena:**\n1. Pehle **Save changes** dabayein.\n2. **Backup & restore** kholein → **Download backup**.\n3. Ek file `website-backup-….json` download hogi. Is mein saari tafseel, projects, reviews aur **saari tasveerein** hain.\n4. Isay Google Drive, USB ya apni email mein sambhal lein.\n\n**Wapas lana:** **Backup & restore** → **Restore from a backup file** → wo file chunein → **Restore**. Password backup mein nahi hota.',
      en: '**Taking a backup:**\n1. Press **Save changes** first.\n2. Open **Backup & restore** → **Download backup**.\n3. A file `website-backup-….json` downloads, with all details, projects, reviews and **every picture**.\n4. Keep it on Google Drive, a USB stick or in your email.\n\n**Bringing it back:** **Backup & restore** → **Restore from a backup file** → choose the file → **Restore**. The password is not in the backup.' },
    { id: 'sheet-project', go: 'projects',
      keys: ['spreadsheet', 'sheet', 'sheets', 'excel', 'google sheet', 'udhar', 'khata', 'medical', 'stock', 'اسپریڈشیٹ', 'ایکسل', 'ادھار', 'स्प्रेडशीट', 'एक्सेल', 'उधार'],
      ru: '**Spreadsheet project daalna:**\n1. **Portfolio projects** → **Add project**.\n2. **Category** mein **Spreadsheet Project** chunein.\n3. Google Sheet ko "Share → Anyone with the link → Viewer" karein aur link copy karein.\n4. Link **"Live link"** mein daalein. Sheet khud-ba-khud website ke card, popup aur project page par live nazar aayegi, aur "Open spreadsheet" button bhi aayega. Picture upload karne ki zaroorat nahi.\n5. **Save changes**. (Excel/OneDrive link sirf button banata hai; us ke liye sheet ki picture upload karein.)',
      en: '**Adding a spreadsheet project:**\n1. **Portfolio projects** → **Add project**.\n2. Set **Category** to **Spreadsheet Project**.\n3. Share the Google Sheet as "Anyone with the link → Viewer" and copy the link.\n4. Paste it in **"Live link"**. The sheet itself then shows live on the card, the popup and the project page, with an "Open spreadsheet" button. No picture upload needed.\n5. **Save changes**. (An Excel/OneDrive link only makes a button; upload a picture of the sheet for those.)' },
    { id: 'live-link', go: 'projects',
      keys: ['live link', 'link', 'url', 'website link', 'behance', 'lnk', 'لنک', 'लिंक', 'live demo', 'live picture', 'live tasveer', 'screenshot', 'लाइव'],
      ru: '**Live link (asli post ya website ka link):**\n1. **Portfolio projects** mein project kholein.\n2. **"Live link"** khane mein link paste karein (https:// na bhi likhein to khud lag jata hai).\n3. **Save changes**.\nWebsite par button khud sahi naam leta hai: "Visit live site", "Open spreadsheet", "View on Instagram".\n**Live tasveer:** website ka link ho to us website ki asli live tasveer khud project picture ban jati hai (pehli dafa 30 second tak lag sakte hain). Google Sheet ka link ho to sheet khud nazar aati hai. Apni picture dikhani ho to "Use my uploaded picture instead of the live picture" on karein.',
      en: '**Live link (link to the original post or website):**\n1. Open the project in **Portfolio projects**.\n2. Paste the link in **"Live link"** (https:// is added if missing).\n3. **Save changes**.\nThe website button gets the right name: "Visit live site", "Open spreadsheet", "View on Instagram".\n**Live picture:** a website link automatically becomes the project picture (a real live picture of that site; the first time can take up to 30 seconds). A Google Sheet link shows the sheet itself. To show your own picture instead, turn on "Use my uploaded picture instead of the live picture".' },
    { id: 'services', go: 'services',
      keys: ['service', 'services', 'khidmat', 'kaam add', 'سروس', 'सर्विस', 'सेवा'],
      ru: '**Services add / remove:**\n1. **Services & prices** kholein.\n2. Nayi service: **Add service** dabayein, naam, icon, description aur "What is included" (har line par ek cheez) likhein.\n3. Hataani ho to 🗑 dabayein.\n4. **Save changes**. Contact form ki service list bhi khud update ho jati hai.',
      en: '**Add / remove services:**\n1. Open **Services & prices**.\n2. New service: click **Add service**, fill in the name, icon, description and "What is included" (one per line).\n3. To remove one, click 🗑.\n4. **Save changes**. The contact form\'s service list updates too.' },
    { id: 'price', go: 'services',
      keys: ['ki qeemat', 'ki keemat', 'qeemat kaise', 'price kaise', 'price change', 'change price', 'price set', 'service price', 'price', 'prices', 'qeemat', 'keemat', 'rate', 'paise', 'cost', 'currency', 'dollar', 'rupay', 'قیمت', 'پرائس', 'कीमत', 'प्राइस', 'दाम'],
      ru: '**Qeemat (price) lagana:**\n1. **Services & prices** kholein.\n2. Service kholein aur **Price** mein number likhein (jaise 299). Ya "On request" jaisa text.\n3. "Text before the price" mein "Starting from" waghaira.\n4. Currency sign upar **Prices** card mein badlein ($, €, Rs, Ft).\n5. Saari prices chhupani hon to **"Show prices on the website"** switch off karein.\n6. **Save changes**.',
      en: '**Setting a price:**\n1. Open **Services & prices**.\n2. Open a service and type a number in **Price** (e.g. 299), or text like "On request".\n3. "Text before the price": e.g. "Starting from".\n4. Change the currency sign in the **Prices** card ($, €, Rs, Ft).\n5. To hide all prices turn off **"Show prices on the website"**.\n6. **Save changes**.' },
    { id: 'awards', go: 'awards',
      keys: ['award', 'awards', 'achievement', 'certificate', 'certification', 'inaam', 'sanad', 'ایوارڈ', 'سرٹیفکیٹ', 'अवार्ड', 'सर्टिफिकेट'],
      ru: '**Award / certificate daalna:**\n1. **Awards & achievements** kholein.\n2. **Add award or achievement** dabayein.\n3. Title, year, "Given by" (jaise Certiport), short description, tasveer (optional) aur certificate ka link (optional).\n4. **Save changes**. List khaali ho to ye section website par chhupa rehta hai.',
      en: '**Adding an award / certificate:**\n1. Open **Awards & achievements**.\n2. Click **Add award or achievement**.\n3. Title, year, "Given by" (e.g. Certiport), description, picture (optional), certificate link (optional).\n4. **Save changes**. While the list is empty the section is hidden on the website.' },
    { id: 'reviews', go: 'reviews',
      keys: ['review', 'reviews', 'testimonial', 'feedback', 'client said', 'raye', 'ریویو', 'रिव्यू'],
      ru: '**Client review daalna:**\n1. **Client reviews** kholein, **Add review** dabayein.\n2. Client ka naam, kaam/company, service, rating (★) aur unki baat likhein. Photo optional.\n3. **Save changes**.\n⚠️ Sirf **asli** reviews daalein.',
      en: '**Adding a client review:**\n1. Open **Client reviews**, click **Add review**.\n2. Name, job/company, service, rating (★) and what they said. Photo is optional.\n3. **Save changes**.\n⚠️ Only add **real** reviews.' },
    { id: 'images', go: 'images',
      keys: ['image', 'images', 'photo', 'picture', 'pic', 'tasveer', 'tasweer', 'dp', 'profile photo', 'upload', 'thumbnail', 'logo', 'تصویر', 'فوٹو', 'اپلوڈ', 'तस्वीर', 'फोटो', 'अपलोड', 'इमेज'],
      ru: '**Tasveer (photo) badalna:**\n1. **All images** kholein. Website ki har tasveer yahan hai: profile photo, projects, awards, client photos.\n2. Tasveer ke neeche **Change** (ya Upload) dabayein aur file chunein (JPG / PNG / WEBP).\n3. Bari tasveer khud chhoti ho jati hai taake website tez rahe.\n4. **Save changes** dabana na bhoolein.',
      en: '**Changing a picture:**\n1. Open **All images**. Every picture of the website is there: profile photo, projects, awards, client photos.\n2. Click **Change** (or Upload) and choose a file (JPG / PNG / WEBP).\n3. Big photos are made smaller automatically so the website stays fast.\n4. Don\'t forget **Save changes**.' },
    { id: 'contact', go: 'contact',
      keys: ['email', 'whatsapp', 'phone', 'number', 'contact', 'raabta', 'rabta', 'ای میل', 'واٹس ایپ', 'نمبر', 'ईमेल', 'व्हाट्सएप', 'नंबर'],
      ru: '**Email / WhatsApp badalna:**\n1. **Contact & social** kholein.\n2. **Email address** aur **WhatsApp number** likhein. WhatsApp: poora number country code ke saath, sirf digits (Pakistan: 0312 0156783 → **923120156783**).\n3. "Ready-made WhatsApp message" bhi badal sakte hain.\n4. **Save changes**. Website par har jagah update ho jata hai.',
      en: '**Changing email / WhatsApp:**\n1. Open **Contact & social**.\n2. Fill in **Email address** and **WhatsApp number** (full number with country code, digits only, e.g. 923120156783).\n3. You can also change the ready-made WhatsApp message.\n4. **Save changes**. It updates everywhere on the website.' },
    { id: 'social', go: 'contact',
      keys: ['social', 'linkedin', 'insta link', 'facebook', 'youtube channel', 'tiktok link', 'tiktok account', 'tiktok profile', 'سوشل', 'ٹک ٹاک', 'सोशल', 'टिकटॉक'],
      ru: '**Social media links:**\n1. **Contact & social** kholein.\n2. **Social media links** card mein LinkedIn, Instagram, Facebook, YouTube, TikTok ke **poore links** paste karein (jaise https://instagram.com/aapka-naam).\n3. Khaali chhorein to woh icon "coming soon" dikhata hai.\n4. **Save changes**.',
      en: '**Social media links:**\n1. Open **Contact & social**.\n2. In **Social media links** paste the full links (e.g. https://instagram.com/yourname).\n3. Empty boxes show that icon as "coming soon".\n4. **Save changes**.' },
    { id: 'logo', go: 'settings',
      keys: ['logo', 'favicon', 'tab icon', 'browser tab', 'icon', 'emblem', 'لوگو', 'लोगो', 'golden logo', 'gol logo'],
      ru: '**Logo (browser tab ka gol logo) badalna:**\n1. **Site settings** kholein → **Round logo (browser tab icon)**.\n2. **"My logo, colours follow the theme"**: MR / Ahmed / Build ke lafz badal sakte hain; rang **Colour theme** ke saath khud badalte hain.\n3. Ya **"A picture I upload"** chunein aur apni tasveer upload karein (khali chhodein to aap ka asli gold logo lagta hai).\n4. **Save changes**.',
      en: '**Changing the logo (round icon in the browser tab):**\n1. Open **Site settings** → **Round logo (browser tab icon)**.\n2. **"My logo, colours follow the theme"**: change the words MR / Ahmed / Build; the colours follow your **Colour theme**.\n3. Or choose **"A picture I upload"** and upload a picture (empty = your original gold logo).\n4. **Save changes**.' },
    { id: 'theme', go: 'theme',
      keys: ['theme', 'color', 'colour', 'rang', 'custom theme', 'black', 'gold', 'golden', 'white', 'kala', 'sunehra', 'customize', 'design color', 'تھیم', 'رنگ', 'थीम', 'रंग', 'कलर'],
      ru: '**Website ka rang (theme) badalna:**\n1. **Colour theme** kholein.\n2. Kisi theme par click karein: Slate Purple, Midnight Blue, Charcoal Orange, Emerald Dark, **Black & White** ya **Black & Gold**.\n3. Theme foran **khud save** ho jata hai aur poori website par lag jata hai.\n**Apna theme banana:** neeche **"Make your own theme"** mein 6 rang chunein (main colour, second colour, accent, background, card background, light-mode background). Chahein to kisi theme se shuru karein ("Start from"). Preview saath saath badalta hai. Phir **"Use my theme on the website"** dabayein.',
      en: '**Changing the website colours (theme):**\n1. Open **Colour theme**.\n2. Click a theme: Slate Purple, Midnight Blue, Charcoal Orange, Emerald Dark, **Black & White** or **Black & Gold**.\n3. It is **saved automatically** and applied to the whole website.\n**Your own theme:** in **"Make your own theme"** pick 6 colours (main, second, accent, background, card background, light-mode background), optionally starting from a ready-made theme. The preview updates as you go. Then press **"Use my theme on the website"**.' },
    { id: 'password', go: 'account',
      keys: ['password', 'pass', 'username', 'login change', 'security', 'پاس ورڈ', 'پاسورڈ', 'पासवर्ड', 'यूजरनेम'],
      ru: '**Password badalna:**\n1. **Account & password** kholein.\n2. "Current password" mein purana password likhein (pehli dafa: Admin@123).\n3. Username rakhein ya badlein.\n4. Naya password 2 dafa likhein: kam az kam 8 characters, letters + numbers.\n5. **Save new password**. Ise mehfooz jagah likh lein.',
      en: '**Changing the password:**\n1. Open **Account & password**.\n2. Type your current password (first time: Admin@123).\n3. Keep or change the username.\n4. Type the new password twice: at least 8 characters with letters and numbers.\n5. Click **Save new password** and keep it somewhere safe.' },
    { id: 'forgot', go: 'account',
      keys: ['password bhool', 'bhool gaya', 'bhool gayi', 'bhul gaya', 'forgot password', 'forgot my', 'yaad nahi raha', 'پاس ورڈ بھول', 'पासवर्ड भूल', 'forgot', 'bhool', 'bhul', 'yaad nahi', 'reset', 'login nahi', 'بھول', 'भूल'],
      ru: '**Password bhool gaye:**\n• Normal hosting: File Manager mein `data` folder kholein aur **admin.php** file delete karein. Login wapas `admin` / `Admin@123` ho jayega, phir foran naya password rakhein.\n• Netlify: project kholein, **Blobs** → `portfolio-data` → **admin** item delete karein.\nAap ka website content mehfooz rehta hai.',
      en: '**Forgot the password:**\n• Normal hosting: in File Manager open the `data` folder and delete **admin.php**. Login goes back to `admin` / `Admin@123`; change it right away.\n• Netlify: open the project, **Blobs** → `portfolio-data` → delete the **admin** item.\nYour website content is not touched.' },
    { id: 'save', go: '',
      keys: ['save', 'saved', 'unsaved', 'mehfooz', 'update nahi', 'nazar nahi', 'show nahi', 'change nahi', 'سیو', 'محفوظ', 'सेव'],
      ru: '**Save kaise hota hai:**\n• Har change ke baad upar daayein **Save changes** dabayein (ya **Ctrl + S**).\n• Upar hara **"All changes saved"** = sab save hai; peela **"Unsaved changes"** = abhi save karna hai.\n• Website par change na dikhe to website wale tab mein **F5 (refresh)** dabayein.\n• Demo mode mein (computer par) Admin Panel aur website **ek hi browser** mein kholein.',
      en: '**How saving works:**\n• After a change click **Save changes** (top right) or press **Ctrl + S**.\n• Green **"All changes saved"** = saved; yellow **"Unsaved changes"** = still to save.\n• If the website doesn\'t show it, press **F5** on the website tab.\n• In demo mode open the Admin Panel and the website in the **same browser**.' },
    { id: 'demo', go: '',
      keys: ['demo', 'demo mode', 'live nahi', 'computer', 'offline', 'ڈیمو', 'डेमो'],
      ru: '**Demo mode kya hai:** jab Admin Panel aap ke computer par file se khulta hai (hosting ke baghair), to changes **sirf isi browser** mein save hote hain. Ye try karne ke liye hai. Website live (hosting par) hone ke baad changes sab ke liye save hote hain. Demo changes live website par khud nahi jaate.',
      en: '**What demo mode means:** when the Admin Panel is opened as a file on your computer (no hosting), changes are saved **only in this browser**. It is for trying things out. After the website is on hosting, changes go live for everybody. Demo changes are not copied to the live site.' },
    { id: 'golive', go: '',
      keys: ['live', 'online', 'hosting', 'upload website', 'netlify', 'github', 'domain', 'hostinger', 'cpanel', 'publish', 'لائیو', 'ہوسٹنگ', 'आनलाइन', 'लाइव', 'होस्टिंग'],
      ru: '**Website live (online) karna:**\n• **Normal hosting (Hostinger / cPanel):** File Manager → `public_html` → `website-for-hosting.zip` upload → right-click **Extract**. Phir `aapki-website.com/admin`.\n• **Free Netlify:** `website` folder ki files GitHub par upload → Netlify mein **Import from GitHub** → Deploy. (Netlify ka drag & drop **na** karein, us mein Admin Panel save nahi karta.)\nPoori tafseel zip mein **HOW-TO-UPLOAD.html** mein hai.',
      en: '**Putting the website online:**\n• **Normal hosting (Hostinger / cPanel):** File Manager → `public_html` → upload `website-for-hosting.zip` → right-click **Extract**. Then open `your-website.com/admin`.\n• **Free Netlify:** upload the files of the `website` folder to GitHub → Netlify **Import from GitHub** → Deploy (not drag & drop).\nFull steps: **HOW-TO-UPLOAD.html** in the zip.' },
    { id: 'home', go: 'home',
      keys: ['name', 'naam', 'intro', 'home', 'title', 'heading', 'hero', 'top', 'available', 'نام', 'ہوم', 'नाम', 'होम'],
      ru: '**Naam, title, intro badalna:**\n1. **Home page** kholein.\n2. "Your name", "Job title", "Changing words" (har line par ek), "Introduction" aur buttons ka text badlein.\n3. "Available for work" badge on/off bhi yahin hai.\n4. **Save changes**.',
      en: '**Changing your name, title, intro:**\n1. Open **Home page**.\n2. Edit "Your name", "Job title", the changing words (one per line), "Introduction" and button texts.\n3. The "Available for work" badge switch is here too.\n4. **Save changes**.' },
    { id: 'about', go: 'about',
      keys: ['about', 'story', 'kahani', 'experience', 'journey', 'goals', 'numbers', 'stats', 'cv', 'resume', 'تعارف', 'سی وی', 'अबाउट', 'सीवी'],
      ru: '**About section:**\n1. **About** kholein.\n2. Yahan aap ki kahani (2 paragraphs), photo ke badges, info boxes, numbers (sirf sach!), journey (timeline), goals aur **CV (PDF)** upload hai.\n3. **Save changes**.',
      en: '**About section:**\n1. Open **About**.\n2. Your story (2 paragraphs), photo badges, info boxes, numbers (true ones only!), journey timeline, goals and **CV (PDF)** upload.\n3. **Save changes**.' },
    { id: 'settings', go: 'settings',
      keys: ['google', 'seo', 'site title', 'description', 'footer', 'share image', 'tab name', 'گوگل', 'गूगल'],
      ru: '**Google, website ka naam, footer:** **Site settings** kholein: logo text, website title (browser tab aur Google), Google description, share image (WhatsApp/Facebook preview) aur footer text. Phir **Save changes**.',
      en: '**Google, site name, footer:** open **Site settings**: logo text, website title, Google description, share image and footer text. Then **Save changes**.' },
    { id: 'form', go: 'contact',
      keys: ['contact form', 'form', 'message inbox', 'formspree', 'messages', 'فارم', 'फॉर्म'],
      ru: '**Contact form:** abhi "Send Message" visitor ki email app kholta hai (message pehle se likha hota hai). Messages seedha inbox mein chahiye to **formspree.io** par free form banayein aur uska link **Contact & social → Contact form** mein paste karein.',
      en: '**Contact form:** right now "Send Message" opens the visitor\'s email app. For messages straight to your inbox, create a free form on **formspree.io** and paste its link in **Contact & social → Contact form**.' },
    { id: 'ai-setup', go: '',
      keys: ['gemini', 'api key', 'ai connect', 'smart', 'asli ai', 'real ai', 'chatgpt', 'جیمنی', 'जेमिनी'],
      ru: '**Asli AI (Gemini) chalana, free:**\n1. **aistudio.google.com/apikey** kholein (Google account se login).\n2. **Create API key** dabayein aur key copy karein (AIza… se shuru hoti hai).\n3. Is chat ke upar **⚙ (settings)** dabayein, key paste karein, **Save** karein.\nPhir main har sawal samjhunga, Urdu likhai mein bhi.',
      en: '**Turn on the real AI (Gemini), free:**\n1. Open **aistudio.google.com/apikey** (log in with Google).\n2. Click **Create API key** and copy it (starts with AIza…).\n3. Click **⚙ (settings)** at the top of this chat, paste the key and **Save**.' },
    { id: 'logout', go: '',
      keys: ['logout', 'log out', 'sign out', 'bahar', 'لاگ آؤٹ', 'लॉगआउट'],
      ru: '**Log out:** baayein menu ke bilkul neeche **Log out** dabayein. Login 8 ghante baad khud bhi khatam ho jata hai.',
      en: '**Log out:** click **Log out** at the bottom of the left menu. A login also ends by itself after 8 hours.' },
    { id: 'help', go: '',
      keys: ['help', 'what can you do', 'madad', 'kya kar sakte', 'samajh nahi', 'kuch samajh', 'مدد', 'मदद'],
      ru: 'Main Admin Panel ke har kaam mein madad karta hun. Mujh se poochein, jaise:\n• "Naya project kaise daalun?"\n• "Instagram reel ka link kahan lagaun?"\n• "Service ki qeemat kaise badlun?"\n• "Profile photo kaise badlun?"\n• "Password kaise badlun?"\n• "Website live kaise karun?"',
      en: 'I help with everything in the Admin Panel. Ask me e.g. "How do I add a project?", "Where do I paste an Instagram link?", "How do I change a price?", "How do I change my photo?", "How do I change the password?", "How do I put the site online?"' }
  ];

  var SECTION_NAMES = { dashboard: 'Dashboard', home: 'Home page', about: 'About', services: 'Services & prices', projects: 'Portfolio projects', backup: 'Backup & restore',
    awards: 'Awards & achievements', reviews: 'Client reviews', contact: 'Contact & social',
    theme: 'Colour theme', images: 'All images', settings: 'Site settings', account: 'Account & password' };

  function normText(t) { return ' ' + String(t || '').toLowerCase().replace(/[?!.,،؟।:;"'()]/g, ' ').replace(/\s+/g, ' ') + ' '; }
  function isEnglish(t) {
    if (/[؀-ۿऀ-ॿ]/.test(t)) return false;
    var s = normText(t);
    var ur = (s.match(/ (kaise|kese|kaisay|kya|kia|kahan|kahaan|karun|karoon|karna|karein|hai|hain|mein|main|ko|ki|ka|ke|nahi|nhi|kyun|kab|batao|bataen|chahiye|sakta|sakti|apna|apni|mujhe|mera|meri) /g) || []).length;
    var en = (s.match(/ (how|what|where|why|when|can|do|does|i|my|the|is|to|change|add|please|which) /g) || []).length;
    return en > ur;
  }
  function builtIn(q) {
    var s = normText(q);
    var best = null, bestScore = 0;
    KB.forEach(function (e) {
      var score = 0;
      e.keys.forEach(function (k) {
        var kk = k.toLowerCase();
        if (s.indexOf(' ' + kk + ' ') !== -1) score += 3 + kk.length / 10;
        else if (s.indexOf(kk) !== -1) score += 1.5 + kk.length / 12;
      });
      if (score > bestScore) { bestScore = score; best = e; }
    });
    var en = isEnglish(q);
    if (!best || bestScore < 1.5) {
      return { text: en
        ? "Sorry, I didn't understand that. Try asking about projects, spreadsheet projects, video links, services, prices, pictures, contact, theme, password or going live." + (aiStatus.configured ? '' : '\n\nTip: connect the free Gemini AI (⚙ at the top) and I can answer any question.')
        : 'Maaf kijiye, ye sawal main samajh nahi saka. Projects, video, link, services, qeemat, tasveer, contact, theme, password ya website live karne ke baare mein poochein.' + (aiStatus.configured ? '' : '\n\nTip: upar ⚙ se free **Gemini AI** jor dein, phir main har sawal samajh lunga (Urdu likhai mein bhi).'),
        go: '' };
    }
    return { text: en ? best.en : best.ru, go: best.go };
  }

  /* ---------------- AI (Gemini) ---------------- */
  function guideText() {
    return KB.filter(function (e) { return e.id !== 'help'; }).map(function (e) { return '### ' + e.id + (e.go ? ' (section: ' + e.go + ')' : '') + '\n' + e.en; }).join('\n\n');
  }
  function contextText() {
    var b = B(); var st = b ? b.state() : {};
    var c = st.content || {};
    var n = function (p) { try { return p().length; } catch (e) { return 0; } };
    return [
      'Mode: ' + (st.demo ? 'DEMO (opened on the computer; changes saved only in this browser)' : 'LIVE (changes go live on the website when saved)'),
      'Section open now: ' + (SECTION_NAMES[st.section] || st.section || ''),
      'Using default password: ' + (st.isDefault ? 'yes (remind to change it)' : 'no'),
      'Theme: ' + ((c.settings && c.settings.theme) || ''),
      'Counts: projects ' + n(function () { return c.projects.items; }) + ', services ' + n(function () { return c.services.items; }) +
        ', awards ' + n(function () { return c.awards.items; }) + ', reviews ' + n(function () { return c.testimonials.items; }),
      'Unsaved changes: ' + (st.dirty ? 'yes' : 'no')
    ].join('\n');
  }
  function systemPrompt() {
    return 'You are the friendly helper inside the Admin Panel of a personal portfolio website (web developer & project maker: websites and spreadsheet projects). ' +
      'The owner is not technical. Help him use THIS Admin Panel and his website: explain where to click, step by step, short and simple.\n\n' +
      'LANGUAGE: Reply in the language and script of his last message. Urdu in Urdu script (اردو) -> reply in Urdu script. ' +
      'Hindi/Devanagari script or Roman Urdu (Urdu in Latin letters) -> reply in Roman Urdu. English -> English. Keep button and section names in English exactly as written below.\n\n' +
      'FORMAT: short answers, numbered steps, **bold** for buttons/sections. When the answer is about a section, add a token like [[go:projects]] at the end ' +
      '(allowed: dashboard, home, about, services, projects, awards, reviews, contact, theme, images, settings, account). ' +
      'Never ask for or repeat passwords or API keys. If you are not sure something exists in this Admin Panel, say so instead of inventing it. ' +
      'You can also answer general questions about web design, writing project descriptions, portfolio tips, Excel/Google Sheets and social media, briefly.\n\n' +
      'ADMIN PANEL SECTIONS: Dashboard, Home page, About, Services & prices, Portfolio projects (categories: Website, Spreadsheet Project), Awards & achievements, Client reviews, Contact & social, Colour theme, All images, Site settings, Account & password. ' +
      'Top right: "Save changes" (or Ctrl+S). Colour theme saves by itself. A project\'s "Video or preview" link (YouTube, Instagram, TikTok, Vimeo, Facebook, Google Drive, Google Sheets, .mp4) shows inside the website; "Live link" adds a button to the original.\n\n' +
      'HOW-TO GUIDE:\n' + guideText() + '\n\nCURRENT STATE:\n' + contextText();
  }

  function demoKey() { try { return localStorage.getItem('adminGeminiKey') || ''; } catch (e) { return ''; } }
  function demoModel() { try { return localStorage.getItem('adminGeminiModel') || DEFAULT_MODEL; } catch (e) { return DEFAULT_MODEL; } }

  var GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models/';
  var FALLBACK_MODELS = ['gemini-flash-latest', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-flash-lite-latest'];
  function geminiBody() {
    return {
      systemInstruction: { parts: [{ text: systemPrompt() }] },
      contents: history.slice(-12).map(function (m) { return { role: m.role, parts: [{ text: m.text }] }; }),
      generationConfig: { temperature: 0.4, maxOutputTokens: 900 }
    };
  }
  // demo mode only: the browser talks to Gemini directly (key kept in this browser)
  function askGeminiDirect() {
    var key = demoKey();
    var models = [demoModel()].concat(FALLBACK_MODELS.filter(function (m) { return m !== demoModel(); }));
    var body = JSON.stringify(geminiBody());
    function attempt(i) {
      if (i >= models.length) return Promise.reject({ message: 'No Gemini model answered. Check the key in ⚙ settings.' });
      return fetch(GEMINI + encodeURIComponent(models[i]) + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: body
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (r.status === 404) return attempt(i + 1);
          if (!r.ok) throw { message: aiError(r.status, d) };
          return extract(d);
        });
      }, function () { throw { message: 'Could not reach Gemini. Check your internet connection.' }; });
    }
    return attempt(0);
  }
  function extract(d) {
    var parts = (((d.candidates || [])[0] || {}).content || {}).parts || [];
    var t = parts.map(function (p) { return p.text || ''; }).join('').trim();
    if (!t) throw { message: 'Gemini gave an empty answer. Please ask again.' };
    return t;
  }
  function aiError(status, d) {
    var m = (d && d.error && d.error.message) || '';
    if (status === 400 && /api key/i.test(m)) return 'The Gemini key is not valid (key sahi nahi hai). Check it in ⚙ settings.';
    if (status === 403) return 'The Gemini key is not allowed (key band hai). Create a new key at aistudio.google.com/apikey.';
    if (status === 429) return 'Gemini free limit reached for now (free limit poori ho gayi). Please wait a minute and try again.';
    return 'Gemini error (' + status + ')' + (m ? ': ' + m.slice(0, 120) : '');
  }
  function askAI() {
    var b = B();
    if (b.state().demo) return askGeminiDirect();
    return b.api('ai.php', { method: 'POST', json: { action: 'chat', system: systemPrompt(), messages: history.slice(-12) } })
      .then(function (d) { return d.text; });
  }

  /* ---------------- UI ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // tiny safe markdown: **bold**, `code`, lists, line breaks, [[go:section]] buttons
  function render(text) {
    var gos = [];
    var t = String(text || '').replace(/\[\[go:([a-z]+)\]\]/gi, function (_, s) { s = s.toLowerCase(); if (SECTION_NAMES[s] && gos.indexOf(s) === -1) gos.push(s); return ''; });
    var html = esc(t.trim())
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    var lines = html.split('\n'), out = [], list = null;
    lines.forEach(function (l) {
      var m = l.match(/^\s*(\d+)[.)]\s+(.*)$/), b = l.match(/^\s*[•\-*]\s+(.*)$/);
      if (m || b) {
        var type = m ? 'ol' : 'ul';
        if (!list || list.type !== type) { if (list) out.push('</' + list.type + '>'); list = { type: type }; out.push('<' + type + '>'); }
        out.push('<li>' + (m ? m[2] : b[1]) + '</li>');
      } else {
        if (list) { out.push('</' + list.type + '>'); list = null; }
        out.push(l.trim() ? '<p>' + l + '</p>' : '');
      }
    });
    if (list) out.push('</' + list.type + '>');
    return { html: out.join(''), gos: gos };
  }

  var root, msgs, input, sendBtn, modeBadge, settingsView, chatView;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function addMsg(role, text, go) {
    var wrap = el('div', 'ai-msg ai-msg--' + role);
    var bubble = el('div', 'ai-bubble');
    if (role === 'user') bubble.textContent = text;
    else {
      var r = render(text);
      bubble.innerHTML = r.html;
      var gos = r.gos.slice();
      if (go && gos.indexOf(go) === -1) gos.unshift(go);
      if (gos.length) {
        var row = el('div', 'ai-go');
        gos.forEach(function (g) {
          var b = el('button', 'ai-go__btn'); b.type = 'button';
          b.textContent = 'Open ' + SECTION_NAMES[g] + ' →';
          b.addEventListener('click', function () { B().go(g); if (window.innerWidth < 760) toggle(false); });
          row.appendChild(b);
        });
        bubble.appendChild(row);
      }
    }
    bubble.setAttribute('dir', 'auto');
    wrap.appendChild(bubble);
    msgs.appendChild(wrap);
    msgs.scrollTop = msgs.scrollHeight;
    return wrap;
  }
  function typing(on) {
    var t = msgs.querySelector('.ai-typing');
    if (on && !t) { t = el('div', 'ai-msg ai-msg--model ai-typing', '<div class="ai-bubble"><span></span><span></span><span></span></div>'); msgs.appendChild(t); msgs.scrollTop = msgs.scrollHeight; }
    if (!on && t) t.remove();
  }

  var busy = false;
  function send(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    input.value = ''; autoGrow();
    addMsg('user', text);
    history.push({ role: 'user', text: text });
    var useAI = aiStatus.configured;
    if (!useAI) {
      var a = builtIn(text);
      setTimeout(function () { addMsg('model', a.text, a.go); history.push({ role: 'model', text: a.text }); }, 250);
      return;
    }
    busy = true; sendBtn.disabled = true; typing(true);
    askAI().then(function (t) {
      typing(false); addMsg('model', t); history.push({ role: 'model', text: t });
    }).catch(function (x) {
      typing(false);
      var a = builtIn(text);
      var note = '⚠ ' + ((x && x.message) || 'AI is not available right now.') + '\n\n';
      addMsg('model', note + a.text, a.go);
      history.push({ role: 'model', text: a.text });
    }).then(function () { busy = false; sendBtn.disabled = false; input.focus(); });
  }

  var CHIPS = ['Naya project kaise daalun?', 'Instagram reel ka link kahan lagaun?', 'Service ki qeemat kaise badlun?', 'Profile photo kaise badlun?', 'Password kaise badlun?', 'Website live kaise karun?'];
  function welcome() {
    msgs.innerHTML = '';
    addMsg('model', 'Assalam o Alaikum! 👋 Main aap ka **Admin Panel assistant** hun.\nJo bhi samajh na aaye, mujh se **Roman Urdu, اردو, हिंदी ya English** mein poochein.' +
      (aiStatus.configured ? '\n\n✓ **Gemini AI** juda hua hai: main har sawal samajh sakta hun.' : '\n\nAbhi main **built-in help** se jawab deta hun. Har sawal samajhne ke liye upar **⚙** se free Gemini AI jor sakte hain.'));
    var chips = el('div', 'ai-chips');
    CHIPS.forEach(function (c) { var b = el('button', 'ai-chip'); b.type = 'button'; b.textContent = c; b.addEventListener('click', function () { send(c); }); chips.appendChild(b); });
    msgs.appendChild(chips);
  }
  function updateBadge() {
    modeBadge.textContent = aiStatus.configured ? 'Gemini AI ✓' : 'Built-in help';
    modeBadge.className = 'ai-badge' + (aiStatus.configured ? ' is-ai' : '');
  }

  /* ---------- settings (connect Gemini) ---------- */
  function showSettings(on) {
    settingsView.hidden = !on; chatView.hidden = on;
    if (on) buildSettings();
  }
  function buildSettings() {
    var demo = B().state().demo;
    settingsView.innerHTML =
      '<div class="ai-set">' +
        '<h3>Connect the free Gemini AI</h3>' +
        '<p>With Gemini I understand any question (also in Urdu script). Without it I still help with the built-in guide.</p>' +
        '<ol><li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> and log in with Google.</li>' +
        '<li>Click <strong>Create API key</strong> and copy it (it starts with <code>AIza</code>).</li>' +
        '<li>Paste it below and click <strong>Save</strong>.</li></ol>' +
        '<p class="ai-set__status">' + (aiStatus.configured ? '✓ Connected' + (aiStatus.last4 ? ' (key …' + esc(aiStatus.last4) + ')' : '') : 'Not connected yet.') + '</p>' +
        '<label class="field"><span>Gemini API key</span><input type="password" id="aiKey" autocomplete="off" placeholder="' + (aiStatus.configured ? 'Paste a new key to replace it' : 'AIza…') + '"></label>' +
        '<label class="field"><span>Model (leave as it is)</span><input type="text" id="aiModel" value="' + esc(aiStatus.model || DEFAULT_MODEL) + '"></label>' +
        '<p class="field__help">' + (demo ? 'Demo mode: the key is kept only in this browser on this computer.' : 'The key is stored safely on your server. It is never shown on your website.') + ' Gemini\'s free plan has a daily limit; that is plenty for asking questions.</p>' +
        '<p class="form-error" id="aiErr"></p>' +
        '<div class="ai-set__btns"><button type="button" class="btn btn--primary btn--sm" id="aiSave">Save</button>' +
        (aiStatus.configured ? '<button type="button" class="btn btn--danger btn--sm" id="aiRemove">Remove key</button>' : '') +
        '<button type="button" class="btn btn--ghost btn--sm" id="aiBack">Back to chat</button></div>' +
      '</div>';
    settingsView.querySelector('#aiBack').onclick = function () { showSettings(false); };
    settingsView.querySelector('#aiSave').onclick = function () {
      var key = settingsView.querySelector('#aiKey').value.trim();
      var model = settingsView.querySelector('#aiModel').value.trim() || DEFAULT_MODEL;
      var err = settingsView.querySelector('#aiErr'); err.textContent = '';
      if (!key && !aiStatus.configured) { err.textContent = 'Please paste your Gemini API key.'; return; }
      if (key && !/^[A-Za-z0-9_\-]{20,}$/.test(key)) { err.textContent = 'This does not look like an API key. Copy the whole key from AI Studio.'; return; }
      var btn = settingsView.querySelector('#aiSave'); btn.disabled = true; btn.textContent = 'Checking…';
      saveKey(key, model).then(function () {
        aiStatus.configured = true; aiStatus.model = model; if (key) aiStatus.last4 = key.slice(-4);
        updateBadge(); showSettings(false);
        addMsg('model', '✓ **Gemini AI** connected! Ab mujh se kuch bhi poochein, Urdu likhai mein bhi.');
      }).catch(function (x) { err.textContent = (x && x.message) || 'Could not save.'; })
        .then(function () { btn.disabled = false; btn.textContent = 'Save'; });
    };
    var rm = settingsView.querySelector('#aiRemove');
    if (rm) rm.onclick = function () {
      removeKey().then(function () {
        aiStatus = { configured: false, model: DEFAULT_MODEL, last4: '' };
        updateBadge(); showSettings(false);
        addMsg('model', 'Gemini key hata di. Ab main built-in help se jawab dunga.');
      }).catch(function (x) { settingsView.querySelector('#aiErr').textContent = x.message || 'Could not remove.'; });
    };
  }
  function saveKey(key, model) {
    var b = B();
    if (b.state().demo) {
      if (!key) key = demoKey();
      return testKeyDirect(key, model).then(function () {
        localStorage.setItem('adminGeminiKey', key); localStorage.setItem('adminGeminiModel', model);
      });
    }
    return b.api('ai.php', { method: 'POST', json: { action: 'settings', apiKey: key, model: model } });
  }
  function testKeyDirect(key, model) {
    var prevKey = demoKey(), prevModel = demoModel();
    try { localStorage.setItem('adminGeminiKey', key); localStorage.setItem('adminGeminiModel', model); } catch (e) {}
    var saved = history; history = [{ role: 'user', text: 'Reply with: OK' }];
    return askGeminiDirect().then(function () { history = saved; }, function (x) {
      history = saved;
      try { if (prevKey) localStorage.setItem('adminGeminiKey', prevKey); else localStorage.removeItem('adminGeminiKey'); localStorage.setItem('adminGeminiModel', prevModel); } catch (e) {}
      throw x;
    });
  }
  function removeKey() {
    var b = B();
    if (b.state().demo) { try { localStorage.removeItem('adminGeminiKey'); localStorage.removeItem('adminGeminiModel'); } catch (e) {} return Promise.resolve(); }
    return b.api('ai.php', { method: 'POST', json: { action: 'remove' } });
  }
  function loadStatus() {
    var b = B();
    if (!b) return Promise.resolve();
    if (b.state().demo) {
      aiStatus = { configured: !!demoKey(), model: demoModel(), last4: demoKey().slice(-4) };
      return Promise.resolve();
    }
    return b.api('ai.php').then(function (d) { aiStatus = { configured: !!d.configured, model: d.model || DEFAULT_MODEL, last4: d.last4 || '' }; })
      .catch(function () { aiStatus = { configured: false, model: DEFAULT_MODEL, last4: '' }; });
  }

  /* ---------- build the widget ---------- */
  function autoGrow() { input.style.height = 'auto'; input.style.height = Math.min(120, input.scrollHeight) + 'px'; }
  function toggle(open) {
    var isOpen = typeof open === 'boolean' ? open : root.classList.contains('is-closed');
    root.classList.toggle('is-closed', !isOpen);
    document.getElementById('aiFab').setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (isOpen) setTimeout(function () { input.focus(); }, 60);
  }
  function build() {
    if (document.getElementById('aiAssistant')) return;
    var fab = el('button', 'ai-fab', '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15.5l-1.9-4.6L5.5 9l4.6-1.4z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg><span>AI Assistant</span>');
    fab.id = 'aiFab'; fab.type = 'button'; fab.setAttribute('aria-controls', 'aiAssistant'); fab.setAttribute('aria-expanded', 'false');
    root = el('section', 'ai is-closed');
    root.id = 'aiAssistant'; root.setAttribute('aria-label', 'AI Assistant');
    root.innerHTML =
      '<header class="ai-head"><div class="ai-head__title"><span class="ai-head__icon">✦</span><div><strong>AI Assistant</strong><span class="ai-badge" id="aiBadge"></span></div></div>' +
      '<div class="ai-head__btns"><button type="button" class="icon-btn" id="aiNew" title="New chat" aria-label="New chat">↺</button>' +
      '<button type="button" class="icon-btn" id="aiSettings" title="Connect Gemini AI" aria-label="AI settings">⚙</button>' +
      '<button type="button" class="icon-btn" id="aiClose" title="Close" aria-label="Close">✕</button></div></header>' +
      '<div class="ai-chat" id="aiChatView"><div class="ai-msgs" id="aiMsgs" aria-live="polite"></div>' +
      '<form class="ai-input" id="aiForm"><textarea id="aiText" rows="1" dir="auto" placeholder="Apna sawal likhein… / سوال لکھیں… / Ask a question…" aria-label="Your question"></textarea>' +
      '<button type="submit" class="ai-send" id="aiSend" aria-label="Send"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg></button></form></div>' +
      '<div class="ai-settings" id="aiSettingsView" hidden></div>';
    document.body.appendChild(fab);
    document.body.appendChild(root);
    msgs = root.querySelector('#aiMsgs'); input = root.querySelector('#aiText'); sendBtn = root.querySelector('#aiSend');
    modeBadge = root.querySelector('#aiBadge'); settingsView = root.querySelector('#aiSettingsView'); chatView = root.querySelector('#aiChatView');
    fab.addEventListener('click', function () { toggle(); });
    root.querySelector('#aiClose').addEventListener('click', function () { toggle(false); fab.focus(); });
    root.querySelector('#aiSettings').addEventListener('click', function () { showSettings(settingsView.hidden); });
    root.querySelector('#aiNew').addEventListener('click', function () { history = []; showSettings(false); welcome(); });
    root.querySelector('#aiForm').addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input.value); } });
    input.addEventListener('input', autoGrow);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !root.classList.contains('is-closed') && document.getElementById('dialog').hidden) toggle(false); });
    updateBadge();
    welcome();
  }

  // Started by the Admin Panel after login; hidden again on log out
  window.AdminAssistant = {
    start: function () {
      build();
      document.getElementById('aiFab').hidden = false;
      loadStatus().then(function () { updateBadge(); if (!history.length) welcome(); });
    },
    stop: function () {
      var f = document.getElementById('aiFab'); if (f) f.hidden = true;
      if (root) { root.classList.add('is-closed'); history = []; }
    },
    _builtIn: builtIn
  };
})();
