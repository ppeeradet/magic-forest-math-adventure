# Full Interaction Playtest · World 13

วันที่ทดสอบ: 24 พฤศจิกายน 2026  
URL QA: `?playtest=world13` (สถานะชั่วคราว ไม่บันทึกทับเซฟจริง)

## ขอบเขตที่ผ่านแล้ว

- ตรวจข้อมูลด่าน 61–65 และคำตอบ 334, 48, 646, 443 และ 45 ตรงกับ Question Bank
- ตรวจ exploration อย่างน้อย 5 จุด/ด่านและเงื่อนไขสำรวจครบ 4 จุดก่อนเริ่มกลไก
- ตรวจลำดับกลไก, reset, native button, `aria-live`, reward, save migration, แผนที่ 5/5 และฉากจบ
- ตรวจ URL QA ปลดล็อกเฉพาะ World 13 โดยไม่เขียนทับเซฟจริง
- ตรวจทางเชื่อมด่าน 65 ไปตอนที่ 66 “ทะเลสาบแห่งความเงียบ”
- ตรวจ responsive contract: mobile breakpoint 560 px, touch target ขั้นต่ำ 70 px และ reduced motion
- เปิดเกมจริงผ่าน local preview และยืนยันหน้าเริ่มเกม/แผนที่ World 13 โหลดได้

## ผลคำสั่งทดสอบ

| คำสั่ง | ผล |
|---|---|
| `node tools/validate-content.mjs` | ผ่าน |
| `node tools/validate-world13-spec.mjs` | ผ่าน |
| `node tools/playtest-world13.mjs` | ผ่าน |
| `node tools/browser-playtest-world13.mjs` | ผ่านครบ 5 ด่าน × 3 viewport · console warning/error = 0 |

## Responsive visual smoke test

ทดสอบหน้าเริ่มต้นของ URL QA ด้วย Chrome headless และตรวจภาพจริงแล้ว:

| ขนาด | ผล |
|---|---|
| Mobile 390×844 | แถบสถานะ ตัวละคร ปุ่มหลัก และชั้นของสะสมอยู่ในจอ อ่านได้และไม่ซ้อนทับกัน |
| iPad 820×1180 | hero, ตัวละคร, ปุ่ม และของสะสมจัดวางครบ ไม่มีส่วนสำคัญถูกตัด |
| Desktop 1366×768 | การ์ดเนื้อหาและตัวละครสมดุล ปุ่มทั้งหมดมองเห็นครบ |

ภาพหลักฐานอยู่ใน `planning/screenshots/world13-mobile-390x844.png`, `world13-ipad-820x1180.png` และ `world13-desktop-1366x768.png`

## Full interaction ใน Chrome

- เล่นต่อเนื่องด่าน 61–65 ครบทั้ง mobile 390×844, iPad 820×1180 และ desktop 1366×768
- ทุกด่านกดสำรวจ 4 จุด, reset กลไก, ทำลำดับจนได้ 334 / 48 / 646 / 443 / 45 และรับรางวัล 3 ดาว
- ตรวจทุกหน้าหลักระหว่าง home, map, exploration, puzzle และ reward: ไม่มี horizontal overflow และ touch target ที่มองเห็นไม่ต่ำกว่า 44 px
- ฉากจบแสดง “พิชิตครบ 65 ตอน!” และทางเชื่อมตอนที่ 66 “ทะเลสาบแห่งความเงียบ”
- console warning/error = 0 หลังเพิ่ม `mobile-web-app-capable`
- ผลละเอียดแบบ machine-readable อยู่ใน `planning/world13-browser-playtest.json`
- ภาพรางวัลด่าน 65 อยู่ใน `planning/screenshots/world13-full-mobile-390x844.png`, `world13-full-ipad-820x1180.png` และ `world13-full-desktop-1366x768.png`

## งานตรวจเสริมภายหลัง

- manual keyboard/screen-reader pass บนอุปกรณ์จริงยังทำเพิ่มได้ แต่ native button และ `aria-live` ผ่าน automated contract แล้ว

## สรุป

World 13 ผ่าน full interaction และ responsive playtest ครบทั้ง 5 ด่านบน 3 viewport พร้อมหลักฐาน JSON/PNG และพร้อมเดินหน้าสู่ specification ของ World 14
