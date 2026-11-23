# Regression Playtest · World 13

วันที่ทดสอบ: 23 พฤศจิกายน 2026  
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

## สิ่งที่ยังต้องทดสอบด้วย UI

- เล่นต่อเนื่องด่าน 61–65 โดยกด hotspot, reset และรับรางวัลจริงครบทุกด่าน
- ตรวจ keyboard focus และข้อความ `aria-live` ในเบราว์เซอร์จริง
- ตรวจ horizontal overflow และ touch target ที่ 390×844, 820×1180 และ desktop
- ตรวจ console warning/error = 0 ตลอดเส้นทาง

## สรุป

World 13 ผ่าน automated regression และโหลดหน้าเกมจริงได้ แต่ยังไม่ถือว่า “full interaction/responsive playtest” จนกว่าจะจบรายการ UI ด้านบน
