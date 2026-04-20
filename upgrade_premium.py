import re

def main():
    with open('src/App.jsx', 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Update NavBar to use glass-panel
    content = content.replace(
        "background:'#000005', borderBottom:'1px solid #AAFF0033'",
        "borderBottom:'1px solid var(--glass-border)'", 
    )
    # Add className='glass-panel' to NavBar
    content = re.sub(
        r'(<div style={{)([^}]*display:\'flex\', justifyContent:\'space-between\', alignItems:\'center\', padding:\'0 20px\', height:50, position:\'fixed\', top:0, left:0, right:0, zIndex:100[^}]*)(}}>)',
        r'className="glass-panel" \1\2\3',
        content
    )

    # 2. Update CodePanel to use glass-panel
    content = re.sub(
        r'(width:\'38%\', height:\'calc\(100vh - 50px\)\', display:\'flex\', flexDirection:\'column\',\s*borderRight:\'1px solid #AAFF0033\', position:\'relative\', background:\'#000005\',)',
        r'width:\'38%\', height:\'calc(100vh - 50px)\', display:\'flex\', flexDirection:\'column\', borderRight:\'1px solid var(--glass-border)\', position:\'relative\', background:\'transparent\',',
        content
    )
    content = re.sub(
        r'(<div style={{)([^}]*width:\'38%\', height:\'calc\(100vh - 50px\)\'[^}]*)(}}>)',
        r'<div className="glass-panel" style={{\2}}>',
        content
    )

    # 3. Update ResultsPanel to use glass-panel
    content = re.sub(
        r'(<div style={{)([^}]*flex:1, height:\'calc\(100vh - 50px\)\', display:\'flex\', flexDirection:\'column\', position:\'relative\', background:\'#000005\',[^}]*)(}}>)',
        r'<div className="glass-panel" style={{\2 background:\'transparent\' }}>',
        content
    )

    # 4. Enhance Scores UI
    content = content.replace(
        "border:'1px solid #AAFF00',",
        "border:'1px solid var(--neon-lime)', boxShadow:'0 0 15px rgba(170,255,0,0.1) inset', background:'rgba(170,255,0,0.03)', backdropFilter:'blur(4px)',"
    )
    content = content.replace(
        "border:'1px solid #00FF8855',",
        "border:'1px solid #00FF8855', boxShadow:'0 0 15px rgba(0,255,136,0.05) inset', background:'rgba(0,255,136,0.02)', backdropFilter:'blur(4px)',"
    )

    # 5. Add Ambient Glow to App Page
    content = content.replace(
        "<div style={{ marginTop:50, display:'flex', height:'calc(100vh - 50px)' }}>",
        "<div className=\"ambient-glow\" style={{ top: '10%', left: '20%' }} />\n      <div className=\"ambient-glow\" style={{ bottom: '10%', right: '10%', animationDelay: '-5s', background: 'radial-gradient(circle, rgba(255,0,110,0.05) 0%, rgba(0,0,5,0) 70%)' }} />\n      <div style={{ marginTop:50, display:'flex', height:'calc(100vh - 50px)', position:'relative', zIndex:1 }}>"
    )

    # 6. Make Landing Page 3D Canvas feel premium
    content = content.replace(
        "background:'#000005'",
        "background:'transparent'"
    )
    
    # 7. Add glow to "NEURAL FORGE" titles
    content = content.replace(
        "textShadow:'0 0 10px #AAFF00'",
        "textShadow:'0 0 20px #AAFF00, 0 0 40px rgba(170,255,0,0.5)'"
    )
    content = content.replace(
        "color:'#FF006E'",
        "color:'var(--neon-magenta)'"
    )
    content = content.replace(
        "color:'#AAFF00'",
        "color:'var(--neon-lime)'"
    )

    with open('src/App.jsx', 'w', encoding='utf-8') as f:
        f.write(content)

if __name__ == '__main__':
    main()
