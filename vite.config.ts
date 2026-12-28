import {defineConfig} from 'vite'
export default defineConfig({worker:{format:'es'},build:{target:'es2022'},optimizeDeps:{exclude:['pdfjs-dist','@huggingface/transformers']}})
