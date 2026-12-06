import { readFile, writeFile, mkdir, rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, join, extname } from 'node:path';
import { execFileSync } from 'node:child_process';
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dataPath = join(root, 'data/options.json');
const data = JSON.parse(await readFile(dataPath, 'utf8'));
await mkdir(join(root, 'img'), {recursive:true});
let downloaded = 0, failed = 0;
for (const option of data.options) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(option.id)) throw new Error(`Unsafe option id: ${option.id}`);
  for (const [index, image] of option.images.entries()) {
    if (!/^https?:\/\//i.test(image.url)) continue;
    const stem = `${option.id}-${index + 1}`;
    const extension = extname(new URL(image.url).pathname).match(/^\.(jpe?g|png|webp|avif|heic)$/i)?.[0] || '.image';
    const temporary = join(root, 'img', `${stem}.download${extension}`);
    const converted = join(root, 'img', `${stem}.processing.jpg`);
    try {
      const response = await fetch(image.url, {signal:AbortSignal.timeout(45000), headers:{'User-Agent':'BudgetEscape-ImageFetcher/1.0'}});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      if (!response.headers.get('content-type')?.startsWith('image/')) throw new Error('Response is not an image');
      await writeFile(temporary, Buffer.from(await response.arrayBuffer()));
      execFileSync('sips', ['-s','format','jpeg','-s','formatOptions','85',temporary,'--out',converted], {stdio:'pipe'});
      const size = execFileSync('sips',['-g','pixelWidth',converted], {encoding:'utf8'});
      if (Number(size.match(/pixelWidth:\s*(\d+)/)?.[1]) > 1600) execFileSync('sips',['--resampleWidth','1600',converted], {stdio:'pipe'});
      await rename(converted,join(root,'img',`${stem}.jpg`));
      image.url = `img/${stem}.jpg`;
      downloaded++;
    } catch(error) { console.error(`${stem}: ${error.message}`); failed++; }
    finally { await rm(temporary,{force:true}); await rm(converted,{force:true}); }
  }
}
const tempData = dataPath + '.tmp';
await writeFile(tempData, JSON.stringify(data,null,2) + '\n');
await rename(tempData,dataPath);
console.log(`${downloaded} images downloaded; ${failed} failed. Local URLs skipped. Credits preserved.`);
if (failed) process.exitCode = 1;
