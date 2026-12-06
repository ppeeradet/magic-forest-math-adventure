import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';

const here=dirname(fileURLToPath(import.meta.url));
const root=join(here,'..');
globalThis.window=globalThis;
for(const file of ['levels','world4','world5','world6','world7','world8','world9','world10','world11','world12','world13','world14','world15','world16','world17','world18','world19','world20'])await import(`../dist/data/${file}.js`);

const appSource=readFileSync(join(root,'dist','app.js'),'utf8');
const itemBookMatch=appSource.match(/const ITEM_BOOK=(\{[\s\S]*?\});\s*function itemInfo/);
if(!itemBookMatch)throw new Error('ไม่พบ ITEM_BOOK ใน dist/app.js');
const itemBook=Function(`"use strict";return (${itemBookMatch[1]})`)();
const levels=globalThis.MAGIC_FOREST_LEVELS;
const questionBank=JSON.parse(readFileSync(join(root,'dist','data','question-bank.json'),'utf8'));
if(levels.length!==questionBank.length)throw new Error('จำนวนด่านเกมไม่ตรงกับคลังโจทย์');
for(const [index,level] of levels.entries()){
  const question=questionBank[index];
  if(level.id!==index+1 || question.id!==level.id || Number(level.answer)!==question.answer){
    throw new Error(`ลำดับด่านหรือคำตอบไม่ตรงกับคลังโจทย์ที่ด่าน ${index+1}`);
  }
}

function category(level){
  if(level.reward.includes('ผลึกหัวใจ'))return 'ผลึกหัวใจ';
  if(/เมล็ด|ดอกไม้|ใบไม้|กลีบ/.test(level.reward))return 'พืชและการฟื้นฟู';
  if(/โคม|ตะเกียง|แสง|ประกาย|สุริยะ/.test(level.reward))return 'แสงและการนำทาง';
  if(/ขนนก|ปีก|เข็มทิศ|เข็มกลัด|ตรา|เหรียญ/.test(level.reward))return 'เครื่องรางและสัญลักษณ์';
  if(/ผลึก|คริสตัล|ศิลา|หิน|แกน/.test(level.reward))return 'ผลึกและวัตถุเวทมนตร์';
  return 'ของวิเศษภารกิจ';
}

const registry=levels.map(level=>{
  const info=itemBook[level.reward];
  if(!info)throw new Error(`ITEM_BOOK ไม่มีข้อมูลของรางวัลตอน ${level.id}: ${level.reward}`);
  const imagePath=`assets/items/${info.art}`;
  if(!existsSync(join(root,'dist',imagePath)))throw new Error(`ไม่พบรูป ${imagePath} สำหรับ ${level.reward}`);
  if(!info.note||info.note.length<20)throw new Error(`คำอธิบายสั้นเกินไป: ${level.reward}`);
  return {
    id:`item-${String(level.id).padStart(3,'0')}`,
    nameTh:level.reward,
    nameEn:null,
    emoji:level.item,
    category:category(level),
    rarity:level.reward.includes('ผลึกหัวใจ')?'legendary':level.id%5===0?'epic':'rare',
    obtainedAt:{level:level.id,world:level.world||Math.ceil(level.id/5),title:level.title},
    condition:`ผ่านตอนที่ ${level.id} · ${level.title}`,
    effect:'เพิ่มของสะสมใหม่และผลึกเวทมนตร์ +10 เมื่อผ่านครั้งแรก',
    description:info.note,
    imagePath,
    source:`dist/data/${level.id<=15?'levels':`world${Math.ceil(level.id/5)}`}.js`
  };
});

if(new Set(registry.map(item=>item.nameTh)).size!==registry.length)throw new Error('ชื่อไอเท็มซ้ำในทะเบียน');
if(registry.length!==levels.length)throw new Error('จำนวนไอเท็มไม่ตรงกับจำนวนด่าน');

const escape=value=>String(value).replaceAll('|','\\|').replaceAll('\n',' ');
const markdown=[
  '# ทะเบียนไอเท็มกลาง · Magic Forest Math Adventure',
  '',
  `อัปเดตจากข้อมูลเกมอัตโนมัติ · ${registry.length} ชิ้น · World 1–${Math.max(...registry.map(item=>item.obtainedAt.world))}`,
  '',
  '| ID | ตอน/World | ไอเท็ม | Category | Rarity | เงื่อนไข | รายละเอียด/การใช้งาน | รูป |',
  '|---|---:|---|---|---|---|---|---|',
  ...registry.map(item=>`| ${item.id} | ${item.obtainedAt.level} / ${item.obtainedAt.world} | ${item.emoji} ${escape(item.nameTh)} | ${item.category} | ${item.rarity} | ${escape(item.condition)} | ${escape(item.description)} | \`${item.imagePath}\` |`),
  '',
  '## กติกาการดูแลทะเบียน',
  '',
  '- ทุกด่านต้องมีไอเท็มหนึ่งชิ้นและชื่อไม่ซ้ำ',
  '- ITEM_BOOK ต้องมีคำอธิบายเฉพาะ ไม่ใช้ข้อความ fallback',
  '- ไฟล์รูปที่ระบุต้องมีอยู่จริงใน `dist/assets/items`',
  '- เมื่อเพิ่มหรือแก้ไอเท็ม ให้รัน `node tools/build-item-registry.mjs` และ `node tools/build-item-registry.mjs --check` ก่อน commit',
  ''
].join('\n');

if(!process.argv.includes('--check')){
  writeFileSync(join(root,'dist','data','item-registry.json'),`${JSON.stringify({version:1,updated:'2026-11-24',items:registry},null,2)}\n`);
  writeFileSync(join(root,'planning','ITEM-REGISTRY.md'),markdown);
}

console.log(`✓ ทะเบียนไอเท็ม ${registry.length} ชิ้นครบ: metadata · description · category · rarity · image path`);
