import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'tests',
 workers:2,
 use:{baseURL:'http://localhost:3333',channel:process.env.CI?undefined:'chrome',screenshot:'only-on-failure'},
 webServer:{command:'npm run dev -- --mode production --port 3333 --strictPort --open false',url:'http://localhost:3333/ro',reuseExistingServer:!process.env.CI},
 projects:[{name:'phone',use:{viewport:{width:375,height:812}}},{name:'desktop',use:{viewport:{width:1440,height:900}}}]
});
