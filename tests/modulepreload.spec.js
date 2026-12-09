// Kontrollerar att index.html förladdar exakt de moduler som finns i js/ (en modulepreload-rad per fil).
import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

test('modulepreload-listan i index.html stämmer med filerna i js/', () => {
  const html = readFileSync(root + 'index.html', 'utf8');
  const preloaded = [
    ...html.matchAll(/<link\s+rel="modulepreload"\s+href="js\/([^"?]+)(?:\?v=\w+)?"/g),
  ]
    .map((m) => m[1])
    .sort();
  const modules = readdirSync(root + 'js')
    .filter((file) => file.endsWith('.js'))
    .sort();
  expect(preloaded).toEqual(modules);
});
