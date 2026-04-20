// ============================================================
// NEURAL FORGE — CODE EXPLAINER ENGINE
// ============================================================

export const ExplainerEngine = {
  generateExplanation(code) {
    const lines = code.split('\n');
    
    // --- Parse structures ---
    const functions = [];
    const classes = [];
    const variables = [];
    let hasRecursion = false;
    let hasLoops = false;
    let hasArrayOps = false;
    let isSingleton = false;
    let isObserver = false;
    
    lines.forEach((line, i) => {
      // Classes
      const clsMatch = line.match(/\bclass\s+([A-Za-z0-9_]+)/);
      if (clsMatch) classes.push({ name: clsMatch[1], line: i + 1 });
      
      // Functions / Methods
      const fnMatch = line.match(/\b(?:function|def|void|int|String|public|private)\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)/) || line.match(/(?:const|let|var)\s+([A-Za-z0-9_]+)\s*=\s*(?:async\s*)?\(([^)]*)\)\s*=>/);
      if (fnMatch) {
        functions.push({ name: fnMatch[1], args: fnMatch[2], line: i + 1 });
      }
      
      // Variables
      const varMatch = line.match(/\b(?:const|let|var|int|String|float|double)\s+([A-Za-z0-9_]+)\s*=/);
      if (varMatch && !varMatch[1].match(/^(i|j|k)$/)) {
        variables.push({ name: varMatch[1], line: i + 1 });
      }

      if (/\b(for|while)\b/.test(line)) hasLoops = true;
      if (/\.map\(|\.filter\(|\.reduce\(|\[\]/.test(line)) hasArrayOps = true;
      if (/getInstance\s*\(/.test(line)) isSingleton = true;
      if (/\b(notify|subscribe|addListener|observer)\b/i.test(line)) isObserver = true;
    });

    functions.forEach(f => {
      if (code.includes(`${f.name}(`)) hasRecursion = true;
    });

    // --- Generate Sections ---
    
    // 1. OVERVIEW
    let overview = `This code appears to be a ${classes.length > 0 ? 'class-based' : 'script-based'} program that processes data and performs logical operations. `;
    if (functions.length > 0) {
      overview += `It relies on ${functions.length} distinct functions to modularize its behavior. `;
    }
    if (hasArrayOps) {
      overview += `A key part of its purpose is handling and manipulating collections or arrays of data.`;
    } else if (hasLoops) {
      overview += `It executes repetitive tasks over sequences using loops.`;
    } else {
      overview += `It seems to execute sequentially without major loop structures.`;
    }

    // 2. STRUCTURE BREAKDOWN
    let structure = '';
    if (classes.length > 0) {
      structure += `**Classes:**\n`;
      classes.forEach(c => {
        structure += `- \`${c.name}\`: A blueprint for creating objects and managing related state.\n`;
      });
      structure += `\n`;
    }
    structure += `**Functions:**\n`;
    if (functions.length === 0) structure += `- No standalone functions detected.\n`;
    functions.forEach(f => {
      const args = f.args.trim() ? f.args : 'no inputs';
      structure += `- \`${f.name}\`: Takes \`${args}\` as parameters. Processes these inputs to return a result or modify state.\n`;
    });

    // 3. EXECUTION FLOW
    let flow = `First, the program initializes by setting up any imported modules and global definitions. `;
    if (classes.length > 0) flow += `Then, it defines its core data structures via classes. `;
    if (functions.length > 0) flow += `When executed, it likely begins by invoking a main entry point or event listener. It calls functions sequentially, passing data between them. `;
    if (hasLoops) flow += `During execution, it loops through specific datasets, processing items one by one. `;
    if (hasRecursion) flow += `It uses recursion, meaning a function calls itself to break down a complex problem into smaller chunks. `;
    flow += `Finally, it outputs the result to the console, DOM, or returns it to the caller.`;

    // 4. VARIABLES AND DATA
    let vars = '';
    const uniqueVars = [...new Set(variables.map(v => v.name))].slice(0, 10);
    if (uniqueVars.length === 0) vars = `No major explicitly declared state variables detected.`;
    uniqueVars.forEach(v => {
      vars += `- \`${v}\`: Holds runtime data essential for tracking state or intermediate calculations.\n`;
    });

    // 5. ALGORITHMS AND PATTERNS
    let patterns = '';
    if (hasRecursion) patterns += `- **Recursion**: A function calls itself. Watch out for stack overflow if the base case is missing.\n`;
    if (isSingleton) patterns += `- **Singleton Pattern**: Ensures a class has only one instance and provides a global point of access to it.\n`;
    if (isObserver) patterns += `- **Observer Pattern**: Sets up a one-to-many dependency where objects are notified of state changes automatically.\n`;
    if (hasLoops && hasArrayOps) patterns += `- **Iterative Processing**: Uses loops and array methods (O(n) complexity) to traverse data.\n`;
    if (!patterns) patterns = `No advanced structural patterns or complex algorithms explicitly detected. It uses straightforward sequential execution.`;

    // 6. WHAT COULD GO WRONG
    let risks = '';
    if (hasRecursion) risks += `- **Infinite Recursion**: If the base case is not met, the program will crash with a stack overflow.\n`;
    if (hasLoops) risks += `- **Infinite Loops**: If the loop counter or condition is never updated properly, it will freeze the application.\n`;
    if (uniqueVars.length > 5) risks += `- **State Corruption**: With many variables tracking state, unexpected mutations might lead to logic errors.\n`;
    if (code.includes('null') || code.includes('undefined')) risks += `- **Null Reference Errors**: If data is expected but turns out to be null or undefined, attempting to access properties on it will crash the execution.\n`;
    if (!risks) risks = `- **Edge Cases**: Unhandled edge cases (like empty arrays or missing inputs) might cause unexpected behavior.`;

    return { overview, structure, flow, vars, patterns, risks };
  }
};
