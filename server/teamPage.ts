const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

const page = (body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Join as a team member</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f7f6;font-family:system-ui,sans-serif;color:#0f172a}main{width:min(420px,calc(100% - 32px));box-sizing:border-box;background:#fff;border-radius:16px;padding:28px;box-shadow:0 4px 24px rgba(15,23,42,.08)}h1{font-size:20px;margin:0 0 8px}p{color:#475569;font-size:14px;line-height:1.5;margin:0 0 18px}label{display:block;font-size:13px;font-weight:600;margin-bottom:6px}input{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:15px;margin-bottom:16px}button,a.btn{display:block;width:100%;box-sizing:border-box;padding:12px;border:0;border-radius:10px;background:#008069;color:#fff;font-size:15px;font-weight:600;text-align:center;text-decoration:none;cursor:pointer}</style></head><body><main>${body}</main></body></html>`;

export function teamJoinPage(client: string, name: string): string {
  return page(`<h1>Join as a team member</h1><p>Meeting with ${esc(client)}. The AI assistant will know you are from our team and hand the call over to you.</p>
<form method="post"><label for="name">Your name, as shown in Zoom</label><input id="name" name="name" required maxlength="60" value="${esc(name)}" autocomplete="name"><button type="submit">Join the meeting</button></form>`);
}

export function teamJoinedPage(joinUrl: string): string {
  return page(`<h1>Opening Zoom</h1><p>When you enter the call, the AI assistant will welcome you and hand the call over to you.</p><a class="btn" href="${esc(joinUrl)}">Open Zoom</a>
<meta http-equiv="refresh" content="1;url=${esc(joinUrl)}">`);
}

export const teamGonePage = (text: string) => page(`<h1>Meeting link</h1><p>${esc(text)}</p>`);
