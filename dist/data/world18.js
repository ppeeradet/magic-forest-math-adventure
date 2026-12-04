window.MAGIC_FOREST_LEVELS.push({
  id:86,world:18,title:'ลำธารแห่งความสงสัย',icon:'❔',scene:'scene-moon-lake',
  teaser:'เปิดบัตร 9 ใบ ใบละ 4 ส่วน',quest:'นับส่วนของคำถามทั้งหมด',
  exploreText:'แบมแบม ชิป และฟลัฟฟี่พบบัตรคำถามริมลำธาร',required:3,
  hotspots:[
    {icon:'🃏',label:'บัตรคำถาม',clue:'มีคำถาม 9 ข้อ'},
    {icon:'🧩',label:'บัตรตัวอย่าง',clue:'แต่ละคำถามมี 4 ส่วน'},
    {icon:'🐿️',label:'ป้ายของชิป',clue:'เปิดบัตรใหม่แล้วนับเพิ่ม 4 ส่วน'}
  ],
  dialogue:[
    {who:'ฟลัฟฟี่',face:'🐇',text:'มาลองเปิดบัตรคำถามด้วยกันเถอะ'},
    {who:'ชิป',face:'🐿️',text:'ทุกบัตรมีสี่ส่วน นับเพิ่มทีละสี่ได้เลย'},
    {who:'แบมแบม',face:'🧒🏻',text:'เปิดครบเก้าใบแล้วมาดูยอดรวมกัน'}
  ],
  type:'question-cards',groups:9,each:4,answer:36,puzzleTitle:'เปิดบัตรแห่งความสงสัย',
  story:'คำถาม 9 ข้อ ข้อละ 4 ส่วน',prompt:'แตะบัตรให้ครบ แล้วนับส่วนทั้งหมด',
  reward:'ตรานักตั้งคำถาม',item:'❔',successTitle:'นับครบ 36 ส่วน!',
  success:'9 × 4 = 36 ส่วน เพื่อนทั้งสามเก็บคำถามไว้สำรวจต่อ'
});
window.MAGIC_FOREST_LEVELS.push({
  id:87,world:18,title:'ถ้ำแห่งปัญญา',icon:'📚',scene:'scene-crystal-cave',
  teaser:'เติมกองตำราให้ครบ 400',quest:'รวมตำราทั้งสองกอง',
  exploreText:'แบมแบม ชิป และฟลัฟฟี่พบตำราสองกองในถ้ำ',required:3,
  hotspots:[
    {icon:'📚',label:'ตำราแห่งปัญญา',clue:'มี 256 เล่ม'},
    {icon:'📖',label:'ตำราแห่งความจริง',clue:'มี 387 เล่ม'},
    {icon:'🐿️',label:'ป้ายของชิป',clue:'387 ต้องเพิ่ม 13 จึงครบ 400'}
  ],
  dialogue:[
    {who:'ชิป',face:'🐿️',text:'ลองย้ายตำรา 13 เล่มจากกองแรกไปกองที่สอง'},
    {who:'ฟลัฟฟี่',face:'🐇',text:'ย้ายตำราแล้ว ยอดรวมยังเท่าเดิมนะ'},
    {who:'แบมแบม',face:'🧒🏻',text:'ตอนนี้รวม 243 กับ 400 ได้ง่ายขึ้นแล้ว'}
  ],
  type:'wisdom-books',answer:643,puzzleTitle:'จัดกองตำรา',
  story:'ตำราแห่งปัญญา 256 เล่ม และตำราแห่งความจริง 387 เล่ม',
  prompt:'ย้ายตำรา 13 เล่มจากกองแรก แล้วรวมทั้งสองกอง',
  reward:'ตราผู้ดูแลตำรา',item:'📚',successTitle:'รวมตำราได้ 643 เล่ม!',
  success:'256 + 387 = 243 + 400 = 643 เล่ม'
});
window.MAGIC_FOREST_LEVELS.push({
  id:88,world:18,title:'ป่าแห่งความบ้าคลั่ง',icon:'🌪️',scene:'scene-ancient-forest',
  teaser:'ตามรอยพลังที่หายไป',quest:'คำนวณพลังที่เหลือในป่า',
  exploreText:'แบมแบม ชิป และฟลัฟฟี่พบร่องรอยพลังตามทางเดิน',required:3,
  hotspots:[
    {icon:'🌪️',label:'พลังเดิม',clue:'เริ่มที่ 910 หน่วย'},
    {icon:'🌑',label:'รอยเงา',clue:'พ่อมดเงาดูดไป 458 หน่วย'},
    {icon:'🐿️',label:'ป้ายของชิป',clue:'458 = 400 + 50 + 8'}
  ],
  dialogue:[
    {who:'ฟลัฟฟี่',face:'🐇',text:'เราค่อย ๆ ตามรอยพลังไปด้วยกันนะ'},
    {who:'ชิป',face:'🐿️',text:'แยก 458 เป็น 400, 50 และ 8 แล้วลบทีละส่วน'},
    {who:'แบมแบม',face:'🧒🏻',text:'มาดูว่าหลังแต่ละขั้นเหลือพลังเท่าไร'}
  ],
  type:'forest-energy',start:910,parts:[400,50,8],answer:452,
  finishLabel:'บันทึกพลังที่เหลือ',puzzleTitle:'ตามรอยพลังในป่า',
  story:'พ่อมดเงาดูดพลัง 458 จาก 910 หน่วย',prompt:'ลบทีละหลัก แล้วบันทึกพลังที่เหลือ',
  reward:'ผลึกพลังป่า',item:'💎',successTitle:'พลังเหลือ 452 หน่วย!',
  success:'910 − 400 − 50 − 8 = 452 หน่วย'
});
window.MAGIC_FOREST_LEVELS.push({
  id:89,world:18,title:'ทะเลสาบแห่งความตาย',icon:'🏮',scene:'scene-moon-lake',
  teaser:'จุดโคมของดวงวิญญาณ',quest:'นับแสงของโคมทั้งเก้าดวง',
  exploreText:'แบมแบม ชิป และฟลัฟฟี่พบโคมลอยนิ่งอยู่เหนือทะเลสาบ',required:3,
  hotspots:[{icon:'🏮',label:'โคม',clue:'มีโคม 9 ดวง'},{icon:'✨',label:'แสง',clue:'ดวงละ 3 หน่วย'},{icon:'🐿️',label:'ป้ายชิป',clue:'นับเพิ่มทีละ 3'}],
  dialogue:[{who:'ฟลัฟฟี่',face:'🐇',text:'มาช่วยให้โคมส่องแสงกัน'},{who:'ชิป',face:'🐿️',text:'ทุกดวงมีพลังสามหน่วย'},{who:'แบมแบม',face:'🧒🏻',text:'จุดครบแล้วมานับพร้อมกัน'}],
  type:'spirit-lanterns',groups:9,each:3,answer:27,puzzleTitle:'จุดโคมริมทะเลสาบ',
  story:'ดวงวิญญาณ 9 ดวง ดวงละ 3 หน่วย',prompt:'แตะโคมให้ครบ แล้วนับพลังทั้งหมด',
  reward:'โคมแสงอ่อน',item:'🏮',successTitle:'แสงรวม 27 หน่วย!',success:'9 × 3 = 27 หน่วย แสงโคมส่องทางให้เพื่อนทั้งสาม'
});
