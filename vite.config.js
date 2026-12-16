import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Dev-only middleware to rewrite Studio asset paths
var studioRewrite = function () { return ({
    name: 'studio-rewrite',
    apply: 'serve',
    configureServer: function (server) {
        server.middlewares.use(function (req, _res, next) {
            var _a, _b;
            if ((_a = req.url) === null || _a === void 0 ? void 0 : _a.startsWith('/static/')) {
                req.url = '/admin' + req.url;
            }
            else if ((_b = req.url) === null || _b === void 0 ? void 0 : _b.startsWith('/vendor/')) {
                req.url = '/admin' + req.url;
            }
            next();
        });
    },
}); };
export default defineConfig({
    plugins: [react(), studioRewrite()],
    server: {
        port: 3000,
        open: true,
        allowedHosts: true,
        // Rewrite Studio static paths in dev to match vercel.json
        middlewareMode: false,
        hmr: true,
    },
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    // Разделяем vendor библиотеки
                    'react-vendor': ['react', 'react-dom', 'react-router-dom'],
                    'i18n-vendor': ['i18next', 'react-i18next'],
                    'sanity-vendor': ['@sanity/client', 'groq'],
                },
            },
        },
        // Увеличиваем лимит для предупреждений (временно)
        chunkSizeWarningLimit: 600,
    },
});
