import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  AuthEngine, LanguageDetector, PreAnalyzer, DeepAnalyzer,
  ScoreEngine, CodeImprover, ReportEngine, SAMPLE_CODE,
} from './engines';
import { ExplainerEngine } from './explainer';


// â”€â”€â”€ CSS INJECTION â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const CSS_KEYFRAMES = `
  @keyframes glitch {
    0%,100%{text-shadow:2px 0 #FF006E,-2px 0 #AAFF00}
    25%{text-shadow:-3px 0 #AAFF00,3px 0 #FF006E;transform:skewX(-2deg)}
    50%{text-shadow:3px 2px #FF006E,-3px -2px #AAFF00;transform:skewX(2deg)}
    75%{text-shadow:-2px 0 #FF006E,2px 0 #AAFF00}
  }
  @keyframes pulse {
    0%,100%{box-shadow:0 0 4px #AAFF00,0 0 8px #AAFF00}
    50%{box-shadow:0 0 12px #AAFF00,0 0 24px #AAFF00,0 0 40px #AAFF00}
  }
  @keyframes scanline {
    0%{top:-4px;opacity:1}100%{top:100%;opacity:0}
  }
  @keyframes fadeInUp {
    from{opacity:0;transform:translateY(24px)}
    to{opacity:1;transform:translateY(0)}
  }
  @keyframes bounce {
    0%,100%{transform:translateY(0)}50%{transform:translateY(10px)}
  }
  @keyframes shake {
    0%,100%{transform:translateX(0)}
    20%{transform:translateX(-8px)}40%{transform:translateX(8px)}
    60%{transform:translateX(-6px)}80%{transform:translateX(6px)}
  }
  @keyframes blink {
    0%,100%{opacity:1}50%{opacity:0}
  }
  @keyframes spin {
    from{transform:rotate(0deg)}to{transform:rotate(360deg)}
  }
  @keyframes dotPulse {
    0%,100%{box-shadow:0 0 4px #00FF88;background:#00FF88}
    50%{box-shadow:0 0 12px #00FF88,0 0 24px #00FF88;background:#00FF88}
  }
  @keyframes tabSlide {
    from{width:0}to{width:100%}
  }
  @keyframes confettiFall {
    0%{transform:translateY(-20px) rotate(0deg);opacity:1}
    100%{transform:translateY(100vh) rotate(720deg);opacity:0}
  }
  @keyframes drawerIn {
    from{transform:translateX(100%)}to{transform:translateX(0)}
  }
  @keyframes redPulse {
    0%,100%{background:transparent}50%{background:rgba(255,49,49,0.15)}
  }
  @keyframes typewriter {
    from{width:0}to{width:100%}
  }
  @keyframes float {
    0%,100%{transform:translateY(0) rotate(0deg);opacity:0.25}
    50%{transform:translateY(-60px) rotate(5deg);opacity:0.35}
  }
  @keyframes borderGlow {
    0%,100%{border-color:#AAFF00}50%{border-color:#FF006E}
  }
  @keyframes slideDown {
    from{transform:translateY(-100%)}to{transform:translateY(0)}
  }
  @keyframes progressFill {
    from{width:0%}to{width:100%}
  }
  .cursor-crosshair {
    position:fixed;pointer-events:none;z-index:9999;
    width:20px;height:20px;
    border:1px solid #AAFF00;
    transform:translate(-50%,-50%);
    box-shadow:0 0 6px #AAFF00;
  }
  .cursor-crosshair::before,.cursor-crosshair::after {
    content:'';position:absolute;background:#AAFF00;
    box-shadow:0 0 4px #AAFF00;
  }
  .cursor-crosshair::before{width:1px;height:10px;left:9px;top:5px}
  .cursor-crosshair::after{width:10px;height:1px;left:5px;top:9px}
`;

// â”€â”€â”€ CUSTOM CURSOR â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function CustomCursor() {
  const ref = useRef(null);
  useEffect(() => {
    const move = e => {
      if (ref.current) { ref.current.style.left = e.clientX + 'px'; ref.current.style.top = e.clientY + 'px'; }
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, []);
  return <div ref={ref} className="cursor-crosshair" />;
}

// â”€â”€â”€ SEVERITY COLORS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const SEV_COLOR = { critical:'#FF3131', high:'#FF006E', medium:'#FFD700', low:'#AAFF00' };
const scoreColor = s => s > 75 ? '#00FF88' : s > 50 ? '#FFD700' : '#FF3131';

// â”€â”€â”€ CONFETTI â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function ConfettiCanvas({ active }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!active || !ref.current) return;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const particles = Array.from({ length: 200 }, () => ({
      x: Math.random() * canvas.width, y: -20,
      vx: (Math.random() - 0.5) * 6, vy: Math.random() * 4 + 2,
      color: Math.random() > 0.5 ? '#AAFF00' : '#FF006E',
      size: Math.random() * 8 + 4, rot: Math.random() * 360, rotV: (Math.random() - 0.5) * 8,
    }));
    let raf;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.rot += p.rotV;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * Math.PI / 180);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size);
        ctx.restore();
      });
      if (particles.some(p => p.y < canvas.height)) raf = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ctx.clearRect(0, 0, canvas.width, canvas.height); };
  }, [active]);
  if (!active) return null;
  return <canvas ref={ref} style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:9998 }} />;
}

// â”€â”€â”€ NEURAL NET CANVAS (Landing) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function NeuralCanvas() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize(); window.addEventListener('resize', resize);
    const N = 80;
    const nodes = Array.from({ length: N }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      z: Math.random() * 400 + 100,
      vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8, vz: (Math.random() - 0.5) * 0.5,
    }));
    let raf;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2, cy = canvas.height / 2, fov = 400;
      const proj = n => {
        const scale = fov / (fov + n.z);
        return { px: cx + (n.x - cx) * scale, py: cy + (n.y - cy) * scale, scale };
      };
      nodes.forEach(n => {
        n.x += n.vx; n.y += n.vy; n.z += n.vz;
        if (n.x < 0 || n.x > canvas.width) n.vx *= -1;
        if (n.y < 0 || n.y > canvas.height) n.vy *= -1;
        if (n.z < 50 || n.z > 500) n.vz *= -1;
      });
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const a = nodes[i], b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
          if (dist < 180) {
            const pa = proj(a), pb = proj(b);
            const alpha = (1 - dist / 180) * 0.4;
            ctx.beginPath(); ctx.moveTo(pa.px, pa.py); ctx.lineTo(pb.px, pb.py);
            ctx.strokeStyle = `rgba(170,255,0,${alpha})`; ctx.lineWidth = 0.5; ctx.stroke();
          }
        }
      }
      nodes.forEach(n => {
        const { px, py, scale } = proj(n);
        ctx.beginPath(); ctx.arc(px, py, 2 * scale, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(170,255,0,${0.4 + scale * 0.4})`; ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} style={{ position:'absolute', inset:0, zIndex:0 }} />;
}

// â”€â”€â”€ MATRIX CANVAS (Sign In) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function MatrixCanvas() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const cols = Math.floor(canvas.width / 16);
    const drops = Array(cols).fill(0);
    const interval = setInterval(() => {
      ctx.fillStyle = 'rgba(0,0,5,0.05)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#AAFF00'; ctx.font = '14px JetBrains Mono';
      drops.forEach((y, i) => {
        const ch = Math.random() > 0.5 ? '1' : '0';
        ctx.fillText(ch, i * 16, y * 18);
        if (y * 18 > canvas.height && Math.random() > 0.975) drops[i] = 0;
        else drops[i]++;
      });
    }, 50);
    return () => clearInterval(interval);
  }, []);
  return <canvas ref={ref} style={{ position:'absolute', inset:0, zIndex:0 }} />;
}

// â”€â”€â”€ GLITCH TEXT â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function GlitchText({ text, style = {} }) {
  const [display, setDisplay] = useState(text);
  const chars = '@#$%&!*^~?';
  useEffect(() => {
    const iv = setInterval(() => {
      const arr = text.split('');
      for (let k = 0; k < 2; k++) {
        const i = Math.floor(Math.random() * arr.length);
        arr[i] = chars[Math.floor(Math.random() * chars.length)];
      }
      setDisplay(arr.join(''));
      setTimeout(() => setDisplay(text), 120);
    }, 2000);
    return () => clearInterval(iv);
  }, [text]);
  return (
    <span style={{ animation:'glitch 4s infinite', fontFamily:'Orbitron', ...style }}>
      {display}
    </span>
  );
}

// â”€â”€â”€ TYPEWRITER â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Typewriter({ text, speed = 40 }) {
  const [display, setDisplay] = useState('');
  useEffect(() => {
    let i = 0;
    const iv = setInterval(() => {
      setDisplay(text.slice(0, i++));
      if (i > text.length) clearInterval(iv);
    }, speed);
    return () => clearInterval(iv);
  }, [text, speed]);
  return <span>{display}<span style={{ animation:'blink 1s infinite', color:'var(--neon-lime)' }}>â–ˆ</span></span>;
}

// â”€â”€â”€ COUNT UP â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function CountUp({ target, duration = 1500, color }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start = null, raf;
    const step = ts => {
      if (!start) start = ts;
      const prog = Math.min((ts - start) / duration, 1);
      setVal(Math.floor(prog * target));
      if (prog < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return <span style={{ color }}>{val}</span>;
}

// â”€â”€â”€ SCORE BOX â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function ScoreBox({ label, value }) {
  const c = scoreColor(value);
  return (
    <div style={{
      flex:1, border:`1px solid ${c}`, padding:'12px 8px', textAlign:'center',
      boxShadow:`0 0 8px ${c}22`, animation:'fadeInUp 0.5s ease',
    }}>
      <div style={{ fontSize:36, fontFamily:'Orbitron', fontWeight:900, color:c }}>
        <CountUp target={Math.round(value)} color={c} />
      </div>
      <div style={{ fontSize:10, color:'#F0F8FF88', letterSpacing:2, marginTop:4 }}>{label}</div>
    </div>
  );
}

// â”€â”€â”€ BUG CARD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function IssueCard({ item, idx }) {
  const [open, setOpen] = useState(false);
  const c = SEV_COLOR[item.severity] || '#AAFF00';
  return (
    <div style={{
      border:`1px solid ${c}33`, marginBottom:8, padding:'10px 12px',
      animation:`fadeInUp 0.4s ease ${idx * 80}ms both`,
      transition:'border-color 0.2s',
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = c}
      onMouseLeave={e => e.currentTarget.style.borderColor = `${c}33`}
    >
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', cursor:'pointer' }} onClick={() => setOpen(!open)}>
        <div>
          <span style={{ background:c, color:'#000005', fontSize:9, padding:'2px 6px', fontWeight:700, marginRight:8 }}>
            {item.severity?.toUpperCase()}
          </span>
          <span style={{ color:'#AAFF0088', fontSize:11, marginRight:8 }}>[{item.rule}]</span>
          <span style={{ fontFamily:'Orbitron', fontSize:12 }}>{item.title}</span>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          {item.line > 0 && <span style={{ color:'#F0F8FF44', fontSize:10 }}>LINE {item.line}</span>}
          <span style={{ color:c, fontSize:14 }}>{open ? 'â–²' : 'â–¼'}</span>
        </div>
      </div>
      {open && (
        <div style={{ marginTop:10, borderTop:`1px solid ${c}33`, paddingTop:10 }}>
          <div style={{ color:'#F0F8FFbb', fontSize:12, marginBottom:8 }}>{item.desc}</div>
          {item.snippet && (
            <pre style={{
              background:'#0a0a0a', border:`1px solid ${c}44`, padding:'8px 12px',
              fontSize:11, color:c, overflowX:'auto', fontFamily:'JetBrains Mono',
            }}>{item.snippet}</pre>
          )}
        </div>
      )}
    </div>
  );
}

// â”€â”€â”€ GOOD PRACTICE ITEM â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function GoodItem({ item, idx }) {
  return (
    <div style={{
      display:'flex', alignItems:'center', gap:12, padding:'8px 12px',
      border:'1px solid #00FF8822', marginBottom:6,
      animation:`fadeInUp 0.4s ease ${idx * 60}ms both`,
    }}>
      <span style={{ color:'#00FF88', fontSize:18 }}>âœ“</span>
      <div>
        <div style={{ fontFamily:'Orbitron', fontSize:11, color:'#00FF88' }}>{item.title}</div>
        <div style={{ fontSize:11, color:'#F0F8FF77' }}>{item.desc}</div>
      </div>
    </div>
  );
}

// â”€â”€â”€ LANDING PAGE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function LandingPage({ onLaunch, onSignIn }) {
  const statsRef = useRef(null);
  const [statsVisible, setStatsVisible] = useState(false);
  const floatSnippets = [
    'if (user == null)', 'catch(e) {}', 'var x = eval(data)', 'while(true){', 'innerHTML = input',
    'password = "abc"', 'for(i){for(j){', '/ 0', 'chmod 777', 'SELECT * + id',
  ];
  const features = [
    { icon:'[BUG]', title:'Bug Detection', desc:'50+ rules detect critical bugs, infinite loops, null deref, and bracket mismatches instantly.' },
    { icon:'[PERF]', title:'Performance Analysis', desc:'Identify O(nÂ²) loops, DOM queries in loops, memory leaks, and sync I/O bottlenecks.' },
    { icon:'[SEC]', title:'Security Scanning', desc:'Flag hardcoded secrets, eval usage, SQL injection, innerHTML XSS, and broken crypto.' },
    { icon:'[QUAL]', title:'Code Intelligence', desc:'Detect code smells, dead code, magic numbers, god functions, and naming violations.' },
    { icon:'[MAINT]', title:'Quality Metrics', desc:'Score your code across 4 dimensions with a weighted algorithm. Get a letter grade instantly.' },
  ];
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setStatsVisible(true); }, { threshold: 0.3 });
    if (statsRef.current) obs.observe(statsRef.current);
    return () => obs.disconnect();
  }, []);

  return (
    <div style={{ background:'transparent', minHeight:'100vh', overflow:'hidden' }}>
      {/* HERO */}
      <div style={{ position:'relative', height:'100vh', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', overflow:'hidden' }}>
        <NeuralCanvas />
        {/* floating code */}
        {floatSnippets.map((s, i) => (
          <div key={i} style={{
            position:'absolute', left:`${(i * 11) % 90}%`, top:`${40 + (i * 7) % 50}%`,
            color:'var(--neon-lime)', opacity:0.25, fontFamily:'JetBrains Mono', fontSize:11,
            animation:`float ${4 + i * 0.5}s ease-in-out infinite`, animationDelay:`${i * 0.4}s`,
            zIndex:1, pointerEvents:'none',
          }}>{s}</div>
        ))}
        <div style={{ position:'relative', zIndex:2, textAlign:'center', padding:'0 20px' }}>
          <div style={{ fontSize:'clamp(36px,7vw,96px)', fontWeight:900, color:'var(--neon-lime)', lineHeight:1, marginBottom:16 }}>
            <GlitchText text="NEURAL FORGE" />
          </div>
          <div style={{ fontFamily:'Share Tech Mono', fontSize:'clamp(13px,2vw,18px)', color:'#F0F8FFaa', marginBottom:40, maxWidth:600 }}>
            <Typewriter text="AI-Powered Code Intelligence for the Next Generation" />
          </div>
          <div style={{ display:'flex', gap:16, justifyContent:'center', flexWrap:'wrap' }}>
            <button onClick={onLaunch} style={{
              border:'1px solid var(--neon-lime)', boxShadow:'0 0 15px rgba(170,255,0,0.1) inset', background:'rgba(170,255,0,0.03)', backdropFilter:'blur(4px)', background:'transparent', color:'var(--neon-lime)',
              padding:'14px 32px', fontFamily:'Orbitron', fontSize:13, cursor:'none',
              letterSpacing:2, transition:'all 0.2s',
            }}
              onMouseEnter={e => { e.currentTarget.style.background='#AAFF00'; e.currentTarget.style.color='#000005'; }}
              onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#AAFF00'; }}
            >LAUNCH ANALYZER â†’</button>
            <button onClick={onSignIn} style={{
              border:'1px solid #FF006E', background:'transparent', color:'var(--neon-magenta)',
              padding:'14px 32px', fontFamily:'Orbitron', fontSize:13, cursor:'none',
              letterSpacing:2, transition:'all 0.2s',
            }}
              onMouseEnter={e => { e.currentTarget.style.background='#FF006E'; e.currentTarget.style.color='#000005'; }}
              onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#FF006E'; }}
            >VIEW DEMO</button>
          </div>
        </div>
        {/* scroll chevron */}
        <div style={{ position:'absolute', bottom:32, animation:'bounce 1.5s ease-in-out infinite', color:'var(--neon-lime)', fontSize:24, zIndex:2 }}>âŒ„</div>
      </div>

      {/* FEATURES */}
      <div style={{ padding:'80px 40px', maxWidth:1200, margin:'0 auto' }}>
        <div style={{ textAlign:'center', fontFamily:'Orbitron', fontSize:28, color:'var(--neon-lime)', marginBottom:8 }}>ENGINE CAPABILITIES</div>
        <div style={{ textAlign:'center', color:'#F0F8FF44', marginBottom:48, fontSize:12 }}>// 50 rules Â· 8 engines Â· 10+ languages Â· 0ms latency</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:16 }}>
          {features.map((f, i) => (
            <FeatureCard key={i} f={f} idx={i} />
          ))}
        </div>
      </div>

      {/* HOW IT WORKS */}
      <div style={{ padding:'60px 40px', background:'#05050a', textAlign:'center' }}>
        <div style={{ fontFamily:'Orbitron', fontSize:24, color:'var(--neon-lime)', marginBottom:48 }}>HOW IT WORKS</div>
        <div style={{ display:'flex', justifyContent:'center', alignItems:'center', gap:0, flexWrap:'wrap', maxWidth:800, margin:'0 auto' }}>
          {['PASTE CODE', 'ENGINE ANALYZES', 'GET REPORT'].map((step, i) => (
            <React.Fragment key={i}>
              <div style={{ textAlign:'center', padding:'0 20px' }}>
                <div style={{
                  width:48, height:48, border:'1px solid var(--neon-lime)', boxShadow:'0 0 15px rgba(170,255,0,0.1) inset', background:'rgba(170,255,0,0.03)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center',
                  fontFamily:'Orbitron', fontSize:20, color:'var(--neon-lime)', margin:'0 auto 12px',
                  animation:'pulse 2s ease-in-out infinite', animationDelay:`${i * 0.5}s`,
                }}>{i + 1}</div>
                <div style={{ fontFamily:'Orbitron', fontSize:11, color:'#F0F8FF', letterSpacing:2 }}>{step}</div>
              </div>
              {i < 2 && <div style={{ color:'#AAFF0055', fontSize:24, padding:'0 8px' }}>â”€â”€â–º</div>}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* STATS */}
      <div ref={statsRef} style={{ padding:'60px 40px', display:'flex', justifyContent:'center', gap:40, flexWrap:'wrap' }}>
        {[
          { val:10, label:'LANGUAGES', suffix:'+' },
          { val:50, label:'RULES', suffix:'+' },
          { val:0, label:'MS LATENCY', suffix:'' },
          { val:100, label:'% PRIVATE', suffix:'' },
        ].map((s, i) => (
          <div key={i} style={{ textAlign:'center', minWidth:120 }}>
            <div style={{ fontFamily:'Orbitron', fontSize:48, fontWeight:900, color:'var(--neon-lime)' }}>
              {statsVisible ? <CountUp target={s.val} duration={1200} color="#AAFF00" /> : '0'}{s.suffix}
            </div>
            <div style={{ fontSize:11, color:'#F0F8FF55', letterSpacing:3 }}>{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FeatureCard({ f, idx }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [hov, setHov] = useState(false);
  return (
    <div
      style={{
        border:`1px solid ${hov ? '#AAFF00' : '#AAFF0033'}`, padding:'24px 20px',
        transition:'all 0.2s', transform:`translateY(${hov ? -4 : 0}px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        animation:`fadeInUp 0.5s ease ${idx * 100}ms both`, cursor:'none',
      }}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => { setHov(false); setTilt({ x:0, y:0 }); }}
      onMouseMove={e => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientY - r.top) / r.height - 0.5) * 10;
        const y = ((e.clientX - r.left) / r.width - 0.5) * -10;
        setTilt({ x, y });
      }}
    >
      <div style={{ fontFamily:'JetBrains Mono', fontSize:11, color:'var(--neon-lime)', marginBottom:8 }}>{f.icon}</div>
      <div style={{ fontFamily:'Orbitron', fontSize:13, color:'#F0F8FF', marginBottom:8 }}>{f.title}</div>
      <div style={{ fontSize:11, color:'#F0F8FF77', lineHeight:1.7 }}>{f.desc}</div>
    </div>
  );
}

// --- SIGN IN PAGE ------------------------------------------------------------
function SignInPage({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus]     = useState('idle'); // idle|loading|error|success
  const [progress, setProgress] = useState(0);
  const [errMsg, setErrMsg]     = useState('');

  const doLogin = () => {
    if (!username || !password) { setErrMsg('// ENTER CREDENTIALS'); setStatus('error'); return; }
    setStatus('loading'); setProgress(0);
    // real computation: run auth check + animate progress
    const start = performance.now();
    const result = AuthEngine.login(username, password);
    const elapsed = performance.now() - start;
    // animate progress bar over ~800ms
    let p = 0;
    const iv = setInterval(() => {
      p += 8;
      setProgress(Math.min(p, 100));
      if (p >= 100) {
        clearInterval(iv);
        if (result.success) {
          setStatus('success');
          setTimeout(() => onSuccess(result), 300);
        } else {
          setStatus('error');
          setErrMsg('// ACCESS DENIED — ' + result.error);
        }
      }
    }, 64);
  };

  const onKey = e => { if (e.key === 'Enter') doLogin(); };

  return (
    <div style={{ position:'relative', height:'100vh', display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', background:'transparent' }}>
      <MatrixCanvas />
      <div style={{
        position:'relative', zIndex:1, width:420, padding:'40px 36px',
        border:'1px solid var(--neon-lime)', boxShadow:'0 0 15px rgba(170,255,0,0.1) inset', background:'rgba(170,255,0,0.03)', backdropFilter:'blur(4px)', background:'rgba(0,0,5,0.88)',
        boxShadow:'0 0 40px #AAFF0022, 0 0 80px #AAFF0011',
        animation:'fadeInUp 0.6s ease',
      }}>
        {/* title */}
        <div style={{ fontFamily:'Orbitron', fontSize:20, color:'var(--neon-lime)', marginBottom:4, letterSpacing:3 }}>
          INITIALIZE SESSION
        </div>
        <div style={{ fontSize:11, color:'#F0F8FF44', marginBottom:32, letterSpacing:2 }}>
          NEURAL FORGE AUTH SUBSYSTEM v2.0
        </div>

        {/* username */}
        <div style={{ marginBottom:20 }}>
          <div style={{ fontSize:12, color:'#AAFF0088', marginBottom:6 }}>&gt; USERNAME:</div>
          <input
            id="nf-username"
            value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={onKey}
            style={{
              width:'100%', background:'transparent', border:'none',
              borderBottom:'1px solid #AAFF0066', color:'var(--neon-lime)',
              fontFamily:'JetBrains Mono', fontSize:14, padding:'6px 0',
              outline:'none', letterSpacing:2,
            }}
            autoComplete="off"
          />
        </div>

        {/* password */}
        <div style={{ marginBottom:32 }}>
          <div style={{ fontSize:12, color:'#AAFF0088', marginBottom:6 }}>&gt; PASSCODE:</div>
          <input
            id="nf-password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={onKey}
            style={{
              width:'100%', background:'transparent', border:'none',
              borderBottom:'1px solid #AAFF0066', color:'var(--neon-lime)',
              fontFamily:'JetBrains Mono', fontSize:14, padding:'6px 0',
              outline:'none', letterSpacing:4,
            }}
          />
        </div>

        {/* hint */}
        <div style={{ marginBottom:24, fontSize:10, color:'#F0F8FF33', lineHeight:1.8, fontFamily:'JetBrains Mono' }}>
          // demo / demo123 &nbsp;&nbsp; admin / visionx &nbsp;&nbsp; guest / guest
        </div>

        {/* error */}
        {status === 'error' && (
          <div style={{
            color:'#FF3131', fontSize:12, marginBottom:16,
            animation:'shake 0.4s ease, fadeInUp 0.3s ease',
            fontFamily:'JetBrains Mono',
          }}>{errMsg}</div>
        )}

        {/* button */}
        <button
          id="nf-auth-btn"
          onClick={doLogin}
          style={{
            width:'100%', height:48, position:'relative', overflow:'hidden',
            border:`1px solid ${status === 'error' ? '#FF3131' : '#AAFF00'}`,
            background:'transparent', color: status === 'error' ? '#FF3131' : '#AAFF00',
            fontFamily:'Orbitron', fontSize:13, letterSpacing:3, cursor:'none',
            transition:'color 0.2s, border-color 0.2s',
          }}
        >
          {status === 'loading' && (
            <div style={{
              position:'absolute', left:0, top:0, height:'100%',
              width: progress + '%', background:'#AAFF0022',
              transition:'width 0.06s linear',
            }} />
          )}
          <span style={{ position:'relative', zIndex:1 }}>
            {status === 'loading' ? `AUTHENTICATING... ${progress}%` : 'AUTHENTICATE'}
          </span>
        </button>
      </div>
    </div>
  );
}

// --- NAVBAR ------------------------------------------------------------------
function NavBar({ user, detectedLang, manualLang, onHistory, onLogout }) {
  return (
    <div style={{
      height:50, borderBottom:'1px solid var(--glass-border)',
      display:'flex', alignItems:'center', justifyContent:'space-between',
      padding:'0 20px', position:'fixed', top:0, left:0, right:0, zIndex:100,
    }}>
      <div style={{ fontFamily:'Orbitron', fontSize:14, color:'var(--neon-lime)', letterSpacing:3 }}>
        &lt;/&gt; NEURAL FORGE
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:6, fontSize:11 }}>
        <div style={{
          width:8, height:8, background:'#00FF88',
          animation:'dotPulse 2s ease-in-out infinite',
        }} />
        <span style={{ color:'#00FF88', letterSpacing:2 }}>SYSTEM ONLINE</span>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
        {manualLang !== 'auto' ? (
          <span style={{ border:'1px solid #FF006E55', padding:'2px 10px', fontSize:10, color:'var(--neon-magenta)', letterSpacing:2 }}>
            🔒 MANUAL: {manualLang.toUpperCase()}
          </span>
        ) : detectedLang.lang !== 'unknown' && (
          <span style={{ border:'1px solid #AAFF0055', padding:'2px 10px', fontSize:10, color:'var(--neon-lime)', letterSpacing:2 }}>
            AUTO: {detectedLang.lang.toUpperCase()} ({detectedLang.confidence}%)
          </span>
        )}
        <span style={{ color:'#F0F8FF55', fontSize:10 }}>{user?.user?.toUpperCase()}</span>
        <button onClick={onHistory} style={{
          border:'1px solid #AAFF0055', background:'transparent', color:'var(--neon-lime)',
          padding:'4px 12px', fontSize:10, fontFamily:'Orbitron', cursor:'none', letterSpacing:1,
        }}>HISTORY</button>
        <button onClick={onLogout} style={{
          border:'1px solid #FF006E55', background:'transparent', color:'var(--neon-magenta)',
          padding:'4px 12px', fontSize:10, fontFamily:'Orbitron', cursor:'none', letterSpacing:1,
        }}>LOGOUT</button>
      </div>
    </div>
  );
}

// --- HISTORY DRAWER ----------------------------------------------------------
function HistoryDrawer({ open, history, onClose, onReload }) {
  if (!open) return null;
  return (
    <div style={{
      position:'fixed', top:0, right:0, bottom:0, width:340, zIndex:200,
      background:'#05050f', borderLeft:'1px solid #AAFF0044',
      animation:'drawerIn 0.3s ease', display:'flex', flexDirection:'column',
    }}>
      <div style={{ padding:'16px 20px', borderBottom:'1px solid #AAFF0033', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div style={{ fontFamily:'Orbitron', fontSize:13, color:'var(--neon-lime)' }}>// ANALYSIS HISTORY</div>
        <button onClick={onClose} style={{ background:'transparent', border:'1px solid #FF006E55', color:'var(--neon-magenta)', padding:'4px 10px', cursor:'none', fontFamily:'Orbitron', fontSize:11 }}>?</button>
      </div>
      <div style={{ flex:1, overflowY:'auto', padding:'12px' }}>
        {history.length === 0 ? (
          <div style={{ color:'#F0F8FF33', fontSize:11, textAlign:'center', marginTop:40 }}>// NO HISTORY YET</div>
        ) : history.map((h, i) => (
          <div key={h.id} onClick={() => onReload(h)} style={{
            border:'1px solid #AAFF0022', padding:'12px', marginBottom:8, cursor:'none',
            animation:`fadeInUp 0.3s ease ${i * 50}ms both`,
            transition:'border-color 0.2s',
          }}
            onMouseEnter={e => e.currentTarget.style.borderColor = '#AAFF00'}
            onMouseLeave={e => e.currentTarget.style.borderColor = '#AAFF0022'}
          >
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
              <span style={{ fontFamily:'Orbitron', fontSize:12, color: h.grade === 'A' ? '#00FF88' : h.grade === 'F' ? '#FF3131' : '#FFD700' }}>
                GRADE {h.grade}
              </span>
              <span style={{ fontSize:10, color:'#F0F8FF33' }}>{new Date(h.timestamp).toLocaleTimeString()}</span>
            </div>
            <div style={{ fontSize:10, color:'#AAFF0088', marginBottom:4 }}>{h.language.toUpperCase()} · {h.issuesFound} ISSUES · Q:{h.qualityScore}</div>
            <div style={{ fontSize:10, color:'#F0F8FF44', fontFamily:'JetBrains Mono', overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>
              {h.codeSnippet}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- CODE PANEL --------------------------------------------------------------
function CodePanel({ code, setCode, detectedLang, manualLang, setManualLang, onAnalyze, isAnalyzing, scanning }) {
  // manualLang hoisted
  const textRef = useRef(null);
  const lineRef = useRef(null);

  const lines = code.split('\n');
  const lineCount = lines.length;
  const charCount = code.length;

  const loadSample = () => {
    const lang = manualLang === 'auto' ? 'javascript' : manualLang;
    setCode(SAMPLE_CODE[lang] || SAMPLE_CODE.javascript);
  };

  const syncScroll = () => {
    if (lineRef.current && textRef.current)
      lineRef.current.scrollTop = textRef.current.scrollTop;
  };

  const handleDrop = e => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setCode(ev.target.result);
    reader.readAsText(file);
  };

  return (
    <div style={{
      width:'38%', height:'calc(100vh - 50px)', display:'flex', flexDirection:'column', borderRight:'1px solid var(--glass-border)', position:'relative', background:'transparent',
    }}
      onDragOver={e => e.preventDefault()}
      onDrop={handleDrop}
    >
      {/* scanning laser */}
      {scanning && (
        <div style={{
          position:'absolute', left:0, right:0, height:3,
          background:'linear-gradient(to right, transparent, #AAFF00, transparent)',
          boxShadow:'0 0 12px #AAFF00', animation:'scanline 1.5s linear',
          zIndex:10, pointerEvents:'none',
        }} />
      )}

      {/* header */}
      <div style={{
        padding:'10px 16px', borderBottom:'1px solid #AAFF0033',
        fontFamily:'JetBrains Mono', fontSize:11, color:'#AAFF0088',
        display:'flex', justifyContent:'space-between', alignItems:'center',
      }}>
        <span>// SOURCE_INPUT.exe<span style={{ animation:'blink 1s infinite' }}>¦</span></span>
        <span style={{ color:'#F0F8FF44', fontSize:10 }}>{charCount}c / {lineCount}L</span>
      </div>

      {/* editor area */}
      <div style={{ flex:1, display:'flex', overflow:'hidden' }}>
        {/* line numbers */}
        <div ref={lineRef} style={{
          width:48, background:'#02020a', borderRight:'1px solid #AAFF0022',
          overflowY:'hidden', paddingTop:8, userSelect:'none', flexShrink:0,
        }}>
          {lines.map((_, i) => (
            <div key={i} style={{
              height:20, lineHeight:'20px', textAlign:'right',
              paddingRight:8, fontSize:11, color:'#AAFF0033',
              fontFamily:'JetBrains Mono',
            }}>{i + 1}</div>
          ))}
        </div>
        {/* textarea */}
        <textarea
          ref={textRef}
          id="nf-code-input"
          value={code}
          onChange={e => setCode(e.target.value)}
          onScroll={syncScroll}
          spellCheck={false}
          placeholder="// PASTE CODE HERE — DRAG & DROP FILE SUPPORTED&#10;// OR CLICK LOAD SAMPLE BELOW&#10;"
          style={{
            flex:1, background:'transparent', color:'var(--neon-lime)',
            fontFamily:'JetBrains Mono', fontSize:12, lineHeight:'20px',
            border:'none', outline:'none', resize:'none',
            padding:'8px 12px', paddingTop:8,
            borderBottom:'1px solid #AAFF0033',
          }}
        />
      </div>

      {/* toolbar */}
      <div style={{
        padding:'8px 12px', borderTop:'1px solid #AAFF0033',
        display:'flex', gap:8, alignItems:'center', flexWrap:'wrap', background:'#02020a',
      }}>
        <select
          id="nf-lang-select"
          value={manualLang}
          onChange={e => setManualLang(e.target.value)}
          style={{
            background:'transparent', border:'1px solid #AAFF0055', color:'var(--neon-lime)',
            fontFamily:'JetBrains Mono', fontSize:10, padding:'3px 6px', cursor:'none',
          }}
        >
          {['auto','python','javascript','typescript','java','cpp','csharp','rust','go','php','ruby','swift','kotlin'].map(l => (
            <option key={l} value={l}>{l.toUpperCase()}</option>
          ))}
        </select>
        <button onClick={loadSample} style={{
          border:'1px solid #AAFF0055', background:'transparent', color:'#AAFF0088',
          padding:'3px 10px', fontSize:10, cursor:'none', fontFamily:'JetBrains Mono',
        }}>LOAD SAMPLE</button>
        <button onClick={() => setCode('')} style={{
          border:'1px solid #FF006E44', background:'transparent', color:'#FF006E88',
          padding:'3px 10px', fontSize:10, cursor:'none', fontFamily:'JetBrains Mono',
        }}>CLEAR</button>
        <span style={{ fontSize:10, color:'#F0F8FF33', marginLeft:'auto' }}>{manualLang === 'auto' ? `DETECTED: ${detectedLang.lang.toUpperCase()} (${detectedLang.confidence}%)` : `MANUAL MODE: ${manualLang.toUpperCase()}`}</span>
      </div>

      {/* analyze button */}
      <button
        id="nf-analyze-btn"
        onClick={onAnalyze}
        disabled={!code.trim() || isAnalyzing}
        style={{
          width:'100%', height:48,
          background: code.trim() && !isAnalyzing ? '#AAFF00' : '#111',
          color: code.trim() && !isAnalyzing ? '#000005' : '#444',
          border:'none', fontFamily:'Orbitron', fontSize:13, letterSpacing:3,
          cursor: code.trim() && !isAnalyzing ? 'none' : 'not-allowed',
          transition:'background 0.3s',
        }}
      >
        {isAnalyzing ? '? ANALYZING...' : '? RUN ANALYSIS'}
      </button>
    </div>
  );
}

// --- RESULTS PANEL -----------------------------------------------------------
function ResultsPanel({ results, preAnalysis, scores, code, detectedLang, isAnalyzing, analysisTime, explanation }) {
  const [activeTab, setActiveTab] = useState(0);
  const [idleText, setIdleText] = useState(0);
  const idleCycles = ['AWAITING SOURCE INPUT...', 'PASTE CODE TO BEGIN...', 'ALL ENGINES READY...'];
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (results?.scores?.grade === 'A') setShowConfetti(true);
    else setShowConfetti(false);
  }, [results]);

  useEffect(() => {
    if (isAnalyzing || results) return;
    const iv = setInterval(() => setIdleText(p => (p + 1) % 3), 2000);
    return () => clearInterval(iv);
  }, [isAnalyzing, results]);

    const tabs = [
    { label:'🐛 BUGS',     key:'bugs' },
    { label:'⚡ OPTIMIZE', key:'performance' },
    { label:'🔒 SECURITY', key:'security' },
    { label:'💡 SMELLS',   key:'quality' },
    { label:'✅ GOOD',     key:'goodPractices' },
    { label:'📋 IMPROVED', key:'improved' },
    { label:'📖 EXPLAIN',  key:'explain' },
  ];

  const downloadReport = () => {
    if (!results || !preAnalysis || !scores) return;
    const ts = Date.now();
    const text = ReportEngine.generate(code, detectedLang, scores, results, preAnalysis, ts);
    ReportEngine.download(text, ts);
  };

  const copyImproved = () => {
    if (results?.improved) navigator.clipboard.writeText(results.improved);
  };

  const gradeColor = g => ({ A:'#00FF88', B:'#AAFF00', C:'#FFD700', D:'#FF6600', F:'#FF3131' }[g] || '#F0F8FF');

  return (
    <div style={{ flex:1, height:'calc(100vh - 50px)', display:'flex', flexDirection:'column', background:'transparent', position:'relative' }}>
      <ConfettiCanvas active={showConfetti} />

      {/* grade F: red pulse */}
      {results?.scores?.grade === 'F' && (
        <div style={{
          position:'absolute', inset:0, zIndex:5, pointerEvents:'none',
          animation:'redPulse 1s ease 3',
        }} />
      )}
      {results?.scores?.grade === 'F' && (
        <div style={{
          position:'absolute', top:0, left:0, right:0, zIndex:10,
          background:'#FF3131', color:'#000005', textAlign:'center',
          fontFamily:'Orbitron', fontSize:12, padding:'8px', letterSpacing:3,
          animation:'slideDown 0.4s ease',
        }}>? CRITICAL ALERT — CODE QUALITY FAILURE DETECTED ?</div>
      )}

      {/* IDLE STATE */}
      {!isAnalyzing && !results && (
        <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:24 }}>
          <div style={{ fontFamily:'JetBrains Mono', fontSize:13, color:'#AAFF0055', textAlign:'center', lineHeight:2 }}>
            {['+---------------------+',
              '¦  > _                ¦',
              '¦                     ¦',
              '¦  NEURAL FORGE v2.0  ¦',
              '+---------------------+'].map((l, i) => <div key={i}>{l}</div>)}
          </div>
          <div style={{ fontFamily:'Orbitron', fontSize:13, color:'#AAFF0066', letterSpacing:3, animation:'fadeInUp 0.5s ease' }}>
            {idleCycles[idleText]}
          </div>
        </div>
      )}

      {/* ANALYZING STATE */}
      {isAnalyzing && (
        <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:20 }}>
          <div style={{ fontFamily:'JetBrains Mono', fontSize:24, color:'var(--neon-lime)', animation:'spin 1s linear infinite' }}>?</div>
          <div style={{ fontFamily:'Orbitron', fontSize:14, color:'var(--neon-lime)', letterSpacing:3 }}>SCANNING CODE...</div>
          <div style={{ fontSize:11, color:'#F0F8FF44', letterSpacing:2 }}>RUNNING 50 RULES · CALCULATING SCORES</div>
          <div style={{ width:300, height:2, background:'#AAFF0022', overflow:'hidden' }}>
            <div style={{ height:'100%', background:'#AAFF00', animation:'progressFill 1.4s ease forwards' }} />
          </div>
        </div>
      )}

      {/* RESULTS STATE */}
      {results && !isAnalyzing && (
        <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
          {/* SCORES ROW */}
          <div style={{ padding:'16px', borderBottom:'1px solid #AAFF0022' }}>
            <div style={{ display:'flex', gap:8, marginBottom:16 }}>
              <ScoreBox label="QUALITY"         value={scores.qualityScore} />
              <ScoreBox label="SECURITY"        value={scores.securityScore} />
              <ScoreBox label="PERFORMANCE"     value={scores.performanceScore} />
              <ScoreBox label="MAINTAINABILITY" value={scores.maintainabilityScore} />
            </div>

            {/* GRADE + SUMMARY */}
            <div style={{ display:'flex', alignItems:'center', gap:20 }}>
              <div style={{
                width:80, height:80, border:`2px solid ${gradeColor(scores.grade)}`,
                display:'flex', alignItems:'center', justifyContent:'center',
                fontFamily:'Orbitron', fontSize:48, fontWeight:900,
                color: gradeColor(scores.grade),
                boxShadow:`0 0 20px ${gradeColor(scores.grade)}44`,
                animation:'fadeInUp 0.6s cubic-bezier(0.34,1.56,0.64,1)',
                flexShrink:0,
              }}>{scores.grade}</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:12, color:'#F0F8FFaa', marginBottom:8, lineHeight:1.6 }}>
                  <Typewriter speed={18} text={
                    scores.grade === 'A' ? `Excellent code quality! ${results.goodPractices.length} best practices detected with minimal issues.` :
                    scores.grade === 'B' ? `Good code with ${results.bugs.length + results.security.length} issues. Minor improvements recommended.` :
                    scores.grade === 'C' ? `Average quality. ${results.security.length} security issues and ${results.bugs.length} bugs require attention.` :
                    scores.grade === 'D' ? `Below average. ${results.bugs.length} bugs and ${results.security.length} security vulnerabilities found.` :
                    `Critical issues detected: ${results.bugs.filter(b=>b.severity==='critical').length} critical bugs, ${results.security.filter(s=>s.severity==='critical').length} critical security risks.`
                  } />
                </div>
                {/* stats bar */}
                <div style={{ display:'flex', gap:16, fontSize:10, flexWrap:'wrap' }}>
                  {[
                    { l:'BUGS', v:results.bugs.length, c:'#FF3131' },
                    { l:'SECURITY', v:results.security.length, c:'#FF006E' },
                    { l:'PERF', v:results.performance.length, c:'#FFD700' },
                    { l:'QUALITY', v:results.quality.length, c:'#AAFF00' },
                    { l:'GOOD', v:results.goodPractices.length, c:'#00FF88' },
                    { l:'EST FIX', v:`${Math.ceil((results.bugs.length * 3 + results.security.length * 5) / 60)}h`, c:'#F0F8FF' },
                  ].map(s => (
                    <span key={s.l} style={{ color:'#F0F8FF55' }}>
                      {s.l}: <span style={{ color:s.c, fontWeight:700 }}>{s.v}</span>
                    </span>
                  ))}
                </div>
              </div>
              <button onClick={downloadReport} style={{
                border:'1px solid #AAFF0055', background:'transparent', color:'var(--neon-lime)',
                padding:'8px 16px', fontFamily:'Orbitron', fontSize:10, cursor:'none',
                letterSpacing:1, flexShrink:0,
              }}>? REPORT</button>
            </div>
          </div>

          {/* TAB BAR */}
          <TabBar tabs={tabs} activeTab={activeTab} setActiveTab={setActiveTab}
            counts={[results.bugs.length, results.performance.length, results.security.length,
                     results.quality.length + results.maintainability.length, results.goodPractices.length, null, null]} />

          {/* TAB CONTENT */}
          <div style={{ flex:1, overflowY:'auto', padding:'12px 16px' }}>
            {activeTab === 0 && (
              results.bugs.length === 0
                ? <EmptyState label="NO BUGS DETECTED" />
                : results.bugs.map((b, i) => <IssueCard key={i} item={b} idx={i} />)
            )}
            {activeTab === 1 && (
              results.performance.length === 0
                ? <EmptyState label="NO PERFORMANCE ISSUES" />
                : results.performance.map((b, i) => <IssueCard key={i} item={b} idx={i} />)
            )}
            {activeTab === 2 && (
              results.security.length === 0
                ? <EmptyState label="NO SECURITY ISSUES" />
                : results.security.map((b, i) => <IssueCard key={i} item={b} idx={i} />)
            )}
            {activeTab === 3 && (
              [...results.quality, ...results.maintainability].length === 0
                ? <EmptyState label="NO QUALITY ISSUES" />
                : [...results.quality, ...results.maintainability].map((b, i) => <IssueCard key={i} item={b} idx={i} />)
            )}
            {activeTab === 4 && (
              results.goodPractices.length === 0
                ? <EmptyState label="NO GOOD PRACTICES DETECTED" />
                : results.goodPractices.map((g, i) => <GoodItem key={i} item={g} idx={i} />)
            )}
            {activeTab === 5 && (
              <div>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:12 }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:11, color:'var(--neon-lime)' }}>
                    // IMPROVED CODE — {results.improvedChanges?.length || 0} FIXES APPLIED
                  </div>
                  <button onClick={copyImproved} style={{
                    border:'1px solid #AAFF0055', background:'transparent', color:'var(--neon-lime)',
                    padding:'4px 12px', fontSize:10, cursor:'none', fontFamily:'JetBrains Mono',
                  }}>COPY</button>
                </div>
                {results.improvedChanges?.length > 0 && (
                  <div style={{ marginBottom:12 }}>
                    {results.improvedChanges.map((c, i) => (
                      <span key={i} style={{ fontSize:10, color:'#00FF88', marginRight:12 }}>+ {c}</span>
                    ))}
                  </div>
                )}
                <pre style={{
                  background:'#02020a', border:'1px solid #AAFF0033', padding:'12px',
                  fontSize:11, color:'var(--neon-lime)', overflowX:'auto', whiteSpace:'pre-wrap',
                  fontFamily:'JetBrains Mono', lineHeight:1.7,
                }}>
                  {(results.improved || '').split('\n').map((line, i) => (
                    <div key={i} style={{ color: line.startsWith('+') || line.startsWith('// [') ? '#00FF88' : '#AAFF00' }}>
                      {line}
                    </div>
                  ))}
                </pre>
              </div>
            )}
            {activeTab === 6 && explanation && (
              <div style={{ fontFamily:'Share Tech Mono', color:'#F0F8FFaa', fontSize:13, lineHeight:1.6 }}>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #AAFF0044', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'var(--neon-lime)', marginBottom:8 }}>// SECTION 1 — OVERVIEW</div>
                  <div>{explanation.overview}</div>
                </div>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #AAFF0044', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'var(--neon-lime)', marginBottom:8 }}>// SECTION 2 — STRUCTURE BREAKDOWN</div>
                  <div style={{ whiteSpace:'pre-wrap' }}>{explanation.structure}</div>
                </div>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #AAFF0044', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'var(--neon-lime)', marginBottom:8 }}>// SECTION 3 — EXECUTION FLOW</div>
                  <div>{explanation.flow}</div>
                </div>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #AAFF0044', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'var(--neon-lime)', marginBottom:8 }}>// SECTION 4 — VARIABLES AND DATA</div>
                  <div style={{ whiteSpace:'pre-wrap' }}>{explanation.vars}</div>
                </div>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #AAFF0044', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'var(--neon-lime)', marginBottom:8 }}>// SECTION 5 — ALGORITHMS AND PATTERNS</div>
                  <div style={{ whiteSpace:'pre-wrap' }}>{explanation.patterns}</div>
                </div>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #FF313144', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'#FF3131', marginBottom:8 }}>// SECTION 6 — WHAT COULD GO WRONG</div>
                  <div style={{ whiteSpace:'pre-wrap' }}>{explanation.risks}</div>
                </div>
              </div>
            )}
          </div>

          {/* STATUS BAR */}
          <div style={{
            padding:'6px 16px', borderTop:'1px solid #AAFF0022',
            fontSize:10, color:'#F0F8FF33', display:'flex', gap:24, flexWrap:'wrap',
            fontFamily:'JetBrains Mono',
          }}>
            <span>NEURAL FORGE ENGINE v2.0</span>
            <span>RULES CHECKED: 50</span>
            <span>LINES SCANNED: {preAnalysis?.totalLines}</span>
            <span>ANALYSIS TIME: {analysisTime}ms</span>
          </div>
        </div>
      )}
    </div>
  );
}

// --- TAB BAR -----------------------------------------------------------------
function TabBar({ tabs, activeTab, setActiveTab, counts }) {
  return (
    <div style={{ display:'flex', borderBottom:'1px solid #AAFF0022', background:'#02020a', overflowX:'auto' }}>
      {tabs.map((tab, i) => (
        <button key={i} onClick={() => setActiveTab(i)} style={{
          padding:'10px 14px', background:'transparent', border:'none',
          borderBottom: activeTab === i ? '2px solid #AAFF00' : '2px solid transparent',
          color: activeTab === i ? '#AAFF00' : '#F0F8FF44',
          fontFamily:'Orbitron', fontSize:10, cursor:'none', letterSpacing:1,
          whiteSpace:'nowrap', transition:'color 0.2s',
          display:'flex', alignItems:'center', gap:6,
        }}>
          {tab.label}
          {counts[i] !== null && counts[i] !== undefined && (
            <span style={{
              background: activeTab === i ? '#AAFF00' : '#AAFF0033',
              color: activeTab === i ? '#000005' : '#AAFF00',
              fontSize:9, padding:'1px 5px', fontWeight:700,
            }}>{counts[i]}</span>
          )}
        </button>
      ))}
    </div>
  );
}

// --- EMPTY STATE -------------------------------------------------------------
function EmptyState({ label }) {
  return (
    <div style={{ textAlign:'center', padding:'40px 0', color:'#00FF8855', fontFamily:'Orbitron', fontSize:11, letterSpacing:3 }}>
      ? {label}
    </div>
  );
}

// --- APP PAGE -----------------------------------------------------------------
function AppPage({ user, onLogout }) {
  const [code, setCode]               = useState('');
  const [manualLang, setManualLang]   = useState('auto');
  const [detectedLang, setDetectedLang] = useState({ lang: 'unknown', confidence: 0 });
  const [explanation, setExplanation] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanning, setScanning]       = useState(false);
  const [results, setResults]         = useState(null);
  const [preAnalysis, setPreAnalysis] = useState(null);
  const [scores, setScores]           = useState(null);
  const [analysisTime, setAnalysisTime] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const historyRef = useRef([]);
  const debounceRef = useRef(null);

  // language auto-detect (debounced 300ms)
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (code.trim()) setDetectedLang(LanguageDetector.detect(code));
      else setDetectedLang({ lang: 'unknown', confidence: 0 });
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [code]);

  // Ctrl+Enter shortcut
  useEffect(() => {
    const handler = e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') runAnalysis();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const runAnalysis = useCallback(() => {
    if (!code.trim() || isAnalyzing) return;
    setIsAnalyzing(true);
    setScanning(true);
    setResults(null);

    // real computation — no fake setTimeout
    const t0 = performance.now();
    const lang = manualLang === 'auto' ? (detectedLang.lang === 'unknown' ? LanguageDetector.detect(code).lang : detectedLang.lang) : manualLang;
    const pre  = PreAnalyzer.analyze(code);
    const deep = DeepAnalyzer.analyze(code, lang);
    const sc   = ScoreEngine.calculate(
      deep.bugs, deep.security, deep.performance,
      deep.quality, deep.maintainability, deep.goodPractices, pre.totalLines
    );
    const { improved, changes } = CodeImprover.improve(code, lang);
    const expl = ExplainerEngine.generateExplanation(code);
    const elapsed = Math.round(performance.now() - t0);

    // allow scanning animation to play (~1.5s) then reveal
    const animDelay = Math.max(0, 1500 - elapsed);
    setTimeout(() => {
      setPreAnalysis(pre);
      setExplanation(expl);
      setScores(sc);
      setResults({ ...deep, scores: sc, improved, improvedChanges: changes });
      setAnalysisTime(elapsed);
      setIsAnalyzing(false);
      setScanning(false);

      // add to history
      const entry = {
        id: Date.now(),
        timestamp: Date.now(),
        language: lang,
        grade: sc.grade,
        qualityScore: Math.round(sc.qualityScore),
        issuesFound: deep.bugs.length + deep.security.length + deep.performance.length + deep.quality.length,
        codeSnippet: code.slice(0, 80),
      };
      historyRef.current = [entry, ...historyRef.current].slice(0, 10);
    }, animDelay);
  }, [code, detectedLang, isAnalyzing]);

  return (
    <div style={{ background:'transparent', minHeight:'100vh' }}>
      <NavBar
        user={user}
        detectedLang={detectedLang}
        manualLang={manualLang}
        onHistory={() => setHistoryOpen(o => !o)}
        onLogout={onLogout}
      />
      <div className="ambient-glow" style={{ top: '10%', left: '20%' }} />
      <div className="ambient-glow" style={{ bottom: '10%', right: '10%', animationDelay: '-5s', background: 'radial-gradient(circle, rgba(255,0,110,0.05) 0%, rgba(0,0,5,0) 70%)' }} />
      <div style={{ marginTop:50, display:'flex', height:'calc(100vh - 50px)', position:'relative', zIndex:1 }}>
        <CodePanel
          code={code}
          setCode={setCode}
          detectedLang={detectedLang}
          manualLang={manualLang}
          setManualLang={setManualLang}
          onAnalyze={runAnalysis}
          isAnalyzing={isAnalyzing}
          scanning={scanning}
        />
        <ResultsPanel
          results={results}
          preAnalysis={preAnalysis}
          scores={scores}
          code={code}
          detectedLang={detectedLang}
          isAnalyzing={isAnalyzing}
          explanation={explanation}
          analysisTime={analysisTime}
        />
      </div>
      <HistoryDrawer
        open={historyOpen}
        history={historyRef.current}
        onClose={() => setHistoryOpen(false)}
        onReload={h => { setCode(h.codeSnippet); setHistoryOpen(false); }}
      />
    </div>
  );
}

// --- ROOT APP ----------------------------------------------------------------
export default function App() {
  const [page, setPage]   = useState('landing'); // landing | signin | app
  const [user, setUser]   = useState(null);
  const [flash, setFlash] = useState(false);

  // inject CSS keyframes once
  useEffect(() => {
    const style = document.createElement('style');
    style.innerHTML = CSS_KEYFRAMES;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  const handleSignInSuccess = (result) => {
    setUser(result);
    setFlash(true);
    setTimeout(() => { setFlash(false); setPage('app'); }, 400);
  };

  const handleLaunch = () => setPage('signin');
  const handleLogout = () => { setUser(null); setPage('landing'); };

  return (
    <>
      <CustomCursor />
      {flash && (
        <div style={{
          position:'fixed', inset:0, background:'white', zIndex:9000,
          animation:'fadeInUp 0.4s ease reverse',
          pointerEvents:'none',
        }} />
      )}
      {page === 'landing' && <LandingPage onLaunch={handleLaunch} onSignIn={handleLaunch} />}
      {page === 'signin'  && <SignInPage  onSuccess={handleSignInSuccess} />}
      {page === 'app'     && <AppPage     user={user} onLogout={handleLogout} />}
    </>
  );
}
