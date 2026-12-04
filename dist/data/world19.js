window.MAGIC_FOREST_LEVELS.push({
  id:91,world:19,title:'หุบเขาแห่งความตื่นเต้น',icon:'⚡',scene:'scene-ancient-forest',
  teaser:'แยก 367 แล้วลบทีละหลัก',quest:'หาพลังความตื่นเต้นที่เหลือ',
  exploreText:'แบมแบม ชิป และฟลัฟฟี่พบก้อนหินเรืองแสงในหุบเขา',required:3,
  hotspots:[
    {icon:'⚡',label:'พลังเดิม',clue:'มีพลังความตื่นเต้น 800 หน่วย'},
    {icon:'🌑',label:'รอยพ่อมดเงา',clue:'พ่อมดเงาดูดพลังไป 367 หน่วย'},
    {icon:'🐿️',label:'ป้ายของชิป',clue:'367 = 300 + 60 + 7'}
  ],
  dialogue:[
    {who:'ฟลัฟฟี่',face:'🐇',text:'ฉันเห็นแสงวาบบนหิน มาลองนับพลังที่เหลือกัน'},
    {who:'ชิป',face:'🐿️',text:'แยก 367 เป็น 300, 60 และ 7 จะได้ลบทีละส่วน'},
    {who:'แบมแบม',face:'🧒🏻',text:'เราจะดูยอดที่เหลือหลังลบแต่ละครั้ง'}
  ],
  type:'excited-valley',start:800,parts:[300,60,7],answer:433,
  remainingLabel:'พลังความตื่นเต้นเหลือ',finishLabel:'บันทึกพลังที่เหลือ',
  puzzleTitle:'นับพลังแห่งความตื่นเต้น',story:'พ่อมดเงาดูดพลังไป 367 จาก 800 หน่วย',
  prompt:'ลบ 300, 60 และ 7 แล้วดูพลังที่เหลือ',
  reward:'ตราประกายหุบเขา',item:'⚡',successTitle:'พลังเหลือ 433 หน่วย!',
  success:'800 − 300 − 60 − 7 = 433 หน่วย'
});
window.MAGIC_FOREST_LEVELS.push({
  id:92,world:19,title:'ลำธารแห่งความสงบสุข',icon:'✨',scene:'scene-moon-lake',
  teaser:'เปิดแสง 9 ลำ ลำละ 5 หน่วย',quest:'นับพลังแสงเหนือลำธาร',
  exploreText:'แบมแบม ชิป และฟลัฟฟี่พบแสงเก้าลำเหนือน้ำ',required:3,
  hotspots:[{icon:'💧',label:'ลำธาร',clue:'มีแสง 9 ลำ'},{icon:'✨',label:'แสงตัวอย่าง',clue:'ลำละ 5 หน่วย'},{icon:'🐿️',label:'ป้ายชิป',clue:'เปิดแสงใหม่ให้นับเพิ่ม 5'}],
  dialogue:[{who:'ฟลัฟฟี่',face:'🐇',text:'มาช่วยให้แสงสะท้อนบนผิวน้ำกัน'},{who:'ชิป',face:'🐿️',text:'หนึ่งลำมีห้าหน่วย'},{who:'แบมแบม',face:'🧒🏻',text:'เปิดครบเก้าลำแล้วมารวมกัน'}],
  type:'peace-beams',groups:9,each:5,answer:45,puzzleTitle:'เปิดแสงแห่งความสงบสุข',
  story:'ลำแสง 9 ลำ ลำละ 5 หน่วย',prompt:'แตะเปิดแสงทั้งเก้าลำแล้วนับพลังทั้งหมด',
  reward:'ตราแสงลำธาร',item:'✨',successTitle:'แสงรวม 45 หน่วย!',success:'9 × 5 = 45 หน่วย แสงสะท้อนทั่วลำธาร'
});
window.MAGIC_FOREST_LEVELS.push({
  id:93,world:19,title:'ถ้ำแห่งความกลัว',icon:'🕯️',scene:'scene-crystal-cave',
  teaser:'เติมกองแรกให้ครบ 400',quest:'รวมพลังที่พบในถ้ำ',
  exploreText:'แบมแบม ชิป และฟลัฟฟี่หยุดพักหน้าถ้ำก่อนสำรวจพลังสองกอง',required:3,
  hotspots:[{icon:'🕯️',label:'พลังความกลัว',clue:'มี 369 หน่วย'},{icon:'🌑',label:'พลังความหวาดหวั่น',clue:'มี 285 หน่วย'},{icon:'🐿️',label:'ป้ายชิป',clue:'369 ต้องเพิ่ม 31 จึงครบ 400'}],
  dialogue:[{who:'ฟลัฟฟี่',face:'🐇',text:'ถ้ากลัว เราค่อย ๆ เดินด้วยกันนะ'},{who:'ชิป',face:'🐿️',text:'ย้าย 31 หน่วยจากกองที่สองไปเติมกองแรก'},{who:'แบมแบม',face:'🧒🏻',text:'ยอดรวมยังเท่าเดิม แต่ 400 กับ 254 บวกง่ายขึ้น'}],
  type:'fear-cave',answer:654,puzzleTitle:'จัดกองพลังในถ้ำ',
  story:'พลังความกลัว 369 หน่วย และพลังความหวาดหวั่น 285 หน่วย',prompt:'ย้าย 31 หน่วยไปกองแรก แล้วรวมสองกอง',
  reward:'โคมกล้าก้าว',item:'🕯️',successTitle:'รวมพลังได้ 654 หน่วย!',success:'369 + 285 = 400 + 254 = 654 หน่วย'
});
window.MAGIC_FOREST_LEVELS.push({
  id:94,world:19,title:'ป่าแห่งความเศร้า',icon:'💧',scene:'scene-ancient-forest',
  teaser:'ลบ 260 แล้วคืน 1 หยด',quest:'นับหยดน้ำตาที่เหลือ',
  exploreText:'แบมแบม ชิป และฟลัฟฟี่พบหยดน้ำตาบนใบไม้หลังออกจากถ้ำ',required:3,
  hotspots:[{icon:'💧',label:'หยดน้ำตาเดิม',clue:'มี 700 หยด'},{icon:'🌑',label:'รอยเงา',clue:'พ่อมดเงาดูดไป 259 หยด'},{icon:'🐿️',label:'ป้ายชิป',clue:'259 น้อยกว่า 260 อยู่ 1'}],
  dialogue:[{who:'ฟลัฟฟี่',face:'🐇',text:'ถ้าเศร้า เราพักด้วยกันได้นะ'},{who:'ชิป',face:'🐿️',text:'ลองลบ 260 แล้วคืน 1 ที่ลบเกิน'},{who:'แบมแบม',face:'🧒🏻',text:'จาก 440 พอคืน 1 ก็เหลือ 441 หยด'}],
  type:'sadness-forest',start:700,parts:[260,-1],answer:441,
  unit:'หยด',remainingLabel:'น้ำตาเหลือ',finishLabel:'บันทึกยอด',
  puzzleTitle:'คืนหยดที่ลบเกิน',story:'เดิมมีน้ำตา 700 หยด พ่อมดเงาดูดไป 259 หยด',
  prompt:'ลบ 260 หยด แล้วคืน 1 หยดที่ลบเกิน',
  reward:'จี้ใบไม้ปลอบใจ',item:'🍃',successTitle:'น้ำตาเหลือ 441 หยด!',
  success:'700 − 259 = 700 − 260 + 1 = 441 หยด'
});
window.MAGIC_FOREST_LEVELS.push({
  id:95,world:19,title:'ทะเลสาบแห่งความรัก',icon:'🌸',scene:'scene-moon-lake',
  teaser:'เปิดดอกไม้ 8 ดอก ดอกละ 6 กลีบ',quest:'นับกลีบดอกไม้ริมทะเลสาบ',
  exploreText:'แบมแบม ชิป และฟลัฟฟี่พบดอกไม้ตูมริมทะเลสาบ',required:3,
  hotspots:[{icon:'🌱',label:'ดอกไม้ตูม',clue:'มี 8 ดอก'},{icon:'🌸',label:'ดอกไม้ตัวอย่าง',clue:'มี 6 กลีบต่อดอก'},{icon:'🐿️',label:'ป้ายชิป',clue:'ดอกใหม่แต่ละดอกเพิ่ม 6 กลีบ'}],
  dialogue:[{who:'ฟลัฟฟี่',face:'🐇',text:'มาช่วยให้ดอกไม้ริมทะเลสาบบานกัน'},{who:'ชิป',face:'🐿️',text:'นับเพิ่มทีละหกทุกครั้งที่ดอกใหม่บาน'},{who:'แบมแบม',face:'🧒🏻',text:'บานครบแปดดอกแล้วมาดูยอดรวม'}],
  type:'love-flowers',groups:8,each:6,answer:48,puzzleTitle:'ให้ดอกไม้แห่งความรักบาน',
  story:'ดอกไม้ 8 ดอก ดอกละ 6 กลีบ',prompt:'แตะดอกไม้ให้บานครบแล้วนับกลีบทั้งหมด',
  reward:'กลีบบัวแห่งความรัก',item:'🌸',successTitle:'นับครบ 48 กลีบ!',
  success:'8 × 6 = 48 กลีบ ดอกไม้บานครบและจบ World 19'
});
