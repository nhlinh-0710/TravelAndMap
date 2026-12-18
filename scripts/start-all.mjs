import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const noOpen = process.argv.includes('--no-open');
const isWin = process.platform === 'win32';

function log(step, msg) {
  console.log(`\x1b[36m[Travel&Map ${step}]\x1b[0m ${msg}`);
}

// 1. Ensure Node >= 22.5 (required for built-in node:sqlite)
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 5)) {
  console.error(
    `\x1b[31m[Lỗi]\x1b[0m Yêu cầu Node.js >= 22.5 để chạy SQLite tích hợp sẵn (Hiện tại: ${process.version}).`
  );
  process.exit(1);
}

// 2. Auto-create .env from .env.example if missing
const envPath = path.join(ROOT_DIR, '.env');
const envExamplePath = path.join(ROOT_DIR, '.env.example');
if (!fs.existsSync(envPath) && fs.existsSync(envExamplePath)) {
  fs.copyFileSync(envExamplePath, envPath);
  log('INIT', 'Đã tự động khởi tạo file cấu hình .env từ .env.example');
}

// 3. Auto-install dependencies if node_modules is missing
const criticalBins = [
  path.join(ROOT_DIR, 'node_modules', 'express'),
  path.join(ROOT_DIR, 'node_modules', 'vite'),
];
if (criticalBins.some((p) => !fs.existsSync(p))) {
  log('INSTALL', 'Chưa có thư viện node_modules. Đang tự động chạy npm install...');
  execSync('npm install', { cwd: ROOT_DIR, stdio: 'inherit' });
}

// 4. Free ports 4000 & 5173 if stale processes are holding them
function freePort(port) {
  try {
    if (isWin) {
      const out = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8' });
      const pids = new Set();
      for (const line of out.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed.includes('LISTENING')) continue;
        const parts = trimmed.split(/\s+/);
        const pid = parts[parts.length - 1];
        if (pid && pid !== '0' && Number(pid) !== process.pid) {
          pids.add(pid);
        }
      }
      for (const pid of pids) {
        try {
          execSync(`taskkill /PID ${pid} /F`, { stdio: 'ignore' });
          log('CLEANUP', `Đã giải phóng cổng ${port} (PID ${pid})`);
        } catch {}
      }
    } else {
      execSync(`lsof -ti:${port} | xargs kill -9`, { stdio: 'ignore' });
    }
  } catch {
    // Port is already free
  }
}

freePort(4000);
freePort(5173);

// 5. Spawn Backend (SQLite + REST API) and Frontend (Vite) together
log('BOOT', 'Đang khởi động CSDL SQLite, Backend API (:4000) và Frontend Web (:5173)...');

const npmCmd = isWin ? 'npm.cmd' : 'npm';
const backendProc = spawn(npmCmd, ['run', 'dev', '--workspace=backend'], {
  cwd: ROOT_DIR,
  stdio: 'inherit',
  shell: isWin,
});

const frontendProc = spawn(npmCmd, ['run', 'dev', '--workspace=frontend'], {
  cwd: ROOT_DIR,
  stdio: 'inherit',
  shell: isWin,
});

function shutdown() {
  log('STOP', 'Đang tắt toàn bộ hệ thống Travel & Map...');
  backendProc.kill();
  frontendProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// 6. Wait until both servers respond, then announce & open browser
async function waitForReady(url, retries = 40) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

(async () => {
  const [apiOk, webOk] = await Promise.all([
    waitForReady('http://localhost:4000/api/health'),
    waitForReady('http://localhost:5173'),
  ]);

  if (apiOk && webOk) {
    console.log('\n\x1b[32m============================================================\x1b[0m');
    console.log('\x1b[32m  TRAVEL & MAP 2.0 ĐÃ SẴN SÀNG HOẠT ĐỘNG!\x1b[0m');
    console.log('  • Giao diện Web : \x1b[36mhttp://localhost:5173\x1b[0m');
    console.log('  • Backend API   : \x1b[36mhttp://localhost:4000/api/health\x1b[0m');
    console.log('  • Nhấn Ctrl + C để dừng toàn bộ hệ thống.');
    console.log('\x1b[32m============================================================\x1b[0m\n');

    if (!noOpen) {
      try {
        if (isWin) {
          execSync('cmd /c start "" "http://localhost:5173"', { stdio: 'ignore' });
        } else if (process.platform === 'darwin') {
          execSync('open "http://localhost:5173"', { stdio: 'ignore' });
        } else {
          execSync('xdg-open "http://localhost:5173"', { stdio: 'ignore' });
        }
      } catch {}
    }
  }
})();
