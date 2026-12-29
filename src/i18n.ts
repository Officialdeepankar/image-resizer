export type Lang = 'en' | 'hi';

export const DEFAULT_DOCUMENT_TITLE = 'Image Resizer — Presets, Crop → Resize & Custom Resize';

const LANG_STORAGE_KEY = 'image-resizer:lang';

const HI: Record<string, string> = Object.fromEntries([
  [DEFAULT_DOCUMENT_TITLE, 'इमेज रीसाइज़र — प्रीसेट, क्रॉप → साइज़ बदलें और कस्टम रीसाइज़'],
  ['Image Resizer', 'इमेज रीसाइज़र'],
  [
    'Photo & document resizing for Aadhaar, PAN, Passport, Driving Licence, IBPS and any custom KB size — free and private on your device.',
    'आधार, PAN, पासपोर्ट, ड्राइविंग लाइसेंस, IBPS और किसी भी कस्टम KB साइज़ के लिए फ़ोटो और दस्तावेज़ का साइज़ बदलें — मुफ़्त और आपके डिवाइस पर सुरक्षित।',
  ],
  ['100% in-browser · Nothing uploaded', '100% ब्राउज़र में · कुछ भी अपलोड नहीं होता'],
  ['Choose a resize mode', 'रीसाइज़ मोड चुनें'],
  ['Presets', 'प्रीसेट'],
  [
    'Ready-made rules for IBPS, SSC, Railway RRB, Army, Aadhaar, PAN, Passport, DL and more. Pixels, KB and DPI are set for you.',
    'IBPS, SSC, रेलवे RRB, आर्मी, आधार, PAN, पासपोर्ट, DL आदि के लिए तैयार नियम। पिक्सेल, KB और DPI पहले से सेट हैं।',
  ],
  ['Best for: one customer’s form photo / signature', 'एक ग्राहक के फ़ॉर्म की फ़ोटो / हस्ताक्षर के लिए बेहतर'],
  ['Crop → Resize', 'क्रॉप → रीसाइज़'],
  [
    'Crop many images yourself to any shape. Crops already inside your KB range skip resizing.',
    'कई तस्वीरों को अपनी पसंद के आकार में क्रॉप करें। KB सीमा के भीतर की क्रॉप की गई तस्वीरों का साइज़ फिर से नहीं बदलेगा।',
  ],
  ['Best for: cropping batches before resizing', 'रीसाइज़ से पहले कई तस्वीरों को क्रॉप करने के लिए बेहतर'],
  ['Custom Resize', 'कस्टम रीसाइज़'],
  [
    'Type your own KB limit and pixel size, resize up to 50 images at once. No cropping needed.',
    'अपनी KB सीमा और पिक्सेल आकार दर्ज करें और एक बार में 50 तस्वीरों तक का साइज़ बदलें। क्रॉप करने की ज़रूरत नहीं।',
  ],
  ['Best for: any specific KB / pixel target', 'किसी खास KB / पिक्सेल लक्ष्य के लिए बेहतर'],
  ['Presets — official sizes applied automatically', 'प्रीसेट — आधिकारिक आकार अपने आप लागू होते हैं'],
  ['Crop → Resize — crop batches, resize only what needs it', 'क्रॉप → रीसाइज़ — कई तस्वीरें क्रॉप करें, सिर्फ़ ज़रूरत वाली तस्वीरों का साइज़ बदलें'],
  ['Custom Resize — your own KB and pixel limits, no cropping', 'कस्टम रीसाइज़ — अपनी KB और पिक्सेल सीमा चुनें, क्रॉप करने की ज़रूरत नहीं'],
  ['Selected', 'चयनित'],
  ['Selected', 'चयनित'],
  ['Step 1 — Choose profile', 'चरण 1 — प्रोफ़ाइल चुनें'],
  ['Step 1 · Choose profile', 'चरण 1 · प्रोफ़ाइल चुनें'],
  ['Step 2 — Customer name', 'चरण 2 — ग्राहक का नाम'],
  ['Step 2 · Customer name', 'चरण 2 · ग्राहक का नाम'],
  ['Step 3 — Process & preview', 'चरण 3 — साइज़ बदलें और देखें'],
  ['Step 3 · Process & preview', 'चरण 3 · साइज़ बदलें और देखें'],
  ['Step 4 — Download', 'चरण 4 — डाउनलोड करें'],
  ['Step 4 · Download', 'चरण 4 · डाउनलोड करें'],
  ['Preset profiles', 'प्रीसेट प्रोफ़ाइल'],
  ['Choose exam or document', 'परीक्षा या दस्तावेज़ चुनें'],
  ['Preset category', 'प्रीसेट श्रेणी'],
  ['Select preset profile', 'प्रीसेट प्रोफ़ाइल चुनें'],
  ['Show all preset tiles', 'सभी प्रीसेट दिखाएँ'],
  ['Filter presets by category', 'श्रेणी के अनुसार प्रीसेट छाँटें'],
  ['All presets', 'सभी प्रीसेट'],
  ['PAN', 'PAN'],
  ['Aadhaar & ID cards', 'आधार और आईडी कार्ड'],
  ['Passport, DL, Voter', 'पासपोर्ट, ड्राइविंग लाइसेंस, वोटर आईडी'],
  ['Exams & photo', 'परीक्षा और फ़ोटो'],
  ['Exam & recruitment', 'परीक्षा और भर्ती'],
  ['ID cards & docs', 'आईडी कार्ड और दस्तावेज़'],
  ['Passport / DL / Voter', 'पासपोर्ट / ड्राइविंग लाइसेंस / वोटर आईडी'],
  ['Photo + Signature', 'फ़ोटो और हस्ताक्षर'],
  ['Photo only', 'केवल फ़ोटो'],
  ['Signature only', 'केवल हस्ताक्षर'],
  ['Single image / scan', 'एकल तस्वीर / स्कैन'],
  ['Photograph + Signature', 'फ़ोटो + हस्ताक्षर'],
  ['Photograph', 'फ़ोटो'],
  ['Signature', 'हस्ताक्षर'],
  ['Signature (white paper preferred)', 'हस्ताक्षर (सफ़ेद कागज़ बेहतर)'],
  ['Signature / thumb', 'हस्ताक्षर / अंगूठा छाप'],
  ['Left thumb impression', 'बायाँ अंगूठा छाप'],
  ['Thumb impression', 'अंगूठा छाप'],
  ['Handwritten declaration', 'हस्तलिखित घोषणा'],
  ['Passport bio page', 'पासपोर्ट बायो पेज'],
  ['Document scan', 'दस्तावेज़ स्कैन'],
  ['Document / ID scan', 'दस्तावेज़ / आईडी स्कैन'],
  ['Supporting document', 'सहायक दस्तावेज़'],
  ['Single photo', 'एक फ़ोटो'],
  ['Photo', 'फ़ोटो'],
  ['Signature and photo', 'हस्ताक्षर और फ़ोटो'],
  ['IBPS PO / Clerk / SO', 'IBPS PO / Clerk / SO'],
  ['IBPS RRB (Office Assistant / Officer)', 'IBPS RRB (ऑफिस असिस्टेंट / ऑफिसर)'],
  ['SBI Clerk / PO / SO', 'SBI Clerk / PO / SO'],
  ['SSC (CGL / CHSL / MTS / CPO)', 'SSC (CGL / CHSL / MTS / CPO)'],
  ['SSC CGL / CHSL / MTS', 'SSC CGL / CHSL / MTS'],
  ['Railway RRB (NTPC / Group D / ALP)', 'रेलवे RRB (NTPC / Group D / ALP)'],
  ['RRB NTPC / Group D / ALP', 'RRB NTPC / Group D / ALP'],
  ['Army Agniveer (SSE / GS / Tech / Clerk)', 'आर्मी अग्निवीर (SSE / GS / Tech / Clerk)'],
  ['Army Agniveer Recruitment', 'आर्मी अग्निवीर भर्ती'],
  ['Indian Army Agniveer', 'भारतीय सेना अग्निवीर'],
  ['UPSC Civil Services (Prelims / Mains)', 'UPSC सिविल सेवा (प्रिलिम्स / मेन्स)'],
  ['UPSC Civil Services', 'UPSC सिविल सेवा'],
  ['State PSC / Police / Teacher Exams', 'राज्य PSC / पुलिस / शिक्षक परीक्षाएँ'],
  ['State PSC / Police', 'राज्य PSC / पुलिस'],
  ['NEET UG / JEE Main', 'NEET UG / JEE मेन'],
  ['NEET UG', 'NEET UG'],
  ['JEE Main / Advanced', 'JEE मेन / एडवांस्ड'],
  ['CTET / State TET', 'CTET / राज्य TET'],
  ['Teaching Eligibility (CTET / TET)', 'शिक्षक पात्रता (CTET / TET)'],
  ['CUET UG / PG', 'CUET UG / PG'],
  ['Common University Entrance (CUET)', 'सामान्य विश्वविद्यालय प्रवेश (CUET)'],
  ['GATE', 'GATE'],
  ['Graduate Aptitude Test (GATE)', 'स्नातक योग्यता परीक्षा (GATE)'],
  ['Aadhaar Card', 'आधार कार्ड'],
  ['UIDAI Aadhaar', 'UIDAI आधार'],
  ['UIDAI Aadhaar Update / Download', 'UIDAI आधार अपडेट / डाउनलोड'],
  ['Aadhaar Update', 'आधार अपडेट'],
  ['PAN Card (Form 49A)', 'पैन कार्ड (Form 49A)'],
  ['PAN Card Application', 'पैन कार्ड आवेदन'],
  ['NSDL / Protean PAN (Form 49A)', 'NSDL / Protean PAN (Form 49A)'],
  ['PAN Photo', 'पैन फ़ोटो'],
  ['PAN Signature', 'पैन हस्ताक्षर'],
  ['Passport Seva (Fresh / Renewal)', 'पासपोर्ट सेवा (नया / नवीनीकरण)'],
  ['Passport Seva', 'पासपोर्ट सेवा'],
  ['Indian Passport Application', 'भारतीय पासपोर्ट आवेदन'],
  ['Passport Photo', 'पासपोर्ट फ़ोटो'],
  ['Driving Licence (Sarathi)', 'ड्राइविंग लाइसेंस (सारथी)'],
  ['Driving Licence (Sarathi / Parivahan)', 'ड्राइविंग लाइसेंस (सारथी / परिवहन)'],
  ['Parivahan Driving Licence', 'परिवहन ड्राइविंग लाइसेंस'],
  ['Voter ID (Form 6 / EPIC)', 'वोटर आईडी (Form 6 / EPIC)'],
  ['Voter ID (EPIC / Form 6)', 'वोटर आईडी (EPIC / Form 6)'],
  ['Election Commission Voter ID', 'निर्वाचन आयोग वोटर आईडी'],
  ['Aadhaar document scan and photo upload', 'आधार दस्तावेज़ स्कैन और फ़ोटो अपलोड'],
  ['Official photo and signature slots for IBPS PO, Clerk and Specialist Officer forms. Keeps dimensions exact (200×230 and 140×60 px) and KB ranges inside bank limits, with clean-paper signature enhancement. Also includes the IBPS RRB 50–100 KB variant.', 'IBPS PO, Clerk और Specialist Officer फ़ॉर्म के लिए आधिकारिक फ़ोटो और हस्ताक्षर स्लॉट। सटीक आयाम (200×230 और 140×60 px) और बैंक सीमा के अंदर KB रखता है, साथ ही कागज़ के दाग साफ़ करने वाली सुधार प्रणाली। इसमें IBPS RRB 50–100 KB विकल्प भी शामिल है।'],
  ['SSC online one-time registration photo (20–50 KB) and scanned signature (10–20 KB) at 300 DPI with strict pixel rules: photo 200 × 230 px (709 × 236 px wide option) and signature 140 × 60 px (413 × 236 px option).', 'SSC ऑनलाइन वन-टाइम रजिस्ट्रेशन फ़ोटो (20–50 KB) और स्कैन किया हस्ताक्षर (10–20 KB), 300 DPI पर सटीक पिक्सेल नियमों के साथ: फ़ोटो 200 × 230 px (709 × 236 px चौड़ा विकल्प) और हस्ताक्षर 140 × 60 px (413 × 236 px विकल्प)।'],
  ['Railway Recruitment Board NTPC, Group D and ALP photo (30–70 KB notification range; many notices accept 30–49 KB) and signature (10–40 KB notification range; 20–49 KB strict), 300 DPI.', 'रेलवे भर्ती बोर्ड NTPC, Group D और ALP फ़ोटो (30–70 KB नोटिफिकेशन सीमा; कई नोटिस में 30–49 KB) और हस्ताक्षर (10–40 KB नोटिफिकेशन सीमा; 20–49 KB सख्त), 300 DPI।'],
  ['Join Indian Army Agniveer portal photograph and signature in the official 276 × 354 px and 276 × 118 px sizes. Choose the 5–20 KB or 20–50 KB option shown on your recruitment notice.', 'Join Indian Army अग्निवीर पोर्टल के लिए आधिकारिक 276 × 354 px और 276 × 118 px आकार में फ़ोटो और हस्ताक्षर। अपने भर्ती नोटिस में दिखाए गए 5–20 KB या 20–50 KB विकल्प चुनें।'],
  ['UPSC OTR photograph (350 × 350 px preferred, min 350 × 350) and signature within official KB limits, 300 DPI.', 'UPSC OTR फ़ोटो (350 × 350 px पसंदीदा, न्यूनतम 350 × 350) और हस्ताक्षर आधिकारिक KB सीमा के भीतर, 300 DPI।'],
  ['UPSC Civil Services OTR photo and signature per official notification sizes and DPI.', 'UPSC सिविल सेवा OTR फ़ोटो और हस्ताक्षर, आधिकारिक नोटिफिकेशन के अनुसार आकार और DPI।'],
  ['Common state PSC, police constable/SI and teacher recruitment photo + signature formats (JPG, strict KB ranges).', 'सामान्य राज्य PSC, पुलिस कांस्टेबल/SI और शिक्षक भर्ती फ़ोटो + हस्ताक्षर फ़ॉर्मेट (JPG, सख्त KB सीमा)।'],
  ['Common state public service, police and teacher exam photo and signature sizes.', 'सामान्य राज्य लोक सेवा, पुलिस और शिक्षक परीक्षा फ़ोटो व हस्ताक्षर आकार।'],
  ['NTA NEET UG and JEE Main postcard-size or standard photograph and signature / thumb impression per latest bulletin.', 'NTA NEET UG और JEE मेन के नवीनतम बुलेटिन के अनुसार पोस्टकार्ड या मानक फ़ोटो और हस्ताक्षर / अंगूठा छाप।'],
  ['NTA NEET UG photograph and signature matching official portal specifications.', 'NTA NEET UG फ़ोटो और हस्ताक्षर, आधिकारिक पोर्टल निर्देशों के अनुसार।'],
  ['NTA JEE Main photograph and signature per official information bulletin.', 'NTA JEE मेन फ़ोटो और हस्ताक्षर, आधिकारिक जानकारी बुलेटिन के अनुसार।'],
  ['CTET and state TET photo and signature upload sizes for teacher eligibility applications.', 'शिक्षक पात्रता आवेदनों के लिए CTET और राज्य TET फ़ोटो व हस्ताक्षर अपलोड आकार।'],
  ['CTET and state teacher eligibility photo and signature presets.', 'CTET और राज्य शिक्षक पात्रता फ़ोटो व हस्ताक्षर प्रीसेट।'],
  ['NTA CUET UG and PG photograph and signature per official NTA bulletin.', 'NTA CUET UG और PG फ़ोटो और हस्ताक्षर, आधिकारिक NTA बुलेटिन के अनुसार।'],
  ['NTA CUET photo and signature upload preset.', 'NTA CUET फ़ोटो और हस्ताक्षर अपलोड प्रीसेट।'],
  ['GATE photograph and signature in official 480 × 640 and 140 × 60 pixel formats.', 'GATE फ़ोटो और हस्ताक्षर, आधिकारिक 480 × 640 और 140 × 60 पिक्सेल प्रारूप में।'],
  ['GATE exam photo and signature upload format.', 'GATE परीक्षा फ़ोटो और हस्ताक्षर अपलोड प्रारूप।'],
  ['Aadhaar enrolment/update supporting documents and UIDAI online upload limits (JPG under 2 MB or strict 50–200 KB).', 'आधार नामांकन/अपडेट सहायक दस्तावेज़ और UIDAI ऑनलाइन अपलोड सीमा (JPG 2 MB से कम या सख्त 50–200 KB)।'],
  ['UIDAI document and photo scan sizes for online update and supporting document upload.', 'ऑनलाइन अपडेट और सहायक दस्तावेज़ अपलोड के लिए UIDAI दस्तावेज़ व फ़ोटो स्कैन आकार।'],
  ['Protean (NSDL) PAN Form 49A online photo (210 × 275 px) and signature (120 × 80 px) under 50 KB, 300 DPI.', 'Protean (NSDL) पैन Form 49A ऑनलाइन फ़ोटो (210 × 275 px) और हस्ताक्षर (120 × 80 px) 50 KB से कम, 300 DPI।'],
  ['Protean e-Gov PAN card photo and signature dimensions and 50 KB limit.', 'Protean e-Gov पैन कार्ड फ़ोटो और हस्ताक्षर आयाम और 50 KB सीमा।'],
  ['Passport Seva online photograph (350 × 350 to 1000 × 1000 px square, under 500 KB) and signature for Indian passport applications.', 'भारतीय पासपोर्ट आवेदन के लिए पासपोर्ट सेवा ऑनलाइन फ़ोटो (350 × 350 से 1000 × 1000 px वर्ग, 500 KB से कम) और हस्ताक्षर।'],
  ['Ministry of External Affairs Passport Seva photo and signature guidelines.', 'विदेश मंत्रालय पासपोर्ट सेवा फ़ोटो और हस्ताक्षर दिशानिर्देश।'],
  ['Sarathi / Parivahan driving licence photo and signature upload limits (commonly up to 100–500 KB JPG).', 'सारथी / परिवहन ड्राइविंग लाइसेंस फ़ोटो और हस्ताक्षर अपलोड सीमा (आम तौर पर 100–500 KB JPG तक)।'],
  ['Ministry of Road Transport Sarathi portal photo and signature requirements.', 'सड़क परिवहन मंत्रालय सारथी पोर्टल फ़ोटो और हस्ताक्षर आवश्यकताएँ।'],
  ['Election Commission Form 6 / Form 6A photograph and supporting document JPG size limits.', 'निर्वाचन आयोग Form 6 / Form 6A फ़ोटो और सहायक दस्तावेज़ JPG साइज़ सीमा।'],
  ['Election Commission of India voter ID photo and document upload limits.', 'भारत निर्वाचन आयोग वोटर आईडी फ़ोटो और दस्तावेज़ अपलोड सीमा।'],
  ['Photo: 200 × 230 px, 20–50 KB (IBPS standard). Signature: 140 × 60 px, 10–20 KB. Optional: RRB 50–100 KB and Extra sharp 280 × 120.', 'फ़ोटो: 200 × 230 px, 20–50 KB (IBPS मानक)। हस्ताक्षर: 140 × 60 px, 10–20 KB। वैकल्पिक: RRB 50–100 KB और अतिरिक्त स्पष्ट 280 × 120।'],
  ['Photo: 200 × 230 px (709 × 236 px option), 20–50 KB. Signature: 140 × 60 px (413 × 236 px option), 10–20 KB. JPG at 300 DPI.', 'फ़ोटो: 200 × 230 px (709 × 236 px विकल्प), 20–50 KB। हस्ताक्षर: 140 × 60 px (413 × 236 px विकल्प), 10–20 KB। JPG, 300 DPI।'],
  ['Photo: 413 × 531 px (or 200 × 230 px option), 30–70 KB (30–49 KB strict option). Signature: 140 × 60 px, 20–40 KB (10–40 KB option). JPG, 300 DPI.', 'फ़ोटो: 413 × 531 px (या 200 × 230 px विकल्प), 30–70 KB (30–49 KB सख्त विकल्प)। हस्ताक्षर: 140 × 60 px, 20–40 KB (10–40 KB विकल्प)। JPG, 300 DPI।'],
  ['Photo: 276 × 354 px, 5–20 KB or 20–50 KB (pick per notice). Signature: 276 × 118 px, 5–10 KB. JPG, 300 DPI.', 'फ़ोटो: 276 × 354 px, 5–20 KB या 20–50 KB (नोटिस के अनुसार चुनें)। हस्ताक्षर: 276 × 118 px, 5–10 KB। JPG, 300 DPI।'],
  ['Photo: 350 × 350 px, 20–300 KB (under 300 KB strict). Signature: 350 × 350 px (square pad) or 200 × 100 px, under 200 KB. JPG, 300 DPI.', 'फ़ोटो: 350 × 350 px, 20–300 KB (300 KB से कम सख्त)। हस्ताक्षर: 350 × 350 px (वर्ग पैड) या 200 × 100 px, 200 KB से कम। JPG, 300 DPI।'],
  ['Photo: 200 × 230 px, 20–50 KB. Signature: 140 × 60 px, 10–20 KB. JPG, 300 DPI.', 'फ़ोटो: 200 × 230 px, 20–50 KB। हस्ताक्षर: 140 × 60 px, 10–20 KB। JPG, 300 DPI।'],
  ['Photo: 200 × 230 px (or 413 × 531 px), 20–50 KB. Signature: 140 × 60 px, 10–20 KB. JPG, 200–300 DPI.', 'फ़ोटो: 200 × 230 px (या 413 × 531 px), 20–50 KB। हस्ताक्षर: 140 × 60 px, 10–20 KB। JPG, 200–300 DPI।'],
  ['Photo: 413 × 531 px or 200 × 230 px, 20–100 KB. Signature: 140 × 60 px, 10–20 KB. JPG, 300 DPI.', 'फ़ोटो: 413 × 531 px या 200 × 230 px, 20–100 KB। हस्ताक्षर: 140 × 60 px, 10–20 KB। JPG, 300 DPI।'],
  ['Photo: 200 × 230 px, 20–50 KB. Signature: 140 × 60 px, 10–20 KB (thumb option available). JPG, 200 DPI.', 'फ़ोटो: 200 × 230 px, 20–50 KB। हस्ताक्षर: 140 × 60 px, 10–20 KB (अंगूठा विकल्प उपलब्ध)। JPG, 200 DPI।'],
  ['Photo: 413 × 531 px, 10–200 KB. Signature: 280 × 120 px, 10–50 KB. JPG, 300 DPI.', 'फ़ोटो: 413 × 531 px, 10–200 KB। हस्ताक्षर: 280 × 120 px, 10–50 KB। JPG, 300 DPI।'],
  ['Photo: 600 × 600 px square, 20–100 KB. Signature: 300 × 150 px, 10–50 KB. JPG, 300 DPI.', 'फ़ोटो: 600 × 600 px वर्ग, 20–100 KB। हस्ताक्षर: 300 × 150 px, 10–50 KB। JPG, 300 DPI।'],
  ['Photo: 350 × 450 px, 20–50 KB. Signature: 200 × 80 px, 10–20 KB. JPG, 300 DPI.', 'फ़ोटो: 350 × 450 px, 20–50 KB। हस्ताक्षर: 200 × 80 px, 10–20 KB। JPG, 300 DPI।'],
  ['Photo: 413 × 531 px, 20–50 KB. Signature: 140 × 60 px, 10–20 KB. JPG, 300 DPI.', 'फ़ोटो: 413 × 531 px, 20–50 KB। हस्ताक्षर: 140 × 60 px, 10–20 KB। JPG, 300 DPI।'],
  ['Photo: 200 × 230 px, 20–50 KB. Signature: 140 × 60 px, 10–20 KB (or left thumb 200 × 150 px). JPG, 300 DPI.', 'फ़ोटो: 200 × 230 px, 20–50 KB। हस्ताक्षर: 140 × 60 px, 10–20 KB (या बायाँ अंगूठा 200 × 150 px)। JPG, 300 DPI।'],
  ['Photo: 480 × 640 px, 5–200 KB (5–100 KB common). Signature: 140 × 60 px, 5–30 KB. JPG, 300 DPI.', 'फ़ोटो: 480 × 640 px, 5–200 KB (5–100 KB सामान्य)। हस्ताक्षर: 140 × 60 px, 5–30 KB। JPG, 300 DPI।'],
  ['Photo: 480 × 640 px, 5–200 KB. Signature: 140 × 60 px, 5–30 KB. JPG, 300 DPI.', 'फ़ोटो: 480 × 640 px, 5–200 KB। हस्ताक्षर: 140 × 60 px, 5–30 KB। JPG, 300 DPI।'],
  ['Photo: 20–50 KB (200–500 KB option). Signature: 10–20 KB (10–40 KB option). JPG, 300 DPI.', 'फ़ोटो: 20–50 KB (200–500 KB विकल्प)। हस्ताक्षर: 10–20 KB (10–40 KB विकल्प)। JPG, 300 DPI।'],
  ['Photo: 5–50 KB (5–100 KB option). Signature: 5–20 KB (5–40 KB option). JPG, 300 DPI.', 'फ़ोटो: 5–50 KB (5–100 KB विकल्प)। हस्ताक्षर: 5–20 KB (5–40 KB विकल्प)। JPG, 300 DPI।'],
  ['Photo: 10–100 KB (up to 500 KB option). Signature: 10–50 KB (10–100 KB option). JPG, 200–300 DPI.', 'फ़ोटो: 10–100 KB (500 KB तक विकल्प)। हस्ताक्षर: 10–50 KB (10–100 KB विकल्प)। JPG, 200–300 DPI।'],
  ['IBPS preset: Photo 200 × 230 px (20–50 KB) · Signature 140 × 60 px or Extra sharp 280 × 120 px (10–20 KB) · JPG, 200 DPI', 'IBPS प्रीसेट: फ़ोटो 200 × 230 px (20–50 KB) · हस्ताक्षर 140 × 60 px या अतिरिक्त स्पष्ट 280 × 120 px (10–20 KB) · JPG, 200 DPI'],
  ['SSC preset: Photo 200 × 230 px (709 × 236 px wide option) 20–50 KB · Signature 140 × 60 px (413 × 236 px option) 10–20 KB · JPG, 300 DPI', 'SSC प्रीसेट: फ़ोटो 200 × 230 px (709 × 236 px चौड़ा विकल्प) 20–50 KB · हस्ताक्षर 140 × 60 px (413 × 236 px विकल्प) 10–20 KB · JPG, 300 DPI'],
  ['RRB preset: Photo 413 × 531 px (200 × 230 px option) 30–70 KB (30–49 KB strict) · Signature 140 × 60 px 20–40 KB (10–40 KB option) · JPG, 300 DPI', 'RRB प्रीसेट: फ़ोटो 413 × 531 px (200 × 230 px विकल्प) 30–70 KB (30–49 KB सख्त) · हस्ताक्षर 140 × 60 px 20–40 KB (10–40 KB विकल्प) · JPG, 300 DPI'],
  ['Army Agniveer preset: Photo 276 × 354 px 5–20 KB or 20–50 KB · Signature 276 × 118 px 5–10 KB · JPG, 300 DPI', 'आर्मी अग्निवीर प्रीसेट: फ़ोटो 276 × 354 px 5–20 KB या 20–50 KB · हस्ताक्षर 276 × 118 px 5–10 KB · JPG, 300 DPI'],
  ['UPSC OTR: Photo 350 × 350 px 20–300 KB · Signature 350 × 350 px (or 200 × 100 px) under 200 KB · JPG, 300 DPI', 'UPSC OTR: फ़ोटो 350 × 350 px 20–300 KB · हस्ताक्षर 350 × 350 px (या 200 × 100 px) 200 KB से कम · JPG, 300 DPI'],
  ['State PSC / Police: Photo 20–50 KB or 20–200 KB · Signature 10–20 KB or 10–40 KB · JPG, 300 DPI', 'राज्य PSC / पुलिस: फ़ोटो 20–50 KB या 20–200 KB · हस्ताक्षर 10–20 KB या 10–40 KB · JPG, 300 DPI'],
  ['NEET UG: Photo 200 × 230 px (or 10–200 KB option) · Signature 10–20 KB (thumb 5–10 KB option) · JPG, 300 DPI', 'NEET UG: फ़ोटो 200 × 230 px (या 10–200 KB विकल्प) · हस्ताक्षर 10–20 KB (अंगूठा 5–10 KB विकल्प) · JPG, 300 DPI'],
  ['JEE Main: Photo 10–200 KB (200 × 230 px to 413 × 531 px) · Signature 10–50 KB (140 × 60 px to 280 × 120 px) · JPG, 300 DPI', 'JEE मेन: फ़ोटो 10–200 KB (200 × 230 px से 413 × 531 px) · हस्ताक्षर 10–50 KB (140 × 60 px से 280 × 120 px) · JPG, 300 DPI'],
  ['CTET / TET: Photo 10–100 KB (200 × 230 px or 413 × 531 px) · Signature 5–30 KB · JPG, 300 DPI', 'CTET / TET: फ़ोटो 10–100 KB (200 × 230 px या 413 × 531 px) · हस्ताक्षर 5–30 KB · JPG, 300 DPI'],
  ['CUET UG/PG: Photo 50–200 KB (10–50 KB option) · Signature 50–200 KB (10–50 KB option) · JPG, 300 DPI', 'CUET UG/PG: फ़ोटो 50–200 KB (10–50 KB विकल्प) · हस्ताक्षर 50–200 KB (10–50 KB विकल्प) · JPG, 300 DPI'],
  ['GATE: Photo 5–200 KB (480 × 640 px) · Signature 5–30 KB (140 × 60 px) · JPG, 300 DPI', 'GATE: फ़ोटो 5–200 KB (480 × 640 px) · हस्ताक्षर 5–30 KB (140 × 60 px) · JPG, 300 DPI'],
  ['Aadhaar: Document 50–200 KB (or under 2 MB) · Photo 20–50 KB · JPG, 200–300 DPI', 'आधार: दस्तावेज़ 50–200 KB (या 2 MB से कम) · फ़ोटो 20–50 KB · JPG, 200–300 DPI'],
  ['PAN Form 49A: Photo 210 × 275 px · Signature 120 × 80 px · Both under 50 KB · JPG, 300 DPI', 'PAN Form 49A: फ़ोटो 210 × 275 px · हस्ताक्षर 120 × 80 px · दोनों 50 KB से कम · JPG, 300 DPI'],
  ['Passport Seva: Photo 350 × 350 px (up to 1000 × 1000 px) under 500 KB · Signature under 100 KB · JPG', 'पासपोर्ट सेवा: फ़ोटो 350 × 350 px (1000 × 1000 px तक) 500 KB से कम · हस्ताक्षर 100 KB से कम · JPG'],
  ['Sarathi DL: Photo under 100 KB (up to 500 KB option) · Signature under 50 KB (up to 100 KB option) · JPG', 'सारथी DL: फ़ोटो 100 KB से कम (500 KB तक विकल्प) · हस्ताक्षर 50 KB से कम (100 KB तक विकल्प) · JPG'],
  ['Voter ID Form 6: Photo under 100 KB (up to 2 MB option) · Signature under 100 KB · JPG', 'वोटर आईडी Form 6: फ़ोटो 100 KB से कम (2 MB तक विकल्प) · हस्ताक्षर 100 KB से कम · JPG'],
  ['Photo + Signature (2 slots)', 'फ़ोटो + हस्ताक्षर (2 स्लॉट)'],
  ['Photo only (1 slot)', 'केवल फ़ोटो (1 स्लॉट)'],
  ['Signature only (1 slot)', 'केवल हस्ताक्षर (1 स्लॉट)'],
  ['Single document / scan (1 slot)', 'एक दस्तावेज़ / स्कैन (1 स्लॉट)'],
  ['2 files: Photo + Signature', '2 फ़ाइलें: फ़ोटो + हस्ताक्षर'],
  ['1 file: Photo only', '1 फ़ाइल: केवल फ़ोटो'],
  ['1 file: Signature only', '1 फ़ाइल: केवल हस्ताक्षर'],
  ['1 file: Single image / scan', '1 फ़ाइल: एकल तस्वीर / स्कैन'],
  ['Standard 200 × 230 px (IBPS)', 'मानक 200 × 230 px (IBPS)'],
  ['IBPS RRB — 50–100 KB', 'IBPS RRB — 50–100 KB'],
  ['Extra sharp 280 × 120 px', 'अतिरिक्त स्पष्ट 280 × 120 px'],
  ['Standard 140 × 60 px (IBPS)', 'मानक 140 × 60 px (IBPS)'],
  ['Standard 200 × 230 px', 'मानक 200 × 230 px'],
  ['Wide 709 × 236 px (SSC landscape)', 'चौड़ा 709 × 236 px (SSC लैंडस्केप)'],
  ['Wide SSC photo (709 × 236 px)', 'चौड़ा SSC फ़ोटो (709 × 236 px)'],
  ['Strict 200 × 230 px', 'सख्त 200 × 230 px'],
  ['Standard 413 × 236 px', 'मानक 413 × 236 px'],
  ['Compact 140 × 60 px', 'कॉम्पैक्ट 140 × 60 px'],
  ['Standard 413 × 531 px (3:4-ish)', 'मानक 413 × 531 px (3:4 के करीब)'],
  ['Portrait 200 × 230 px (IBPS-like)', 'पोर्ट्रेट 200 × 230 px (IBPS जैसा)'],
  ['Strict 30–49 KB (200 × 230 px)', 'सख्त 30–49 KB (200 × 230 px)'],
  ['Strict 30–49 KB (413 × 236 px)', 'सख्त 30–49 KB (413 × 236 px)'],
  ['Notification 30–70 KB (413 × 236 px)', 'नोटिफिकेशन 30–70 KB (413 × 236 px)'],
  ['Standard 413 × 236 px (30–49 KB)', 'मानक 413 × 236 px (30–49 KB)'],
  ['Strict 20–49 KB', 'सख्त 20–49 KB'],
  ['Compact 20–49 KB (140 × 60 px)', 'कॉम्पैक्ट 20–49 KB (140 × 60 px)'],
  ['Standard 20–40 KB (140 × 60 px)', 'मानक 20–40 KB (140 × 60 px)'],
  ['Notification 10–40 KB', 'नोटिफिकेशन 10–40 KB'],
  ['Compact 10–20 KB (140 × 60 px)', 'कॉम्पैक्ट 10–20 KB (140 × 60 px)'],
  ['Standard 5–20 KB', 'मानक 5–20 KB'],
  ['Larger 20–50 KB', 'बड़ा 20–50 KB'],
  ['Standard 5–10 KB', 'मानक 5–10 KB'],
  ['Square 350 × 350 px', 'वर्ग 350 × 350 px'],
  ['Compact 200 × 200 px', 'कॉम्पैक्ट 200 × 200 px'],
  ['Square pad 350 × 350 px', 'वर्ग पैड 350 × 350 px'],
  ['Rectangular 200 × 100 px', 'आयताकार 200 × 100 px'],
  ['Strict under 200 KB', '200 KB से कम सख्त'],
  ['Portrait 200 × 230 px', 'पोर्ट्रेट 200 × 230 px'],
  ['Large 413 × 531 px', 'बड़ा 413 × 531 px'],
  ['Standard 140 × 60 px', 'मानक 140 × 60 px'],
  ['Left thumb 200 × 150 px', 'बायाँ अंगूठा 200 × 150 px'],
  ['Compact thumb 140 × 60 px', 'कॉम्पैक्ट अंगूठा 140 × 60 px'],
  ['Under 200 KB (413 × 531 px)', '200 KB से कम (413 × 531 px)'],
  ['Wide 413 × 531 px (NTA size)', 'चौड़ा 413 × 531 px (NTA आकार)'],
  ['Portrait 200 × 230 px (20–50 KB)', 'पोर्ट्रेट 200 × 230 px (20–50 KB)'],
  ['Standard 200 × 230 px (10–50 KB)', 'मानक 200 × 230 px (10–50 KB)'],
  ['Compact 10–50 KB', 'कॉम्पैक्ट 10–50 KB'],
  ['10–20 KB (140 × 60 px)', '10–20 KB (140 × 60 px)'],
  ['Thumb 5–10 KB', 'अंगूठा 5–10 KB'],
  ['Thumb 140 × 60 px', 'अंगूठा 140 × 60 px'],
  ['Square 600 × 600 px', 'वर्ग 600 × 600 px'],
  ['Compact 300 × 300 px', 'कॉम्पैक्ट 300 × 300 px'],
  ['Standard 300 × 150 px', 'मानक 300 × 150 px'],
  ['Portrait 350 × 450 px', 'पोर्ट्रेट 350 × 450 px'],
  ['Portrait 413 × 531 px', 'पोर्ट्रेट 413 × 531 px'],
  ['Signature 140 × 60 px', 'हस्ताक्षर 140 × 60 px'],
  ['Signature 200 × 80 px', 'हस्ताक्षर 200 × 80 px'],
  ['Left thumb 200 × 150 px (NEET)', 'बायाँ अंगूठा 200 × 150 px (NEET)'],
  ['Postcard 4:6 (600 × 900 px)', 'पोस्टकार्ड 4:6 (600 × 900 px)'],
  ['Strict 480 × 640 px', 'सख्त 480 × 640 px'],
  ['Smaller 240 × 320 px', 'छोटा 240 × 320 px'],
  ['Standard 140 × 60 px (strict)', 'मानक 140 × 60 px (सख्त)'],
  ['Larger 280 × 120 px', 'बड़ा 280 × 120 px'],
  ['Strict 480 × 640 px (5–100 KB)', 'सख्त 480 × 640 px (5–100 KB)'],
  ['Larger 200 KB max (480 × 640 px)', 'बड़ा 200 KB अधिकतम (480 × 640 px)'],
  ['Signature 140 × 60 px (5–30 KB)', 'हस्ताक्षर 140 × 60 px (5–30 KB)'],
  ['Strict 10–20 KB', 'सख्त 10–20 KB'],
  ['IBPS-like 10–20 KB (140 × 60)', 'IBPS जैसा 10–20 KB (140 × 60)'],
  ['SSC-like 20–50 KB', 'SSC जैसा 20–50 KB'],
  ['Strict 5–50 KB', 'सख्त 5–50 KB'],
  ['Wider 5–100 KB', 'चौड़ा 5–100 KB'],
  ['Strict 5–20 KB', 'सख्त 5–20 KB'],
  ['Wider 5–40 KB', 'चौड़ा 5–40 KB'],
  ['Document scan — 50–200 KB', 'दस्तावेज़ स्कैन — 50–200 KB'],
  ['Document scan — under 2 MB', 'दस्तावेज़ स्कैन — 2 MB से कम'],
  ['Photo 200 × 230 px (20–50 KB)', 'फ़ोटो 200 × 230 px (20–50 KB)'],
  ['Official 210 × 275 px (20–50 KB)', 'आधिकारिक 210 × 275 px (20–50 KB)'],
  ['Compact 210 × 275 px (under 20 KB)', 'कॉम्पैक्ट 210 × 275 px (20 KB से कम)'],
  ['Official 120 × 80 px (10–20 KB)', 'आधिकारिक 120 × 80 px (10–20 KB)'],
  ['Compact 120 × 80 px (under 10 KB)', 'कॉम्पैक्ट 120 × 80 px (10 KB से कम)'],
  ['Standard passport square (350 × 350 px)', 'मानक पासपोर्ट वर्ग (350 × 350 px)'],
  ['High-res square (600 × 600 px)', 'हाई-रेस वर्ग (600 × 600 px)'],
  ['Max square (1000 × 1000 px)', 'अधिकतम वर्ग (1000 × 1000 px)'],
  ['White-paper cleanup signature', 'सफ़ेद कागज़ साफ़ करने वाला हस्ताक्षर'],
  ['Strict under 20 KB', '20 KB से कम सख्त'],
  ['Document under 100 KB', '100 KB से कम दस्तावेज़'],
  ['Under 100 KB', '100 KB से कम'],
  ['Under 50 KB', '50 KB से कम'],
  ['Under 500 KB', '500 KB से कम'],
  ['Under 200 KB', '200 KB से कम'],
  ['Under 20 KB', '20 KB से कम'],
  ['Under 30 KB', '30 KB से कम'],
  ['Under 10 KB', '10 KB से कम'],
  ['Under 300 KB', '300 KB से कम'],
  ['Under 1 MB', '1 MB से कम'],
  ['Under 2 MB', '2 MB से कम'],
  ['Max 20 KB', 'अधिकतम 20 KB'],
  ['Max 50 KB', 'अधिकतम 50 KB'],
  ['Max 100 KB', 'अधिकतम 100 KB'],
  ['Max 200 KB', 'अधिकतम 200 KB'],
  ['Max 300 KB', 'अधिकतम 300 KB'],
  ['Max 500 KB', 'अधिकतम 500 KB'],
  ['Max 20 KB · 120 × 80 px', 'अधिकतम 20 KB · 120 × 80 px'],
  ['Max 20 KB · 140 × 60 px', 'अधिकतम 20 KB · 140 × 60 px'],
  ['Max 50 KB · 120 × 80 px', 'अधिकतम 50 KB · 120 × 80 px'],
  ['Max 50 KB · 140 × 60 px', 'अधिकतम 50 KB · 140 × 60 px'],
  ['Max 50 KB · 1400 px', 'अधिकतम 50 KB · 1400 px'],
  ['Max 100 KB · 1400 px', 'अधिकतम 100 KB · 1400 px'],
  ['Max 100 KB · 1600 px', 'अधिकतम 100 KB · 1600 px'],
  ['Max 200 KB · 1400 px', 'अधिकतम 200 KB · 1400 px'],
  ['Max 200 KB · 1600 px', 'अधिकतम 200 KB · 1600 px'],
  ['Max 300 KB · 1654 px', 'अधिकतम 300 KB · 1654 px'],
  ['Max 300 KB · 1600 px', 'अधिकतम 300 KB · 1600 px'],
  ['Max 500 KB · 1600 px', 'अधिकतम 500 KB · 1600 px'],
  ['Max 500 KB · 2000 px', 'अधिकतम 500 KB · 2000 px'],
  ['Max 500 KB · 2000 px (JPG)', 'अधिकतम 500 KB · 2000 px (JPG)'],
  ['Max 2 MB · 1654 px (200 DPI)', 'अधिकतम 2 MB · 1654 px (200 DPI)'],
  ['Under 2 MB · max 1654 px (200 DPI)', '2 MB से कम · अधिकतम 1654 px (200 DPI)'],
  ['Max 1654 px longest side · JPG · 200 DPI · Under 2 MB', 'सबसे बड़ी भुजा अधिकतम 1654 px · JPG · 200 DPI · 2 MB से कम'],
  ['Max 1654 px longest side · JPG · 300 DPI · Under 300 KB', 'सबसे बड़ी भुजा अधिकतम 1654 px · JPG · 300 DPI · 300 KB से कम'],
  ['Max 1654 px longest side · JPG · 300 DPI · Under 100 KB', 'सबसे बड़ी भुजा अधिकतम 1654 px · JPG · 300 DPI · 100 KB से कम'],
  ['Max 1654 px longest side · JPG · 300 DPI · Under 500 KB', 'सबसे बड़ी भुजा अधिकतम 1654 px · JPG · 300 DPI · 500 KB से कम'],
  ['Max 1600 px longest side · JPG · 300 DPI · Under 100 KB', 'सबसे बड़ी भुजा अधिकतम 1600 px · JPG · 300 DPI · 100 KB से कम'],
  ['Max 1600 px longest side · JPG · 300 DPI · Under 500 KB', 'सबसे बड़ी भुजा अधिकतम 1600 px · JPG · 300 DPI · 500 KB से कम'],
  ['Max 2000 px longest side · JPG · 300 DPI · Under 500 KB', 'सबसे बड़ी भुजा अधिकतम 2000 px · JPG · 300 DPI · 500 KB से कम'],
  ['Max 1400 px longest side · JPG · 200 DPI · 20–50 KB', 'सबसे बड़ी भुजा अधिकतम 1400 px · JPG · 200 DPI · 20–50 KB'],
  ['Max 1400 px longest side · JPG · 200 DPI · 50–100 KB', 'सबसे बड़ी भुजा अधिकतम 1400 px · JPG · 200 DPI · 50–100 KB'],
  ['Max 1600 px longest side · JPG · 300 DPI · 50–200 KB', 'सबसे बड़ी भुजा अधिकतम 1600 px · JPG · 300 DPI · 50–200 KB'],
  ['Max 1400 px longest side · JPG · 300 DPI · 50–200 KB', 'सबसे बड़ी भुजा अधिकतम 1400 px · JPG · 300 DPI · 50–200 KB'],
  ['Max 1200 px longest side · JPG · 200 DPI · 10–20 KB', 'सबसे बड़ी भुजा अधिकतम 1200 px · JPG · 200 DPI · 10–20 KB'],
  ['Max 1200 px longest side · JPG · 200 DPI · 20–50 KB', 'सबसे बड़ी भुजा अधिकतम 1200 px · JPG · 200 DPI · 20–50 KB'],
  ['Max 1200 px longest side · JPG · 200 DPI · 20–100 KB', 'सबसे बड़ी भुजा अधिकतम 1200 px · JPG · 200 DPI · 20–100 KB'],
  ['200 × 230 px · JPG · 200 DPI · 20–50 KB', '200 × 230 px · JPG · 200 DPI · 20–50 KB'],
  ['140 × 60 px · JPG · 200 DPI · 10–20 KB', '140 × 60 px · JPG · 200 DPI · 10–20 KB'],
  ['280 × 120 px · JPG · 200 DPI · 10–20 KB', '280 × 120 px · JPG · 200 DPI · 10–20 KB'],
  ['200 × 230 px · JPG · 300 DPI · 20–50 KB', '200 × 230 px · JPG · 300 DPI · 20–50 KB'],
  ['709 × 236 px · JPG · 300 DPI · 20–50 KB', '709 × 236 px · JPG · 300 DPI · 20–50 KB'],
  ['140 × 60 px · JPG · 300 DPI · 10–20 KB', '140 × 60 px · JPG · 300 DPI · 10–20 KB'],
  ['413 × 236 px · JPG · 300 DPI · 10–20 KB', '413 × 236 px · JPG · 300 DPI · 10–20 KB'],
  ['413 × 531 px · JPG · 300 DPI · 30–70 KB', '413 × 531 px · JPG · 300 DPI · 30–70 KB'],
  ['413 × 531 px · JPG · 300 DPI · 30–49 KB', '413 × 531 px · JPG · 300 DPI · 30–49 KB'],
  ['200 × 230 px · JPG · 300 DPI · 30–49 KB', '200 × 230 px · JPG · 300 DPI · 30–49 KB'],
  ['413 × 236 px · JPG · 300 DPI · 30–49 KB', '413 × 236 px · JPG · 300 DPI · 30–49 KB'],
  ['413 × 236 px · JPG · 300 DPI · 30–70 KB', '413 × 236 px · JPG · 300 DPI · 30–70 KB'],
  ['140 × 60 px · JPG · 300 DPI · 20–40 KB', '140 × 60 px · JPG · 300 DPI · 20–40 KB'],
  ['140 × 60 px · JPG · 300 DPI · 20–49 KB', '140 × 60 px · JPG · 300 DPI · 20–49 KB'],
  ['140 × 60 px · JPG · 300 DPI · 10–40 KB', '140 × 60 px · JPG · 300 DPI · 10–40 KB'],
  ['140 × 60 px · JPG · 300 DPI · 10–20 KB (strict)', '140 × 60 px · JPG · 300 DPI · 10–20 KB (सख्त)'],
  ['276 × 354 px · JPG · 300 DPI · 5–20 KB', '276 × 354 px · JPG · 300 DPI · 5–20 KB'],
  ['276 × 354 px · JPG · 300 DPI · 20–50 KB', '276 × 354 px · JPG · 300 DPI · 20–50 KB'],
  ['276 × 118 px · JPG · 300 DPI · 5–10 KB', '276 × 118 px · JPG · 300 DPI · 5–10 KB'],
  ['350 × 350 px · JPG · 300 DPI · 20–300 KB', '350 × 350 px · JPG · 300 DPI · 20–300 KB'],
  ['200 × 200 px · JPG · 300 DPI · Under 300 KB', '200 × 200 px · JPG · 300 DPI · 300 KB से कम'],
  ['350 × 350 px · JPG · 300 DPI · Under 200 KB', '350 × 350 px · JPG · 300 DPI · 200 KB से कम'],
  ['200 × 100 px · JPG · 300 DPI · Under 200 KB', '200 × 100 px · JPG · 300 DPI · 200 KB से कम'],
  ['200 × 230 px · JPG · 300 DPI · 20–50 KB', '200 × 230 px · JPG · 300 DPI · 20–50 KB'],
  ['413 × 531 px · JPG · 300 DPI · 20–50 KB', '413 × 531 px · JPG · 300 DPI · 20–50 KB'],
  ['140 × 60 px · JPG · 300 DPI · 10–20 KB', '140 × 60 px · JPG · 300 DPI · 10–20 KB'],
  ['200 × 150 px · JPG · 300 DPI · 10–20 KB', '200 × 150 px · JPG · 300 DPI · 10–20 KB'],
  ['413 × 531 px · JPG · 300 DPI · 20–100 KB', '413 × 531 px · JPG · 300 DPI · 20–100 KB'],
  ['413 × 531 px · JPG · 300 DPI · 20–200 KB', '413 × 531 px · JPG · 300 DPI · 20–200 KB'],
  ['200 × 230 px · JPG · 300 DPI · 10–50 KB', '200 × 230 px · JPG · 300 DPI · 10–50 KB'],
  ['140 × 60 px · JPG · 300 DPI · 5–20 KB', '140 × 60 px · JPG · 300 DPI · 5–20 KB'],
  ['140 × 60 px · JPG · 300 DPI · 5–10 KB', '140 × 60 px · JPG · 300 DPI · 5–10 KB'],
  ['600 × 600 px · JPG · 300 DPI · 20–100 KB', '600 × 600 px · JPG · 300 DPI · 20–100 KB'],
  ['300 × 300 px · JPG · 300 DPI · 20–100 KB', '300 × 300 px · JPG · 300 DPI · 20–100 KB'],
  ['300 × 150 px · JPG · 300 DPI · 10–50 KB', '300 × 150 px · JPG · 300 DPI · 10–50 KB'],
  ['350 × 450 px · JPG · 300 DPI · 20–50 KB', '350 × 450 px · JPG · 300 DPI · 20–50 KB'],
  ['200 × 80 px · JPG · 300 DPI · 10–20 KB', '200 × 80 px · JPG · 300 DPI · 10–20 KB'],
  ['200 × 230 px · JPG · 300 DPI · 10–200 KB', '200 × 230 px · JPG · 300 DPI · 10–200 KB'],
  ['413 × 531 px · JPG · 300 DPI · 10–200 KB', '413 × 531 px · JPG · 300 DPI · 10–200 KB'],
  ['200 × 230 px · JPG · 300 DPI · 5–50 KB', '200 × 230 px · JPG · 300 DPI · 5–50 KB'],
  ['140 × 60 px · JPG · 300 DPI · 5–20 KB', '140 × 60 px · JPG · 300 DPI · 5–20 KB'],
  ['140 × 60 px · JPG · 300 DPI · 5–40 KB', '140 × 60 px · JPG · 300 DPI · 5–40 KB'],
  ['480 × 640 px · JPG · 300 DPI · 5–200 KB', '480 × 640 px · JPG · 300 DPI · 5–200 KB'],
  ['480 × 640 px · JPG · 300 DPI · 5–100 KB', '480 × 640 px · JPG · 300 DPI · 5–100 KB'],
  ['240 × 320 px · JPG · 300 DPI · 5–100 KB', '240 × 320 px · JPG · 300 DPI · 5–100 KB'],
  ['140 × 60 px · JPG · 300 DPI · 5–30 KB', '140 × 60 px · JPG · 300 DPI · 5–30 KB'],
  ['140 × 60 px · JPG · 300 DPI · 5–10 KB', '140 × 60 px · JPG · 300 DPI · 5–10 KB'],
  ['280 × 120 px · JPG · 300 DPI · 5–30 KB', '280 × 120 px · JPG · 300 DPI · 5–30 KB'],
  ['200 × 230 px · JPG · 300 DPI · 20–50 KB', '200 × 230 px · JPG · 300 DPI · 20–50 KB'],
  ['Max 2000 px longest side · JPG · 300 DPI · 20–200 KB', 'सबसे बड़ी भुजा अधिकतम 2000 px · JPG · 300 DPI · 20–200 KB'],
  ['Max 2000 px longest side · JPG · 300 DPI · Under 500 KB', 'सबसे बड़ी भुजा अधिकतम 2000 px · JPG · 300 DPI · 500 KB से कम'],
  ['Max 2000 px longest side · JPG · 300 DPI · Under 200 KB', 'सबसे बड़ी भुजा अधिकतम 2000 px · JPG · 300 DPI · 200 KB से कम'],
  ['1654 × 2339 px · JPG · 200 DPI · 50–200 KB', '1654 × 2339 px · JPG · 200 DPI · 50–200 KB'],
  ['1654 × 2339 px · JPG · 200 DPI · Under 2 MB', '1654 × 2339 px · JPG · 200 DPI · 2 MB से कम'],
  ['210 × 275 px · JPG · 300 DPI · Under 50 KB', '210 × 275 px · JPG · 300 DPI · 50 KB से कम'],
  ['210 × 275 px · JPG · 300 DPI · 20–50 KB', '210 × 275 px · JPG · 300 DPI · 20–50 KB'],
  ['210 × 275 px · JPG · 300 DPI · Under 20 KB', '210 × 275 px · JPG · 300 DPI · 20 KB से कम'],
  ['120 × 80 px · JPG · 300 DPI · 10–20 KB', '120 × 80 px · JPG · 300 DPI · 10–20 KB'],
  ['120 × 80 px · JPG · 300 DPI · Under 50 KB', '120 × 80 px · JPG · 300 DPI · 50 KB से कम'],
  ['120 × 80 px · JPG · 300 DPI · Under 10 KB', '120 × 80 px · JPG · 300 DPI · 10 KB से कम'],
  ['350 × 350 px · JPG · 300 DPI · Under 500 KB', '350 × 350 px · JPG · 300 DPI · 500 KB से कम'],
  ['600 × 600 px · JPG · 300 DPI · Under 500 KB', '600 × 600 px · JPG · 300 DPI · 500 KB से कम'],
  ['1000 × 1000 px · JPG · 300 DPI · Under 500 KB', '1000 × 1000 px · JPG · 300 DPI · 500 KB से कम'],
  ['300 × 100 px · JPG · 300 DPI · Under 100 KB', '300 × 100 px · JPG · 300 DPI · 100 KB से कम'],
  ['300 × 100 px · JPG · 300 DPI · Under 20 KB', '300 × 100 px · JPG · 300 DPI · 20 KB से कम'],
  ['Max 1400 px longest side · JPG · 200 DPI · Under 100 KB', 'सबसे बड़ी भुजा अधिकतम 1400 px · JPG · 200 DPI · 100 KB से कम'],
  ['Max 1400 px longest side · JPG · 200 DPI · Under 50 KB', 'सबसे बड़ी भुजा अधिकतम 1400 px · JPG · 200 DPI · 50 KB से कम'],
  ['Max 1400 px longest side · JPG · 300 DPI · Under 100 KB', 'सबसे बड़ी भुजा अधिकतम 1400 px · JPG · 300 DPI · 100 KB से कम'],
  ['Max 1600 px longest side · JPG · 300 DPI · Under 500 KB', 'सबसे बड़ी भुजा अधिकतम 1600 px · JPG · 300 DPI · 500 KB से कम'],
  ['Max 1200 px longest side · JPG · 300 DPI · Under 50 KB', 'सबसे बड़ी भुजा अधिकतम 1200 px · JPG · 300 DPI · 50 KB से कम'],
  ['Max 2000 px longest side · JPG · 300 DPI · Under 2 MB', 'सबसे बड़ी भुजा अधिकतम 2000 px · JPG · 300 DPI · 2 MB से कम'],
  ['IBPS PO / Clerk / SO photo and signature', 'IBPS PO / Clerk / SO फ़ोटो और हस्ताक्षर'],
  ['IBPS RRB photo and signature', 'IBPS RRB फ़ोटो और हस्ताक्षर'],
  ['SSC photo and signature', 'SSC फ़ोटो और हस्ताक्षर'],
  ['Railway RRB photo and signature', 'रेलवे RRB फ़ोटो और हस्ताक्षर'],
  ['Army Agniveer photo and signature', 'आर्मी अग्निवीर फ़ोटो और हस्ताक्षर'],
  ['UPSC OTR photo and signature', 'UPSC OTR फ़ोटो और हस्ताक्षर'],
  ['State PSC photo and signature', 'राज्य PSC फ़ोटो और हस्ताक्षर'],
  ['NEET photo, signature and thumb', 'NEET फ़ोटो, हस्ताक्षर और अंगूठा'],
  ['JEE Main photo and signature', 'JEE मेन फ़ोटो और हस्ताक्षर'],
  ['CTET / TET photo and signature', 'CTET / TET फ़ोटो और हस्ताक्षर'],
  ['CUET photo and signature', 'CUET फ़ोटो और हस्ताक्षर'],
  ['GATE photo and signature', 'GATE फ़ोटो और हस्ताक्षर'],
  ['Aadhaar document and photo', 'आधार दस्तावेज़ और फ़ोटो'],
  ['PAN card photo and signature', 'पैन कार्ड फ़ोटो और हस्ताक्षर'],
  ['Passport photo and signature', 'पासपोर्ट फ़ोटो और हस्ताक्षर'],
  ['Driving licence photo and signature', 'ड्राइविंग लाइसेंस फ़ोटो और हस्ताक्षर'],
  ['Voter ID photo and signature', 'वोटर आईडी फ़ोटो और हस्ताक्षर'],
  ['Max 1400 px · JPG · Under 100 KB', 'अधिकतम 1400 px · JPG · 100 KB से कम'],
  ['Max 1400 px · JPG · Under 200 KB', 'अधिकतम 1400 px · JPG · 200 KB से कम'],
  ['Photo 200 × 230 px', 'फ़ोटो 200 × 230 px'],
  ['IBPS PO / Clerk / SO (standard)', 'IBPS PO / Clerk / SO (मानक)'],
  ['IBPS RRB / 50–100 KB variant', 'IBPS RRB / 50–100 KB विकल्प'],
  ['SSC (200 × 230 px default)', 'SSC (200 × 230 px डिफ़ॉल्ट)'],
  ['SSC wide photo (709 × 236 px)', 'SSC चौड़ा फ़ोटो (709 × 236 px)'],
  ['RRB (413 × 531 px portrait)', 'RRB (413 × 531 px पोर्ट्रेट)'],
  ['RRB (413 × 236 px landscape)', 'RRB (413 × 236 px लैंडस्केप)'],
  ['UPSC (350 × 350 px square)', 'UPSC (350 × 350 px वर्ग)'],
  ['State PSC / Police (standard)', 'राज्य PSC / पुलिस (मानक)'],
  ['NEET (200 × 230 px)', 'NEET (200 × 230 px)'],
  ['NEET thumb option', 'NEET अंगूठा विकल्प'],
  ['JEE Main (413 × 531 px)', 'JEE मेन (413 × 531 px)'],
  ['CUET (600 × 600 px square)', 'CUET (600 × 600 px वर्ग)'],
  ['GATE (480 × 640 px)', 'GATE (480 × 640 px)'],
  ['PAN (210 × 275 px)', 'पैन (210 × 275 px)'],
  ['Passport square (350 × 350 px)', 'पासपोर्ट वर्ग (350 × 350 px)'],
  ['Aadhaar document (50–200 KB)', 'आधार दस्तावेज़ (50–200 KB)'],
  ['Output size option', 'साइज़ विकल्प चुनें'],
  ['Preset rules (unofficial reference)', 'प्रीसेट नियम (अनौपचारिक संदर्भ)'],
  ['Size rules at a glance (official limits vs variants)', 'एक नज़र में साइज़ नियम (आधिकारिक सीमा बनाम विकल्प)'],
  ['Photo & signature size rules (JPG)', 'फ़ोटो और हस्ताक्षर साइज़ नियम (JPG)'],
  ['Upload photo & signature', 'फ़ोटो और हस्ताक्षर अपलोड करें'],
  ['Add JPG/PNG images below. The crop box opens automatically — pick a', 'नीचे JPG/PNG तस्वीरें जोड़ें। क्रॉप बॉक्स अपने आप खुलता है — एक'],
  ['Crop shape', 'क्रॉप आकार'],
  [', frame the subject, and click', ' चुनें, विषय को फ़्रेम करें और'],
  ['Crop & check size', 'क्रॉप और साइज़ जाँचें'],
  ['. We check each crop against your KB range and open the next photo automatically.', '। हम हर क्रॉप की आपकी KB रेंज से जाँच करते हैं और अगली तस्वीर अपने आप खोलते हैं।'],
  ['e.g. Rahul Kumar', 'जैसे: Rahul Kumar'],
  ['Customer name', 'ग्राहक का नाम'],
  ['Optional — used for the downloaded file names', 'वैकल्पिक — डाउनलोड की गई फ़ाइल के नाम के लिए उपयोग होता है'],
  ['Name used in files:', 'फ़ाइल नाम में इस्तेमाल होने वाला नाम:'],
  ['Resize & Preview', 'साइज़ बदलें और प्रीव्यू देखें'],
  ['Download all JPGs (ZIP)', 'सभी JPG डाउनलोड करें (ZIP)'],
  ['Download JPG', 'JPG डाउनलोड करें'],
  ['Download ZIP', 'ZIP डाउनलोड करें'],
  ['Re-crop', 'फिर क्रॉप करें'],
  ['Replace file', 'फ़ाइल बदलें'],
  ['Choose file', 'फ़ाइल चुनें'],
  ['Choose Photo', 'फ़ोटो चुनें'],
  ['Choose Signature', 'हस्ताक्षर चुनें'],
  ['Choose image', 'तस्वीर चुनें'],
  ['Drag & drop here, or', 'यहाँ खींचें और छोड़ें, या'],
  ['click to browse', 'क्लिक करके चुनें'],
  ['JPG or PNG only', 'केवल JPG या PNG'],
  ['Rotate left', 'बाएँ घुमाएँ'],
  ['Rotate right', 'दाएँ घुमाएँ'],
  ['Zoom in', 'ज़ूम इन करें'],
  ['Zoom out', 'ज़ूम आउट करें'],
  ['Reset', 'रीसेट करें'],
  ['Use this crop', 'यह क्रॉप इस्तेमाल करें'],
  ['Add files', 'फ़ाइलें जोड़ें'],
  ['Add images', 'तस्वीरें जोड़ें'],
  ['Select images', 'तस्वीरें चुनें'],
  ['Clear all', 'सभी साफ़ करें'],
  ['Remove', 'हटाएँ'],
  ['Crop', 'क्रॉप करें'],
  ['Waiting', 'प्रतीक्षारत'],
  ['Ready', 'तैयार'],
  ['Not ready', 'तैयार नहीं'],
  ['Processed', 'प्रोसेस किया गया'],
  ['Uncropped', 'बिना क्रॉप किया'],
  ['Slot', 'स्लॉट'],
  ['Enabled', 'सक्षम'],
  ['Include in batch', 'बैच में शामिल करें'],
  ['Include photo', 'फ़ोटो शामिल करें'],
  ['Include signature', 'हस्ताक्षर शामिल करें'],
  ['Include this item', 'इस आइटम को शामिल करें'],
  ['Toggle photo slot', 'फ़ोटो स्लॉट चालू/बंद करें'],
  ['Toggle signature slot', 'हस्ताक्षर स्लॉट चालू/बंद करें'],
  ['Required', 'आवश्यक'],
  ['Optional', 'वैकल्पिक'],
  ['Pick a common size…', 'सामान्य साइज़ चुनें…'],
  ['Common document sizes', 'सामान्य दस्तावेज़ साइज़'],
  ['Quick preset', 'क्विक प्रीसेट'],
  ['Quick presets', 'क्विक प्रीसेट'],
  ['Preset', 'प्रीसेट'],
  ['Resize mode', 'साइज़ बदलने का मोड'],
  ['Photo / document', 'फ़ोटो / दस्तावेज़'],
  ['Clean signature', 'हस्ताक्षर साफ़ करें'],
  ['Signature mode', 'हस्ताक्षर मोड'],
  ['Document / photo mode', 'दस्तावेज़ / फ़ोटो मोड'],
  ['Target size (KB)', 'लक्षित साइज़ (KB)'],
  ['Target size (KB, optional)', 'लक्षित साइज़ (KB, वैकल्पिक)'],
  ['Target KB', 'लक्षित KB'],
  ['Min KB', 'न्यूनतम KB'],
  ['Max KB', 'अधिकतम KB'],
  ['Minimum size (KB)', 'न्यूनतम साइज़ (KB)'],
  ['Maximum size (KB)', 'अधिकतम साइज़ (KB)'],
  ['Desired width (px)', 'इच्छित चौड़ाई (px)'],
  ['Desired height (px)', 'इच्छित ऊँचाई (px)'],
  ['Desired width', 'इच्छित चौड़ाई'],
  ['Desired height', 'इच्छित ऊँचाई'],
  ['Max width (px)', 'अधिकतम चौड़ाई (px)'],
  ['Max height (px)', 'अधिकतम ऊँचाई (px)'],
  ['Max width', 'अधिकतम चौड़ाई'],
  ['Max height', 'अधिकतम ऊँचाई'],
  ['auto', 'ऑटो'],
  ['Auto-shrink dimensions if needed', 'ज़रूरत होने पर आयाम अपने आप छोटे करें'],
  ['Auto-adjust dimensions to fit KB range', 'KB रेंज में फ़िट करने के लिए आयाम अपने आप घटाएँ'],
  ['Auto-adjust dimensions', 'आयाम अपने आप घटाएँ'],
  ['Never upscale small images', 'छोटी तस्वीरों को बड़ा न करें'],
  ['Allow upscaling smaller images', 'छोटी तस्वीरें बड़ी करने की अनुमति दें'],
  ['Keep aspect ratio', 'आस्पेक्ट रेशियो बनाए रखें'],
  ['Lock aspect ratio', 'आस्पेक्ट रेशियो लॉक करें'],
  ['Lock crop shape to', 'क्रॉप आकार लॉक करें:'],
  ['Crop shape', 'क्रॉप आकार'],
  ['Aspect ratio', 'आस्पेक्ट रेशियो'],
  ['Free (any ratio)', 'मुक्त (कोई भी अनुपात)'],
  ['Free crop (any ratio)', 'मुक्त क्रॉप (कोई भी अनुपात)'],
  ['Exact preset ratio', 'सटीक प्रीसेट अनुपात'],
  ['Preset aspect', 'प्रीसेट अनुपात'],
  ['Square 1:1', 'वर्ग 1:1'],
  ['Passport 35×45 mm (7:9)', 'पासपोर्ट 35×45 mm (7:9)'],
  ['Postcard 4:6', 'पोस्टकार्ड 4:6'],
  ['Photo 3:4', 'फ़ोटो 3:4'],
  ['IBPS photo (200:230)', 'IBPS फ़ोटो (200:230)'],
  ['Signature 140:60', 'हस्ताक्षर 140:60'],
  ['Landscape 16:9', 'लैंडस्केप 16:9'],
  ['A4 portrait', 'A4 पोर्ट्रेट'],
  ['Resize Images', 'तस्वीरों का साइज़ बदलें'],
  ['Resize cropped images', 'क्रॉप की गई तस्वीरें साइज़ बदलें'],
  ['Resize outside-range images', 'रेंज से बाहर की तस्वीरें साइज़ बदलें'],
  ['Continue to Step 3', 'चरण 3 पर जाएँ'],
  ['Continue to Step 4', 'चरण 4 पर जाएँ'],
  ['Back to crop', 'क्रॉप पर वापस जाएँ'],
  ['Done — back to queue', 'हो गया — कतार पर वापस'],
  ['Cancel crop', 'क्रॉप रद्द करें'],
  ['Cancel', 'रद्द करें'],
  ['Apply crop', 'क्रॉप लागू करें'],
  ['Confirm crop', 'क्रॉप पक्का करें'],
  ['Crop & check size', 'क्रॉप और साइज़ जाँचें'],
  ['Queue', 'कतार'],
  ['Image queue', 'तस्वीरों की कतार'],
  ['Crop editor', 'क्रॉप एडिटर'],
  ['Crop image', 'तस्वीर क्रॉप करें'],
  ['Drag to position, resize the corners, then click Crop & check size.', 'जगह सेट करने के लिए खींचें, कोनों से आकार बदलें, फिर “क्रॉप और साइज़ जाँचें” पर क्लिक करें।'],
  ['In crop box', 'क्रॉप बॉक्स में'],
  ['Drag the box to frame, then click Crop & check size.', 'फ़्रेम करने के लिए बॉक्स खींचें, फिर “क्रॉप और साइज़ जाँचें” पर क्लिक करें।'],
  ['Original:', 'मूल आकार:'],
  ['Previous crop:', 'पिछला क्रॉप:'],
  ['Original size', 'मूल साइज़'],
  ['Original', 'मूल'],
  ['Final', 'अंतिम'],
  ['Output size', 'आउटपुट साइज़'],
  ['File size', 'फ़ाइल साइज़'],
  ['File name', 'फ़ाइल का नाम'],
  ['Dimensions', 'आयाम'],
  ['Reason', 'कारण'],
  ['Summary', 'सारांश'],
  ['Status', 'स्थिति'],
  ['Step 1', 'चरण 1'],
  ['Step 2', 'चरण 2'],
  ['Step 3', 'चरण 3'],
  ['Step 4', 'चरण 4'],
  ['Step 1 — Add images', 'चरण 1 — तस्वीरें जोड़ें'],
  ['Step 1 — Add & crop', 'चरण 1 — जोड़ें और क्रॉप करें'],
  ['Step 2 — Resize', 'चरण 2 — साइज़ बदलें'],
  ['Step 2 — Resize to range', 'चरण 2 — रेंज में साइज़ बदलें'],
  ['Step 3 — Resize', 'चरण 3 — साइज़ बदलें'],
  ['Step 3 — Resize outside range', 'चरण 3 — रेंज से बाहर की साइज़ बदलें'],
  ['Step 3 — Review & resize', 'चरण 3 — जाँचें और साइज़ बदलें'],
  ['Step 4 — Download JPGs', 'चरण 4 — JPG डाउनलोड करें'],
  ['Step 4 — Download', 'चरण 4 — डाउनलोड करें'],
  ['Drop images here or click to browse (up to 50 images, JPG/PNG)', 'तस्वीरें यहाँ छोड़ें या क्लिक करके चुनें (50 तक तस्वीरें, JPG/PNG)'],
  ['Add JPG or PNG images (max 50). Each image opens in the crop box.', 'JPG या PNG तस्वीरें जोड़ें (अधिकतम 50)। हर तस्वीर क्रॉप बॉक्स में खुलती है।'],
  ['JPG or PNG · up to 50 images at once', 'JPG या PNG · एक बार में 50 तक तस्वीरें'],
  ['Preview', 'प्रीव्यू'],
  ['No images added yet.', 'अभी कोई तस्वीर नहीं जोड़ी गई।'],
  ['No images yet — add photos or signatures above.', 'अभी कोई तस्वीर नहीं — ऊपर फ़ोटो या हस्ताक्षर जोड़ें।'],
  ['Nothing to download yet.', 'डाउनलोड करने के लिए अभी कुछ नहीं है।'],
  ['Cropped images', 'क्रॉप की गई तस्वीरें'],
  ['Resized images', 'साइज़ बदली गई तस्वीरें'],
  ['Ready to download', 'डाउनलोड के लिए तैयार'],
  ['Not cropped yet', 'अभी क्रॉप नहीं किया गया'],
  ['Waiting for crop', 'क्रॉप की प्रतीक्षा में'],
  ['Waiting for resize', 'साइज़ बदलने की प्रतीक्षा में'],
  ['Already within range', 'पहले से ही रेंज में'],
  ['Resized · Ready', 'साइज़ बदला गया · तैयार'],
  ['Resized to range', 'रेंज में साइज़ बदला गया'],
  ['Queued for resize', 'साइज़ बदलने के लिए कतार में'],
  ['Needs resize', 'साइज़ बदलना ज़रूरी'],
  ['Outside range', 'रेंज से बाहर'],
  ['Could not resize', 'साइज़ नहीं बदला जा सका'],
  ['Processing…', 'प्रोसेस हो रहा है…'],
  ['Resizing…', 'साइज़ बदल रहे हैं…'],
  ['Loading…', 'लोड हो रहा है…'],
  ['Working…', 'काम चल रहा है…'],
  ['Opening crop…', 'क्रॉप खुल रहा है…'],
  ['Crop & confirm', 'क्रॉप करें और पक्का करें'],
  ['Crop ready', 'क्रॉप तैयार'],
  ['Not added', 'नहीं जोड़ा गया'],
  ['Cropped — outside range', 'क्रॉप किया गया — रेंज से बाहर'],
  ['Cropped — inside range', 'क्रॉप किया गया — रेंज के भीतर'],
  ['Switched to Photo mode: Step 3 resizing now keeps original colours, 45%+ JPG quality, and a 200 px minimum side.', 'फ़ोटो मोड पर स्विच किया गया: चरण 3 अब मूल रंग, 45%+ JPG गुणवत्ता और 200 px न्यूनतम भुजा रखता है।'],
  ['Switched to Signature mode: Step 3 resizing now uses white-paper cleanup, 78%+ JPG quality, and a 400 px minimum side. Re-crop items so “Already within range” crops also get paper cleanup.', 'हस्ताक्षर मोड पर स्विच किया गया: चरण 3 अब सफ़ेद कागज़ सफ़ाई, 78%+ JPG गुणवत्ता और 400 px न्यूनतम भुजा इस्तेमाल करता है। “पहले से ही रेंज में” क्रॉप को भी कागज़ सफ़ाई मिले, इसके लिए आइटम फिर से क्रॉप करें।'],
  ['Pick a common size…', 'सामान्य साइज़ चुनें…'],
  ['Card / ID scan — ≤50 KB target, max 1400 px', 'कार्ड / आईडी स्कैन — ≤50 KB लक्ष्य, अधिकतम 1400 px'],
  ['Card / ID scan — ≤100 KB target, max 1400 px', 'कार्ड / आईडी स्कैन — ≤100 KB लक्ष्य, अधिकतम 1400 px'],
  ['Card / ID scan — ≤200 KB target, max 1400 px', 'कार्ड / आईडी स्कैन — ≤200 KB लक्ष्य, अधिकतम 1400 px'],
  ['Card / ID scan — ≤500 KB target, max 1600 px', 'कार्ड / आईडी स्कैन — ≤500 KB लक्ष्य, अधिकतम 1600 px'],
  ['UIDAI document upload — under 2 MB (max 1654 px)', 'UIDAI दस्तावेज़ अपलोड — 2 MB से कम (अधिकतम 1654 px)'],
  ['PAN supporting doc — max 300 KB (max 1654 px)', 'PAN सहायक दस्तावेज़ — अधिकतम 300 KB (अधिकतम 1654 px)'],
  ['Signature — ≤20 KB target (clean paper)', 'हस्ताक्षर — ≤20 KB लक्ष्य (साफ़ कागज़)'],
  ['Signature — ≤50 KB target (clean paper)', 'हस्ताक्षर — ≤50 KB लक्ष्य (साफ़ कागज़)'],
  ['Signature — ≤100 KB target (clean paper)', 'हस्ताक्षर — ≤100 KB लक्ष्य (साफ़ कागज़)'],
  ['Signature mode cleans grey/shadowed paper to white, darkens ink, keeps JPG quality at 78% or higher, and never auto-shrinks below 400 px. Typical signature targets: 20–100 KB (IBPS: 10–20 KB).', 'हस्ताक्षर मोड धूसर या छायांकित कागज़ को सफ़ेद करता है, स्याही को गहरा करता है, JPG गुणवत्ता 78% या उससे अधिक रखता है और आकार को 400 px से नीचे अपने आप नहीं घटाता। सामान्य हस्ताक्षर लक्ष्य: 20–100 KB (IBPS: 10–20 KB)।'],
  ['Only shrinks pixels when 78%+ quality cannot fit the target KB — never below 400 px on the longest side.', 'पिक्सेल तभी घटाता है जब 78%+ गुणवत्ता पर लक्ष्य KB फ़िट न हो — सबसे बड़ी भुजा कभी 400 px से नीचे नहीं।'],
  ['Photo mode keeps JPG quality at 45% or higher and never auto-shrinks below 200 px on the longest side.', 'फ़ोटो मोड में JPG गुणवत्ता 45% या उससे अधिक रहती है और सबसे बड़ी भुजा कभी 200 px से नीचे अपने आप नहीं घटती।'],
  ['Shrinks pixels proportionally within a readable limit (never below 200 px longest side for photos, 400 px for signatures).', 'पठनीय सीमा के भीतर पिक्सेल समान अनुपात में घटाता है (फ़ोटो के लिए सबसे बड़ी भुजा 200 px, हस्ताक्षर के लिए 400 px से कभी नीचे नहीं)।'],
  ['Cropped images already inside this range are marked “Already within range” and skip Step 3 — no re-compression.', 'इस रेंज में पहले से मौजूद क्रॉप की गई तस्वीरों को “पहले से ही रेंज में” चिह्नित किया जाता है और वे चरण 3 छोड़ देती हैं — दोबारा कंप्रेशन नहीं होता।'],
  ['Select at least one item in Step 1 to continue.', 'आगे बढ़ने के लिए चरण 1 में कम से कम एक आइटम चुनें।'],
  ['Resizing and checking your images against the preset rules…', 'आपकी तस्वीरों का साइज़ बदला जा रहा है और प्रीसेट नियमों से जाँच की जा रही है…'],
  ['Crops are ready. Enter the customer name in Step 2, then click “Resize & Preview”.', 'क्रॉप तैयार हैं। चरण 2 में ग्राहक का नाम दर्ज करें, फिर “साइज़ बदलें और प्रीव्यू देखें” पर क्लिक करें।'],
  ['Everything is ready — click “Resize & Preview” to create your file.', 'सब कुछ तैयार है — अपनी फ़ाइल बनाने के लिए “साइज़ बदलें और प्रीव्यू देखें” पर क्लिक करें।'],
  ['Everything is ready — click “Resize & Preview” to create both files.', 'सब कुछ तैयार है — दोनों फ़ाइलें बनाने के लिए “साइज़ बदलें और प्रीव्यू देखें” पर क्लिक करें।'],
  ['Your file passed. Download it as a JPG below or save it with a ZIP.', 'आपकी फ़ाइल पास हो गई। उसे नीचे JPG के रूप में डाउनलोड करें या ZIP के साथ सहेजें।'],
  ['Both files passed. Download them individually or together as one ZIP.', 'दोनों फ़ाइलें पास हो गईं। उन्हें अलग-अलग या एक ZIP में साथ डाउनलोड करें।'],
  ['One or more files did not meet the preset rules. Click Re-crop on the failing file below, or choose a larger size option above.', 'एक या अधिक फ़ाइलें प्रीसेट नियमों पर खरी नहीं उतरीं। नीचे फेल हुई फ़ाइल पर “फिर क्रॉप करें” क्लिक करें, या ऊपर बड़ा साइज़ विकल्प चुनें।'],
  ['Add images in Step 1 above to continue.', 'आगे बढ़ने के लिए ऊपर चरण 1 में तस्वीरें जोड़ें।'],
  ['Settings changed — click Resize Images to apply the new size to all images.', 'सेटिंग बदली गई हैं — सभी तस्वीरों पर नया साइज़ लागू करने के लिए “तस्वीरों का साइज़ बदलें” पर क्लिक करें।'],
  ['Check target settings', 'लक्ष्य सेटिंग जाँचें'],
  ['Target:', 'लक्ष्य:'],
  ['Check settings:', 'सेटिंग जाँचें:'],
  ['Processing failed.', 'प्रोसेसिंग विफल रही।'],
  ['Could not open this file.', 'यह फ़ाइल नहीं खुल सकी।'],
  ['The image could not be opened. Please try another file.', 'तस्वीर नहीं खुल सकी। कृपया कोई अन्य फ़ाइल चुनें।'],
  ['The image could not be opened.', 'तस्वीर नहीं खुल सकी।'],
  ['Could not reopen the crop view. Please choose the file again.', 'क्रॉप व्यू दोबारा नहीं खुल सका। कृपया फ़ाइल फिर से चुनें।'],
  ['outside the range', 'रेंज से बाहर'],
  ['desired range', 'इच्छित रेंज'],
  ['No images ready yet', 'अभी कोई तस्वीर तैयार नहीं'],
  ['Within range — saved directly without re-compression', 'रेंज के भीतर — बिना दोबारा कंप्रेशन के सीधे सहेजा गया'],
  ['Resizing cropped image…', 'क्रॉप की गई तस्वीर का साइज़ बदल रहे हैं…'],
  ['Could not resize this image.', 'इस तस्वीर का साइज़ नहीं बदला जा सका।'],
  ['Remove {name}', 'हटाएँ: {name}'],
  ['Preview of {name}', '{name} का पूर्वावलोकन'],
  ['Cropped preview of {name}', '{name} के क्रॉप का प्रीव्यू'],
  ['Choose or drop photo', 'फ़ोटो चुनें या छोड़ें'],
  ['Choose or drop signature', 'हस्ताक्षर चुनें या छोड़ें'],
  ['Choose or drop file', 'फ़ाइल चुनें या छोड़ें'],
  ['Text size', 'अक्षरों का आकार'],
  ['Decrease text size', 'अक्षर छोटे करें'],
  ['Reset text size', 'अक्षरों का आकार रीसेट करें'],
  ['Increase text size', 'अक्षर बड़े करें'],
  ['Drop images here, or click to add', 'तस्वीरें यहाँ छोड़ें, या जोड़ने के लिए क्लिक करें'],
  ['Drop JPG or PNG images here, or click to choose files', 'JPG या PNG तस्वीरें यहाँ छोड़ें, या फ़ाइलें चुनने के लिए क्लिक करें'],
  ['Still to crop:', 'अभी क्रॉप करना है:'],
  ['Adjust the frame and click “Use this crop” on each one.', 'फ़्रेम ठीक करें और हर एक पर “यह क्रॉप इस्तेमाल करें” पर क्लिक करें।'],
  ['Please enter the customer name first so we can name your files.', 'कृपया पहले ग्राहक का नाम दर्ज करें ताकि हम आपकी फ़ाइलों का नाम रख सकें।'],
  ['Invalid JPG file: {detail}', 'अमान्य JPG फ़ाइल: {detail}'],
  ['Enter the maximum size in KB (for example 50 for a 20–50 KB range).', 'KB में अधिकतम साइज़ दर्ज करें (जैसे 20–50 KB रेंज के लिए 50)।'],
  ['Minimum KB must be smaller than maximum KB (for example, 20 to 50 KB).', 'न्यूनतम KB, अधिकतम KB से कम होना चाहिए (जैसे 20 से 50 KB)।'],
  ['Could not get the JPEG under the maximum size limit at or above {pct}% quality.', '{pct}% या उससे अधिक गुणवत्ता पर JPEG को अधिकतम साइज़ सीमा से कम नहीं किया जा सका।'],
  ['Could not get the JPEG under the maximum size limit even at the lowest quality.', 'सबसे कम गुणवत्ता पर भी JPEG को अधिकतम साइज़ सीमा से कम नहीं किया जा सका।'],
]);

function fillTemplate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : whole,
  );
}

function directHindi(text: string): string {
  return HI[text] ?? patternHindi(text) ?? text;
}

function patternHindi(text: string): string | null {
  let m = text.match(/^([\d.]+) KB \(([\d,]+) bytes\)$/);
  if (m) return `${m[1]} KB (${m[2]} बाइट)`;

  m = text.match(/^Under ([\d.]+) (KB|MB)$/);
  if (m) return `${m[1]} ${m[2]} से कम`;

  m = text.match(/^Max ([\d.]+) (KB|MB)$/);
  if (m) return `अधिकतम ${m[1]} ${m[2]}`;

  m = text.match(/^Max (\d+) px longest side$/);
  if (m) return `सबसे बड़ी भुजा अधिकतम ${m[1]} px`;

  m = text.match(/^Max (\d+) × (\d+) px$/);
  if (m) return `अधिकतम ${m[1]} × ${m[2]} px`;

  m = text.match(/^(\d+) × (\d+) px max$/);
  if (m) return `अधिकतम ${m[1]} × ${m[2]} px`;

  m = text.match(/^(auto) × (\d+) px max$/);
  if (m) return `अधिकतम ऑटो × ${m[2]} px`;

  m = text.match(/^Photo & signature (.+)$/);
  if (m) return `फ़ोटो और हस्ताक्षर ${directHindi(m[1])}`;

  m = text.match(/^Photo (.+(?:KB|MB))$/);
  if (m) return `फ़ोटो ${directHindi(m[1])}`;

  m = text.match(/^Sig (.+(?:KB|MB))$/);
  if (m) return `हस्ताक्षर ${directHindi(m[1])}`;

  m = text.match(/^above the ([\d.]+) KB maximum$/);
  if (m) return `${m[1]} KB अधिकतम से ऊपर`;

  m = text.match(/^below the ([\d.]+) KB minimum$/);
  if (m) return `${m[1]} KB न्यूनतम से नीचे`;

  m = text.match(/^(\d+) unsupported files? skipped — JPG and PNG only\.$/);
  if (m) return `${m[1]} असमर्थित फ़ाइलें छोड़ी गईं — केवल JPG और PNG मान्य हैं।`;

  m = text.match(/^Limit is (\d+) images? — skipped (\d+) extra files?\.$/);
  if (m) return `सीमा ${m[1]} तस्वीरें हैं — ${m[2]} अतिरिक्त फ़ाइलें छोड़ी गईं।`;

  m = text.match(/^(\d+) images? could not be opened and (?:was|were) skipped\.$/);
  if (m) return `${m[1]} तस्वीरें नहीं खुल सकीं और छोड़ दी गईं।`;

  m = text.match(/^You already have (\d+) images\. Remove some or click Clear all first\.$/);
  if (m) return `आपके पास पहले से ${m[1]} तस्वीरें हैं। कुछ हटाएँ या पहले “सभी साफ़ करें” पर क्लिक करें।`;

  m = text.match(/^(Loading|Resizing) image (\d+) of (\d+)…$/);
  if (m) return `${m[1] === 'Loading' ? 'लोड हो रही है' : 'साइज़ बदल रहे हैं'}: तस्वीर ${m[2]} / ${m[3]}…`;

  m = text.match(/^(\d+) of (\d+) images added$/);
  if (m) return `${m[2]} में से ${m[1]} तस्वीरें जोड़ी गईं`;

  m = text.match(/^(\d+) of (\d+) images? added$/);
  if (m) return `${m[2]} में से ${m[1]} तस्वीरें जोड़ी गईं`;

  m = text.match(/^Download ZIP \((\d+)\)$/);
  if (m) return `ZIP डाउनलोड करें (${m[1]})`;

  m = text.match(/^Download (\d+) JPGs? \(ZIP\)$/);
  if (m) return `${m[1]} JPG डाउनलोड करें (ZIP)`;

  m = text.match(/^Resize (\d+) images? into range$/);
  if (m) return `${m[1]} तस्वीरों को रेंज में साइज़ करें`;

  m = text.match(/^All (\d+) images? (?:is|are) resized and inside (.+)\.$/);
  if (m) return `सभी ${m[1]} तस्वीरों का साइज़ बदला गया है और ${directHindi(m[2])} रेंज के भीतर हैं।`;

  m = text.match(/^(\d+) images? to resize into (.+)\.$/);
  if (m) return `${m[1]} तस्वीरों को ${directHindi(m[2])} में साइज़ करना है।`;

  m = text.match(/^(\d+) resized · (\d+) still outside range — click Resize to retry the remaining\.$/);
  if (m) return `${m[1]} का साइज़ बदला गया · ${m[2]} अभी भी रेंज से बाहर — बाकी के लिए फिर से साइज़ बदलें पर क्लिक करें।`;

  m = text.match(/^(\d+) already within range$/);
  if (m) return `${m[1]} पहले से ही रेंज में`;

  m = text.match(/^(\d+) resized$/);
  if (m) return `${m[1]} का साइज़ बदला गया`;

  m = text.match(/^(\d+) waiting for resize$/);
  if (m) return `${m[1]} साइज़ बदलने की प्रतीक्षा में`;

  m = text.match(/^(\d+) not cropped yet$/);
  if (m) return `${m[1]} अभी क्रॉप नहीं किया गया`;

  m = text.match(/^The ZIP will include the (\d+) ready JPGs? only — (\d+) other image(?: is|s are) not ready yet\.$/);
  if (m) return `ZIP में केवल ${m[1]} तैयार JPG होंगी — अन्य ${m[2]} तस्वीरें अभी तैयार नहीं हैं।`;

  m = text.match(/^All (\d+) images? (?:is|are) ready\. Download as one ZIP or individually from the cards above\.$/);
  if (m) return `सभी ${m[1]} तस्वीरें तैयार हैं। एक ZIP में या ऊपर कार्ड से अलग-अलग डाउनलोड करें।`;

  m = text.match(/^(\d+) of (\d+) images met the target\. Check the failed cards for reasons\.$/);
  if (m) return `${m[2]} में से ${m[1]} तस्वीरों का लक्ष्य पूरा हुआ। कारण जानने के लिए फेल हुए कार्ड देखें।`;

  m = text.match(/^Result is still outside (.+)\.$/);
  if (m) return `परिणाम अभी भी ${directHindi(m[1])} रेंज से बाहर है।`;

  m = text.match(/^Wrong pixel size: (\d+)x(\d+) \(need (\d+)x(\d+)\)\.$/);
  if (m) return `गलत पिक्सेल आकार: ${m[1]}x${m[2]} (आवश्यक ${m[3]}x${m[4]})।`;

  m = text.match(/^Wrong file size: (\d+) bytes \(([\d.]+) KB\), need (.+)\.$/);
  if (m) return `गलत फ़ाइल साइज़: ${m[1]} बाइट (${m[2]} KB), आवश्यक ${directHindi(m[3])}।`;

  m = text.match(/^Wrong JPEG density: expected (\d+) DPI\.$/);
  if (m) return `गलत JPEG डेंसिटी: अपेक्षित ${m[1]} DPI।`;

  m = text.match(/^Unsupported file \((.+)\)\. Please choose a JPG or PNG image\.$/);
  if (m) return `असमर्थित फ़ाइल (${m[1]})। कृपया JPG या PNG तस्वीर चुनें।`;

  m = text.match(/^Invalid JPG file: (.+)$/);
  if (m) return `अमान्य JPG फ़ाइल: ${m[1]}`;

  m = text.match(/^(Desired width|Desired height|Max width|Max height) must be a whole number between 1 and (\d+) px\.$/);
  if (m) return `${directHindi(m[1])} 1 और ${m[2]} px के बीच पूर्ण संख्या होनी चाहिए।`;

  m = text.match(/^Target size must be between (\d+) and (\d+) KB \(or leave blank for pixel-only resize\)\.$/);
  if (m) return `लक्षित साइज़ ${m[1]} और ${m[2]} KB के बीच होना चाहिए (या केवल पिक्सेल साइज़ के लिए खाली छोड़ें)।`;

  m = text.match(/^Minimum KB must be between 0 and (\d+) \(or leave blank for 0 KB\)\.$/);
  if (m) return `न्यूनतम KB 0 और ${m[1]} के बीच होना चाहिए (या 0 KB के लिए खाली छोड़ें)।`;

  m = text.match(/^Maximum KB must be between (\d+) and (\d+)\.$/);
  if (m) return `अधिकतम KB ${m[1]} और ${m[2]} के बीच होना चाहिए।`;

  m = text.match(/^Cannot reach (\d+(?:–\d+)?) KB at (\d+) × (\d+) px without dropping below (\d+)% JPG quality\. (.+)$/);
  if (m) {
    const suffix = m[5].endsWith('.') ? m[5] : `${m[5]}.`;
    return `${m[2]} × ${m[3]} px पर ${m[4]}% से कम JPG गुणवत्ता के बिना ${m[1]} KB तक पहुँचना संभव नहीं। ${directHindi(suffix)}`;
  }

  m = text.match(/^Cannot fit ([\d.]+) KB at (\d+) × (\d+) px without dropping below (\d+)% JPG quality\. Turn on auto-adjust dimensions or increase the max KB\.$/);
  if (m) return `${m[2]} × ${m[3]} px पर ${m[4]}% से कम JPG गुणवत्ता के बिना ${m[1]} KB में फ़िट करना संभव नहीं। आयाम अपने आप घटाने का विकल्प चालू करें या अधिकतम KB बढ़ाएँ।`;

  m = text.match(/^Increase the target KB \(typical signature limits are 20–100 KB\) or turn on auto-shrink dimensions\.$/);
  if (m) return 'लक्ष्य KB बढ़ाएँ (सामान्य हस्ताक्षर सीमा 20–100 KB है) या आयाम अपने आप घटाने का विकल्प चालू करें।';

  m = text.match(/^Turn on auto-shrink dimensions or increase the target KB\.$/);
  if (m) return 'आयाम अपने आप घटाने का विकल्प चालू करें या लक्ष्य KB बढ़ाएँ।';

  m = text.match(/^Cannot fit (.+) without making the image too small or blurry \(legibility floor: longest side ≥ (\d+) px at (\d+)%\+ JPG quality\)\. Increase the allowed KB size or crop more tightly around the important area\.$/);
  if (m) return `${directHindi(m[1])} में तस्वीर को बहुत छोटा या धुंधला किए बिना फ़िट करना संभव नहीं (पठनीयता सीमा: ${m[3]}%+ JPG गुणवत्ता पर सबसे बड़ी भुजा ≥ ${m[2]} px)। अनुमत KB साइज़ बढ़ाएँ या ज़रूरी हिस्से के चारों ओर तंग क्रॉप करें।`;

  m = text.match(/^Could not reach (\d+)–(\d+) KB without making the signature tiny or blurry \(stopped at (\d+) × (\d+) px, (\d+)%\+ JPG quality\)\. Use a larger range such as 20–50 KB or 20–100 KB\.$/);
  if (m) return `हस्ताक्षर को बहुत छोटा या धुंधला किए बिना ${m[1]}–${m[2]} KB तक पहुँचना संभव नहीं (${m[3]} × ${m[4]} px, ${m[5]}%+ JPG गुणवत्ता पर रुका)। 20–50 KB या 20–100 KB जैसी बड़ी रेंज इस्तेमाल करें।`;

  m = text.match(/^Could not reach (\d+)–(\d+) KB at a readable pixel size even after shrinking to (\d+) × (\d+) px\. Please use a larger KB range\.$/);
  if (m) return `${m[3]} × ${m[4]} px तक छोटा करने के बाद भी पठनीय पिक्सेल आकार में ${m[1]}–${m[2]} KB तक पहुँचना संभव नहीं। कृपया बड़ी KB रेंज इस्तेमाल करें।`;

  m = text.match(/^Target: (.+) · (.+) · (.+)$/);
  if (m) return `लक्ष्य: ${directHindi(m[1])} · ${directHindi(m[2])} · ${directHindi(m[3])}`;

  m = text.match(/^Cropped: (.+?) \((\d+) × (\d+) px\)$/);
  if (m) return `क्रॉप किया: ${m[1]} (${m[2]} × ${m[3]} px)`;

  m = text.match(/^Cropped: (.+?) · (\d+) × (\d+) px$/);
  if (m) return `क्रॉप किया: ${m[1]} · ${m[2]} × ${m[3]} px`;

  m = text.match(/^Targeting (.+)$/);
  if (m) return `लक्ष्य रेंज: ${directHindi(m[1])}`;

  m = text.match(/^Final: (\d+) × (\d+) px · Ready to download$/);
  if (m) return `अंतिम: ${m[1]} × ${m[2]} px · डाउनलोड के लिए तैयार`;

  return null;
}

function segmentHindi(text: string): string | null {
  if (!text.includes(' · ')) return null;
  const parts = text.split(' · ');
  let changed = false;
  const out = parts.map((part) => {
    const translated = HI[part] ?? patternHindi(part);
    if (translated && translated !== part) {
      changed = true;
      return translated;
    }
    return part;
  });
  return changed ? out.join(' · ') : null;
}

export function lookupHindi(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return text;
  const hit = HI[trimmed] ?? patternHindi(trimmed) ?? segmentHindi(trimmed);
  if (!hit) return text;
  const start = text.indexOf(trimmed);
  return `${text.slice(0, start)}${hit}${text.slice(start + trimmed.length)}`;
}

let currentLang: Lang | null = null;
const listeners = new Set<(lang: Lang) => void>();

function storageGet(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    return;
  }
}

function syncLangButtons(lang: Lang): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll<HTMLElement>('.lang-btn[data-lang]').forEach((btn) => {
    const active = btn.dataset.lang === lang;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  const group = document.getElementById('lang-switch');
  if (group) group.setAttribute('aria-label', 'Language / भाषा');
}

export function getLang(): Lang {
  if (currentLang) return currentLang;
  const saved = storageGet(LANG_STORAGE_KEY);
  currentLang = saved === 'hi' ? 'hi' : 'en';
  return currentLang;
}

export function t(en: string, vars?: Record<string, string | number>): string {
  const lang = getLang();
  if (lang !== 'hi') return fillTemplate(en, vars);
  const translated = lookupHindi(en);
  return fillTemplate(translated, vars);
}

export function translateMessage(text: string, lang: Lang = getLang()): string {
  return lang === 'hi' ? lookupHindi(text) : text;
}

export function onLangChange(cb: (lang: Lang) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

const SKIP_SELECTOR = [
  '#topbar-controls',
  '.cropper-container',
  'canvas',
  'script',
  'style',
  'noscript',
  '.mode-tab-icon',
  '.step-num',
  '[data-no-translate]',
].join(', ');

const TRANSLATED_ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'data-badge-text', 'data-active-label'];

interface TrackedText {
  original: string;
  rendered: string;
}

interface TrackedAttribute {
  original: string | null;
  rendered: string | null;
}

const originalTextNodes = new Map<Text, TrackedText>();
const originalAttrs = new Map<Element, Map<string, TrackedAttribute>>();

function isSkipped(el: Element | null): boolean {
  if (!el) return false;
  if (el.closest && el.closest(SKIP_SELECTOR)) return true;
  return false;
}

function translateTextNode(node: Text, lang: Lang): void {
  if (isSkipped(node.parentElement)) return;
  let tracked = originalTextNodes.get(node);
  if (!tracked) {
    tracked = { original: node.data, rendered: node.data };
    originalTextNodes.set(node, tracked);
  } else if (node.data !== tracked.rendered) {
    tracked.original = node.data;
  }

  const trimmed = tracked.original.trim();
  const start = tracked.original.indexOf(trimmed);
  const translated = lang === 'hi' && trimmed ? lookupHindi(trimmed) : trimmed;
  const desired =
    trimmed.length > 0
      ? `${tracked.original.slice(0, start)}${translated}${tracked.original.slice(start + trimmed.length)}`
      : tracked.original;
  tracked.rendered = desired;
  if (node.data !== desired) node.data = desired;
}

function translateAttribute(el: Element, attr: string, lang: Lang): void {
  let store = originalAttrs.get(el);
  if (!store) {
    store = new Map<string, TrackedAttribute>();
    originalAttrs.set(el, store);
  }
  let tracked = store.get(attr);
  if (!tracked) {
    tracked = { original: el.getAttribute(attr), rendered: el.getAttribute(attr) };
    store.set(attr, tracked);
  } else if (el.getAttribute(attr) !== tracked.rendered) {
    tracked.original = el.getAttribute(attr);
  }

  const desired =
    lang === 'hi' && tracked.original !== null ? lookupHindi(tracked.original) : tracked.original;
  tracked.rendered = desired;
  if (desired === null) el.removeAttribute(attr);
  else if (el.getAttribute(attr) !== desired) el.setAttribute(attr, desired);
}

export function applyStaticTranslations(root?: ParentNode | null): void {
  if (typeof document === 'undefined') return;
  const scope: ParentNode | null = root ?? document.body;
  if (!scope) return;
  const lang = getLang();

  for (const [node] of originalTextNodes) {
    if (!node.isConnected) originalTextNodes.delete(node);
  }
  for (const [el] of originalAttrs) {
    if (!el.isConnected) originalAttrs.delete(el);
  }

  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (isSkipped(node.parentElement)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes: Text[] = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
  textNodes.forEach((node) => translateTextNode(node, lang));

  const elements: Element[] = [];
  if (scope instanceof Element) elements.push(scope);
  scope.querySelectorAll('*').forEach((el) => elements.push(el));

  for (const el of elements) {
    if (isSkipped(el)) continue;
    for (const attr of TRANSLATED_ATTRS) {
      const store = originalAttrs.get(el);
      if (!el.hasAttribute(attr) && !store?.has(attr)) continue;
      translateAttribute(el, attr, lang);
    }
  }

  if (typeof document !== 'undefined') {
    document.title = lang === 'hi' ? HI[DEFAULT_DOCUMENT_TITLE] : DEFAULT_DOCUMENT_TITLE;
    document.documentElement.lang = lang;
  }
}

export function setLang(lang: Lang): void {
  currentLang = lang === 'hi' ? 'hi' : 'en';
  storageSet(LANG_STORAGE_KEY, currentLang);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = currentLang;
  }
  for (const cb of [...listeners]) cb(currentLang);
  applyStaticTranslations();
  syncLangButtons(currentLang);
}

let langControlsBound = false;
let translationObserver: MutationObserver | null = null;

function observeDynamicContent(): void {
  if (translationObserver || typeof MutationObserver === 'undefined' || !document.body) return;
  translationObserver = new MutationObserver((mutations) => {
    const roots = new Set<Element>();
    for (const mutation of mutations) {
      if (mutation.type === 'attributes' && mutation.target instanceof Element) {
        roots.add(mutation.target);
      } else if (mutation.type === 'characterData' && mutation.target instanceof Text) {
        if (mutation.target.parentElement) roots.add(mutation.target.parentElement);
      } else {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof Element) roots.add(node);
          else if (node instanceof Text && node.parentElement) roots.add(node.parentElement);
        });
      }
    }

    for (const root of roots) {
      if ([...roots].some((ancestor) => ancestor !== root && ancestor.contains(root))) continue;
      applyStaticTranslations(root);
    }
  });
  translationObserver.observe(document.body, {
    attributes: true,
    attributeFilter: TRANSLATED_ATTRS,
    characterData: true,
    childList: true,
    subtree: true,
  });
}

export function initLanguageControls(): void {
  if (typeof document === 'undefined') return;
  getLang();
  applyStaticTranslations();
  syncLangButtons(getLang());
  observeDynamicContent();
  if (langControlsBound) return;
  langControlsBound = true;
  document.querySelectorAll<HTMLElement>('.lang-btn[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.lang === 'hi' ? 'hi' : 'en';
      setLang(next);
    });
  });
}
