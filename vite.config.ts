import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const ZIP_SCRIPT = `
import os, zipfile
root = '.'
out = '/tmp/tikcash-site.zip'
exclude_dirs = {'node_modules', 'dist', '.git', '.aistudio'}
exclude_prefixes = ('public/assets/aistudio',)
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in exclude_dirs]
        rel_dir = os.path.relpath(dirpath, root)
        if rel_dir.startswith(exclude_prefixes):
            continue
        for fn in filenames:
            if fn.endswith('.zip') or fn == '.env' or fn == 'bun.lock':
                continue
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, root)
            if rel.startswith(exclude_prefixes):
                continue
            zf.write(full, os.path.join('tikcash', rel))
`;

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'serve-dev-zip-download',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use('/download-tikcash.zip', (_req, res) => {
            const zipPath = '/tmp/tikcash-site.zip';
            try {
              execFileSync('python3', ['-c', ZIP_SCRIPT], {cwd: __dirname});
            } catch {
              if (!fs.existsSync(zipPath)) {
                res.statusCode = 500;
                res.end('Failed to build ZIP archive');
                return;
              }
            }
            const stat = fs.statSync(zipPath);
            res.setHeader('Content-Type', 'application/zip');
            res.setHeader('Cache-Control', 'no-store');
            res.setHeader('Content-Length', String(stat.size));
            res.setHeader(
              'Content-Disposition',
              'attachment; filename="tikcash-site.zip"'
            );
            fs.createReadStream(zipPath).pipe(res);
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
