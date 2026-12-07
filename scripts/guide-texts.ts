// Гид сөздерінің толық тізімін JSON етіп шығарады (дауыс жазбаларын жасау үшін).
import { allGuideTexts } from '../src/data/guides';
import { writeFileSync } from 'node:fs';
writeFileSync(process.argv[2] ?? 'guide-texts.json', JSON.stringify(allGuideTexts(), null, 1));
console.log(allGuideTexts().length + ' сөйлем');
