import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4391';

export default defineConfig({
    testDir: './tests',
    forbidOnly: Boolean(process.env.CI),
    use: {
        baseURL,
        reducedMotion: 'reduce',
    },
    webServer: {
        command: 'npm run preview -- --ignore-lock --host 127.0.0.1 --port 4391',
        url: baseURL,
    },
});
