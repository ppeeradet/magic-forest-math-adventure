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
