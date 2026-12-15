/// <reference types="vitest" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

/** Numero di versione dell'app (app/package.json): si alza a ogni rilascio. */
const VERSION: string = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

/** Versione = data e ora della build (Roma): finisce nell'app e in /version.json, che l'app legge senza cache per sapere se c'è un rilascio nuovo. */
const BUILD = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Rome' }).slice(0, 16);

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(VERSION), __APP_BUILD__: JSON.stringify(BUILD) },
  plugins: [
    preact(),
    {
      name: 'version-json',
      generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: VERSION, build: BUILD }) }); },
    },
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'clutchstats-mark.png', 'logo-team.png', 'sw-polyfills.js'],
      manifest: {
        name: 'ClutchStats',
        short_name: 'ClutchStats',
        description: 'Basketball analytics',
        lang: 'it',
        display: 'standalone',
        orientation: 'any',
        background_color: '#0E1116',
        theme_color: '#0E1116',
        start_url: '/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        importScripts: ['sw-polyfills.js'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        runtimeCaching: [],
      },
    }),
  ],
  build: { target: 'chrome65', cssTarget: 'chrome65' },
  server: { proxy: { '/api': 'http://localhost:8787' } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
    include: ['test/**/*.test.{ts,tsx}'],
  },
});
