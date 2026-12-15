# แผนพัฒนาแบบ Sprint

## โจทย์ตีความในเส้นเรื่องหลัก

- ด่าน 5, 15, 30, 45, 60, 85 และ 100 มีโจทย์ประยุกต์ต่อจากเกมย่อยเดิมและก่อนรับรางวัล เริ่มจากคูณแล้วลบและการตีความเศษจากการหาร ต่อด้วยการนับซ้ำ ทศนิยม ร้อยละและเศษส่วน อัตราส่วนพร้อมแปลงหน่วย และสมการ
- เก็บโจทย์ ตัวเลือก เฉลย และวิธีคิดใน `dist/data/story-reasoning.js` การคิดดาวและบันทึกความคืบหน้าใช้ระบบเดิมหลังผ่านโจทย์ทั้งสองช่วง

## เส้นทางคณิตท้าทาย

- มีโจทย์ 32 ข้อ ข้อ 1–20 เรียงจากการหาร ทศนิยม โจทย์ตีความ กำหนดตัวแปร และแก้สมการ ข้อ 21–32 เพิ่มเศษส่วน ร้อยละ อัตราส่วน การแปลงหน่วย ค่าเฉลี่ย การเลือกข้อมูล และโจทย์หลายขั้น บางข้อให้พิมพ์คำตอบเอง
- เก็บโจทย์ ตัวเลือก คำตอบ และวิธีคิดไว้ใน `dist/data/math-trail.js` ความคืบหน้าของเส้นทางนี้เก็บในเบราว์เซอร์ด้วยคีย์ `magicForestMathTrailV1` แยกจากเซฟเนื้อเรื่อง ผู้เล่นจึงเปิดโจทย์ชุดนี้จากหน้าแรกและกลับไปเล่นเส้นเรื่องได้

## งานต่อเนื่องก่อนเผยแพร่

### แผนทดสอบอัตโนมัติ

- ใช้รอบทดสอบของ automation เดิมเพื่อตรวจการถดถอย เส้นทางเซฟปกติผ่านด่าน 1–100 แล้วบน Chrome ทั้งสามขนาดจอ พร้อมตรวจเซฟหลังเปิดเกมใหม่
- ตรวจไวยากรณ์ JavaScript และทะเบียนไอเท็มก่อนรัน Chrome ทดสอบด้วยเซฟผู้เล่นปกติบนจอมือถือ 390×844, iPad 820×1180 และเดสก์ท็อป 1366×768 รวมการเล่นออฟไลน์และตรวจว่า Downloads ไม่มีเซฟทดสอบเพิ่ม
- ให้ถือว่าผ่านเมื่อคำตอบ รางวัล ดาว การปลดล็อก และการจัดหน้าถูกต้องครบทั้งสามขนาดจอ หากล้มเหลวให้บันทึกด่าน ขนาดจอ และข้อความผิดพลาด แล้วตรวจซ้ำก่อนขยับไปงานถัดไป
- เก็บรายงาน JSON ภาพหน้าจอ และเวอร์ชันที่ตรวจสอบได้ในโครงการ แจ้งเมื่อผ่านจุดสำคัญ พบปัญหาใหม่ หรือต้องให้ผู้ใช้ช่วย

1. ✅ ทดสอบเส้นทางผู้เล่นปกติจากด่าน 1 ถึง 100 และฉากจบ รันด่าน 54–60 ขณะออฟไลน์และต่อด่าน 61–100 ด้วยเซฟเดียวกัน ผลอยู่ใน `planning/world13-browser-playtest.json`
2. ตรวจ Safari บน iPhone และ iPad จริง ใช้โปรไฟล์ทดสอบและจดรุ่นอุปกรณ์กับเวอร์ชัน iOS/iPadOS ตรวจว่าปุ่มสัมผัสใช้งานได้ทั้งแนวตั้งและแนวนอน เปิดเกมครั้งแรกขณะออนไลน์ รอให้พร้อมเล่นออฟไลน์ แล้วปิดเครือข่ายและเปิดใหม่ ตรวจแผนที่ ความคืบหน้า และรูปไอเท็ม จากนั้นส่งออกเซฟและกู้คืนในโปรไฟล์ทดสอบ
4. เมื่อพร้อมเผยแพร่และเข้าถึงปลายทางได้ ให้ push ไป GitHub Pages ตรวจเวอร์ชันที่เปิดเล่นได้ และตรวจไฟล์สำรองบน Google Drive

แต่ละรอบเก็บผลทดสอบ JavaScript และการจัดหน้าสามขนาดจอพร้อม commit และไฟล์สำรอง ใช้ผลทดสอบจริงเป็นเกณฑ์ก่อนขยับไปงานถัดไป งาน Firebase และ AR จริงรอ core game และโครงข้อมูลผ่านการทดสอบ

- สถานะ QA ก่อนเผยแพร่ (9 ธ.ค. 2026) · ยืนยันเส้นทางผู้เล่นใหม่ด่าน 1–2, ส่งออกและกู้คืนเซฟ, เล่นออฟไลน์, รางวัลไม่ซ้ำ และกระเป๋าด้วยคีย์บอร์ด/สัมผัสแล้ว เพิ่มผลทดสอบกระเป๋าแนวนอนมือถือและ iPad ใน `planning/world13-browser-playtest.json` พร้อมภาพหน้าจอ งานที่ยังเปิดอยู่คือทดสอบบน Safari และอุปกรณ์จริง, ทดสอบเส้นทางต่อเนื่องจากช่วงต้นไปถึงด่าน 100, เชื่อม GitHub Pages และยืนยันการสำรองบน Drive

- รุ่นก่อนเผยแพร่: เกมมีครบ 100 ด่านและ 100 รางวัล ตรวจคำตอบทุกด่านกับคลังโจทย์ผ่าน `node tools/build-item-registry.mjs --check` แล้ว ผลทดสอบ Chrome ด่าน 61–100 ฉากจบ และการโหลดเซฟจริงอยู่ใน `planning/world13-browser-playtest.json` ส่วน GitHub Pages รอเชื่อม remote ของโครงการและเข้าสู่ระบบ งานถัดไปคือทดสอบเส้นทางผู้เล่นใหม่ตั้งแต่เริ่มเกม

- Sprint 1–3 (2–3 วัน): ทำ World 1 ให้สมบูรณ์ทั้ง UX, บทสนทนา, animation, audio และ playtest
- Sprint 4–7 (2–3 สัปดาห์): ✅ Core game ขยายเป็น World 1–3 รวม 15 ด่านและฉากจบ โดยใช้คลังโจทย์ 100 ด่านเป็นต้นฉบับ · โปรไฟล์ชาย/หญิงและชื่อกำหนดเอง, save/progress, รางวัล, accessibility, touch target ≥44px และ responsive desktop/mobile/iPad ผ่านการทดสอบ · World 3 เชื่อมจากประตูเห็ดยักษ์ไปสู่นครเห็ด ป่าหมอก หุบเขาดอกไม้ ทะเลสาบเอลฟ์ และป่าต้นไม้นับพัน พร้อมปลายทางสู่นครลอยฟ้า
- Sprint 8–10 (2–4 วัน): 🔄 ฐานระบบบันทึกพร้อมแล้วด้วย save schema v3, migration/repair, timestamp, deterministic conflict merge และ cloud-save adapter ที่ปิดใช้งานโดยค่าเริ่มต้นพร้อม mock online/offline · เพิ่มมุมผู้ปกครองสำหรับสรุปการเรียนรู้และส่งออก/นำเข้าไฟล์สำรองแล้ว · ขั้นถัดไปกำหนด Firebase project/config และ consent flow แล้วจึงเชื่อม cloud save จริง
- Platform readiness: ✅ เพิ่ม PWA manifest, install metadata, ปุ่มติดตั้ง, คู่มือ Add to Home Screen สำหรับ iPhone/iPad, offline asset cache, สถานะออนไลน์/ออฟไลน์ และข้อความแจ้งอัปเดตเวอร์ชันใหม่แล้ว
- World 3 polish: ✅ ด่าน 11–15 ผ่าน full interaction playtest ครบเส้นทาง แก้ปุ่ม “ข้ามเรื่องราว” แล้ว และยืนยันรางวัล ฉากจบ responsive 390×844 / 820×1180 และ console error = 0; ผลทดสอบอยู่ใน `planning/PLAYTEST-WORLD3.md` · เป้าหมายถัดไปทดสอบ reset, keyboard และ reduced motion
- World 4: ✅ ด่าน 16–20 เล่นได้ครบ พร้อมฉากจบรับผลึกหัวใจชิ้นที่ 4 และส่งต่อสู่ “ป่าแห่งความทรงจำ” · regression QA ตรวจลำดับคำนวณ reset, native keyboard buttons, reward, responsive rules และ reduced motion ครบแล้ว · รายละเอียดอยู่ใน `planning/PLAYTEST-WORLD4.md` · เป้าหมายถัดไป specification World 5 ตอนที่ 21–25
- World 5: ✅ ด่าน 21–25 เล่นได้ครบและผ่าน full regression QA แล้ว: exploration, ลำดับคำนวณ, reset, native keyboard, aria-live, reward, save migration, responsive/reduced-motion, แผนที่ 25/25, ฉากจบ 5/10 และทางเชื่อม “ห้องแห่งการคูณ” ตอน 26 ผ่านครบ · รายละเอียดอยู่ใน `planning/PLAYTEST-WORLD5.md` · เป้าหมายถัดไปวาง Story/Gameplay specification World 6
- World 6: ✅ ด่าน 26–30 เล่นได้ครบและผ่าน full regression QA: 6 × 9 = 54, 312 + 249 = 561, 850 − 495 = 355, 7 × 8 = 56 และ 436 + 297 = 733 · มี exploration, reset, native keyboard, aria-live, reward, save migration, responsive/reduced-motion, แผนที่ 30/30 และฉากจบผลึก 6/10 · เป้าหมายถัดไปวาง Story/Gameplay specification World 7 ตอนที่ 31–35 เริ่มที่ “สวนพฤกษาแห่งชีวิต”
- World 7: ✅ ด่าน 31–35 เล่นได้ครบ: รักษาสวน 436, ปลุกนก 40, สร้างสะพาน 633, ซ่อมเวลา 563 และรวมแสงหิ่งห้อย 9 × 7 = 63 พร้อม full regression QA, exploration, reset, native keyboard, aria-live, reward, save migration, responsive/reduced-motion, แผนที่ 35/35 และฉากจบผลึก 7/10 เชื่อม “ทะเลสาบล่องหน” ตอน 36 · เป้าหมายถัดไปวาง Story/Gameplay specification World 8 ตอน 36–40
- World 8: ✅ ด่าน 36–40 เล่นได้ครบ: เผยปลาล่องหน 825, ตัดใยเหลือ 524 เมตร, ปลุกต้นคริสตัล 48 ผล, ทอความฝัน 745 เรื่อง และคืนเสียงจริง 444 ครั้ง พร้อม exploration, reset, native keyboard, aria-live, reward, save migration, responsive/reduced-motion, แผนที่ 40/40 และฉากจบผลึก 8/10 เชื่อม “ลำธารแห่งความเร็ว” ตอน 41 · เป้าหมายถัดไปวาง Story/Gameplay specification World 9
- World 9: ✅ ด่าน 41–45 เล่นได้ครบ: ขบวนปลา 54 กม., รวมผลึกแสง 463 ชิ้น, คืนน้ำตาหิน 355 หยด, จุดดาว 35 แฉก และปลุกดอกไม้ 654+178=832 ดอก พร้อม exploration, reset, native keyboard, aria-live, reward, save migration, responsive/reduced-motion, แผนที่ 45/45 และฉากจบผลึก 9/10 เชื่อม “ทางเดินแห่งเขาวงกต” ตอน 46 · เป้าหมายถัดไปวาง Story/Gameplay specification World 10
- World 10: ✅ ด่าน 46–50 เล่นได้ครบและผ่าน full interaction playtest แล้ว: reset, native keyboard, aria-live, reward, save migration, ฉากจบผลึก 10/10, ทางเชื่อมตอน 51, responsive 390×844 / 820×1180 และ console error = 0 · เพิ่ม URL QA `?playtest=world10` โดยไม่บันทึกเซฟจริง · รายละเอียดอยู่ใน `planning/PLAYTEST-WORLD10.md`
- World 11: ✅ ด่าน 51–55 เล่นได้ครบและผ่าน full interaction playtest แล้ว: exploration, reset, ลำดับคำนวณ 643 / 416 / 63 / 555 / 444, reward, ฉากจบ, แผนที่ 5/5, ทางเชื่อมตอน 56, responsive 390×844 / 820×1180, touch target ≥44px และ console warning/error = 0 · URL QA `?playtest=world11` ไม่บันทึกทับเซฟจริง · รายละเอียดอยู่ใน `planning/PLAYTEST-WORLD11.md` · เป้าหมายถัดไปวาง Story/Gameplay specification World 12 ตอน 56–60
- World 12: ✅ ด่าน 56–60 เล่นได้ครบและผ่าน full interaction playtest: ผีเสื้อ 14, พลังใจ 743, ความกล้าคงเหลือ 513, สายพลังรักษา 27 และโมเสกอัญมณี 434 พร้อม exploration, reset, native keyboard, aria-live, reward, save migration, ทางเชื่อมตอน 61, responsive 390×844 / 820×1180, touch target ≥54px และ console warning/error = 0 · รายละเอียดอยู่ใน `planning/PLAYTEST-WORLD12.md` · เป้าหมายถัดไปวาง Story/Gameplay specification World 13 ตอน 61–65
- World 13: ✅ ด่าน 61–65 เล่นได้ครบและผ่าน browser full interaction playtest: สำรวจ, reset, ลำดับ 334 / 48 / 646 / 443 / 45, รางวัล 3 ดาว, ฉากจบ, แผนที่ 5/5 และทางเชื่อมตอน 66 บน 390×844, 820×1180 และ 1366×768 · ไม่มี horizontal overflow, touch target ≥44px และ console warning/error = 0 · หลักฐานอยู่ใน `planning/PLAYTEST-WORLD13.md`, `planning/world13-browser-playtest.json` และ `planning/screenshots` · เป้าหมายถัดไปวาง Story/Gameplay specification World 14 ตอน 66–70
- Data registry: ✅ มีทะเบียนไอเท็มกลางครบทุกด่าน พร้อมคำอธิบาย, category, rarity, เงื่อนไขรับ, ผลรางวัล และพาธรูปที่ตรวจสอบได้อัตโนมัติใน `planning/ITEM-REGISTRY.md` และ `dist/data/item-registry.json`
- Sprint 11–14 (3–5 วัน): AR prototype และคอลเลกชันสัตว์สามมิติ

แต่ละ Sprint ต้องจบด้วยเกมที่เปิดได้ ไม่มี JavaScript error รองรับ 390×844 และ desktop และมี commit แยกชัดเจน
