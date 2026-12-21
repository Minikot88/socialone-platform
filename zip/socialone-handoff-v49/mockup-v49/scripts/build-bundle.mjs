import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const dist=resolve(import.meta.dirname,'../dist');
const files=['screens.js','app.js','shell.js','cyber.js','motion.js','responsive.js','mock-store.js','mock-actions.js','social-workspace.js','topup-checkout.js','order-flow.js','site-polish.js','search-ux.js','mock-qa.js'];
writeFileSync(resolve(dist,'socialone-app-v12.js'),files.map(f=>readFileSync(resolve(dist,f),'utf8')).join('\n;\n'));
