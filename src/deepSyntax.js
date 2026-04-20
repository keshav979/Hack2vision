// ============================================================
// NEURAL FORGE — DEEP SYNTAX ENGINE
// ============================================================

export const DeepSyntaxEngine = {
  analyze(code, language) {
    const lines = code.split('\n');
    const issues = [];
    
    const addIssue = (lineNum, snippet, title, desc, rec, severity, category) => {
      issues.push({ line: lineNum, snippet: snippet.trim(), title, desc, recommendation: rec, severity, category });
    };

    // --- UNIVERSAL RULES ---
    let openBrackets = [];
    let consecutiveComments = 0;
    
    // For duplicate block detection
    const blockMap = {};
    for (let i = 0; i < lines.length - 2; i++) {
      const b = lines.slice(i, i+3).map(l => l.trim()).join('\n');
      if (b.length > 20 && !b.includes('//') && !b.includes('/*')) {
        if (blockMap[b]) addIssue(i+1, lines[i], 'Duplicate Code Block', 'Identical 3+ consecutive lines found elsewhere.', 'Refactor into a reusable function or loop.', 'HIGH', 'Style');
        else blockMap[b] = true;
      }
    }

    let currentFunctionLines = 0;
    let functionStartLine = 0;
    let functionParams = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      const lineNum = i + 1;
      
      // Lines over 120 chars
      if (line.length > 120) addIssue(lineNum, line, 'Line Too Long', 'Line exceeds 120 characters.', 'Break into multiple lines.', 'LOW', 'Style');
      
      // TODO/FIXME/HACK/XXX
      if (/\b(TODO|FIXME|HACK|XXX)\b/.test(line)) addIssue(lineNum, line, 'Action Item Comment', 'Found ' + line.match(/\b(TODO|FIXME|HACK|XXX)\b/)[0] + ' comment.', 'Resolve the item and remove comment.', 'LOW', 'Maintainability');
      
      // Hardcoded passwords
      if (/(password|api_key|token|secret)\s*[:=]\s*['"][a-zA-Z0-9\-_]{5,}['"]/i.test(line)) {
        addIssue(lineNum, line, 'Hardcoded Secret', 'Detected hardcoded credentials.', 'Move to environment variables.', 'CRITICAL', 'Security');
      }

      // Deeply nested code
      const indent = line.match(/^\s*/)[0].length;
      if (indent >= 16 && trimmed.length > 0 && !trimmed.startsWith('//')) {
         addIssue(lineNum, line, 'Deeply Nested Code', 'Code is indented 4+ levels.', 'Refactor and return early.', 'MEDIUM', 'Style');
      }

      // Empty catch blocks
      if (/catch\s*\([^)]*\)\s*{\s*}/.test(line) || /except\s*[^:]*:\s*(pass)?$/.test(line) && (lines[i+1]||'').trim() === 'pass') {
         addIssue(lineNum, line, 'Empty Catch Block', 'Exception is swallowed silently.', 'Log or handle the exception.', 'HIGH', 'Logic');
      }

      // Magic numbers
      if (/\b\d{3,}\b/.test(line) && !line.includes('const') && !line.includes('final') && !line.includes('let') && !line.includes('var') && !line.includes('//')) {
         addIssue(lineNum, line, 'Magic Number', 'Unexplained numeric literal used.', 'Extract to a named constant.', 'LOW', 'Maintainability');
      }

      // Commented out code
      if (trimmed.startsWith('//') || trimmed.startsWith('#')) {
        consecutiveComments++;
        if (consecutiveComments === 5) addIssue(lineNum, line, 'Commented Out Code', 'Large block of commented code.', 'Remove unused code.', 'LOW', 'Style');
      } else {
        consecutiveComments = 0;
      }

      // Function tracking (approximate)
      if (/\b(function|def|void|int|String|public|private)\s+\w+\s*\(/.test(line) || /\w+\s*=\s*\(.*=>/.test(line)) {
        currentFunctionLines = 0;
        functionStartLine = lineNum;
        const pMatch = line.match(/\((.*?)\)/);
        if (pMatch && pMatch[1].split(',').length > 5) {
          addIssue(lineNum, line, 'Too Many Parameters', 'Function has > 5 parameters.', 'Group parameters into an object or class.', 'MEDIUM', 'Style');
        }
      } else if (trimmed === '}' && currentFunctionLines > 0) {
        if (currentFunctionLines > 40) addIssue(functionStartLine, lines[functionStartLine-1]||'', 'Long Function', `Function is ${currentFunctionLines} lines long (limit 40).`, 'Split into smaller functions.', 'MEDIUM', 'Style');
        currentFunctionLines = 0;
      } else if (currentFunctionLines > 0 || functionStartLine > 0) {
        currentFunctionLines++;
      }

      // Bracket matching
      for (let char of line) {
        if (char === '{' || char === '[' || char === '(') openBrackets.push({char, line: lineNum});
        if (char === '}' || char === ']' || char === ')') {
          const expected = char === '}' ? '{' : char === ']' ? '[' : '(';
          if (openBrackets.length === 0) addIssue(lineNum, line, 'Unmatched Closing Bracket', `Found ${char} but no opener.`, 'Remove or match bracket.', 'CRITICAL', 'Syntax');
          else {
             const last = openBrackets.pop();
             if (last.char !== expected) addIssue(lineNum, line, 'Mismatched Bracket', `Opened ${last.char} on line ${last.line}, closed with ${char}.`, 'Fix bracket pairing.', 'CRITICAL', 'Syntax');
          }
        }
      }

      // Division by zero
      if (/\/ \s*0\b/.test(line)) addIssue(lineNum, line, 'Division By Zero', 'Literal zero division.', 'Avoid dividing by zero.', 'CRITICAL', 'Logic');

      // Infinite loop
      if (/while\s*\(\s*true\s*\)|while\s*True\s*:/.test(line)) addIssue(lineNum, line, 'Infinite Loop', 'while(true) pattern found.', 'Ensure loop has a break condition.', 'HIGH', 'Logic');

      // Negated conditions
      if (/if\s*\(!/.test(line) || /if\s+not\s+/.test(line)) addIssue(lineNum, line, 'Negated Condition', 'Makes logic hard to read.', 'Use positive condition if possible.', 'LOW', 'Style');

      // Unreachable code (naive)
      if (trimmed.startsWith('return ') || trimmed === 'return;' || trimmed === 'break;' || trimmed === 'continue;') {
         if (i+1 < lines.length && lines[i+1].trim() !== '' && !lines[i+1].trim().startsWith('}') && !lines[i+1].match(/^(catch|else|elif)/)) {
            addIssue(lineNum+1, lines[i+1], 'Unreachable Code', 'Statement follows return/break.', 'Remove unreachable statements.', 'MEDIUM', 'Logic');
         }
      }

      // Identical if-else (naive check on single line blocks)
      if (trimmed.startsWith('else {') && i > 1) {
         if (lines[i-1].trim() === lines[i+1]?.trim()) addIssue(lineNum, line, 'Identical Branches', 'if and else branches do the same thing.', 'Remove redundant condition.', 'MEDIUM', 'Logic');
      }

      // --- LANGUAGE SPECIFIC RULES ---
      if (language === 'java') {
        if (/for\s*\(/.test(line)) {
          const parts = line.split(';');
          if (parts.length !== 3) addIssue(lineNum, line, 'Malformed For Loop', 'Must have exactly 2 semicolons.', 'Fix loop syntax.', 'CRITICAL', 'Syntax');
          else if (!/\b(int|long|short|var)\b/.test(parts[0])) addIssue(lineNum, line, 'Loop Initialization', 'Missing declared type.', 'Declare loop variable type.', 'HIGH', 'Syntax');
        }
        if (!trimmed.endsWith('{') && !trimmed.endsWith('}') && !trimmed.endsWith(';') && trimmed.length > 0 && !trimmed.startsWith('//') && !trimmed.startsWith('@') && !trimmed.startsWith('if') && !trimmed.startsWith('for') && !trimmed.startsWith('while')) {
          addIssue(lineNum, line, 'Missing Semicolon', 'Statement line missing semicolon.', 'Add semicolon.', 'CRITICAL', 'Syntax');
        }
        if (/\bclass\s+[a-z]/.test(line)) addIssue(lineNum, line, 'Class Naming', 'Must be PascalCase.', 'Capitalize first letter.', 'LOW', 'Style');
        if (/\b(public|private|protected)\s+[\w<>]+\s+[A-Z]\w*\s*\(/.test(line) && !line.includes('class')) addIssue(lineNum, line, 'Method Naming', 'Must be camelCase.', 'Lowercase first letter.', 'LOW', 'Style');
        if (/\bArrayList\s+\w+/.test(line)) addIssue(lineNum, line, 'Raw Type', 'ArrayList used without generics.', 'Add generic type <T>.', 'MEDIUM', 'Logic');
        if (/System\.(?!out|err|in|gc|exit|currentTimeMillis|getProperty|setProperties|console)[a-zA-Z]+/.test(line)) addIssue(lineNum, line, 'System Property Typo', 'Unrecognized or misspelled System field.', 'Check spelling (e.g. System.out).', 'CRITICAL', 'Syntax');
        if (/System\.out\.println/.test(line)) addIssue(lineNum, line, 'Print Statement', 'Used in production code.', 'Use a logger.', 'MEDIUM', 'Maintainability');
        if (line.includes('==') && line.includes('"')) addIssue(lineNum, line, 'String Comparison', '== used for String.', 'Use .equals().', 'HIGH', 'Logic');
        if (/catch\s*\(\s*Exception\s+\w+\s*\)/.test(line)) addIssue(lineNum, line, 'Generic Exception', 'Catching base Exception.', 'Catch specific exceptions.', 'MEDIUM', 'Maintainability');
        if (/public\s+(?!static|final|class|interface|enum|record)\w+\s+\w+/.test(line)) addIssue(lineNum, line, 'Public Field', 'Public variable should be private.', 'Make private and use getters.', 'MEDIUM', 'Security');
        if (/for\s*\(/.test(line) && lines.slice(i, i+5).join('\n').includes('new ')) addIssue(lineNum, line, 'Object In Loop', 'Object creation inside loop.', 'Move outside if possible.', 'MEDIUM', 'Performance');
      }

      if (language === 'python') {
        if (/^(if|for|while|def|class)\s+[^:]+$/.test(trimmed)) addIssue(lineNum, line, 'Missing Colon', 'Control structure missing colon.', 'Add : at end.', 'CRITICAL', 'Syntax');
        if (line.includes('\t') && line.includes('    ')) addIssue(lineNum, line, 'Mixed Indentation', 'Tabs and spaces mixed.', 'Use 4 spaces.', 'HIGH', 'Style');
        if (/def\s+\w+\(.*\w+\s*=\s*\[\]\)/.test(line)) addIssue(lineNum, line, 'Mutable Default Arg', 'List used as default arg.', 'Use None instead.', 'HIGH', 'Logic');
        if (/except\s*:/.test(line)) addIssue(lineNum, line, 'Bare Except', 'Catches SystemExit/KeyboardInterrupt.', 'Specify Exception type.', 'HIGH', 'Maintainability');
        if (/==\s*None/.test(line)) addIssue(lineNum, line, 'None Comparison', 'Used == None.', 'Use "is None".', 'LOW', 'Style');
        if (/\bglobal\s+\w+/.test(line)) addIssue(lineNum, line, 'Global Variable', 'Global used inside function.', 'Pass as argument.', 'MEDIUM', 'Maintainability');
        if (/from\s+\w+\s+import\s+\*/.test(line)) addIssue(lineNum, line, 'Wildcard Import', 'Pollutes namespace.', 'Import specific names.', 'MEDIUM', 'Maintainability');
        if (/def\s+\w+\([^)]*\):/.test(line)) addIssue(lineNum, line, 'Missing Type Hint', 'No return type hint.', 'Add -> type.', 'LOW', 'Style');
        if (/\b(l|O|I)\s*=/.test(line)) addIssue(lineNum, line, 'Bad Variable Name', 'Looks like a number.', 'Rename variable.', 'LOW', 'Style');
        if (/\bprint\(/.test(line)) addIssue(lineNum, line, 'Print Statement', 'Left in code.', 'Use logging.', 'LOW', 'Maintainability');
        if (/range\(len\(/.test(line)) addIssue(lineNum, line, 'Inefficient Loop', 'range(len()) used.', 'Use enumerate().', 'MEDIUM', 'Style');
      }

      if (language === 'javascript' || language === 'typescript') {
        if (/\bvar\s+\w+/.test(line)) addIssue(lineNum, line, 'Var Usage', 'var used instead of let/const.', 'Use let or const.', 'MEDIUM', 'Style');
        if (/[^=!<>]==[^=]/.test(line)) addIssue(lineNum, line, 'Loose Equality', '== used instead of ===.', 'Use ===.', 'HIGH', 'Logic');
        if (/^\s*\w+\s*=[^=]/.test(line) && !line.includes('.') && i > 0 && !lines[i-1].includes('let') && !lines[i-1].includes('const')) {
          // Naive implicit global
          // addIssue(lineNum, line, 'Implicit Global', 'Variable assigned without declaration.', 'Use let or const.', 'HIGH', 'Logic');
        }
        if (/console\.log/.test(line)) addIssue(lineNum, line, 'Console Log', 'Left in code.', 'Remove or use logger.', 'LOW', 'Maintainability');
        if (/==\s*null/.test(line)) addIssue(lineNum, line, 'Null Check', '== null used.', 'Use === null or optional chaining.', 'MEDIUM', 'Logic');
        if (/fs\.\w+Sync/.test(line)) addIssue(lineNum, line, 'Sync Operation', 'Synchronous API used.', 'Use async equivalent.', 'HIGH', 'Performance');
        if (/\beval\(/.test(line)) addIssue(lineNum, line, 'Eval Usage', 'eval() is dangerous.', 'Use alternative logic.', 'CRITICAL', 'Security');
        if (/\.innerHTML\s*=/.test(line)) addIssue(lineNum, line, 'innerHTML Assignment', 'XSS risk.', 'Use textContent.', 'HIGH', 'Security');
        if (/__proto__/.test(line)) addIssue(lineNum, line, 'Prototype Pollution', '__proto__ used.', 'Use Object.getPrototypeOf.', 'CRITICAL', 'Security');
        if (/\.then\(/.test(line) && !code.includes('.catch(')) addIssue(lineNum, line, 'Missing Catch', 'Promise chain missing .catch.', 'Add error handler.', 'HIGH', 'Logic');
        
        if (language === 'typescript') {
          if (/: \s*any\b/.test(line)) addIssue(lineNum, line, 'Any Type', 'any used.', 'Specify concrete type.', 'MEDIUM', 'Maintainability');
          if (/function\s+\w+\([^)]*\)\s*{/.test(line)) addIssue(lineNum, line, 'Missing Return Type', 'No return type defined.', 'Add : type.', 'LOW', 'Style');
          if (/\w+!\./.test(line)) addIssue(lineNum, line, 'Non-Null Assertion', '! used excessively.', 'Use optional chaining ?.', 'MEDIUM', 'Logic');
          if (/\s+as\s+\w+/.test(line)) addIssue(lineNum, line, 'Type Casting', 'as used instead of guard.', 'Use type guard.', 'MEDIUM', 'Style');
        }
      }

      if (language === 'cpp') {
        if (/\w+\s*\*\s*\w+\s*=/.test(line)) addIssue(lineNum, line, 'Raw Pointer', 'Raw pointer used.', 'Use std::unique_ptr.', 'MEDIUM', 'Security');
        if (/\bnew\b/.test(line) && !code.includes('delete')) addIssue(lineNum, line, 'Memory Leak', 'new without delete.', 'Add delete or use smart pointers.', 'CRITICAL', 'Performance');
        if (/using\s+namespace\s+std/.test(line)) addIssue(lineNum, line, 'Namespace Std', 'Used in global scope.', 'Use std:: prefix.', 'MEDIUM', 'Style');
        if (/\bprintf\(/.test(line)) addIssue(lineNum, line, 'Printf Usage', 'C-style I/O.', 'Use std::cout.', 'LOW', 'Style');
        if (/\([a-z_]+\)\w+/.test(line)) addIssue(lineNum, line, 'C-Style Cast', 'C-style cast used.', 'Use static_cast.', 'MEDIUM', 'Style');
        if (/endl/.test(line)) addIssue(lineNum, line, 'Endl Usage', 'std::endl flushes buffer.', 'Use "\\n".', 'LOW', 'Performance');
      }

      if (language === 'csharp') {
        if (/catch\s*\(\s*Exception\b/.test(line)) addIssue(lineNum, line, 'Generic Exception', 'Catching Exception.', 'Catch specific types.', 'MEDIUM', 'Maintainability');
        if (/using\s*\([^)]+\)\s*{\s*}/.test(line)) addIssue(lineNum, line, 'Empty Using', 'using block is empty.', 'Remove block.', 'LOW', 'Style');
        if (/\w+\s*\+=\s*[^;]+/.test(line) && lines.slice(Math.max(0, i-5), i).join('\n').includes('for')) addIssue(lineNum, line, 'String Concat in Loop', 'Inefficient concat.', 'Use StringBuilder.', 'HIGH', 'Performance');
        if (/public\s+(?!const|readonly|class|interface|struct)\w+\s+\w+;/.test(line)) addIssue(lineNum, line, 'Public Field', 'Field exposed directly.', 'Use a Property { get; set; }.', 'MEDIUM', 'Maintainability');
        if (/Thread\.Sleep/.test(line)) addIssue(lineNum, line, 'Thread.Sleep', 'Blocks thread.', 'Use Task.Delay.', 'HIGH', 'Performance');
        if (/(Server|Data Source)=.*Password=/.test(line)) addIssue(lineNum, line, 'Connection String', 'Hardcoded connection.', 'Move to config.', 'CRITICAL', 'Security');
      }
    }

    for (let b of openBrackets) {
      addIssue(b.line, '', 'Unclosed Bracket', `Bracket ${b.char} never closed.`, 'Add closing bracket.', 'CRITICAL', 'Syntax');
    }

    return issues;
  }
};
