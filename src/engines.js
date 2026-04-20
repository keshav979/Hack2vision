// ============================================================
// NEURAL FORGE — ALL ENGINES (Pure JS, Zero API)
// ============================================================

import { DeepSyntaxEngine } from './deepSyntax';

export const AuthEngine = {
  users: {
    demo:  { pass: 'demo123', role: 'developer' },
    admin: { pass: 'visionx',  role: 'admin' },
    guest: { pass: 'guest',    role: 'viewer' },
  },
  login(username, password) {
    const u = this.users[username.toLowerCase()];
    if (!u) return { success: false, error: 'USER NOT FOUND' };
    if (u.pass !== password) return { success: false, error: 'INVALID PASSCODE' };
    return { success: true, user: username.toLowerCase(), role: u.role };
  },
};

export const LanguageDetector = {
  patterns: {
    python:     [/\bdef\s+\w+\s*\(/g, /\bimport\s+\w/g, /\bprint\(/g, /elif\b/g, /:\s*$/gm],
    javascript: [/\bconst\s+/g, /\blet\s+/g, /=>/g, /console\.log/g, /document\./g],
    typescript: [/:\s*string/g, /:\s*number/g, /\binterface\s+/g, /\btype\s+\w+\s*=/g, /<[A-Z]\w*>/g],
    java:       [/\bpublic\s+class\b/g, /System\.out\.print/g, /public\s+static\s+void\s+main/g],
    cpp:        [/#include\s*</g, /std::/g, /cout\s*<</g, /int\s+main\s*\(\)/g],
    rust:       [/\bfn\s+main/g, /\blet\s+mut\b/g, /println!/g, /\bimpl\b/g],
    go:         [/\bfunc\s+main/g, /fmt\.Print/g, /\bpackage\s+main\b/g, /:=/g],
    php:        [/<\?php/g, /\$\w+\s*=/g, /\becho\s+/g, /->/g],
    csharp:     [/\busing\s+System\b/g, /Console\.Write/g, /\bnamespace\b/g],
    ruby:       [/\bputs\s+/g, /\.each\s+do\b/g, /\brequire\s+'/g],
  },
  detect(code) {
    const scores = {};
    for (const [lang, pats] of Object.entries(this.patterns)) {
      scores[lang] = pats.reduce((s, p) => s + (code.match(p) || []).length, 0);
    }
    const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
    const total = Object.values(scores).reduce((a, b) => a + b, 0);
    const conf = total > 0 ? Math.round((best[1] / total) * 100) : 0;
    return { lang: best[1] > 0 ? best[0] : 'unknown', confidence: conf };
  },
};

export const PreAnalyzer = {
  analyze(code) {
    const lines = code.split('\n');
    const linesOfCode = lines.filter(l => l.trim() && !l.trim().startsWith('//')).length;
    const todos = [];
    lines.forEach((l, i) => {
      if (/TODO|FIXME|HACK|XXX/i.test(l)) todos.push({ line: i + 1, text: l.trim() });
    });
    const hardcoded = [];
    lines.forEach((l, i) => {
      if (/password\s*=\s*["'][^"']+["']/i.test(l) || /api_?key\s*=\s*["'][^"']+["']/i.test(l))
        hardcoded.push({ line: i + 1, text: l.trim() });
    });
    const consoleLogs = (code.match(/console\.log/g) || []).length;
    const avgLineLen = lines.reduce((s, l) => s + l.length, 0) / (lines.length || 1);
    const longLines = lines.filter(l => l.length > 120).length;
    const complexity = lines.length > 200 ? 'HIGH' : lines.length > 50 ? 'MEDIUM' : 'LOW';
    return {
      totalLines: lines.length, linesOfCode, characters: code.length,
      words: code.split(/\s+/).filter(Boolean).length,
      todos, hardcoded, consoleLogs, avgLineLen: avgLineLen.toFixed(1),
      longLines, complexity,
    };
  },
};

export const DeepAnalyzer = {
  analyze(code, lang) {
    const issues = DeepSyntaxEngine.analyze(code, lang);
    const bugs = [], security = [], performance = [], quality = [], maintainability = [], goodPractices = [];
    
    issues.forEach(i => {
      const mapped = {
        rule: i.category.substring(0, 3).toUpperCase(),
        severity: i.severity.toLowerCase(),
        title: i.title,
        desc: i.desc + ' ' + i.recommendation,
        line: i.line,
        snippet: i.snippet
      };
      
      const c = i.category.toLowerCase();
      if (c === 'syntax' || c === 'logic') bugs.push(mapped);
      else if (c === 'security') security.push(mapped);
      else if (c === 'performance') performance.push(mapped);
      else if (c === 'style') quality.push(mapped);
      else maintainability.push(mapped);
    });

    // ── CATEGORY F: GOOD PRACTICES ──────────────────────────────
    if (/\bconst\b/.test(code)) goodPractices.push({ rule: 'BP01', title: 'Uses const/let', desc: 'Modern variable declarations' });
    if (/try\s*\{/.test(code)) goodPractices.push({ rule: 'BP02', title: 'Error Handling Present', desc: 'try/catch found' });
    if (/\basync\b|\bawait\b/.test(code)) goodPractices.push({ rule: 'BP03', title: 'Async/Await Pattern', desc: 'Non-blocking async code' });
    if (/\/\/[^\n]{5,}/.test(code)) goodPractices.push({ rule: 'BP07', title: 'Code Comments Present', desc: 'Code is documented' });
    if (/\bimport\b/.test(code)) goodPractices.push({ rule: 'BP06', title: 'Module Imports Used', desc: 'Modular code structure' });
    if (/if\s*\(\s*\w+\s*!==?\s*(null|undefined)/.test(code)) goodPractices.push({ rule: 'BP08', title: 'Null Checks Present', desc: 'Input validation found' });
    if (/\bPromise\b|\basync\b/.test(code)) goodPractices.push({ rule: 'BP05', title: 'Modular Functions', desc: 'Separation of concerns' });
    if (/[A-Z][a-z]+[A-Z]/.test(code)) goodPractices.push({ rule: 'BP04', title: 'camelCase Naming', desc: 'Consistent naming convention' });

    return { bugs, security, performance, quality, maintainability, goodPractices };
  },
};

export const ScoreEngine = {
  calculate(bugs, securityIssues, perfIssues, qualityIssues, maintainability, goodPractices, totalLines) {
    const w = { critical: 25, high: 15, medium: 8, low: 3 };
    const pen = arr => arr.reduce((s, b) => s + (w[b.severity] || 0), 0);
    const bugPenalty  = pen(bugs);
    const secPenalty  = pen(securityIssues);
    const perfPenalty = pen(perfIssues);
    const qualPenalty = pen(qualityIssues);
    const maintPenalty = pen(maintainability);
    const goodBonus   = goodPractices.length * 5;
    const clamp = v => Math.max(0, Math.min(100, v));
    const qualityScore       = clamp(100 - bugPenalty  - qualPenalty + goodBonus);
    const securityScore      = clamp(100 - secPenalty  * 1.5);
    const performanceScore   = clamp(100 - perfPenalty);
    const maintainabilityScore = clamp(100 - maintPenalty * 1.2 - (bugs.length + securityIssues.length + perfIssues.length + qualityIssues.length) * 2 + goodBonus);
    const overall = (qualityScore + securityScore + performanceScore + maintainabilityScore) / 4;
    const grade = overall >= 90 ? 'A' : overall >= 75 ? 'B' : overall >= 60 ? 'C' : overall >= 45 ? 'D' : 'F';
    return { qualityScore, securityScore, performanceScore, maintainabilityScore, overall, grade };
  },
};

export const CodeImprover = {
  improve(code, lang) {
    let improved = code;
    const changes = [];
    // Replace == with ===
    if ((lang === 'javascript' || lang === 'typescript') && /[^=!<>]==[^=]/.test(improved)) {
      improved = improved.replace(/([^=!<>])==([^=])/g, '$1===$2');
      changes.push('Replaced == with ===');
    }
    // Remove console.log
    if (/console\.log/.test(improved)) {
      improved = improved.replace(/^\s*console\.log\(.*\);?\s*$/gm, '// [REMOVED] console.log');
      changes.push('Removed console.log statements');
    }
    // Replace var with let
    if (/\bvar\s+/.test(improved)) {
      improved = improved.replace(/\bvar\s+/g, 'let ');
      changes.push('Replaced var with let');
    }
    // Trim long lines
    const lines = improved.split('\n').map(l => {
      if (l.length > 120) { changes.push('Trimmed long line'); return l.substring(0, 120) + ' // [LINE TRIMMED]'; }
      return l;
    });
    improved = lines.join('\n');
    // Wrap in try-catch if no error handling
    if (!/try\s*\{/.test(improved) && lang !== 'python') {
      improved = `// [NEURAL FORGE] Added error handling wrapper\ntry {\n${improved}\n} catch(err) {\n  console.error('[Error]', err.message);\n}`;
      changes.push('Added try-catch wrapper');
    }
    return { improved, changes };
  },
};

export const ReportEngine = {
  generate(code, lang, scores, results, preAnalysis, timestamp) {
    const { bugs, security, performance, quality, maintainability, goodPractices } = results;
    const sep = '═'.repeat(60);
    let r = `${sep}\n    NEURAL FORGE — CODE ANALYSIS REPORT\n    VisionX H4T Hackathon\n${sep}\n`;
    r += `\nTimestamp    : ${new Date(timestamp).toISOString()}\nLanguage     : ${lang.toUpperCase()}\nTotal Lines  : ${preAnalysis.totalLines}\nComplexity   : ${preAnalysis.complexity}\n`;
    r += `\n── SCORES ──────────────────────────────────────────────\n`;
    r += `  Grade            : ${scores.grade}\n`;
    r += `  Overall          : ${scores.overall.toFixed(1)}/100\n`;
    r += `  Quality          : ${scores.qualityScore}/100\n`;
    r += `  Security         : ${scores.securityScore}/100\n`;
    r += `  Performance      : ${scores.performanceScore}/100\n`;
    r += `  Maintainability  : ${scores.maintainabilityScore}/100\n`;
    r += `\n── BUGS (${bugs.length}) ─────────────────────────────────────────\n`;
    bugs.forEach(b => { r += `  [${b.severity.toUpperCase()}] ${b.rule}: ${b.title}\n    Line ${b.line}: ${b.snippet}\n`; });
    r += `\n── SECURITY (${security.length}) ──────────────────────────────────────\n`;
    security.forEach(s => { r += `  [${s.severity.toUpperCase()}] ${s.rule}: ${s.title}\n    Line ${s.line}: ${s.snippet}\n`; });
    r += `\n── PERFORMANCE (${performance.length}) ────────────────────────────────\n`;
    performance.forEach(p => { r += `  [${p.severity.toUpperCase()}] ${p.rule}: ${p.title}\n    Line ${p.line}: ${p.snippet}\n`; });
    r += `\n── QUALITY (${quality.length}) ────────────────────────────────────────\n`;
    quality.forEach(q => { r += `  [${q.severity.toUpperCase()}] ${q.rule}: ${q.title}\n    Line ${q.line}: ${q.snippet}\n`; });
    r += `\n── GOOD PRACTICES (${goodPractices.length}) ────────────────────────────\n`;
    goodPractices.forEach(g => { r += `  ✓ ${g.title}: ${g.desc}\n`; });
    r += `\n${sep}\n    Generated by NEURAL FORGE ENGINE v2.0\n    100% Client-Side — Zero API Calls\n${sep}\n`;
    return r;
  },
  download(reportText, timestamp) {
    const blob = new Blob([reportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `neural-forge-report-${timestamp}.txt`;
    a.click(); URL.revokeObjectURL(url);
  },
};

export const SAMPLE_CODE = {
  javascript: `// Sample JavaScript with intentional bugs
const password = "admin123"; // S01: hardcoded password
var globalState = {};         // P08: global var

function processUsers(users) {
  let result = "";
  for (let i = 0; i < users.length; i++) {
    result += users[i].name + ","; // P07: string concat in loop
    for (let j = 0; j < users[i].friends.length; j++) { // P01: nested loop
      document.getElementById("user-" + j); // P02: DOM in loop
    }
  }
  const data = eval(result); // S04: eval usage
  document.getElementById("out").innerHTML = data; // S05: innerHTML
  if (users.length = 0) return []; // B02: assignment in condition
  return result;
  console.log("Done"); // B08: unreachable code
}

function a(x, y, z, p, q, r, t) { // Q02: too many params + bad name
  if (x == null) return; // B01: loose equality
  while(true) { // B03: infinite loop
    if (x > 100) break;
  }
}
`,
  python: `# Sample Python with intentional issues
import os

PASSWORD = "supersecret123"  # S01: hardcoded password
API_KEY = "sk-abc123xyz789"  # S02: hardcoded API key

def process_data(data):
    result = ""
    for item in data:
        result += str(item)  # P07: string concat
        for sub in item:     # P01: nested loop
            pass
    # TODO: add error handling  # FIXME: validate input
    query = "SELECT * FROM users WHERE id = " + str(data)  # S03: SQL injection
    return eval(query)  # S04: eval usage

def a(x, y, z, p, q, r):  # Q01: non-descriptive, Q02: too many params
    while True:  # B03: infinite loop
        pass

def divide(x, y):
    return x / 0  # B07: division by zero
`,
  typescript: `// Sample TypeScript with issues
const apiKey: string = "sk-live-abc123def456";  // S02
let password = "mypassword";  // S01

interface User {
  name: string
  age: number
}

async function fetchData(url: string) {
  // No error handling
  const resp = await fetch("http://api.example.com/data");  // S07: HTTP
  const html = resp.text();
  document.getElementById("out")!.innerHTML = html;  // S05: innerHTML

  for (let i = 0; i < 1000; i++) {
    for (let j = 0; j < 1000; j++) {  // P01: O(n²)
      document.querySelector(".item");  // P02: DOM in loop
    }
  }
}

function x(a, b, c, d, e, f, g) {  // Q02: bad name + too many params
  if (a = b) {  // B02: assignment
    eval(c);    // S04: eval
  }
}
`,
  java: `// Sample Java with issues
public class App {
  private String password = "secret123"; // S01
  
  public static void main(String[] args) {
    App app = new App();
    app.process(null); // potential NPE
  }
  
  public void process(String data) {
    String query = "SELECT * FROM users WHERE name = '" + data + "'"; // S03
    System.out.println("Password: " + password); // S10: sensitive log
    
    for (int i = 0; i < 1000; i++) {
      for (int j = 0; j < 1000; j++) { // P01
        String result = "";
        result += i + j; // P07
      }
    }
    
    while (true) { // B03
      // no break
    }
  }
  
  public int divide(int a, int b) {
    return a / 0; // B07
  }
}
`,
  cpp: `// Sample C++ with issues
#include <iostream>
#include <string>
using namespace std;

string password = "admin456"; // S01: hardcoded

int divide(int a, int b) {
    return a / 0; // B07: division by zero
}

int main() {
    int arr[] = {1, 2, 3};
    cout << arr[3] << endl; // B04: out of bounds
    
    while(true) { // B03: infinite loop
        // no break
    }
    
    for(int i = 0; i < 1000; i++) {
        for(int j = 0; j < 1000; j++) { // P01: O(n²)
            string s = "";
            s += to_string(i+j); // P07: string concat
        }
    }
    return 0;
}
`,
};
