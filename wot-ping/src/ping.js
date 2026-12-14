/*
  ICMP-пинг через штатный ping.exe (Windows).

  TCP-порт 443 у логин-серверов закрыт, поэтому проверяется только ICMP.
  Вывод ping.exe приходит в кодировке консоли (cp866 на русской Windows),
  поэтому не-ASCII байты отбрасываются: цифры и «TTL=» остаются на месте.
*/

import { spawn } from 'node:child_process';

const PING_TIMEOUT_MS = 1000; // -w для ping.exe
const PING_HARD_LIMIT_MS = 4000; // принудительное завершение процесса

export function parsePingOutput(buffer) {
  const ascii = buffer.toString('latin1').replace(/[\x80-\xFF]/g, '');
  if (!/TTL=/i.test(ascii)) {
    return { ok: false, ms: null };
  }
  const match = ascii.match(/[=<]\s*(\d+)\s*(?:ms)?\s*TTL=/i);
  if (!match) {
    return { ok: false, ms: null };
  }
  const ms = parseInt(match[1], 10);
  return { ok: true, ms: Number.isFinite(ms) ? ms : null };
}

export function pingHost(host) {
  return new Promise((resolve) => {
    let settled = false;
    let hardLimit = null;
    const done = (result) => {
      if (settled) return;
      settled = true;
      if (hardLimit) clearTimeout(hardLimit);
      resolve(result);
    };

    let child;
    try {
      child = spawn('ping.exe', ['-n', '1', '-w', String(PING_TIMEOUT_MS), host], {
        windowsHide: true
      });
    } catch (err) {
      console.log('[WoT Ping] spawn ping failed:', err.message);
      resolve({ ok: false, ms: null });
      return;
    }

    const chunks = [];
    hardLimit = setTimeout(() => {
      try { child.kill(); } catch (_) { /* уже завершён */ }
      done({ ok: false, ms: null });
    }, PING_HARD_LIMIT_MS);

    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.stderr.on('data', (chunk) => chunks.push(chunk));
    child.on('error', () => done({ ok: false, ms: null }));
    child.on('close', () => done(parsePingOutput(Buffer.concat(chunks))));
  });
}
