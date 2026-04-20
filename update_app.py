import re
import sys

def main():
    with open('src/App.jsx', 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()

    # 1. Update NavBar to handle manualLang
    content = content.replace(
        "function NavBar({ user, detectedLang, onHistory, onLogout }) {",
        "function NavBar({ user, detectedLang, manualLang, onHistory, onLogout }) {"
    )
    content = content.replace(
        "{detectedLang !== 'unknown' && (",
        "{manualLang !== 'auto' ? (\n          <span style={{ border:'1px solid #FF006E55', padding:'2px 10px', fontSize:10, color:'#FF006E', letterSpacing:2 }}>\n            🔒 MANUAL: {manualLang.toUpperCase()}\n          </span>\n        ) : detectedLang.lang !== 'unknown' && (\n          <span style={{ border:'1px solid #AAFF0055', padding:'2px 10px', fontSize:10, color:'#AAFF00', letterSpacing:2 }}>\n            AUTO: {detectedLang.lang.toUpperCase()} ({detectedLang.confidence}%)\n          </span>\n        )}"
    )

    # 2. Update CodePanel to handle manualLang and new languages
    content = content.replace(
        "function CodePanel({ code, setCode, detectedLang, onAnalyze, isAnalyzing, scanning }) {",
        "function CodePanel({ code, setCode, detectedLang, manualLang, setManualLang, onAnalyze, isAnalyzing, scanning }) {"
    )
    content = content.replace(
        "const [selectedLang, setSelectedLang] = useState('auto');",
        "// manualLang hoisted"
    )
    content = content.replace(
        "const lang = selectedLang === 'auto' ? 'javascript' : selectedLang;",
        "const lang = manualLang === 'auto' ? 'javascript' : manualLang;"
    )
    content = content.replace(
        "value={selectedLang}\n          onChange={e => setSelectedLang(e.target.value)}",
        "value={manualLang}\n          onChange={e => setManualLang(e.target.value)}"
    )
    content = content.replace(
        "['auto','javascript','typescript','python','java','cpp','rust','go','php','csharp','ruby']",
        "['auto','python','javascript','typescript','java','cpp','csharp','rust','go','php','ruby','swift','kotlin']"
    )
    content = content.replace(
        "<span style={{ fontSize:10, color:'#F0F8FF33', marginLeft:'auto' }}>DETECTED: {detectedLang.toUpperCase()}</span>",
        "<span style={{ fontSize:10, color:'#F0F8FF33', marginLeft:'auto' }}>{manualLang === 'auto' ? `DETECTED: ${detectedLang.lang.toUpperCase()} (${detectedLang.confidence}%)` : `MANUAL MODE: ${manualLang.toUpperCase()}`}</span>"
    )

    # 3. Update ResultsPanel for Explanation Tab
    content = content.replace(
        "function ResultsPanel({ results, preAnalysis, scores, code, detectedLang, isAnalyzing, analysisTime }) {",
        "function ResultsPanel({ results, preAnalysis, scores, code, detectedLang, isAnalyzing, analysisTime, explanation }) {"
    )
    
    # Add EXPLAIN tab to the list of tabs
    tabs_replacement = """  const tabs = [
    { label:'🐛 BUGS',     key:'bugs' },
    { label:'⚡ OPTIMIZE', key:'performance' },
    { label:'🔒 SECURITY', key:'security' },
    { label:'💡 SMELLS',   key:'quality' },
    { label:'✅ GOOD',     key:'goodPractices' },
    { label:'📋 IMPROVED', key:'improved' },
    { label:'📖 EXPLAIN',  key:'explain' },
  ];"""
    content = re.sub(r'const tabs = \[.*?\];', tabs_replacement, content, flags=re.DOTALL)
    
    # Add counts for tab bar
    content = content.replace(
        "results.quality.length + results.maintainability.length, results.goodPractices.length, null]} />",
        "results.quality.length + results.maintainability.length, results.goodPractices.length, null, null]} />"
    )

    # Render EXPLAIN tab
    explain_render = """            {activeTab === 6 && explanation && (
              <div style={{ fontFamily:'Share Tech Mono', color:'#F0F8FFaa', fontSize:13, lineHeight:1.6 }}>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #AAFF0044', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'#AAFF00', marginBottom:8 }}>// SECTION 1 — OVERVIEW</div>
                  <div>{explanation.overview}</div>
                </div>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #AAFF0044', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'#AAFF00', marginBottom:8 }}>// SECTION 2 — STRUCTURE BREAKDOWN</div>
                  <div style={{ whiteSpace:'pre-wrap' }}>{explanation.structure}</div>
                </div>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #AAFF0044', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'#AAFF00', marginBottom:8 }}>// SECTION 3 — EXECUTION FLOW</div>
                  <div>{explanation.flow}</div>
                </div>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #AAFF0044', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'#AAFF00', marginBottom:8 }}>// SECTION 4 — VARIABLES AND DATA</div>
                  <div style={{ whiteSpace:'pre-wrap' }}>{explanation.vars}</div>
                </div>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #AAFF0044', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'#AAFF00', marginBottom:8 }}>// SECTION 5 — ALGORITHMS AND PATTERNS</div>
                  <div style={{ whiteSpace:'pre-wrap' }}>{explanation.patterns}</div>
                </div>
                <div style={{ marginBottom:20, padding:'16px', border:'1px solid #FF313144', background:'#02020a' }}>
                  <div style={{ fontFamily:'Orbitron', fontSize:14, color:'#FF3131', marginBottom:8 }}>// SECTION 6 — WHAT COULD GO WRONG</div>
                  <div style={{ whiteSpace:'pre-wrap' }}>{explanation.risks}</div>
                </div>
              </div>
            )}
          </div>"""
    content = content.replace("          </div>\n\n          {/* STATUS BAR */}", explain_render + "\n\n          {/* STATUS BAR */}")

    # 4. Update AppPage
    app_page_updates = """  const [code, setCode]               = useState('');
  const [manualLang, setManualLang]   = useState('auto');
  const [detectedLang, setDetectedLang] = useState({ lang: 'unknown', confidence: 0 });
  const [explanation, setExplanation] = useState(null);"""
    content = content.replace("  const [code, setCode]               = useState('');", app_page_updates)
    
    content = content.replace(
        "if (code.trim()) setDetectedLang(LanguageDetector.detect(code));\n      else setDetectedLang('unknown');",
        "if (code.trim()) setDetectedLang(LanguageDetector.detect(code));\n      else setDetectedLang({ lang: 'unknown', confidence: 0 });"
    )
    
    content = content.replace(
        "const lang = detectedLang === 'unknown' ? LanguageDetector.detect(code) : detectedLang;",
        "const lang = manualLang === 'auto' ? (detectedLang.lang === 'unknown' ? LanguageDetector.detect(code).lang : detectedLang.lang) : manualLang;"
    )
    
    content = content.replace(
        "const { improved, changes } = CodeImprover.improve(code, lang);\n    const elapsed = Math.round(performance.now() - t0);",
        "const { improved, changes } = CodeImprover.improve(code, lang);\n    const expl = ExplainerEngine.generateExplanation(code);\n    const elapsed = Math.round(performance.now() - t0);"
    )
    
    content = content.replace(
        "setPreAnalysis(pre);",
        "setPreAnalysis(pre);\n      setExplanation(expl);"
    )
    
    content = content.replace(
        "user={user}\n        detectedLang={detectedLang}",
        "user={user}\n        detectedLang={detectedLang}\n        manualLang={manualLang}"
    )
    
    content = content.replace(
        "code={code}\n          setCode={setCode}\n          detectedLang={detectedLang}",
        "code={code}\n          setCode={setCode}\n          detectedLang={detectedLang}\n          manualLang={manualLang}\n          setManualLang={setManualLang}"
    )
    
    content = content.replace(
        "detectedLang={detectedLang}\n          isAnalyzing={isAnalyzing}",
        "detectedLang={detectedLang}\n          isAnalyzing={isAnalyzing}\n          explanation={explanation}"
    )

    with open('src/App.jsx', 'w', encoding='utf-8') as f:
        f.write(content)

if __name__ == '__main__':
    main()
