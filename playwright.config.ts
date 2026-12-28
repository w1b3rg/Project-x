import {defineConfig} from '@playwright/test'
export default defineConfig({workers:1,timeout:60000,use:{baseURL:process.env.LIVE||'http://localhost:4173/',launchOptions:process.env.CI?{}:{executablePath:'/usr/bin/chromium'}},webServer:process.env.LIVE?undefined:{command:'npx vite preview --port 4173',port:4173,reuseExistingServer:true}})
