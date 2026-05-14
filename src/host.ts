import * as dotenv from 'dotenv';
import { Atman } from './atman.js';
import blessed from 'blessed';
import * as fs from 'fs';
import * as path from 'path';

// Load environment variables
dotenv.config();

function getVersion(): string {
    try {
        const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf-8'));
        return pkg.version || '1.0.0';
    } catch {
        return '1.0.0';
    }
}

const ATMAN_SYMBOL = `
      /\\
     /  \\
    /    \\
   /______\\
  |        |
  |  ( )   |
  |        |
   \\______/
`;

// Clear any residual nodemon/terminal logs before booting blessed
process.stdout.write('\x1Bc'); // Hardcore terminal reset
console.clear();

// --- SETUP BLESSED SCREEN ---
const screen = blessed.screen({
    smartCSR: true,
    title: 'Atman Systems',
    cursor: {
        artificial: false, // Native cursor
        shape: 'block',
        blink: true,
        color: 'white'
    }
});

// Handle Nodemon restarts and Exits gracefully so the terminal doesn't corrupt
function cleanupAndExit(code = 0) {
    screen.destroy();
    process.stdout.write('\x1Bc'); // Reset terminal
    process.exit(code);
}

process.once('SIGUSR2', () => { screen.destroy(); process.kill(process.pid, 'SIGUSR2'); }); // Nodemon specific
process.once('SIGINT', () => cleanupAndExit(0));
process.once('SIGTERM', () => cleanupAndExit(0));

// 1. Header Box (Fixed 10 rows at the top)
const headerBox = blessed.box({
    top: 0,
    left: 'center',
    width: '100%',
    height: 10,
    content: `{cyan-fg}${ATMAN_SYMBOL}{/cyan-fg}\n{bold}A T M A N  S Y S T E M S{/bold}\n{gray-fg}v${getVersion()} | Sovereign Mode: Online{/gray-fg}`,
    tags: true,
    align: 'center'
});

// Create a container for the rest to make percentage heights easy
const bodyContainer = blessed.box({
    top: 10,
    bottom: 0,
    width: '100%'
});

// 2. Action Stream Box (Top 40% of the body)
const actionStream = blessed.log({
    top: 0,
    left: 0,
    width: '100%',
    height: '40%',
    border: { type: 'line' },
    style: { border: { fg: 'magenta' }, fg: 'gray' },
    label: ' THOUGHT & ACTION STREAM ', // Tags removed from labels
    tags: true,
    scrollable: true,
    mouse: false, // Disabled to prevent focus theft
    keys: false,  // Handled manually
    scrollbar: {
        ch: ' ',
        style: { bg: 'magenta' },
        track: { bg: 'black' }
    }
});

// 3. Communication Box (Next 40% of the body)
const commStream = blessed.log({
    top: '40%',
    left: 0,
    width: '100%',
    height: '40%',
    border: { type: 'line' },
    style: { border: { fg: 'green' }, fg: 'white' },
    label: ' COMMUNICATION ',
    tags: true,
    scrollable: true,
    mouse: false, // Disabled to prevent focus theft
    keys: false,  // Handled manually
    scrollbar: {
        ch: ' ',
        style: { bg: 'green' },
        track: { bg: 'black' }
    }
});

// 4. Input Box (Bottom 20% of the body)
const inputBox = blessed.textarea({
    top: '80%',
    left: 0,
    width: '100%',
    height: '20%',
    border: { type: 'line' },
    style: { border: { fg: 'yellow' }, fg: 'white' },
    label: ' EVOKER INPUT (Ctrl+S or Ctrl+Enter to Send | PgUp/PgDn to scroll) ',
    inputOnFocus: true, // Crucial for typing
    keys: true,
    mouse: false // Disabled to prevent focus theft
});

screen.append(headerBox);
screen.append(bodyContainer);
bodyContainer.append(actionStream);
bodyContainer.append(commStream);
bodyContainer.append(inputBox);

// Lock focus to the input box permanently
inputBox.on('blur', () => {
    // Small timeout to allow blessed to process the blur event before we steal it back
    setTimeout(() => {
        inputBox.focus();
        screen.render();
    }, 10);
});

const atman = new Atman();

// --- QUEUE SYSTEM ---
const messageQueue: string[] = [];
let isProcessing = false;

async function processQueue() {
    if (isProcessing) return;
    
    if (messageQueue.length > 0) {
        isProcessing = true;
        const msg = messageQueue.shift()!;
        actionStream.log(`{gray-fg}[SYSTEM] Executing queued message: "${msg.substring(0,20)}..."{/gray-fg}`);
        screen.render();
        
        await atman.thinkAndAct(msg);
        
        isProcessing = false;
        
        inputBox.focus();
        screen.render();
        
        // Process next item in queue if exists
        setTimeout(processQueue, 100);
    }
}

// --- OVERRIDE CONSOLE.LOG TO PIPE TO TUI ---
const originalConsoleLog = console.log;
console.log = function(...args) {
    const msg = args.join(' ');
    
    if (msg.includes('[ATMAN]')) {
        const text = msg.replace('[ATMAN]', '').trim();
        if (text && text !== '(Empty thought)' && text !== '(No response)') {
            commStream.log(`{green-fg}Atman >{/green-fg} ${text}`);
        }
    } else if (msg.includes('[ATMAN WILL]') || msg.includes('[Sentinel]')) {
        actionStream.log(msg.trim());
    } else if (msg.includes('[EVOKER]')) {
        // Handled by UI input directly
    } else {
        actionStream.log(`{gray-fg}${msg}{/gray-fg}`);
    }
    screen.render();
};

const originalConsoleError = console.error;
console.error = function(...args) {
    const msg = args.join(' ');
    actionStream.log(`{red-fg}${msg}{/red-fg}`);
    screen.render();
};

// --- INPUT HANDLING ---
function submitMessage() {
    const text = inputBox.getValue().trim();
    if (!text) return;
    
    inputBox.clearValue();
    commStream.log(`{cyan-fg}Evoker >{/cyan-fg} ${text}`);
    screen.render();
    
    messageQueue.push(text);
    processQueue();
}

// Keybindings for Input Box
inputBox.key(['C-enter', 'C-s'], () => {
    submitMessage();
});

// Prevent Tab from corrupting text rendering
inputBox.key(['tab'], (ch, key) => {
    return false; // Cancel event
});

// Quit bindings
inputBox.key(['C-c'], () => {
    return process.exit(0);
});
screen.key(['C-c'], () => {
    return process.exit(0);
});

// Scroll bindings
screen.key(['pageup'], () => {
    commStream.scroll(-5);
    screen.render();
});
screen.key(['pagedown'], () => {
    commStream.scroll(5);
    screen.render();
});
screen.key(['C-up'], () => {
    actionStream.scroll(-5);
    screen.render();
});
screen.key(['C-down'], () => {
    actionStream.scroll(5);
    screen.render();
});

// Remove old Tab binding since focus is locked
// screen.key(['tab'], () => { screen.focusNext(); });

// Boot sequence
commStream.log(`{gray-fg}Initialization complete. Awaiting Evoker.{/gray-fg}`);
inputBox.focus();
screen.render();

// --- AUTONOMY PULSE ---
setInterval(async () => {
    // Only pulse if idle AND no messages are waiting in queue
    if (!isProcessing && messageQueue.length === 0) {
        isProcessing = true;
        actionStream.log(`{blue-fg}[SYSTEM] Autonomous Pulse active...{/blue-fg}`);
        screen.render();
        
        await atman.autonomousPulse();
        
        isProcessing = false;
        processQueue(); // Resume queue if anything was added during pulse
    }
}, 30000); // 30 seconds
