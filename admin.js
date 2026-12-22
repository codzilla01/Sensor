/* ============================================================
   لوحة تحكم سينسور — admin.js
   إدارة المتجر والمحتوى والرسائل (SPA بسيط مع Hash Router)
   ============================================================ */

/* ------------------------------------------------------------------
   الوضع المحلي (مدمج) — وضع localStorage للوحة التحكم عند غياب الـ API
   يعمل تلقائياً عند غياب الـ API (النشر الثابت على Vercel):
   يكتشف انقطاع /api/content ثم يوجّه كل نداءات /api/* إلى تخزين المتصفح
   مع بذر البيانات من /data/seed.json. في بيئة السيرفر (node server.js)
   يكتشف الـ API ويعمل الملف شفافاً تماماً (بدون أي تدخل).
------------------------------------------------------------------ */
(function () {
    'use strict';
    const EMBEDDED_SEED_JSON = "{\"version\":1,\"settings\":{\"whatsapp\":\"201000046215\",\"phone\":\"01000046215\",\"email\":\"info@sensor-doors.eg\",\"facebook\":\"https://www.facebook.com/SensorsAutoDoors\",\"addressAr\":\"٤٧٧ شارع الصفا متفرع من جسر السويس امام محطة مترو عمر ابن الخطاب\",\"addressEn\":\"477 Al Safa St., branching from Suez Bridge, in front of Omar Ibn Al Khattab Metro Station\"},\"i18n\":{\"ar\":{\"title\":\"سينسور - أبواب أوتوماتيكية\",\"meta_desc\":\"شركة سينسور الأندلس للأبواب الأوتوماتيكية – صيانة وتوريد وتركيب أبواب فتوسيل للمستشفيات والمولات والفنادق\",\"logo_text\":\"سينسور\",\"logo_sub\":\"للأبواب الفتوسيل الأوتوماتيك\",\"nav_home\":\"الرئيسية\",\"nav_about\":\"من نحن\",\"nav_services\":\"خدماتنا\",\"nav_gallery\":\"معرض الأبواب\",\"nav_supply\":\"التوريدات\",\"nav_testimonials\":\"آراء العملاء\",\"nav_contact\":\"اتصل بنا\",\"nav_phone\":\"<i class=\\\"fas fa-phone-alt\\\"></i> 01000046215\",\"mobile_call\":\"<i class=\\\"fas fa-phone-alt\\\"></i> اتصل الآن\",\"hero_headline\":\"أبواب أوتوماتيكية <br/>بأعلى معايير <span class=\\\"text-cyan-300\\\">الجودة والسلامة</span>\",\"hero_subtext\":\"صيانة دورية · فريق عمل 24 ساعة · توريد أبواب للمستشفيات والمولات والفنادق · قطع غيار جميع الموديلات\",\"hero_whatsapp\":\"<i class=\\\"fab fa-whatsapp text-2xl\\\"></i> واتساب\",\"hero_facebook\":\"<i class=\\\"fab fa-facebook text-2xl\\\"></i> فيسبوك\",\"hero_support1\":\"<i class=\\\"fas fa-clock mr-1\\\"></i> 24/7 دعم\",\"hero_support2\":\"<i class=\\\"fas fa-shield-alt mr-1\\\"></i> ضمان الجودة\",\"hero_image_alt\":\"أبواب أوتوماتيكية من سينسور\",\"about_title\":\"من نحن\",\"about_heading\":\"شركة سينسور الأندلس للأبواب الفتوسيل الأوتوماتيك\",\"about_description\":\"خبرة واسعة في مجال الأبواب الأوتوماتيكية، نضمن لعملائنا أفضل الخدمات بجودة عالية وأسعار تنافسية.\",\"about_vision_title\":\"رؤيتنا\",\"about_vision_desc\":\"أن نكون الخيار الأول في جمهورية مصر العربية لحلول الأبواب الأوتوماتيكية الذكية والآمنة.\",\"about_mission_title\":\"رسالتنا\",\"about_mission_desc\":\"تقديم خدمات صيانة وتوريد متكاملة على مدار الساعة بأعلى معايير الاحترافية.\",\"about_values_title\":\"قيمنا\",\"about_values_desc\":\"الالتزام، السرعة، الأمان، والشفافية في التعامل مع جميع العملاء.\",\"services_title\":\"خدماتنا\",\"services_heading\":\"حلول متكاملة للأبواب الأوتوماتيكية\",\"service1_title\":\"صيانة دورية\",\"service1_desc\":\"عقود صيانة شهرية / سنوية تشمل فحص شامل وضمان استمرارية العمل.\",\"service2_title\":\"فريق 24 ساعة\",\"service2_desc\":\"فريق فني متخصص يعمل على مدار الساعة للاستجابة الطارئة وأعمال الصيانة.\",\"service3_title\":\"توريدات أبواب\",\"service3_desc\":\"توريد وتركيب أبواب أوتوماتيك للمستشفيات، المولات، الفنادق والمباني التجارية.\",\"service4_title\":\"قطع غيار\",\"service4_desc\":\"توفير قطع غيار أصلية لجميع موديلات الأبواب الأوتوماتيكية (فتوسيل وجميع الأنواع).\",\"gallery_title\":\"معرض تفاعلي\",\"gallery_heading\":\"مرر المؤشر لترى الأبواب تفتح\",\"gallery_desc\":\"تشكيلة واسعة من الأبواب الأوتوماتيكية المنزلقة بأنواعها المتعددة\",\"supply_title\":\"توريدات متخصصة\",\"supply_heading\":\"نخدم قطاعات حيوية\",\"supply_desc\":\"نوفر أبوابًا أوتوماتيكية عالية الجودة تناسب احتياجات المنشآت المختلفة.\",\"supply_hospital_title\":\"المستشفيات\",\"supply_hospital_desc\":\"أبواب بمعايير طبية صارمة، سهلة التعقيم ومضادة للبكتيريا.\",\"supply_mall_title\":\"المولات التجارية\",\"supply_mall_desc\":\"أبواب زجاجية أوتوماتيك بتصاميم عصرية تتحمل الحركة الكثيفة.\",\"supply_hotel_title\":\"الفنادق\",\"supply_hotel_desc\":\"مداخل فندقية فخمة بأبواب أوتوماتيكية تعزز تجربة الضيوف.\",\"testimonials_title\":\"آراء العملاء\",\"testimonials_heading\":\"ماذا يقول عملاؤنا عنا\",\"why_title\":\"لماذا تختار سينسور؟\",\"why_stat1_label\":\"دعم فني متواصل\",\"why_stat2_label\":\"مشروع منجز\",\"why_stat3_label\":\"عامًا من الخبرة\",\"why_stat4_label\":\"رضا العملاء\",\"contact_title\":\"تواصل معنا\",\"contact_heading\":\"نحن في انتظار استفسارك\",\"contact_text\":\"سواء كنت بحاجة إلى صيانة عاجلة، توريد أبواب جديدة، أو استشارة فنية، فريقنا جاهز للرد عليك فوراً.\",\"contact_phone_label\":\"اتصل بنا\",\"contact_phone\":\"01000046215\",\"contact_whatsapp_label\":\"واتساب\",\"contact_whatsapp\":\"01000046215\",\"contact_email_label\":\"البريد الإلكتروني\",\"contact_email\":\"info@sensor-doors.eg\",\"contact_address_label\":\"موقعنا\",\"contact_address\":\"٤٧٧ شارع الصفا متفرع من جسر السويس امام محطة مترو عمر ابن الخطاب\",\"form_title\":\"أرسل رسالة\",\"form_name_label\":\"الاسم الكامل\",\"form_name_placeholder\":\"أدخل اسمك\",\"form_phone_label\":\"رقم الجوال\",\"form_phone_placeholder\":\"01xxxxxxxx\",\"form_service_label\":\"نوع الخدمة\",\"form_service_options\":[\"صيانة دورية\",\"توريد أبواب\",\"قطع غيار\",\"استشارة فنية\",\"أخرى\"],\"form_message_label\":\"الرسالة\",\"form_message_placeholder\":\"اكتب تفاصيل طلبك...\",\"form_submit\":\"<i class=\\\"fas fa-paper-plane\\\"></i> إرسال الطلب\",\"footer_desc\":\"شركة رائدة في الأبواب الأوتوماتيكية (فتوسيل) مع صيانة و توريد قطع الغيار لجميع القطاعات.\",\"footer_quick_links\":\"روابط سريعة\",\"footer_follow\":\"تابعنا\",\"footer_copyright\":\"© 2026 شركة سينسور الأندلس للأبواب الفتوسيل الأوتوماتيك. جميع الحقوق محفوظة.\",\"whatsapp_float_title\":\"تواصل عبر واتساب\",\"nav_products\":\"المنتجات\",\"products_title\":\"كتالوج المنتجات\",\"products_heading\":\"معرض منتجات سينسور\",\"products_desc\":\"استعرض تشكيلة موديلات سينسور من الأبواب الأوتوماتيكية والحساسات وقطع الغيار — مواصفات كاملة، عرض سعر سريع عبر واتساب، ومقارنة بين الموديلات.\",\"products_search_placeholder\":\"ابحث باسم المنتج أو كود الموديل...\",\"products_cat_all\":\"كل المنتجات\",\"products_sector_all\":\"كل القطاعات\",\"products_sector_hospital\":\"مستشفيات\",\"products_sector_mall\":\"مولات\",\"products_sector_hotel\":\"فنادق\",\"products_sort_popular\":\"الأكثر طلبًا\",\"products_sort_new\":\"الأحدث\",\"products_sort_name\":\"الاسم\",\"products_featured_label\":\"المنتج المميز\",\"products_details\":\"التفاصيل\",\"products_quote\":\"عرض سعر واتساب\",\"products_quote_note\":\"اطلب عرض سعر\",\"products_compare_add\":\"أضف للمقارنة\",\"products_compare_added\":\"تمت الإضافة ✓\",\"products_empty\":\"لا توجد منتجات مطابقة للبحث\",\"products_empty_reset\":\"إعادة ضبط الفلاتر\",\"products_trust1_title\":\"ضمان 36 شهرًا\",\"products_trust1_desc\":\"على جميع الموديلات مع ضمان مكتوب\",\"products_trust2_title\":\"تركيب وصيانة معتمدة\",\"products_trust2_desc\":\"فريق فني متخصص يركب ويصون جميع الموديلات\",\"products_trust3_title\":\"قطع غيار أصلية\",\"products_trust3_desc\":\"مخزون دائم من قطع الغيار لجميع الموديلات\",\"products_qv_specs\":\"المواصفات الفنية\",\"products_qv_projects\":\"مشاريع نفّذناها بهذا المنتج\",\"products_qv_request\":\"اطلب عبر النموذج\",\"products_compare_title\":\"المقارنة\",\"products_compare_now\":\"قارن الآن\",\"products_compare_clear\":\"مسح\",\"products_compare_hint\":\"اختر موديلين على الأقل للمقارنة\",\"products_compare_max\":\"يمكن مقارنة 3 موديلات كحد أقصى\",\"products_hover_hint\":\"مرّر المؤشر لفتح الباب\",\"cat_sliding\":\"أبواب منزلقة\",\"cat_hermetic\":\"أبواب هيرميتية\",\"cat_fire\":\"ضد الحريق\",\"cat_swing\":\"أحادية الطرف\",\"cat_telescopic\":\"تلسكوبية\",\"cat_curved\":\"مقوّسة\",\"cat_shutter\":\"شتر وروولات\",\"cat_parts\":\"قطع غيار وحساسات\",\"badge_ce\":\"CE معتمد\",\"badge_tuv\":\"TÜV معتمد\",\"badge_warranty\":\"ضمان 36 شهر\",\"badge_best\":\"الأكثر مبيعًا\",\"badge_new\":\"جديد\",\"spec_model\":\"كود الموديل\",\"spec_cat\":\"الفئة\",\"spec_motor\":\"الموتور\",\"spec_weight\":\"أقصى وزن\",\"spec_width\":\"أقصى عرض\",\"spec_speed\":\"سرعة الفتح\",\"spec_power\":\"التغذية الكهربائية\",\"spec_noise\":\"مستوى الضوضاء\",\"spec_range\":\"مدى الكشف\",\"spec_fire\":\"مقاومة الحريق\",\"spec_warranty\":\"الضمان\",\"spec_use\":\"الاستخدام\"},\"en\":{\"title\":\"Sensor - Automatic Doors\",\"meta_desc\":\"Sensor Al-Andalos Automatic Doors – Maintenance, supply and installation of automatic doors for hospitals, malls and hotels\",\"logo_text\":\"Sensor\",\"logo_sub\":\"Al-Andalos Auto Doors\",\"nav_home\":\"Home\",\"nav_about\":\"About\",\"nav_services\":\"Services\",\"nav_gallery\":\"Door Gallery\",\"nav_supply\":\"Supply\",\"nav_testimonials\":\"Testimonials\",\"nav_contact\":\"Contact\",\"nav_phone\":\"<i class=\\\"fas fa-phone-alt\\\"></i> 01000046215\",\"mobile_call\":\"<i class=\\\"fas fa-phone-alt\\\"></i> Call Now\",\"hero_headline\":\"Automatic Doors <br/>with Highest Standards of <span class=\\\"text-cyan-300\\\">Quality & Safety</span>\",\"hero_subtext\":\"Periodic maintenance · 24/7 team · Door supply for hospitals, malls, hotels · Spare parts for all models\",\"hero_whatsapp\":\"<i class=\\\"fab fa-whatsapp text-2xl\\\"></i> WhatsApp\",\"hero_facebook\":\"<i class=\\\"fab fa-facebook text-2xl\\\"></i> Facebook\",\"hero_support1\":\"<i class=\\\"fas fa-clock mr-1\\\"></i> 24/7 Support\",\"hero_support2\":\"<i class=\\\"fas fa-shield-alt mr-1\\\"></i> Quality Guarantee\",\"hero_image_alt\":\"Sensor Automatic Doors\",\"about_title\":\"About Us\",\"about_heading\":\"Sensor Al-Andalos Automatic Doors Company\",\"about_description\":\"Extensive experience in automatic doors, ensuring our customers the best services with high quality and competitive prices.\",\"about_vision_title\":\"Our Vision\",\"about_vision_desc\":\"To be the first choice in Egypt for smart and safe automatic door solutions.\",\"about_mission_title\":\"Our Mission\",\"about_mission_desc\":\"Provide integrated maintenance and supply services around the clock with the highest professional standards.\",\"about_values_title\":\"Our Values\",\"about_values_desc\":\"Commitment, speed, safety, and transparency in dealing with all customers.\",\"services_title\":\"Our Services\",\"services_heading\":\"Integrated Solutions for Automatic Doors\",\"service1_title\":\"Periodic Maintenance\",\"service1_desc\":\"Monthly / annual maintenance contracts including comprehensive inspection and operation guarantee.\",\"service2_title\":\"24/7 Team\",\"service2_desc\":\"A specialized technical team working around the clock for emergency response and maintenance work.\",\"service3_title\":\"Door Supply\",\"service3_desc\":\"Supply and installation of automatic doors for hospitals, malls, hotels and commercial buildings.\",\"service4_title\":\"Spare Parts\",\"service4_desc\":\"Providing original spare parts for all automatic door models (Sensor and all types).\",\"gallery_title\":\"Interactive Gallery\",\"gallery_heading\":\"Hover to See Doors Open\",\"gallery_desc\":\"A wide range of sliding automatic doors in various types\",\"supply_title\":\"Specialized Supply\",\"supply_heading\":\"Serving Vital Sectors\",\"supply_desc\":\"We provide high-quality automatic doors that meet the needs of various facilities.\",\"supply_hospital_title\":\"Hospitals\",\"supply_hospital_desc\":\"Doors with strict medical standards, easy to sterilize and antibacterial.\",\"supply_mall_title\":\"Malls\",\"supply_mall_desc\":\"Modern automatic glass doors that withstand high traffic.\",\"supply_hotel_title\":\"Hotels\",\"supply_hotel_desc\":\"Luxurious hotel entrances with automatic doors that enhance the guest experience.\",\"testimonials_title\":\"Testimonials\",\"testimonials_heading\":\"What Our Clients Say\",\"why_title\":\"Why Choose Sensor?\",\"why_stat1_label\":\"Continuous Support\",\"why_stat2_label\":\"Completed Projects\",\"why_stat3_label\":\"Years of Experience\",\"why_stat4_label\":\"Customer Satisfaction\",\"contact_title\":\"Contact Us\",\"contact_heading\":\"We are waiting for your inquiry\",\"contact_text\":\"Whether you need urgent maintenance, new door supply, or technical consultation, our team is ready to respond immediately.\",\"contact_phone_label\":\"Call Us\",\"contact_phone\":\"+201000046215\",\"contact_whatsapp_label\":\"WhatsApp\",\"contact_whatsapp\":\"+201000046215\",\"contact_email_label\":\"Email\",\"contact_email\":\"info@sensor-doors.sa\",\"contact_address_label\":\"Location\",\"contact_address\":\"477 Al Safa St., branching from Suez Bridge, in front of Omar Ibn Al Khattab Metro Station\",\"form_title\":\"Send a Message\",\"form_name_label\":\"Full Name\",\"form_name_placeholder\":\"Enter your name\",\"form_phone_label\":\"Mobile Number\",\"form_phone_placeholder\":\"01xxxxxxxx\",\"form_service_label\":\"Service Type\",\"form_service_options\":[\"Periodic Maintenance\",\"Door Supply\",\"Spare Parts\",\"Technical Consultation\",\"Other\"],\"form_message_label\":\"Message\",\"form_message_placeholder\":\"Write your request details...\",\"form_submit\":\"<i class=\\\"fas fa-paper-plane\\\"></i> Send Request\",\"footer_desc\":\"A leading company in automatic doors (Sensor) – maintenance, supply, spare parts for all sectors.\",\"footer_quick_links\":\"Quick Links\",\"footer_follow\":\"Follow Us\",\"footer_copyright\":\"© 2026 Sensor Al-Andalos Automatic Doors. All rights reserved.\",\"whatsapp_float_title\":\"Contact via WhatsApp\",\"nav_products\":\"Products\",\"products_title\":\"Product Catalog\",\"products_heading\":\"Sensor Product Showroom\",\"products_desc\":\"Browse Sensor's range of automatic doors, sensors and spare parts — full specs, quick WhatsApp quotes and side-by-side model comparison.\",\"products_search_placeholder\":\"Search by product name or model code...\",\"products_cat_all\":\"All Products\",\"products_sector_all\":\"All Sectors\",\"products_sector_hospital\":\"Hospitals\",\"products_sector_mall\":\"Malls\",\"products_sector_hotel\":\"Hotels\",\"products_sort_popular\":\"Most Popular\",\"products_sort_new\":\"Newest\",\"products_sort_name\":\"Name\",\"products_featured_label\":\"Featured Product\",\"products_details\":\"Details\",\"products_quote\":\"WhatsApp Quote\",\"products_quote_note\":\"Request a quote\",\"products_compare_add\":\"Add to compare\",\"products_compare_added\":\"Added ✓\",\"products_empty\":\"No products match your search\",\"products_empty_reset\":\"Reset filters\",\"products_trust1_title\":\"36-Month Warranty\",\"products_trust1_desc\":\"On all models with written warranty\",\"products_trust2_title\":\"Certified Installation & Service\",\"products_trust2_desc\":\"A specialized team installs and maintains all models\",\"products_trust3_title\":\"Original Spare Parts\",\"products_trust3_desc\":\"Permanent stock of spare parts for all models\",\"products_qv_specs\":\"Technical Specifications\",\"products_qv_projects\":\"Projects Built With This Product\",\"products_qv_request\":\"Request via Form\",\"products_compare_title\":\"Compare\",\"products_compare_now\":\"Compare Now\",\"products_compare_clear\":\"Clear\",\"products_compare_hint\":\"Select at least two models to compare\",\"products_compare_max\":\"You can compare up to 3 models\",\"products_hover_hint\":\"Hover to open the doors\",\"cat_sliding\":\"Sliding Doors\",\"cat_hermetic\":\"Hermetic Doors\",\"cat_fire\":\"Fire Rated\",\"cat_swing\":\"Swing Doors\",\"cat_telescopic\":\"Telescopic\",\"cat_curved\":\"Curved\",\"cat_shutter\":\"Rolling Shutters\",\"cat_parts\":\"Parts & Sensors\",\"badge_ce\":\"CE Certified\",\"badge_tuv\":\"TÜV Approved\",\"badge_warranty\":\"36-Month Warranty\",\"badge_best\":\"Best Seller\",\"badge_new\":\"New\",\"spec_model\":\"Model Code\",\"spec_cat\":\"Category\",\"spec_motor\":\"Motor\",\"spec_weight\":\"Max Weight\",\"spec_width\":\"Max Width\",\"spec_speed\":\"Opening Speed\",\"spec_power\":\"Power\",\"spec_noise\":\"Noise Level\",\"spec_range\":\"Detection Range\",\"spec_fire\":\"Fire Resistance\",\"spec_warranty\":\"Warranty\",\"spec_use\":\"Use Case\"}},\"categories\":[{\"id\":\"sliding\",\"label\":{\"ar\":\"أبواب منزلقة\",\"en\":\"Sliding Doors\"}},{\"id\":\"hermetic\",\"label\":{\"ar\":\"أبواب هيرميتية\",\"en\":\"Hermetic Doors\"}},{\"id\":\"fire\",\"label\":{\"ar\":\"ضد الحريق\",\"en\":\"Fire Rated\"}},{\"id\":\"swing\",\"label\":{\"ar\":\"أحادية الطرف\",\"en\":\"Swing Doors\"}},{\"id\":\"telescopic\",\"label\":{\"ar\":\"تلسكوبية\",\"en\":\"Telescopic\"}},{\"id\":\"curved\",\"label\":{\"ar\":\"مقوّسة\",\"en\":\"Curved\"}},{\"id\":\"shutter\",\"label\":{\"ar\":\"شتر وروولات\",\"en\":\"Rolling Shutters\"}},{\"id\":\"parts\",\"label\":{\"ar\":\"قطع غيار وحساسات\",\"en\":\"Parts & Sensors\"}}],\"products\":[{\"id\":\"SD-2200\",\"cat\":\"sliding\",\"rank\":1,\"isNew\":false,\"featured\":true,\"sectors\":[\"mall\",\"hotel\"],\"img\":\"images/products/sd-2200.jpg\",\"name\":{\"ar\":\"باب فتوسيل منزلق SD-2200\",\"en\":\"SD-2200 Sliding Auto Door\"},\"tagline\":{\"ar\":\"الخيار الأمثل للمداخل ذات الحركة الكثيفة\",\"en\":\"The ideal choice for high-traffic entrances\"},\"desc\":{\"ar\":\"باب منزلق أوتوماتيكي بحساس رادار ذكي وموتور 55 واط، يتحمل حتى 150 كجم لكل ضلفة، مثالي للمولات والفنادق والمباني الإدارية. يعمل بهدوء تام مع إمكانية التحكم في سرعة الفتح والغلق.\",\"en\":\"An automatic sliding door with a smart radar sensor and 55W motor, handling up to 150 kg per leaf. Ideal for malls, hotels and office buildings. Ultra-quiet operation with adjustable opening and closing speed.\"},\"specs\":{\"motor\":\"55W\",\"weight\":\"150 kg\",\"width\":\"3000 mm\",\"speed\":\"600 mm/s\",\"power\":\"220V / 50Hz\",\"noise\":\"≤ 45 dB\",\"warranty\":{\"ar\":\"36 شهرًا\",\"en\":\"36 months\"}},\"active\":true},{\"id\":\"HD-3300\",\"cat\":\"hermetic\",\"rank\":2,\"isNew\":false,\"featured\":false,\"sectors\":[\"hospital\"],\"img\":\"images/products/hd-3300.jpg\",\"name\":{\"ar\":\"باب هيرميتى للمستشفيات HD-3300\",\"en\":\"HD-3300 Hermetic Hospital Door\"},\"tagline\":{\"ar\":\"عزل كامل وبيئة معقمة لغرف العمليات\",\"en\":\"Complete sealing for a sterile environment\"},\"desc\":{\"ar\":\"باب منزلق هيرميتى بحشوة مانعة للتسرب يحقق عزلاً كاملاً للصوت والغبار والهواء، مصمم لغرف العمليات والوحدات العناية المركزة، سهل التعقيم ومطابق للمعايير الطبية.\",\"en\":\"A hermetically sealed sliding door designed for operating rooms and ICUs. Blocks air, dust and sound; easy to sterilize and compliant with medical standards.\"},\"specs\":{\"motor\":\"100W\",\"weight\":\"200 kg\",\"width\":\"2500 mm\",\"speed\":\"400 mm/s\",\"power\":\"220V / 50Hz\",\"noise\":\"≤ 42 dB\",\"warranty\":{\"ar\":\"36 شهرًا\",\"en\":\"36 months\"}},\"active\":true},{\"id\":\"FD-500\",\"cat\":\"fire\",\"rank\":3,\"isNew\":false,\"featured\":false,\"sectors\":[\"hospital\",\"hotel\"],\"img\":\"images/products/fd-500.jpg\",\"name\":{\"ar\":\"باب أوتوماتيك ضد الحريق FD-500\",\"en\":\"FD-500 Fire-Rated Auto Door\"},\"tagline\":{\"ar\":\"حماية معتمدة تصمد أمام الحريق\",\"en\":\"Certified protection that endures fire\"},\"desc\":{\"ar\":\"باب معدني أوتوماتيك مقاوم للحريق بشهادة CE، يغلق تلقائيًا عند انذار الحريق، مزود بزجاج مقاوم للحرارة وإطارات مقوّاة — مثالي للممرات الطوارئ والمصاعد والمنشآت الحيوية.\",\"en\":\"A CE-certified fire-rated automatic door that closes upon fire alarm. Heat-resistant glass and reinforced frames — ideal for emergency corridors, elevators and critical facilities.\"},\"specs\":{\"motor\":\"80W\",\"weight\":\"180 kg\",\"width\":\"2200 mm\",\"speed\":\"300 mm/s\",\"power\":\"220V / 50Hz\",\"fire\":{\"ar\":\"حتى 120 دقيقة\",\"en\":\"Up to 120 min\"},\"warranty\":{\"ar\":\"36 شهرًا\",\"en\":\"36 months\"}},\"active\":true},{\"id\":\"TL-1800\",\"cat\":\"telescopic\",\"rank\":4,\"isNew\":false,\"featured\":false,\"sectors\":[\"mall\",\"hospital\"],\"img\":\"images/products/tl-1800.jpg\",\"name\":{\"ar\":\"باب تلسكوبي TL-1800\",\"en\":\"TL-1800 Telescopic Auto Door\"},\"tagline\":{\"ar\":\"فتحة عريضة في مساحة سقف صغيرة\",\"en\":\"A wide opening in a compact space\"},\"desc\":{\"ar\":\"أربع ضلف متراكبة تفتح بالتتابع لتوفير أقصى عرض ممكن للعبور مع تقليل المساحة المطلوبة فوق الباب، مثالي للمداخل العريضة في المولات والمنشآت الطبية.\",\"en\":\"Four overlapping leaves open sequentially to provide maximum passage width with minimal header space. Ideal for wide entrances at malls and medical facilities.\"},\"specs\":{\"motor\":\"75W\",\"weight\":\"120 kg\",\"width\":\"4200 mm\",\"speed\":\"550 mm/s\",\"power\":\"220V / 50Hz\",\"warranty\":{\"ar\":\"36 شهرًا\",\"en\":\"36 months\"}},\"active\":true},{\"id\":\"SW-120\",\"cat\":\"swing\",\"rank\":5,\"isNew\":false,\"featured\":false,\"sectors\":[\"hospital\",\"mall\"],\"img\":\"images/products/sw-120.jpg\",\"name\":{\"ar\":\"باب أوتوماتيك أحادي الطرف SW-120\",\"en\":\"SW-120 Automatic Swing Door\"},\"tagline\":{\"ar\":\"حل عملي للمداخل متوسطة الحركة\",\"en\":\"A practical solution for medium-traffic entrances\"},\"desc\":{\"ar\":\"مشغّل أحادي الطرف بذراع خارجية، مناسب للأبواب القائمة والجاهزة بدون الحاجة لأعمال تكسير، يعمل بالحساس أو الزرار أو البطاقة الذكية.\",\"en\":\"A single-leaf swing operator with an external arm, suitable for existing doors without major construction. Operates via sensor, push button or smart card.\"},\"specs\":{\"motor\":\"60W\",\"weight\":\"120 kg\",\"width\":\"1200 mm\",\"speed\":\"450 mm/s\",\"power\":\"220V / 50Hz\",\"warranty\":{\"ar\":\"24 شهرًا\",\"en\":\"24 months\"}},\"active\":true},{\"id\":\"CV-900\",\"cat\":\"curved\",\"rank\":6,\"isNew\":true,\"featured\":false,\"sectors\":[\"hotel\",\"mall\"],\"img\":\"images/products/cv-900.jpg\",\"name\":{\"ar\":\"باب مقوّس أوتوماتيك CV-900\",\"en\":\"CV-900 Curved Auto Door\"},\"tagline\":{\"ar\":\"لمسة معمارية فاخرة للمداخل الرئيسية\",\"en\":\"A luxurious architectural statement\"},\"desc\":{\"ar\":\"باب منزلق بزجاج منحنى ومسار دائري يمنح مظهرًا فاخرًا للمداخل الرئيسية، مثالي للفنادق والمولات الراقية مع تشغيل هادئ وسلس.\",\"en\":\"A curved sliding glass door with an arc track for main entrances. Perfect for luxury hotels and upscale malls, with smooth and silent operation.\"},\"specs\":{\"motor\":\"55W\",\"weight\":\"130 kg\",\"width\":\"3600 mm\",\"speed\":\"500 mm/s\",\"power\":\"220V / 50Hz\",\"warranty\":{\"ar\":\"36 شهرًا\",\"en\":\"36 months\"}},\"active\":true},{\"id\":\"RS-600\",\"cat\":\"shutter\",\"rank\":7,\"isNew\":false,\"featured\":false,\"sectors\":[\"mall\"],\"img\":\"images/products/rs-600.jpg\",\"name\":{\"ar\":\"شتر رول أوتوماتيك RS-600\",\"en\":\"RS-600 Automatic Rolling Shutter\"},\"tagline\":{\"ar\":\"أمان عالٍ للمحلات والمخازن\",\"en\":\"High security for shops and warehouses\"},\"desc\":{\"ar\":\"شتر معدني متحرك بموتور قوي وتحكم عن بُعد، يتوفر بمقاسات مخصصة مع خيارات عزل حراري وضوضاء منخفضة، مناسب للمحلات والمخازن والجراجات.\",\"en\":\"A metal rolling shutter with a powerful motor and remote control. Custom sizes available with thermal insulation and low-noise options.\"},\"specs\":{\"motor\":\"350W\",\"weight\":{\"ar\":\"حتى 40 م²\",\"en\":\"Up to 40 m²\"},\"width\":\"6000 mm\",\"speed\":\"150 mm/s\",\"power\":\"220V / 50Hz\",\"warranty\":{\"ar\":\"24 شهرًا\",\"en\":\"24 months\"}},\"active\":true},{\"id\":\"PX-900 PRO\",\"cat\":\"parts\",\"rank\":8,\"isNew\":true,\"featured\":false,\"sectors\":[\"hospital\",\"mall\",\"hotel\"],\"img\":\"images/products/px-900.jpg\",\"name\":{\"ar\":\"حساس رادار PX-900 PRO\",\"en\":\"PX-900 PRO Radar Motion Sensor\"},\"tagline\":{\"ar\":\"كشف ذكي لفتح الأبواب بدون لمس\",\"en\":\"Smart detection for hands-free entry\"},\"desc\":{\"ar\":\"حساس رادار ميكروويف للكشف عن الاقتراب وفتح الأبواب تلقائيًا، يعمل بكفاءة في جميع الظروف الجوية، متوافق مع جميع موديلات الأبواب الأوتوماتيكية.\",\"en\":\"A microwave radar sensor that detects approaching motion to open doors automatically. Efficient in all weather conditions and compatible with all automatic door models.\"},\"specs\":{\"power\":\"24V DC\",\"range\":{\"ar\":\"حتى 4 متر\",\"en\":\"Up to 4 m\"},\"warranty\":{\"ar\":\"12 شهرًا\",\"en\":\"12 months\"}},\"active\":true},{\"id\":\"OP-55\",\"cat\":\"parts\",\"rank\":9,\"isNew\":false,\"featured\":false,\"sectors\":[\"hospital\",\"mall\",\"hotel\"],\"img\":\"images/products/op-55.jpg\",\"name\":{\"ar\":\"مشغّل باب أوتوماتيك OP-55\",\"en\":\"OP-55 Door Operator Unit\"},\"tagline\":{\"ar\":\"قلب الأبواب الأوتوماتيكية\",\"en\":\"The heart of every automatic door\"},\"desc\":{\"ar\":\"وحدة المشغّل الكاملة (الموتور والكونترول والسير) لجميع الأبواب المنزلقة، قطعة غيار أصلية بضمان، مثالية لاستبدال الوحدات القديمة أو ترقية الأبواب اليدوية.\",\"en\":\"The complete operator unit (motor, controller and belt) for all sliding doors. An original spare part with warranty — perfect for replacing old units or upgrading manual doors.\"},\"specs\":{\"motor\":\"55W\",\"weight\":\"150 kg\",\"width\":\"3000 mm\",\"power\":\"220V / 50Hz\",\"warranty\":{\"ar\":\"12 شهرًا\",\"en\":\"12 months\"}},\"active\":true}],\"testimonials\":[{\"id\":\"t1\",\"name\":\"د. أحمد محمد\",\"role\":{\"ar\":\"مدير مستشفى السلام\",\"en\":\"Director of Al Salam Hospital\"},\"stars\":5,\"text\":{\"ar\":\"خدمة ممتازة وسريعة، ركبوا لنا أبواب أوتوماتيكية في المستشفى بكفاءة عالية. أنصح بهم بشدة.\",\"en\":\"Excellent and fast service. They installed automatic doors at the hospital with great efficiency. Highly recommended.\"}},{\"id\":\"t2\",\"name\":\"م. سارة علي\",\"role\":{\"ar\":\"مديرة مول النخيل\",\"en\":\"Manager of Al Nakheel Mall\"},\"stars\":5,\"text\":{\"ar\":\"فريق الصيانة متاح 24 ساعة، وعقود الصيانة عندهم ممتازة. الأبواب شغالة بكفاءة من سنتين بدون مشاكل.\",\"en\":\"The maintenance team is available 24/7 and their contracts are excellent. The doors have been running efficiently for two years without issues.\"}},{\"id\":\"t3\",\"name\":\"أ. كريم حسن\",\"role\":{\"ar\":\"مالك فندق جراند بلازا\",\"en\":\"Owner of Grand Plaza Hotel\"},\"stars\":4.5,\"text\":{\"ar\":\"أسعار منافسة وجودة عالية في توريد الأبواب للفندق. المظهر فخم والتركيب احترافي.\",\"en\":\"Competitive prices and high quality in supplying the hotel doors. Luxurious look and professional installation.\"}}],\"messages\":[]}";
    if (typeof window === 'undefined' || !window.fetch) return;

    const _fetch = window.fetch.bind(window);
    const DB_KEY = 'sensor-local-db';
    const PW_KEY = 'sensor-local-pw';
    const TOKEN = 'sensor-local-token';
    const DEFAULT_PW = 'sensor2026';

    let mode = 'unknown'; // 'server' | 'local'
    let db = null;

    /* ---------------- helpers ---------------- */
    function json(status, data) {
        return { ok: status < 400, status: status, json: async function () { return data; } };
    }
    function save() {
        try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) { /* quota */ }
    }
    async function ensureDb() {
        if (db) return;
        try {
            const saved = localStorage.getItem(DB_KEY);
            if (saved) { db = JSON.parse(saved); return; }
        } catch (e) { /* corrupted */ }
        try {
            const res = await _fetch('/data/seed.json');
            db = await res.json();
        } catch (e) {
            db = JSON.parse(EMBEDDED_SEED_JSON);
        }
        db.messages = db.messages || [];
        save();
    }
    function authed(opts) {
        const h = (opts && opts.headers) || {};
        const a = h['Authorization'] || h['authorization'] || '';
        return a === 'Bearer ' + TOKEN;
    }
    function publicSettings() {
        const s = db.settings || {};
        return {
            whatsapp: s.whatsapp || '', phone: s.phone || '', email: s.email || '',
            facebook: s.facebook || '', addressAr: s.addressAr || '', addressEn: s.addressEn || ''
        };
    }
    function find(list, id) { for (let i = 0; i < list.length; i++) if (list[i].id === id) return i; return -1; }

    /* ---------------- router ---------------- */
    async function handle(u, opts) {
        await ensureDb();
        const method = (opts.method || 'GET').toUpperCase();
        const url = new URL(u, 'http://local');
        const path = url.pathname;
        const qid = url.searchParams.get('id') || '';
        let body = {};
        try { body = opts.body ? JSON.parse(opts.body) : {}; } catch (e) { /* empty */ }

        // public content
        if (method === 'GET' && path === '/api/content') {
            return json(200, {
                settings: publicSettings(),
                i18n: db.i18n || { ar: {}, en: {} },
                categories: db.categories || [],
                products: (db.products || []).filter((p) => p.active !== false),
                testimonials: db.testimonials || []
            });
        }

        // login
        if (method === 'POST' && path === '/api/login') {
            const pw = localStorage.getItem(PW_KEY) || DEFAULT_PW;
            if (String(body.password || '') !== pw) return json(401, { error: 'wrong password' });
            return json(200, { token: TOKEN, expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 });
        }

        // public message (same-browser inbox)
        if (method === 'POST' && path === '/api/messages') {
            const name = String(body.name || '').trim(), phone = String(body.phone || '').trim(), message = String(body.message || '').trim();
            if (!name || !phone || !message) return json(400, { error: 'name, phone and message are required' });
            db.messages.unshift({
                id: 'm' + Date.now() + Math.floor(Math.random() * 1000),
                name: name.slice(0, 120), phone: phone.slice(0, 40),
                service: String(body.service || '').slice(0, 120), message: message.slice(0, 2000),
                product: String(body.product || '').slice(0, 200), source: String(body.source || 'form').slice(0, 40),
                status: 'new', createdAt: new Date().toISOString()
            });
            save();
            return json(201, { ok: true, id: db.messages[0].id });
        }

        // ---- admin (auth required) ----
        const isAdmin = path.indexOf('/api/admin/') === 0;
        const isMsgOp = path === '/api/messages' && qid && (method === 'PUT' || method === 'DELETE');
        if (isAdmin || isMsgOp) {
            if (!authed(opts)) return json(401, { error: 'unauthorized' });

            // state / export
            if (method === 'GET' && path === '/api/admin/state') {
                if (url.searchParams.get('export')) {
                    return json(200, {
                        exportedAt: new Date().toISOString(), settings: db.settings || {}, i18n: db.i18n || { ar: {}, en: {} },
                        categories: db.categories || [], products: db.products || [],
                        testimonials: db.testimonials || [], messages: db.messages || []
                    });
                }
                return json(200, {
                    settings: publicSettings(), i18n: db.i18n || { ar: {}, en: {} },
                    categories: db.categories || [], products: db.products || [],
                    testimonials: db.testimonials || [], messages: db.messages || [], storage: 'local'
                });
            }

            // import
            if (method === 'POST' && path === '/api/admin/settings' && url.searchParams.get('action') === 'import') {
                ['settings', 'i18n', 'categories', 'products', 'testimonials', 'messages'].forEach(function (k) {
                    if (body[k] !== undefined) db[k] = body[k];
                });
                save();
                return json(200, { ok: true });
            }

            // password change
            if (method === 'POST' && path === '/api/admin/settings' && url.searchParams.get('action') === 'password') {
                const cur = localStorage.getItem(PW_KEY) || DEFAULT_PW;
                if (String(body.current || '') !== cur) return json(400, { error: 'wrong current password' });
                if (!body.next || String(body.next).length < 6) return json(400, { error: 'weak password' });
                localStorage.setItem(PW_KEY, String(body.next));
                return json(200, { ok: true });
            }

            // upload → data URL مضمّن
            if (method === 'POST' && path === '/api/admin/settings' && url.searchParams.get('action') === 'upload') {
                if (!body.dataUrl) return json(400, { error: 'missing dataUrl' });
                return json(201, { ok: true, url: String(body.dataUrl) });
            }

            // settings update
            if (method === 'PUT' && path === '/api/admin/settings') {
                db.settings = Object.assign({}, db.settings || {}, body);
                save();
                return json(200, { ok: true });
            }

            // content / testimonials
            if (method === 'PUT' && path === '/api/admin/content') {
                if (url.searchParams.get('section') === 'testimonials') {
                    db.testimonials = body.testimonials || [];
                } else if (body.i18n !== undefined) {
                    db.i18n = body.i18n;
                } else {
                    ['settings', 'categories', 'products', 'testimonials'].forEach(function (k) {
                        if (body[k] !== undefined) db[k] = body[k];
                    });
                }
                save();
                return json(200, { ok: true });
            }

            // products CRUD
            if (path === '/api/admin/product' || path === '/api/admin/products') {
                const id = qid || String(body.id || '');
                db.products = db.products || [];
                if (method === 'POST') {
                    if (!body.id) return json(400, { error: 'id required' });
                    if (find(db.products, body.id) >= 0) return json(409, { error: 'duplicate id' });
                    db.products.push(body); save();
                    return json(200, { ok: true, product: body });
                }
                const idx = find(db.products, id);
                if (idx < 0) return json(404, { error: 'product not found' });
                if (method === 'PUT') { db.products[idx] = Object.assign({}, db.products[idx], body, { id: id }); save(); return json(200, { ok: true, product: db.products[idx] }); }
                if (method === 'DELETE') { db.products.splice(idx, 1); save(); return json(200, { ok: true }); }
            }

            // categories CRUD
            if (path === '/api/admin/category' || path === '/api/admin/categories') {
                const id = qid || String(body.id || '');
                db.categories = db.categories || [];
                if (method === 'POST') {
                    if (!body.id) return json(400, { error: 'id required' });
                    if (find(db.categories, body.id) >= 0) return json(409, { error: 'duplicate id' });
                    db.categories.push(body); save();
                    return json(200, { ok: true, category: body });
                }
                const idx = find(db.categories, id);
                if (idx < 0) return json(404, { error: 'category not found' });
                if (method === 'PUT') { db.categories[idx] = Object.assign({}, db.categories[idx], body, { id: id }); save(); return json(200, { ok: true, category: db.categories[idx] }); }
                if (method === 'DELETE') { db.categories.splice(idx, 1); save(); return json(200, { ok: true }); }
            }

            // messages ops (admin)
            if (isMsgOp) {
                db.messages = db.messages || [];
                const idx = find(db.messages, qid);
                if (idx < 0) return json(404, { error: 'message not found' });
                if (method === 'PUT') { db.messages[idx] = Object.assign({}, db.messages[idx], body); save(); return json(200, { ok: true, message: db.messages[idx] }); }
                if (method === 'DELETE') { db.messages.splice(idx, 1); save(); return json(200, { ok: true }); }
            }

            return json(404, { error: 'unknown endpoint' });
        }

        return json(404, { error: 'unknown endpoint' });
    }

    /* ---------------- detection + fetch patch ---------------- */
    const ready = (async function () {
        try {
            const res = await _fetch('/api/content', { headers: { 'Accept': 'application/json' } });
            const ct = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
            if (res.ok && ct.indexOf('application/json') >= 0) { mode = 'server'; return; }
        } catch (e) { /* no server */ }
        mode = 'local';
        try {
            await ensureDb();
            document.addEventListener('DOMContentLoaded', function () {
                const bar = document.createElement('div');
                bar.id = 'local-mode-bar';
                bar.textContent = '⚙️ وضع محلي — البيانات محفوظة في هذا المتصفح (Vercel بدون API) · التصدير/الاستيراد متاح من الإعدادات';
                bar.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:9999;background:#7c5c00;color:#fff;font:12px/1.8 sans-serif;text-align:center;padding:2px 10px';
                document.body.appendChild(bar);
            });
        } catch (e) { /* ignore */ }
    })();

    window.__sensorAdminMode = function () { return mode; };
    window.fetch = async function (input, init) {
        await ready;
        const u = typeof input === 'string' ? input : (input && input.url) || '';
        if (mode === 'local' && u.indexOf('/api/') === 0) {
            return handle(u, init || {});
        }
        return _fetch(input, init);
    };
})();


'use strict';

// ---------------------------------------------------------------- helpers

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

function esc(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmtDate(iso) {
    if (!iso) return '—';
    try {
        return new Date(iso).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' });
    } catch (e) {
        return iso;
    }
}

function toast(message, type) {
    const box = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'success');
    el.innerHTML = '<i class="fas ' + (type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + esc(message);
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 3200);
    setTimeout(() => el.remove(), 3600);
}

function setSaving(on) {
    $('#save-indicator').classList.toggle('hidden', !on);
}

function openModal(html, wide) {
    const modal = $('#modal');
    const card = $('#modal-card');
    card.className = 'modal-card' + (wide ? ' wide' : '');
    card.innerHTML = html;
    modal.classList.remove('hidden');
}

function closeModal() {
    $('#modal').classList.add('hidden');
    $('#modal-card').innerHTML = '';
}

// ---------------------------------------------------------------- api

const TOKEN_KEY = 'sensor-admin-token';
let token = localStorage.getItem(TOKEN_KEY) || '';

async function api(path, options) {
    const opts = options || {};
    const headers = { 'Accept': 'application/json', ...(opts.headers || {}) };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';

    let res;
    try {
        res = await fetch(path, {
            method: opts.method || 'GET',
            headers,
            body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
        });
    } catch (e) {
        throw new Error('تعذر الاتصال بالسيرفر');
    }

    let data = {};
    try { data = await res.json(); } catch (e) { /* empty */ }

    if (res.status === 401) {
        logout();
        throw new Error('انتهت الجلسة، سجل الدخول مرة أخرى');
    }
    if (!res.ok) {
        const msg = data.code === 'READ_ONLY'
            ? 'التخزين السحابي غير مفعّل على هذه الاستضافة — فعّل Vercel KV (Marketplace ← Upstash) أو استخدم التصدير من الإعدادات'
            : (data.error || 'فشل الطلب (' + res.status + ')');
        const err = new Error(msg);
        err.code = data.code;
        err.status = res.status;
        throw err;
    }
    return data;
}

// ---------------------------------------------------------------- state

const state = {
    db: null,
    page: 'overview',
    msgFilter: 'all',
    msgSearch: '',
    prodSearch: '',
    prodCat: 'all',
    contentTab: 'hero'
};

async function loadState() {
    state.db = await api('/api/admin/state');
    updateMessagesBadge();
}

function updateMessagesBadge() {
    const badge = $('#messages-badge');
    const news = (state.db && state.db.messages || []).filter((m) => m.status === 'new').length;
    badge.textContent = news;
    badge.classList.toggle('hidden', news === 0);
}

// ---------------------------------------------------------------- auth views

function showLogin() {
    $('#login-screen').classList.remove('hidden');
    $('#app').classList.add('hidden');
}

function showApp() {
    $('#login-screen').classList.add('hidden');
    $('#app').classList.remove('hidden');
}

function logout() {
    token = '';
    localStorage.removeItem(TOKEN_KEY);
    showLogin();
}

$('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = $('#login-password').value;
    const btn = $('#login-btn');
    btn.disabled = true;
    $('#login-error').classList.add('hidden');
    try {
        const data = await api('/api/login', { method: 'POST', body: { password } });
        token = data.token;
        localStorage.setItem(TOKEN_KEY, token);
        await loadState();
        showApp();
        route();
        toast('تم تسجيل الدخول بنجاح');
    } catch (err) {
        const el = $('#login-error');
        const msg = (err && err.status === 401) ? 'كلمة المرور غير صحيحة' : ((err && err.message) || 'كلمة المرور غير صحيحة');
        el.innerHTML = '<i class="fas fa-exclamation-circle"></i> ' + esc(msg);
        el.classList.remove('hidden');
    } finally {
        btn.disabled = false;
    }
});

$('#logout-btn').addEventListener('click', logout);

// ---------------------------------------------------------------- router

const PAGES = {
    overview: { title: 'نظرة عامة', sub: 'ملخص المتجر والنشاط الأخير', render: renderOverview },
    products: { title: 'إدارة المنتجات', sub: 'إضافة وتعديل وحذف منتجات المتجر', render: renderProducts },
    categories: { title: 'الفئات', sub: 'تنظيم فئات المنتجات', render: renderCategories },
    content: { title: 'محتوى الموقع', sub: 'التعديل على نصوص الموقع بالعربية والإنجليزية', render: renderContent },
    messages: { title: 'الرسائل الواردة', sub: 'طلبات واستفسارات العملاء من الموقع', render: renderMessages },
    settings: { title: 'الإعدادات', sub: 'بيانات التواصل وكلمة المرور', render: renderSettings }
};

function route() {
    const hash = (location.hash || '#/overview').replace('#/', '');
    const page = PAGES[hash] ? hash : 'overview';
    state.page = page;
    $$('.nav-item[data-page]').forEach((el) => el.classList.toggle('active', el.dataset.page === page));
    $('#page-title').textContent = PAGES[page].title;
    $('#page-sub').textContent = PAGES[page].sub;
    PAGES[page].render();
    closeSidebar();
}

window.addEventListener('hashchange', () => {
    if (token) route();
});

// mobile sidebar
function closeSidebar() {
    $('#sidebar').classList.remove('open');
    $('#sidebar-overlay').classList.remove('show');
}
$('#menu-toggle').addEventListener('click', () => {
    $('#sidebar').classList.add('open');
    $('#sidebar-overlay').classList.add('show');
});
$('#sidebar-overlay').addEventListener('click', closeSidebar);

// ---------------------------------------------------------------- shared data

const SECTORS = [
    { id: 'hospital', label: 'مستشفيات' },
    { id: 'mall', label: 'مولات' },
    { id: 'hotel', label: 'فنادق' }
];

const SPEC_KEYS = [
    { id: 'motor', label: 'الموتور' },
    { id: 'weight', label: 'أقصى وزن' },
    { id: 'width', label: 'أقصى عرض' },
    { id: 'speed', label: 'سرعة الفتح' },
    { id: 'power', label: 'التغذية الكهربائية' },
    { id: 'noise', label: 'مستوى الضوضاء' },
    { id: 'range', label: 'مدى الكشف' },
    { id: 'fire', label: 'مقاومة الحريق' },
    { id: 'warranty', label: 'الضمان' }
];

const CATEGORY_TITLES = {
    sliding: 'أبواب منزلقة', hermetic: 'أبواب هيرميتية', fire: 'ضد الحريق',
    swing: 'أحادية الطرف', telescopic: 'تلسكوبية', curved: 'مقوّسة',
    shutter: 'شتر وروولات', parts: 'قطع غيار وحساسات'
};

function biVal(v) {
    if (v && typeof v === 'object') return v.ar != null && v.ar !== '' ? v.ar : (v.en || '');
    return v || '';
}

// ---------------------------------------------------------------- overview

async function renderOverview() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    const db = state.db;
    const products = db.products || [];
    const messages = db.messages || [];
    const newMsgs = messages.filter((m) => m.status === 'new').length;
    const featured = products.find((p) => p.featured);
    const activeCount = products.filter((p) => p.active !== false).length;

    el.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-icon bg-blue"><i class="fas fa-box-open"></i></div>
                <div><div class="stat-value">${activeCount}</div><div class="stat-label">منتج معروض (${products.length} إجمالي)</div></div>
            </div>
            <div class="stat-card">
                <div class="stat-icon bg-purple"><i class="fas fa-tags"></i></div>
                <div><div class="stat-value">${(db.categories || []).length}</div><div class="stat-label">فئة منتجات</div></div>
            </div>
            <div class="stat-card">
                <div class="stat-icon bg-amber"><i class="fas fa-envelope"></i></div>
                <div><div class="stat-value">${messages.length}</div><div class="stat-label">رسالة واردة</div></div>
            </div>
            <div class="stat-card">
                <div class="stat-icon bg-red"><i class="fas fa-bell"></i></div>
                <div><div class="stat-value">${newMsgs}</div><div class="stat-label">رسالة جديدة</div></div>
            </div>
        </div>

        <div class="card">
            <h2 class="card-title">إجراءات سريعة</h2>
            <p class="card-title card-sub">اختصر الطريق إلى أكثر المهام استخدامًا</p>
            <div class="quick-actions">
                <a href="#/products" class="btn btn-primary"><i class="fas fa-plus"></i> إضافة منتج</a>
                <a href="#/messages" class="btn btn-ghost"><i class="fas fa-envelope"></i> عرض الرسائل</a>
                <a href="#/content" class="btn btn-ghost"><i class="fas fa-pen-to-square"></i> تعديل محتوى الموقع</a>
                <a href="/" target="_blank" rel="noopener" class="btn btn-ghost"><i class="fas fa-up-right-from-square"></i> معاينة الموقع</a>
            </div>
        </div>

        ${featured ? `
        <div class="card">
            <h2 class="card-title">المنتج المميز الحالي</h2>
            <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
                <img src="${esc(featured.img)}" alt="" class="image-preview" onerror="this.style.visibility='hidden'">
                <div style="flex:1;min-width:200px">
                    <div class="cell-title">${esc(biVal(featured.name))}</div>
                    <div class="cell-sub">كود الموديل: ${esc(featured.id)} · الفئة: ${esc(CATEGORY_TITLES[featured.cat] || featured.cat)}</div>
                </div>
                <a href="#/products" class="btn btn-ghost btn-sm"><i class="fas fa-pen"></i> تعديل</a>
            </div>
        </div>` : ''}

        <div class="card">
            <h2 class="card-title">أحدث الرسائل</h2>
            <div class="table-card">
                ${messages.length ? `
                <table class="table">
                    <thead><tr><th>الاسم</th><th>الجوال</th><th>الرسالة</th><th>التاريخ</th><th>الحالة</th></tr></thead>
                    <tbody>
                        ${messages.slice(0, 5).map((m) => `
                        <tr>
                            <td class="cell-title">${esc(m.name)}</td>
                            <td dir="ltr">${esc(m.phone)}</td>
                            <td style="max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.message)}</td>
                            <td>${fmtDate(m.createdAt)}</td>
                            <td>${m.status === 'new' ? '<span class="badge badge-green">جديدة</span>' : '<span class="badge badge-slate">مقروءة</span>'}</td>
                        </tr>`).join('')}
                    </tbody>
                </table>` : '<div class="empty-state"><i class="fas fa-inbox"></i><div>لا توجد رسائل بعد</div></div>'}
            </div>
        </div>`;
}

// ---------------------------------------------------------------- products

async function renderProducts() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    drawProductsPage();
}

function drawProductsPage() {
    const el = $('#page-content');
    const db = state.db;
    const cats = db.categories || [];
    let products = (db.products || []).slice().sort((a, b) => (a.rank || 999) - (b.rank || 999));

    if (state.prodCat !== 'all') products = products.filter((p) => p.cat === state.prodCat);
    if (state.prodSearch) {
        const q = state.prodSearch.toLowerCase();
        products = products.filter((p) =>
            (p.id + ' ' + biVal(p.name) + ' ' + biVal(p.name && p.name.en)).toLowerCase().includes(q));
    }

    el.innerHTML = `
        <div class="toolbar">
            <div class="grow input-with-icon">
                <i class="fas fa-search"></i>
                <input id="prod-search" class="field" placeholder="بحث بالاسم أو كود الموديل..." value="${esc(state.prodSearch)}">
            </div>
            <select id="prod-cat-filter" class="field" style="width:auto">
                <option value="all">كل الفئات</option>
                ${cats.map((c) => `<option value="${esc(c.id)}" ${state.prodCat === c.id ? 'selected' : ''}>${esc(biVal(c.label))}</option>`).join('')}
            </select>
            <button id="add-product-btn" class="btn btn-primary"><i class="fas fa-plus"></i> منتج جديد</button>
        </div>

        <div class="card table-card">
            ${products.length ? `
            <table class="table">
                <thead>
                    <tr>
                        <th>الصورة</th><th>المنتج</th><th>الفئة</th><th>الحالة</th><th>الترتيب</th><th>إجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map((p) => `
                    <tr>
                        <td><img class="thumb" src="${esc(p.img)}" alt="" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22/>'"></td>
                        <td>
                            <div class="cell-title">${esc(biVal(p.name))}</div>
                            <div class="cell-sub">${esc(p.id)}</div>
                        </td>
                        <td><span class="badge badge-blue">${esc((cats.find((c) => c.id === p.cat) || {}).label ? biVal((cats.find((c) => c.id === p.cat) || {}).label) : (p.cat || '—'))}</span></td>
                        <td>
                            ${p.active !== false ? '<span class="badge badge-green">معروض</span>' : '<span class="badge badge-slate">مخفي</span>'}
                            ${p.featured ? '<span class="badge badge-amber"><i class="fas fa-crown"></i> مميز</span>' : ''}
                            ${p.isNew ? '<span class="badge badge-blue">جديد</span>' : ''}
                        </td>
                        <td>${esc(p.rank)}</td>
                        <td>
                            <div class="row-actions">
                                <button class="icon-btn" data-action="edit-product" data-id="${esc(p.id)}" title="تعديل"><i class="fas fa-pen"></i></button>
                                <button class="icon-btn danger" data-action="delete-product" data-id="${esc(p.id)}" title="حذف"><i class="fas fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>`).join('')}
                </tbody>
            </table>` : '<div class="empty-state"><i class="fas fa-box-open"></i><div>لا توجد منتجات مطابقة</div></div>'}
        </div>`;

    $('#prod-search').addEventListener('input', (e) => { state.prodSearch = e.target.value; drawProductsPage(); });
    $('#prod-cat-filter').addEventListener('change', (e) => { state.prodCat = e.target.value; drawProductsPage(); });
    $('#add-product-btn').addEventListener('click', () => openProductEditor(null));
}

function specValueParts(v) {
    if (v && typeof v === 'object') return [v.ar || '', v.en || ''];
    return [v || '', v || ''];
}

function openProductEditor(id) {
    const db = state.db;
    const p = id ? db.products.find((x) => x.id === id) : null;
    const cats = db.categories || [];
    const sectors = (p && p.sectors) || [];

    const specRows = Object.keys((p && p.specs) || {}).map((k) => {
        const [ar, en] = specValueParts(p.specs[k]);
        return specRowHtml(k, ar, en);
    }).join('');

    openModal(`
        <div class="modal-head">
            <h3 class="modal-title">${p ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
            <button class="modal-close" data-action="close-modal"><i class="fas fa-times"></i></button>
        </div>
        <div class="modal-body">
            <div class="form-grid">
                <div>
                    <label class="field-label">كود الموديل *</label>
                    <input id="p-id" class="field" value="${esc(p ? p.id : '')}" placeholder="مثال: SD-2200" ${p ? 'disabled' : ''}>
                </div>
                <div>
                    <label class="field-label">الفئة *</label>
                    <select id="p-cat" class="field">
                        ${cats.map((c) => `<option value="${esc(c.id)}" ${p && p.cat === c.id ? 'selected' : ''}>${esc(biVal(c.label))}</option>`).join('')}
                    </select>
                </div>
                <div class="full">
                    <label class="field-label">اسم المنتج *</label>
                    <div class="bi-input">
                        <div><span class="lang-tag">عربي</span><input id="p-name-ar" class="field" value="${esc(p ? biVal(p.name) : '')}"></div>
                        <div><span class="lang-tag">EN</span><input id="p-name-en" class="field" dir="ltr" value="${esc(p && p.name ? p.name.en || '' : '')}"></div>
                    </div>
                </div>
                <div class="full">
                    <label class="field-label">العنوان الفرعي</label>
                    <div class="bi-input">
                        <div><span class="lang-tag">عربي</span><input id="p-tag-ar" class="field" value="${esc(p ? biVal(p.tagline) : '')}"></div>
                        <div><span class="lang-tag">EN</span><input id="p-tag-en" class="field" dir="ltr" value="${esc(p && p.tagline ? p.tagline.en || '' : '')}"></div>
                    </div>
                </div>
                <div class="full">
                    <label class="field-label">الوصف</label>
                    <div class="bi-input">
                        <div><span class="lang-tag">عربي</span><textarea id="p-desc-ar" class="field">${esc(p ? biVal(p.desc) : '')}</textarea></div>
                        <div><span class="lang-tag">EN</span><textarea id="p-desc-en" class="field" dir="ltr">${esc(p && p.desc ? p.desc.en || '' : '')}</textarea></div>
                    </div>
                </div>
                <div class="full">
                    <label class="field-label">صورة المنتج</label>
                    <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
                        <img id="p-img-preview" class="image-preview" src="${esc(p ? p.img : '')}" alt="" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22/>'">
                        <div style="flex:1;min-width:220px">
                            <input id="p-img" class="field" dir="ltr" value="${esc(p ? p.img : '')}" placeholder="images/products/... أو رابط URL">
                            <div class="hint" style="margin-top:8px">
                                <label class="btn btn-ghost btn-sm" style="cursor:pointer">
                                    <i class="fas fa-cloud-arrow-up"></i> رفع صورة من الجهاز
                                    <input id="p-img-file" type="file" accept="image/*" style="display:none">
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="full">
                    <label class="field-label">القطاعات المستهدفة</label>
                    <div style="display:flex;gap:18px;flex-wrap:wrap">
                        ${SECTORS.map((s) => `
                        <label class="checkbox-row">
                            <input type="checkbox" class="p-sector" value="${s.id}" ${sectors.includes(s.id) ? 'checked' : ''}>
                            ${s.label}
                        </label>`).join('')}
                    </div>
                </div>
                <div>
                    <label class="field-label">ترتيب العرض</label>
                    <input id="p-rank" type="number" class="field" value="${p ? esc(p.rank) : '999'}" min="1">
                </div>
                <div>
                    <label class="field-label">خيارات</label>
                    <div style="display:flex;flex-direction:column;gap:9px;padding-top:6px">
                        <label class="checkbox-row"><input type="checkbox" id="p-featured" ${p && p.featured ? 'checked' : ''}> منتج مميز (البانر)</label>
                        <label class="checkbox-row"><input type="checkbox" id="p-isnew" ${p && p.isNew ? 'checked' : ''}> جديد</label>
                        <label class="checkbox-row"><input type="checkbox" id="p-active" ${!p || p.active !== false ? 'checked' : ''}> معروض في الموقع</label>
                    </div>
                </div>
                <div class="full">
                    <label class="field-label">المواصفات الفنية</label>
                    <div id="specs-rows">${specRows}</div>
                    <button type="button" class="btn btn-ghost btn-sm" id="add-spec-btn"><i class="fas fa-plus"></i> إضافة مواصفة</button>
                </div>
            </div>
        </div>
        <div class="modal-foot">
            <button class="btn btn-ghost" data-action="close-modal">إلغاء</button>
            <button class="btn btn-primary" id="save-product-btn"><i class="fas fa-floppy-disk"></i> ${p ? 'حفظ التعديلات' : 'إضافة المنتج'}</button>
        </div>`, true);

    const imgInput = $('#p-img');
    imgInput.addEventListener('input', () => { $('#p-img-preview').src = imgInput.value; });

    $('#p-img-file').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 15 * 1024 * 1024) { toast('حجم الصورة كبير (الحد 15MB)', 'error'); return; }
        const reader = new FileReader();
        reader.onload = async () => {
            try {
                setSaving(true);
                const data = await api('/api/admin/settings?action=upload', { method: 'POST', body: { filename: file.name, dataUrl: reader.result } });
                imgInput.value = data.url;
                $('#p-img-preview').src = data.url;
                toast('تم رفع الصورة');
            } catch (err) {
                toast(err.message, 'error');
            } finally {
                setSaving(false);
            }
        };
        reader.readAsDataURL(file);
    });

    $('#add-spec-btn').addEventListener('click', () => {
        $('#specs-rows').insertAdjacentHTML('beforeend', specRowHtml('', '', ''));
    });

    $('#save-product-btn').addEventListener('click', async () => {
        const isNewProduct = !p;
        const body = {
            id: $('#p-id').value.trim(),
            cat: $('#p-cat').value,
            name: { ar: $('#p-name-ar').value.trim(), en: $('#p-name-en').value.trim() },
            tagline: { ar: $('#p-tag-ar').value.trim(), en: $('#p-tag-en').value.trim() },
            desc: { ar: $('#p-desc-ar').value.trim(), en: $('#p-desc-en').value.trim() },
            img: $('#p-img').value.trim(),
            sectors: $$('.p-sector:checked').map((c) => c.value),
            rank: Number($('#p-rank').value) || 999,
            featured: $('#p-featured').checked,
            isNew: $('#p-isnew').checked,
            active: $('#p-active').checked,
            specs: {}
        };

        $$('#specs-rows .spec-row').forEach((row) => {
            const key = $('.spec-key', row).value;
            const ar = $('.spec-ar', row).value.trim();
            const en = $('.spec-en', row).value.trim();
            if (key && (ar || en)) body.specs[key] = { ar, en };
        });

        if (!body.id || !body.name.ar) { toast('كود الموديل واسم المنتج مطلوبان', 'error'); return; }
        if (body.featured) {
            const other = (state.db.products || []).find((x) => x.featured && x.id !== body.id);
            if (other && !confirm('يوجد منتج مميز آخر (' + other.id + '). سيتحوّل لمنتج عادي. هل تريد المتابعة؟')) return;
        }

        try {
            setSaving(true);
            if (isNewProduct) {
                await api('/api/admin/product', { method: 'POST', body });
                toast('تمت إضافة المنتج');
            } else {
                await api('/api/admin/product?id=' + encodeURIComponent(body.id), { method: 'PUT', body });
                toast('تم حفظ التعديلات');
            }
            closeModal();
            await loadState();
            drawProductsPage();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });
}

function specRowHtml(key, ar, en) {
    return `
    <div class="spec-row">
        <select class="field spec-key">
            <option value="">— اختر المواصفة —</option>
            ${SPEC_KEYS.map((s) => `<option value="${s.id}" ${key === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}
        </select>
        <input class="field spec-ar" placeholder="القيمة (عربي)" value="${esc(ar)}">
        <input class="field spec-en" dir="ltr" placeholder="Value (EN)" value="${esc(en)}">
        <button type="button" class="icon-btn danger" onclick="this.closest('.spec-row').remove()"><i class="fas fa-trash"></i></button>
    </div>`;
}

// delete product
document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'close-modal') {
        closeModal();
    } else if (action === 'edit-product') {
        openProductEditor(btn.dataset.id);
    } else if (action === 'delete-product') {
        if (!confirm('هل أنت متأكد من حذف المنتج ' + btn.dataset.id + '؟')) return;
        try {
            await api('/api/admin/product?id=' + encodeURIComponent(btn.dataset.id), { method: 'DELETE' });
            toast('تم حذف المنتج');
            await loadState();
            drawProductsPage();
        } catch (err) {
            toast(err.message, 'error');
        }
    } else if (action === 'edit-category') {
        openCategoryEditor(btn.dataset.id);
    } else if (action === 'delete-category') {
        if (!confirm('هل أنت متأكد من حذف هذه الفئة؟')) return;
        try {
            await api('/api/admin/category?id=' + encodeURIComponent(btn.dataset.id), { method: 'DELETE' });
            toast('تم حذف الفئة');
            await loadState();
            renderCategories();
        } catch (err) {
            toast(err.message, 'error');
        }
    } else if (action === 'view-message') {
        viewMessage(btn.dataset.id);
    } else if (action === 'delete-message') {
        if (!confirm('هل تريد حذف هذه الرسالة؟')) return;
        try {
            await api('/api/messages?id=' + encodeURIComponent(btn.dataset.id), { method: 'DELETE' });
            toast('تم حذف الرسالة');
            await loadState();
            renderMessages();
        } catch (err) {
            toast(err.message, 'error');
        }
    } else if (action === 'mark-read') {
        try {
            await api('/api/messages?id=' + encodeURIComponent(btn.dataset.id), { method: 'PUT', body: { status: 'read' } });
            closeModal();
            await loadState();
            renderMessages();
        } catch (err) {
            toast(err.message, 'error');
        }
    }
});

// ---------------------------------------------------------------- categories

async function renderCategories() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    const cats = state.db.categories || [];
    const products = state.db.products || [];

    el.innerHTML = `
        <div class="toolbar">
            <div class="grow"></div>
            <button id="add-cat-btn" class="btn btn-primary"><i class="fas fa-plus"></i> فئة جديدة</button>
        </div>
        <div class="card table-card">
            ${cats.length ? `
            <table class="table">
                <thead><tr><th>الفئة</th><th>المعرف</th><th>عدد المنتجات</th><th>إجراءات</th></tr></thead>
                <tbody>
                    ${cats.map((c) => `
                    <tr>
                        <td>
                            <div class="cell-title">${esc(biVal(c.label))}</div>
                            <div class="cell-sub" dir="ltr">${esc(c.label ? c.label.en || '' : '')}</div>
                        </td>
                        <td><code>${esc(c.id)}</code></td>
                        <td><span class="badge badge-slate">${products.filter((p) => p.cat === c.id).length} منتج</span></td>
                        <td>
                            <div class="row-actions">
                                <button class="icon-btn" data-action="edit-category" data-id="${esc(c.id)}" title="تعديل"><i class="fas fa-pen"></i></button>
                                <button class="icon-btn danger" data-action="delete-category" data-id="${esc(c.id)}" title="حذف"><i class="fas fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>`).join('')}
                </tbody>
            </table>` : '<div class="empty-state"><i class="fas fa-tags"></i><div>لا توجد فئات</div></div>'}
        </div>`;

    $('#add-cat-btn').addEventListener('click', () => openCategoryEditor(null));
}

function openCategoryEditor(id) {
    const c = id ? (state.db.categories || []).find((x) => x.id === id) : null;
    openModal(`
        <div class="modal-head">
            <h3 class="modal-title">${c ? 'تعديل الفئة' : 'فئة جديدة'}</h3>
            <button class="modal-close" data-action="close-modal"><i class="fas fa-times"></i></button>
        </div>
        <div class="modal-body">
            <div class="form-grid">
                <div class="full">
                    <label class="field-label">المعرف (بالإنجليزية، بدون مسافات) *</label>
                    <input id="c-id" class="field" dir="ltr" value="${esc(c ? c.id : '')}" placeholder="e.g. automatic-gates" ${c ? 'disabled' : ''}>
                    <div class="hint">يُستخدم في ربط المنتجات بالفئة، مثل: sliding, parts...</div>
                </div>
                <div class="full">
                    <label class="field-label">اسم الفئة *</label>
                    <div class="bi-input">
                        <div><span class="lang-tag">عربي</span><input id="c-label-ar" class="field" value="${esc(c ? biVal(c.label) : '')}"></div>
                        <div><span class="lang-tag">EN</span><input id="c-label-en" class="field" dir="ltr" value="${esc(c && c.label ? c.label.en || '' : '')}"></div>
                    </div>
                </div>
            </div>
        </div>
        <div class="modal-foot">
            <button class="btn btn-ghost" data-action="close-modal">إلغاء</button>
            <button class="btn btn-primary" id="save-cat-btn"><i class="fas fa-floppy-disk"></i> حفظ</button>
        </div>`);

    $('#save-cat-btn').addEventListener('click', async () => {
        const body = {
            id: $('#c-id').value.trim(),
            label: { ar: $('#c-label-ar').value.trim(), en: $('#c-label-en').value.trim() }
        };
        if (!body.id || !body.label.ar) { toast('المعرف واسم الفئة مطلوبان', 'error'); return; }
        try {
            setSaving(true);
            if (c) await api('/api/admin/category?id=' + encodeURIComponent(c.id), { method: 'PUT', body });
            else await api('/api/admin/category', { method: 'POST', body });
            toast('تم حفظ الفئة');
            closeModal();
            await loadState();
            renderCategories();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });
}

// ---------------------------------------------------------------- content

const CONTENT_TABS = [
    {
        id: 'hero', title: 'الواجهة الرئيسية', icon: 'fas fa-home',
        fields: [
            { key: 'hero_headline', label: 'العنوان الرئيسي', type: 'textarea', hint: 'يدعم HTML: مثل <br/> و <span class="text-cyan-300">...' },
            { key: 'hero_subtext', label: 'النص الفرعي', type: 'textarea' }
        ]
    },
    {
        id: 'about', title: 'من نحن', icon: 'fas fa-info-circle',
        fields: [
            { key: 'about_heading', label: 'العنوان الرئيسي', type: 'text' },
            { key: 'about_description', label: 'الوصف', type: 'textarea' },
            { key: 'about_vision_title', label: 'عنوان الرؤية', type: 'text' },
            { key: 'about_vision_desc', label: 'نص الرؤية', type: 'textarea' },
            { key: 'about_mission_title', label: 'عنوان الرسالة', type: 'text' },
            { key: 'about_mission_desc', label: 'نص الرسالة', type: 'textarea' },
            { key: 'about_values_title', label: 'عنوان القيم', type: 'text' },
            { key: 'about_values_desc', label: 'نص القيم', type: 'textarea' }
        ]
    },
    {
        id: 'services', title: 'الخدمات', icon: 'fas fa-tools',
        fields: [
            { key: 'services_heading', label: 'عنوان القسم', type: 'text' },
            { key: 'service1_title', label: 'الخدمة 1 — العنوان', type: 'text' },
            { key: 'service1_desc', label: 'الخدمة 1 — الوصف', type: 'textarea' },
            { key: 'service2_title', label: 'الخدمة 2 — العنوان', type: 'text' },
            { key: 'service2_desc', label: 'الخدمة 2 — الوصف', type: 'textarea' },
            { key: 'service3_title', label: 'الخدمة 3 — العنوان', type: 'text' },
            { key: 'service3_desc', label: 'الخدمة 3 — الوصف', type: 'textarea' },
            { key: 'service4_title', label: 'الخدمة 4 — العنوان', type: 'text' },
            { key: 'service4_desc', label: 'الخدمة 4 — الوصف', type: 'textarea' }
        ]
    },
    {
        id: 'gallery', title: 'المعرض التفاعلي', icon: 'fas fa-images',
        fields: [
            { key: 'gallery_heading', label: 'عنوان القسم', type: 'text' },
            { key: 'gallery_desc', label: 'وصف القسم', type: 'textarea' }
        ]
    },
    {
        id: 'supply', title: 'التوريدات', icon: 'fas fa-building',
        fields: [
            { key: 'supply_heading', label: 'عنوان القسم', type: 'text' },
            { key: 'supply_desc', label: 'وصف القسم', type: 'textarea' },
            { key: 'supply_hospital_title', label: 'المستشفيات — العنوان', type: 'text' },
            { key: 'supply_hospital_desc', label: 'المستشفيات — الوصف', type: 'textarea' },
            { key: 'supply_mall_title', label: 'المولات — العنوان', type: 'text' },
            { key: 'supply_mall_desc', label: 'المولات — الوصف', type: 'textarea' },
            { key: 'supply_hotel_title', label: 'الفنادق — العنوان', type: 'text' },
            { key: 'supply_hotel_desc', label: 'الفنادق — الوصف', type: 'textarea' }
        ]
    },
    {
        id: 'why', title: 'لماذا سينسور', icon: 'fas fa-award',
        fields: [
            { key: 'why_title', label: 'عنوان القسم', type: 'text' },
            { key: 'why_stat1_label', label: 'إحصائية 1', type: 'text' },
            { key: 'why_stat2_label', label: 'إحصائية 2', type: 'text' },
            { key: 'why_stat3_label', label: 'إحصائية 3', type: 'text' },
            { key: 'why_stat4_label', label: 'إحصائية 4', type: 'text' }
        ]
    },
    {
        id: 'testimonials', title: 'آراء العملاء', icon: 'fas fa-comment-dots', custom: true
    },
    {
        id: 'contact_page', title: 'قسم التواصل', icon: 'fas fa-envelope-open-text',
        fields: [
            { key: 'contact_heading', label: 'عنوان القسم', type: 'text' },
            { key: 'contact_text', label: 'وصف القسم', type: 'textarea' },
            { key: 'form_title', label: 'عنوان الفورم', type: 'text' },
            { key: 'form_service_options', label: 'خيارات نوع الخدمة', type: 'list', hint: 'افصل بين الخيارات بفاصلة. الخيار الثاني هو خدمة التوريد ويُستخدم في الطلبات التلقائية.' },
            { key: 'form_message_placeholder', label: 'نص حقل الرسالة (placeholder)', type: 'text' }
        ]
    },
    {
        id: 'footer', title: 'الفوتر', icon: 'fas fa-shoe-prints',
        fields: [
            { key: 'footer_desc', label: 'وصف الشركة', type: 'textarea' },
            { key: 'footer_copyright', label: 'حقوق النشر', type: 'text' }
        ]
    },
    {
        id: 'seo', title: 'SEO', icon: 'fas fa-magnifying-glass',
        fields: [
            { key: 'title', label: 'عنوان الصفحة (Title)', type: 'text' },
            { key: 'meta_desc', label: 'وصف الميتا', type: 'textarea' }
        ]
    }
];

async function renderContent() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    drawContentPage();
}

function drawContentPage() {
    const el = $('#page-content');
    const tab = CONTENT_TABS.find((t) => t.id === state.contentTab) || CONTENT_TABS[0];
    state.contentTab = tab.id;
    const i18n = state.db.i18n || { ar: {}, en: {} };

    let bodyHtml = '';
    if (tab.custom && tab.id === 'testimonials') {
        bodyHtml = renderTestimonialsEditor();
    } else {
        bodyHtml = `
        <div class="card">
            <h2 class="card-title"><i class="${tab.icon}"></i> ${tab.title}</h2>
            <p class="card-sub">عدّل النص بالعربية والإنجليزية — التغييرات تظهر مباشرة في الموقع بعد الحفظ.</p>
            ${tab.fields.map((f) => contentFieldHtml(f, i18n)).join('')}
            <div style="margin-top:22px;display:flex;gap:10px">
                <button class="btn btn-primary" id="save-content-btn"><i class="fas fa-floppy-disk"></i> حفظ التغييرات</button>
            </div>
        </div>`;
    }

    el.innerHTML = `
        <div class="tabs">
            ${CONTENT_TABS.map((t) => `
            <button class="tab-btn ${t.id === tab.id ? 'active' : ''}" data-tab="${t.id}">
                <i class="${t.icon}"></i> ${t.title}
            </button>`).join('')}
        </div>
        ${bodyHtml}`;

    $$('.tab-btn').forEach((btn) => btn.addEventListener('click', () => {
        state.contentTab = btn.dataset.tab;
        drawContentPage();
    }));

    const saveBtn = $('#save-content-btn');
    if (saveBtn) saveBtn.addEventListener('click', saveContentTab);

    if (tab.id === 'testimonials') bindTestimonialsEditor();
}

function contentFieldHtml(f, i18n) {
    const ar = i18n.ar[f.key] != null ? (Array.isArray(i18n.ar[f.key]) ? i18n.ar[f.key].join('، ') : i18n.ar[f.key]) : '';
    const en = i18n.en[f.key] != null ? (Array.isArray(i18n.en[f.key]) ? i18n.en[f.key].join(', ') : i18n.en[f.key]) : '';
    const inputAr = f.type === 'textarea' || f.type === 'list'
        ? `<textarea class="field content-ar" data-key="${f.key}" data-type="${f.type}">${esc(ar)}</textarea>`
        : `<input class="field content-ar" data-key="${f.key}" data-type="${f.type}" value="${esc(ar)}">`;
    const inputEn = f.type === 'textarea' || f.type === 'list'
        ? `<textarea class="field content-en" data-key="${f.key}" data-type="${f.type}" dir="ltr">${esc(en)}</textarea>`
        : `<input class="field content-en" data-key="${f.key}" data-type="${f.type}" dir="ltr" value="${esc(en)}">`;

    return `
    <div style="margin-bottom:18px">
        <label class="field-label">${f.label}</label>
        <div class="bi-input">
            <div><span class="lang-tag">عربي</span>${inputAr}</div>
            <div><span class="lang-tag">EN</span>${inputEn}</div>
        </div>
        ${f.hint ? `<div class="hint">${f.hint}</div>` : ''}
    </div>`;
}

async function saveContentTab() {
    const i18n = { ar: {}, en: {} };
    $$('#page-content .content-ar').forEach((input) => {
        i18n.ar[input.dataset.key] = normalizeContentValue(input.value, input.dataset.type);
    });
    $$('#page-content .content-en').forEach((input) => {
        i18n.en[input.dataset.key] = normalizeContentValue(input.value, input.dataset.type);
    });
    try {
        setSaving(true);
        await api('/api/admin/content', { method: 'PUT', body: { i18n } });
        toast('تم حفظ المحتوى — التغييرات ظاهرة على الموقع الآن');
        await loadState();
    } catch (err) {
        toast(err.message, 'error');
    } finally {
        setSaving(false);
    }
}

function normalizeContentValue(value, type) {
    if (type === 'list') {
        return String(value).split(/[،,]/).map((s) => s.trim()).filter(Boolean);
    }
    return value;
}

// ---- testimonials editor

function renderTestimonialsEditor() {
    const items = (state.db.testimonials || []);
    return `
    <div class="card">
        <h2 class="card-title"><i class="fas fa-comment-dots"></i> آراء العملاء</h2>
        <p class="card-sub">آراء العملاء تظهر في قسم "ماذا يقول عملاؤنا" بالموقع.</p>
        <div id="testimonials-rows">
            ${items.map((t, i) => testimonialRowHtml(t, i)).join('')}
        </div>
        <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn btn-ghost" id="add-testimonial-btn"><i class="fas fa-plus"></i> إضافة رأي</button>
            <button class="btn btn-primary" id="save-testimonials-btn"><i class="fas fa-floppy-disk"></i> حفظ الآراء</button>
        </div>
    </div>`;
}

function testimonialRowHtml(t, i) {
    return `
    <div class="testimonial-row card" style="margin-bottom:14px;padding:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <strong>رأي رقم ${i + 1}</strong>
            <button type="button" class="icon-btn danger" onclick="this.closest('.testimonial-row').remove()"><i class="fas fa-trash"></i></button>
        </div>
        <div class="form-grid">
            <div>
                <label class="field-label">الاسم</label>
                <input class="field t-name" value="${esc(t.name || '')}">
            </div>
            <div>
                <label class="field-label">التقييم</label>
                <select class="field t-stars">
                    ${[5, 4.5, 4, 3.5, 3, 2, 1].map((s) => `<option value="${s}" ${Number(t.stars) === s ? 'selected' : ''}>${s} نجوم</option>`).join('')}
                </select>
            </div>
            <div class="full">
                <label class="field-label">الصفة / الجهة</label>
                <div class="bi-input">
                    <div><span class="lang-tag">عربي</span><input class="field t-role-ar" value="${esc(t.role ? biVal(t.role) : '')}"></div>
                    <div><span class="lang-tag">EN</span><input class="field t-role-en" dir="ltr" value="${esc(t.role && t.role.en ? t.role.en : '')}"></div>
                </div>
            </div>
            <div class="full">
                <label class="field-label">نص الرأي</label>
                <div class="bi-input">
                    <div><span class="lang-tag">عربي</span><textarea class="field t-text-ar">${esc(t.text ? biVal(t.text) : '')}</textarea></div>
                    <div><span class="lang-tag">EN</span><textarea class="field t-text-en" dir="ltr">${esc(t.text && t.text.en ? t.text.en : '')}</textarea></div>
                </div>
            </div>
        </div>
    </div>`;
}

function bindTestimonialsEditor() {
    $('#add-testimonial-btn').addEventListener('click', () => {
        $('#testimonials-rows').insertAdjacentHTML('beforeend', testimonialRowHtml({}, $$('#testimonials-rows .testimonial-row').length));
    });

    $('#save-testimonials-btn').addEventListener('click', async () => {
        const items = $$('#testimonials-rows .testimonial-row').map((row, i) => ({
            id: (state.db.testimonials[i] && state.db.testimonials[i].id) || 't' + Date.now() + i,
            name: $('.t-name', row).value.trim(),
            stars: Number($('.t-stars', row).value) || 5,
            role: { ar: $('.t-role-ar', row).value.trim(), en: $('.t-role-en', row).value.trim() },
            text: { ar: $('.t-text-ar', row).value.trim(), en: $('.t-text-en', row).value.trim() }
        })).filter((t) => t.name && t.text.ar);

        try {
            setSaving(true);
            await api('/api/admin/content?section=testimonials', { method: 'PUT', body: { testimonials: items } });
            toast('تم حفظ الآراء');
            await loadState();
            drawContentPage();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });
}

// ---------------------------------------------------------------- messages

async function renderMessages() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    drawMessagesPage();
}

function drawMessagesPage() {
    const el = $('#page-content');
    let messages = (state.db.messages || []).slice();
    if (state.msgFilter !== 'all') messages = messages.filter((m) => m.status === state.msgFilter);
    if (state.msgSearch) {
        const q = state.msgSearch.toLowerCase();
        messages = messages.filter((m) => (m.name + ' ' + m.phone + ' ' + m.message).toLowerCase().includes(q));
    }

    el.innerHTML = `
        <div class="toolbar">
            <button class="filter-chip ${state.msgFilter === 'all' ? 'active' : ''}" data-filter="all">الكل</button>
            <button class="filter-chip ${state.msgFilter === 'new' ? 'active' : ''}" data-filter="new">جديدة</button>
            <button class="filter-chip ${state.msgFilter === 'read' ? 'active' : ''}" data-filter="read">مقروءة</button>
            <div class="grow input-with-icon">
                <i class="fas fa-search"></i>
                <input id="msg-search" class="field" placeholder="بحث في الرسائل..." value="${esc(state.msgSearch)}">
            </div>
        </div>
        <div class="card table-card">
            ${messages.length ? `
            <table class="table">
                <thead><tr><th>الاسم</th><th>الجوال</th><th>الخدمة</th><th>الرسالة</th><th>التاريخ</th><th>الحالة</th><th>إجراءات</th></tr></thead>
                <tbody>
                    ${messages.map((m) => `
                    <tr>
                        <td class="cell-title">${esc(m.name)}</td>
                        <td dir="ltr">${esc(m.phone)}</td>
                        <td>${esc(m.service || '—')}</td>
                        <td style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.message)}</td>
                        <td style="white-space:nowrap">${fmtDate(m.createdAt)}</td>
                        <td>${m.status === 'new' ? '<span class="badge badge-green">جديدة</span>' : '<span class="badge badge-slate">مقروءة</span>'}</td>
                        <td>
                            <div class="row-actions">
                                <button class="icon-btn" data-action="view-message" data-id="${esc(m.id)}" title="عرض"><i class="fas fa-eye"></i></button>
                                <a class="icon-btn" href="https://wa.me/${esc(String(m.phone).replace(/[^\d]/g, ''))}" target="_blank" rel="noopener" title="رد عبر واتساب"><i class="fab fa-whatsapp"></i></a>
                                <button class="icon-btn danger" data-action="delete-message" data-id="${esc(m.id)}" title="حذف"><i class="fas fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>`).join('')}
                </tbody>
            </table>` : '<div class="empty-state"><i class="fas fa-inbox"></i><div>لا توجد رسائل مطابقة</div></div>'}
        </div>`;

    $$('.filter-chip').forEach((chip) => chip.addEventListener('click', () => {
        state.msgFilter = chip.dataset.filter;
        drawMessagesPage();
    }));
    $('#msg-search').addEventListener('input', (e) => { state.msgSearch = e.target.value; drawMessagesPage(); });
}

function viewMessage(id) {
    const m = (state.db.messages || []).find((x) => x.id === id);
    if (!m) return;
    openModal(`
        <div class="modal-head">
            <h3 class="modal-title">رسالة من ${esc(m.name)}</h3>
            <button class="modal-close" data-action="close-modal"><i class="fas fa-times"></i></button>
        </div>
        <div class="modal-body">
            <div class="form-grid" style="margin-bottom:16px">
                <div>
                    <label class="field-label">الجوال</label>
                    <div class="cell-title" dir="ltr">${esc(m.phone)}</div>
                </div>
                <div>
                    <label class="field-label">نوع الخدمة</label>
                    <div class="cell-title">${esc(m.service || '—')}</div>
                </div>
                <div>
                    <label class="field-label">التاريخ</label>
                    <div class="cell-title">${fmtDate(m.createdAt)}</div>
                </div>
                <div>
                    <label class="field-label">المصدر</label>
                    <div class="cell-title">${m.source === 'whatsapp' ? 'زر واتساب' : 'فورم التواصل'} ${m.product ? ' · ' + esc(m.product) : ''}</div>
                </div>
            </div>
            <label class="field-label">الرسالة</label>
            <div class="msg-detail">${esc(m.message)}</div>
        </div>
        <div class="modal-foot">
            <a class="btn btn-success" href="https://wa.me/${esc(String(m.phone).replace(/[^\d]/g, ''))}" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i> رد عبر واتساب</a>
            ${m.status === 'new' ? `<button class="btn btn-primary" data-action="mark-read" data-id="${esc(m.id)}"><i class="fas fa-check"></i> تعليم كمقروءة</button>` : ''}
        </div>`);
}

// ---------------------------------------------------------------- settings

async function renderSettings() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    const s = state.db.settings || {};

    el.innerHTML = `
        <div class="card">
            <h2 class="card-title"><i class="fas fa-address-card"></i> بيانات التواصل</h2>
            <p class="card-sub">تظهر هذه البيانات في الموقع (التواصل، الواتساب، الفوتر) ورسائل الواتساب التلقائية.</p>
            <div class="form-grid">
                <div>
                    <label class="field-label">رقم الواتساب (بالصيغة الدولية)</label>
                    <input id="s-whatsapp" class="field" dir="ltr" value="${esc(s.whatsapp || '')}" placeholder="201000046215">
                    <div class="hint">أرقام فقط مع كود الدولة، بدون + أو مسافات</div>
                </div>
                <div>
                    <label class="field-label">رقم الهاتف المعروض</label>
                    <input id="s-phone" class="field" dir="ltr" value="${esc(s.phone || '')}" placeholder="01000046215">
                </div>
                <div>
                    <label class="field-label">البريد الإلكتروني</label>
                    <input id="s-email" class="field" dir="ltr" value="${esc(s.email || '')}">
                </div>
                <div>
                    <label class="field-label">رابط فيسبوك</label>
                    <input id="s-facebook" class="field" dir="ltr" value="${esc(s.facebook || '')}">
                </div>
                <div class="full">
                    <label class="field-label">العنوان</label>
                    <div class="bi-input">
                        <div><span class="lang-tag">عربي</span><textarea id="s-address-ar" class="field">${esc(s.addressAr || '')}</textarea></div>
                        <div><span class="lang-tag">EN</span><textarea id="s-address-en" class="field" dir="ltr">${esc(s.addressEn || '')}</textarea></div>
                    </div>
                </div>
            </div>
            <div style="margin-top:20px">
                <button class="btn btn-primary" id="save-settings-btn"><i class="fas fa-floppy-disk"></i> حفظ الإعدادات</button>
            </div>
        </div>

        <div class="card">
            <h2 class="card-title"><i class="fas fa-key"></i> تغيير كلمة المرور</h2>
            <p class="card-sub">كلمة مرور لوحة التحكم — احتفظ بها في مكان آمن.</p>
            <div class="form-grid">
                <div>
                    <label class="field-label">كلمة المرور الحالية</label>
                    <input id="pw-current" type="password" class="field" autocomplete="current-password">
                </div>
                <div></div>
                <div>
                    <label class="field-label">كلمة المرور الجديدة</label>
                    <input id="pw-new" type="password" class="field" autocomplete="new-password" placeholder="12 حرفًا على الأقل">
                </div>
                <div>
                    <label class="field-label">تأكيد كلمة المرور</label>
                    <input id="pw-confirm" type="password" class="field" autocomplete="new-password">
                </div>
            </div>
            <div style="margin-top:20px">
                <button class="btn btn-primary" id="save-password-btn"><i class="fas fa-floppy-disk"></i> تغيير كلمة المرور</button>
            </div>
        </div>

        <div class="card">
            <h2 class="card-title"><i class="fas fa-database"></i> التخزين والنسخ الاحتياطي</h2>
            <p class="card-sub">وضع التخزين الحالي: <span id="storage-mode">—</span></p>
            <div class="quick-actions">
                <button id="export-btn" class="btn btn-ghost"><i class="fas fa-download"></i> تصدير نسخة احتياطية (JSON)</button>
                <label class="btn btn-ghost" style="cursor:pointer">
                    <i class="fas fa-upload"></i> استيراد نسخة احتياطية
                    <input id="import-file" type="file" accept="application/json" style="display:none">
                </label>
            </div>
            <div class="hint">التصدير يحفظ كل بيانات المتجر (منتجات، محتوى، رسائل، إعدادات). الاستيراد يستبدل البيانات الحالية بالملف المختار — مفيد للنسخ الاحتياطي وللانتقال بين الاستضافات.</div>
        </div>`;

    $('#save-settings-btn').addEventListener('click', async () => {
        const wa = $('#s-whatsapp').value.trim().replace(/[^\d]/g, '');
        try {
            setSaving(true);
            await api('/api/admin/settings', {
                method: 'PUT',
                body: {
                    whatsapp: wa,
                    phone: $('#s-phone').value.trim(),
                    email: $('#s-email').value.trim(),
                    facebook: $('#s-facebook').value.trim(),
                    addressAr: $('#s-address-ar').value.trim(),
                    addressEn: $('#s-address-en').value.trim()
                }
            });
            toast('تم حفظ الإعدادات');
            await loadState();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });

    $('#save-password-btn').addEventListener('click', async () => {
        const current = $('#pw-current').value;
        const next = $('#pw-new').value;
        const confirmPw = $('#pw-confirm').value;
        if (!current || !next) { toast('أدخل كلمة المرور الحالية والجديدة', 'error'); return; }
        if (next.length < 12) { toast('كلمة المرور الجديدة يجب أن تكون 12 حرفًا على الأقل', 'error'); return; }
        if (next !== confirmPw) { toast('كلمتا المرور غير متطابقتين', 'error'); return; }
        try {
            setSaving(true);
            await api('/api/admin/settings?action=password', { method: 'POST', body: { current, next } });
            logout();
            toast('تم تغيير كلمة المرور. سجّل الدخول مجددًا');
            $('#pw-current').value = '';
            $('#pw-new').value = '';
            $('#pw-confirm').value = '';
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });

    // وضع التخزين + النسخ الاحتياطي
    const storageEl = document.getElementById('storage-mode');
    if (storageEl) {
        const storage = (state.db && state.db.storage) || 'file';
        const labels = {
            kv: ['سحابي (Vercel KV)', 'badge-green'],
            file: ['ملف محلي (data/db.json)', 'badge-blue'],
            readonly: ['للقراءة فقط — بدون تخزين دائم', 'badge-amber']
        };
        const l = labels[storage] || labels.file;
        storageEl.innerHTML = '<span class="badge ' + l[1] + '">' + l[0] + '</span>';
        if (storage === 'readonly') {
            storageEl.innerHTML += '<div class="hint" style="margin-top:8px">فعّل Vercel KV من إعدادات المشروع (Marketplace ← Upstash) لحفظ التعديلات بشكل دائم على الاستضافة.</div>';
        }
    }

    const exportBtn = document.getElementById('export-btn');
    if (exportBtn) exportBtn.addEventListener('click', async () => {
        try {
            setSaving(true);
            const res = await fetch('/api/admin/state?export=1', { headers: { 'Authorization': 'Bearer ' + token } });
            const data = await res.json();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'sensor-backup-' + new Date().toISOString().slice(0, 10) + '.json';
            a.click();
            URL.revokeObjectURL(a.href);
            toast('تم تصدير النسخة الاحتياطية');
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });

    const importFile = document.getElementById('import-file');
    if (importFile) importFile.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!confirm('سيتم استبدال كل بيانات المتجر (منتجات، محتوى، رسائل، إعدادات) بمحتوى الملف. هل تريد المتابعة؟')) return;
        try {
            setSaving(true);
            const text = await file.text();
            await api('/api/admin/settings?action=import', { method: 'POST', body: JSON.parse(text) });
            toast('تم استيراد النسخة الاحتياطية بنجاح');
            await loadState();
            renderSettings();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });
}

// ---------------------------------------------------------------- init

(async function init() {
    if (!token) {
        showLogin();
        return;
    }
    try {
        await loadState();
        showApp();
        route();
    } catch (e) {
        showLogin();
    }
})();
