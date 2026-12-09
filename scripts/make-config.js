// Запускается на Netlify при каждой публикации.
// Берёт адрес Supabase и публичный ключ из переменных окружения Netlify
// и записывает их в assets/app/config.js. В репозитории ключей нет.
const fs = require('fs');
const path = require('path');
const url = (process.env.SUPABASE_URL || '').trim();
const key = (process.env.SUPABASE_KEY || '').trim();
if (!url || !key) console.warn('SUPABASE_URL или SUPABASE_KEY не заданы: профили и Лента будут выключены');
const out = path.join(__dirname, '..', 'assets', 'app', 'config.js');
fs.writeFileSync(out, 'window.BM_CFG=' + JSON.stringify({ url, key }) + ';\n');
console.log('config.js готов');
