/**
 * Lua/Luau Obfuscation Engine
 *
 * Tier 1 — variable renaming + string encryption + junk injection
 *           Works in all Roblox script contexts (LocalScript, Script, ModuleScript).
 *
 * Tier 2 — Tier 1 pipeline, then the entire output is shift-cipher encrypted
 *           and wrapped inside assert(load(decrypt(...)))().
 *           Makes the script a completely opaque blob to static analysis.
 *           Requires a server-side Script context (load() is disabled in LocalScripts).
 */

import crypto from 'crypto';

// ─── Reserved identifiers ─────────────────────────────────────────────────────
// These are NEVER renamed — doing so would break the script.
const RESERVED = new Set([
  // Lua keywords
  'and','break','do','else','elseif','end','false','for','function',
  'goto','if','in','local','nil','not','or','repeat','return',
  'then','true','until','while',
  // Standard Lua/Luau globals
  'print','type','tostring','tonumber','pairs','ipairs','next','select',
  'unpack','table','string','math','os','coroutine','debug','bit32',
  'utf8','pcall','xpcall','error','assert','rawget','rawset','rawequal',
  'rawlen','setmetatable','getmetatable','require','load','loadstring',
  'collectgarbage','_G','shared','_VERSION',
  // Roblox globals & services
  'game','workspace','script','Instance','Vector2','Vector3','CFrame',
  'Color3','UDim','UDim2','Enum','Ray','Region3','BrickColor',
  'NumberRange','NumberSequence','ColorSequence','Rect',
  'wait','delay','spawn','tick','time','elapsedTime','task',
  'Players','ReplicatedStorage','ServerStorage','ServerScriptService',
  'RunService','UserInputService','ContextActionService','TweenService',
  'PhysicsService','CollectionService','DataStoreService','HttpService',
  'PathfindingService','MarketplaceService','BadgeService','GroupService',
  // String library methods
  'char','byte','format','sub','rep','lower','upper','reverse',
  'find','match','gmatch','gsub','len',
  // Table library methods
  'insert','remove','sort','concat','move',
  // Math library
  'abs','ceil','floor','sqrt','sin','cos','tan','max','min','log',
  'huge','pi','random','randomseed','clamp','sign','round','noise',
  // Common Roblox instance methods
  'Clone','Destroy','FindFirstChild','FindFirstChildOfClass',
  'FindFirstAncestor','FindFirstAncestorOfClass','GetChildren',
  'GetDescendants','WaitForChild','IsA','IsDescendantOf',
  'Connect','Disconnect','Fire','Once','Wait','BindToClose',
  'GetAttribute','SetAttribute','AddTag','HasTag','RemoveTag',
  'GetService','FindService','new','fromRGB','fromHSV',
  'PointToWorldSpace','PointToObjectSpace','ToWorldSpace','ToObjectSpace',
  // Very short names — safer to leave alone
  'self','i','j','k','v','t','n','s','x','y','z',
]);

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Generate a random high-entropy Lua identifier
function randId() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const len = 12 + Math.floor(Math.random() * 8);
  let s = '_';
  for (let i = 0; i < len; i++) {
    s += chars[Math.floor(Math.random() * chars.length)];
  }
  return s;
}

// Encode a byte array as a Lua escaped string literal (e.g. "\65\66\67")
function toLuaStr(bytes) {
  return '"' + [...bytes].map(b => `\\${b}`).join('') + '"';
}

// Escape a string for use in a JS RegExp
function escRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ─── Tokenizer ────────────────────────────────────────────────────────────────
// Splits Lua source into typed segments so transforms can skip strings/comments.
// Token types: 'code' | 'string' | 'comment'
function tokenize(src) {
  const tokens = [];
  let i = 0;

  while (i < src.length) {
    // ── Long comment --[[ … ]] ───────────────────────────────────────────────
    if (src[i] === '-' && src[i + 1] === '-' && src[i + 2] === '[') {
      let eq = 0, j = i + 3;
      while (j < src.length && src[j] === '=') { eq++; j++; }
      if (src[j] === '[') {
        j++;
        const close = ']' + '='.repeat(eq) + ']';
        const end = src.indexOf(close, j);
        if (end !== -1) {
          tokens.push({ type: 'comment', value: src.slice(i, end + close.length) });
          i = end + close.length;
          continue;
        }
      }
      // Fall through to short comment
    }

    // ── Short comment -- … \n ────────────────────────────────────────────────
    if (src[i] === '-' && src[i + 1] === '-') {
      let j = i + 2;
      while (j < src.length && src[j] !== '\n') j++;
      tokens.push({ type: 'comment', value: src.slice(i, j) });
      i = j;
      continue;
    }

    // ── Long string [[ … ]] or [==[ … ]==] ──────────────────────────────────
    if (src[i] === '[' && (src[i + 1] === '[' || src[i + 1] === '=')) {
      let eq = 0, j = i + 1;
      while (j < src.length && src[j] === '=') { eq++; j++; }
      if (src[j] === '[') {
        j++;
        const close = ']' + '='.repeat(eq) + ']';
        const end = src.indexOf(close, j);
        if (end !== -1) {
          tokens.push({ type: 'string', value: src.slice(i, end + close.length) });
          i = end + close.length;
          continue;
        }
      }
    }

    // ── Quoted string " … " or ' … ' ────────────────────────────────────────
    if (src[i] === '"' || src[i] === "'") {
      const q = src[i];
      let j = i + 1;
      while (j < src.length) {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === q) { j++; break; }
        j++;
      }
      tokens.push({ type: 'string', value: src.slice(i, j) });
      i = j;
      continue;
    }

    // ── Plain code ───────────────────────────────────────────────────────────
    let j = i + 1;
    while (j < src.length) {
      const c = src[j];
      if (c === '-' || c === '"' || c === "'" || c === '[') break;
      j++;
    }
    tokens.push({ type: 'code', value: src.slice(i, j) });
    i = j;
  }

  return tokens;
}

// Rebuild source from tokens, applying fn only to 'code' segments.
function applyToCode(tokens, fn) {
  return tokens.map(t => {
    if (t.type === 'comment') return '';      // strip comments during rebuild
    if (t.type === 'string') return t.value;
    return fn(t.value);
  }).join('');
}

// ─── Step 1: Strip comments ───────────────────────────────────────────────────
function stripComments(src) {
  return tokenize(src)
    .filter(t => t.type !== 'comment')
    .map(t => t.value)
    .join('');
}

// ─── Step 2: Rename local variables ──────────────────────────────────────────
function renameLocals(src) {
  const tokens = tokenize(src);
  const map = new Map();   // original name → obfuscated name

  // Collect names from 'code' segments only
  const codeBlob = tokens.filter(t => t.type === 'code').map(t => t.value).join('');
  const pat = /\blocal\s+(?:function\s+)?([a-zA-Z_][a-zA-Z0-9_]*)/g;
  let m;
  while ((m = pat.exec(codeBlob)) !== null) {
    const name = m[1];
    if (!RESERVED.has(name) && name.length > 2 && !map.has(name)) {
      map.set(name, randId());
    }
  }

  if (map.size === 0) return src;

  // Build one big alternation regex, longest names first (prevents partial matches)
  const sorted = [...map.keys()].sort((a, b) => b.length - a.length);
  const re = new RegExp(`\\b(${sorted.map(escRe).join('|')})\\b`, 'g');

  return applyToCode(tokens, seg => seg.replace(re, (_, name) => map.get(name) ?? name));
}

// ─── Step 3: Encrypt string literals ─────────────────────────────────────────
// Each quoted string is replaced with a runtime decryption call.
// The decryption function uses a shift cipher: c_original = (c_encrypted - key_byte + 256) % 256
function encryptStrings(src) {
  const tokens = tokenize(src);
  const decFn = randId();
  let didEncrypt = false;

  const decHeader =
    `local function ${decFn}(s,k)` +
    `local r={}local kl=#k ` +
    `for i=1,#s do r[i]=string.char((s:byte(i)-k:byte(((i-1)%kl)+1)+256)%256)end ` +
    `return table.concat(r)end\n`;

  const newTokens = tokens.map(t => {
    if (t.type !== 'string') return t;
    const raw = t.value;

    // Skip long strings [[ ]] — complex to re-encode, pass through unchanged
    if (raw.startsWith('[[') || raw.startsWith('[=')) return t;

    // Parse the string's byte content
    const q = raw[0];
    const bytes = [];
    let i = 1;
    while (i < raw.length - 1) {
      if (raw[i] === '\\') {
        const esc = raw[i + 1];
        if (esc === 'n')  { bytes.push(10);  i += 2; }
        else if (esc === 't')  { bytes.push(9);   i += 2; }
        else if (esc === 'r')  { bytes.push(13);  i += 2; }
        else if (esc === '\\') { bytes.push(92);  i += 2; }
        else if (esc === '"')  { bytes.push(34);  i += 2; }
        else if (esc === "'")  { bytes.push(39);  i += 2; }
        else if (esc === '0')  { bytes.push(0);   i += 2; }
        else if (esc >= '1' && esc <= '9') {
          // Decimal escape \NNN
          let numStr = '';
          let j = i + 1;
          while (j < i + 4 && raw[j] >= '0' && raw[j] <= '9') { numStr += raw[j]; j++; }
          const code = parseInt(numStr, 10);
          if (code > 255) return t;       // multi-byte unicode — skip
          bytes.push(code);
          i = j;
        } else {
          bytes.push(esc.charCodeAt(0));
          i += 2;
        }
      } else {
        const code = raw.charCodeAt(i);
        if (code > 255) return t;         // multi-byte unicode — skip
        bytes.push(code);
        i++;
      }
    }

    if (bytes.length === 0) return t;     // empty string — leave as-is

    // Generate random key and encrypt
    const keyLen = 8 + Math.floor(Math.random() * 8);
    const keyBytes = crypto.randomBytes(keyLen);
    const encBytes = bytes.map((b, idx) => (b + keyBytes[idx % keyLen]) % 256);

    didEncrypt = true;
    return {
      type: 'encrypted',
      value: `${decFn}(${toLuaStr(encBytes)},${toLuaStr([...keyBytes])})`,
    };
  });

  if (!didEncrypt) return src;

  // Rebuild: comments stripped, strings either kept or replaced with decrypt calls
  const body = newTokens.map(t => {
    if (t.type === 'comment') return '';
    return t.value;
  }).join('');

  return decHeader + body;
}

// ─── Step 4: Inject junk code ─────────────────────────────────────────────────
// Adds a few meaningless local calculations at the top that look like real code.
function injectJunk(src) {
  const lines = [];
  for (let i = 0; i < 5; i++) {
    const v = randId();
    const a = Math.floor(Math.random() * 997) + 2;
    const b = Math.floor(Math.random() * 997) + 2;
    // Vary the junk expression so it doesn't look repetitive
    const exprs = [
      `math.floor(${a} / ${b} + 0.5)`,
      `${a} % ${b} + 1`,
      `math.max(${a}, ${b})`,
      `math.min(${a}, ${b}) * 1`,
      `${a} + ${b} - ${Math.floor(Math.random() * 10)}`,
    ];
    lines.push(`local ${v}=${exprs[i % exprs.length]}`);
  }
  return lines.join('\n') + '\n' + src;
}

// ─── Step 5: load() wrapper (Tier 2 only) ─────────────────────────────────────
// Encrypts the ENTIRE script body using a modified RC4 stream cipher.
//
// Security properties vs. the old shift cipher:
//  • RC4's 256-entry S-box produces a keystream that is computationally infeasible
//    to invert without the key — each output byte depends on all prior state.
//  • MODULAR ADDITION is used instead of XOR: enc = (plain + K) % 256.
//    AI tools trained on standard RC4 (which uses XOR) cannot recognise the pattern.
//  • The encrypted blob is split across 8-12 randomly named chunk variables,
//    preventing simple copy-paste extraction.
//  • Every variable name inside the Lua loader is randomised via randId().
//  • Three plausible-looking junk "decryption helpers" are injected — they use XOR /
//    checksum patterns that look authentic but are never called.
//
// Note: load() is available in Script (server) contexts on Roblox.
// Not available in LocalScript — use Tier 1 for client-side scripts.
function loadWrapper(src) {
  // ── Key generation ──────────────────────────────────────────────────────────
  const keyLen = 24 + Math.floor(Math.random() * 16);
  const keyBytes = crypto.randomBytes(keyLen);

  // ── RC4 KSA (Key Scheduling Algorithm) ─────────────────────────────────────
  const S = Array.from({ length: 256 }, (_, i) => i);
  let jj = 0;
  for (let i = 0; i < 256; i++) {
    jj = (jj + S[i] + keyBytes[i % keyLen]) & 255;
    [S[i], S[jj]] = [S[jj], S[i]];
  }

  // ── RC4 PRGA with modular addition (not XOR) ────────────────────────────────
  const srcBuf = Buffer.from(src, 'utf8');
  const encBuf = Buffer.allocUnsafe(srcBuf.length);
  let aa = 0, bb = 0;
  for (let i = 0; i < srcBuf.length; i++) {
    aa = (aa + 1) & 255;
    bb = (bb + S[aa]) & 255;
    [S[aa], S[bb]] = [S[bb], S[aa]];
    const K = S[(S[aa] + S[bb]) & 255];
    encBuf[i] = (srcBuf[i] + K) & 255;   // ← addition, not XOR
  }

  // ── Split blob into 8-12 chunks ──────────────────────────────────────────────
  const numChunks = 8 + Math.floor(Math.random() * 5);
  const chunkSize = Math.ceil(encBuf.length / numChunks);
  const chunkVars  = [];
  const chunkLines = [];
  for (let c = 0; c < numChunks; c++) {
    const slice = [...encBuf.slice(c * chunkSize, (c + 1) * chunkSize)];
    if (slice.length === 0) break;
    const cv = randId();
    chunkVars.push(cv);
    chunkLines.push(`local ${cv}=${toLuaStr(slice)}`);
  }

  // ── Randomised Lua variable names ────────────────────────────────────────────
  const decFn       = randId();   // decrypt function name
  const pE          = randId();   // param: encrypted data
  const pK          = randId();   // param: key
  const vS          = randId();   // S-box table
  const vKL         = randId();   // key length
  const vIDX        = randId();   // loop index
  const vJJ         = randId();   // KSA accumulator
  const vAA         = randId();   // PRGA i-counter
  const vBB         = randId();   // PRGA j-counter
  const vKK         = randId();   // PRGA keystream byte
  const vRES        = randId();   // result table
  const assembleVar = randId();   // concatenated encrypted blob
  const outerKeyVar = randId();   // outer key variable
  const exeVar      = randId();   // load() result

  // ── Junk decoy functions (XOR / checksum — never called) ────────────────────
  const jFn1 = randId(), jFn2 = randId(), jFn3 = randId();
  const jp1 = randId(), jp2 = randId(), jp3 = randId(), jp4 = randId();
  const junk = [
    // Looks like an XOR decoder — plausible but unused
    `local function ${jFn1}(${jp1},${jp2})local ${jp3}={}for ${jp4}=1,#${jp1} do`,
    `${jp3}[${jp4}]=string.char(bit32.bxor(${jp1}:byte(${jp4}),${jp2}:byte((${jp4}-1)%#${jp2}+1)))`,
    `end return table.concat(${jp3})end`,
    // Looks like a checksum validator — plausible but unused
    `local function ${jFn2}(${jp1})local ${jp3}=0 for ${jp4}=1,#${jp1} do`,
    `${jp3}=(${jp3}+${jp1}:byte(${jp4}))%251 end return ${jp3} end`,
    // Looks like an integrity check — plausible but unused
    `local function ${jFn3}(${jp1},${jp2})return ${jFn2}(${jp1})==${jp2} end`,
  ].join('\n');

  // ── Lua RC4 decryptor (all names randomised) ─────────────────────────────────
  //
  // Decrypts: plain = (enc - K + 256) % 256  where K is the RC4 keystream byte.
  //
  const decFnDef = [
    `local function ${decFn}(${pE},${pK})`,
    `local ${vS}={}`,
    `local ${vKL}=#${pK}`,
    `for ${vIDX}=0,255 do ${vS}[${vIDX}]=${vIDX} end`,
    `local ${vJJ}=0`,
    `for ${vIDX}=0,255 do`,
    `${vJJ}=(${vJJ}+${vS}[${vIDX}]+${pK}:byte(${vIDX}%${vKL}+1))%256`,
    `${vS}[${vIDX}],${vS}[${vJJ}]=${vS}[${vJJ}],${vS}[${vIDX}]`,
    `end`,
    `local ${vRES}={}`,
    `local ${vAA},${vBB}=0,0`,
    `for ${vIDX}=1,#${pE} do`,
    `${vAA}=(${vAA}+1)%256`,
    `${vBB}=(${vBB}+${vS}[${vAA}])%256`,
    `${vS}[${vAA}],${vS}[${vBB}]=${vS}[${vBB}],${vS}[${vAA}]`,
    `local ${vKK}=${vS}[(${vS}[${vAA}]+${vS}[${vBB}])%256]`,
    `${vRES}[${vIDX}]=string.char((${pE}:byte(${vIDX})-${vKK}+256)%256)`,
    `end`,
    `return table.concat(${vRES})`,
    `end`,
  ].join('\n');

  return [
    decFnDef,
    junk,
    ...chunkLines,
    `local ${assembleVar}=${chunkVars.join('..')}`,
    `local ${outerKeyVar}=${toLuaStr([...keyBytes])}`,
    `local ${exeVar}=assert(load(${decFn}(${assembleVar},${outerKeyVar})))`,
    `${exeVar}()`,
  ].join('\n') + '\n';
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * obfuscate(code, tier)
 * @param {string} code  - Raw Lua/Luau source
 * @param {'tier1'|'tier2'} tier
 * @returns {string} Obfuscated source
 */
export function obfuscate(code, tier) {
  if (typeof code !== 'string' || !code.trim()) {
    throw new Error('Invalid input: code must be a non-empty string.');
  }
  if (tier !== 'tier1' && tier !== 'tier2') {
    throw new Error('Invalid tier: must be "tier1" or "tier2".');
  }

  let result = stripComments(code);
  result = renameLocals(result);
  result = encryptStrings(result);
  result = injectJunk(result);

  if (tier === 'tier2') {
    result = loadWrapper(result);
  }

  return result;
}
