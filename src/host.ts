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

// --- SETUP BLESSED SCREEN ---
const screen = blessed.screen({
    smartCSR: true,
    title: 'Atman Systems',
    cursor: {
        artificial: true,
        shape: 'block',
        blink: true,
        color: 'white'
    }
});

// 1. Header Box (Static)
const headerBox = blessed.box({
    top: 0,
    left: 'center',
    width: '100%',
    height: 12,
    content: `{cyan-fg}${ATMAN_SYMBOL}{/cyan-fg}\n{bold}A T M A N  S Y S T E M S{/bold}\n{gray-fg}v${getVersion()} | Sovereign Mode: Online{/gray-fg}`,
    tags: true,
    align: 'center'
});

// 2. Action Stream Box (Scrollable logs for tools and actions)
const actionStream = blessed.log({
    top: 12,
    left: 0,
    width: '100%',
    height: '35%',
    border: { type: 'line' },
    style: { border: { fg: 'magenta' }, fg: 'gray' },
    label: ' {magenta-fg}{bold}THOUGHT & ACTION STREAM{/bold}{/magenta-fg} ',
    tags: true,
    scrollable: true,
    mouse: true,
    keys: true,
    scrollbar: {
        ch: ' ',
        style: { bg: 'magenta' },
        track: { bg: 'black' }
    }
});

// 3. Communication Box (Scrollable logs for direct speech)
const commStream = blessed.log({
    top: '47%+12', // Just below action stream
    left: 0,
    width: '100%',
    height: '35%',
    border: { type: 'line' },
    style: { border: { fg: 'green' }, fg: 'white' },
    label: ' {green-fg}{bold}COMMUNICATION{/bold}{/green-fg} ',
    tags: true,
    scrollable: true,
    mouse: true,
    keys: true,
    scrollbar: {
        ch: ' ',
        style: { bg: 'green' },
        track: { bg: 'black' }
    }
});

// 4. Input Box (Multi-line text area)
const inputBox = blessed.textarea({
    bottom: 0,
    left: 0,
    width: '100%',
    height: '18%', // Remaining space
    border: { type: 'line' },
    style: { border: { fg: 'yellow' }, fg: 'white' },
    label: ' {yellow-fg}{bold}EVOKER INPUT (Ctrl+Enter or Ctrl+S to Send){/bold}{/yellow-fg} ',
    inputOnFocus: true,
    keys: true,
    mouse: true
});

screen.append(headerBox);
screen.append(actionStream);
screen.append(commStream);
screen.append(inputBox);

const atman = new Atman();

// --- QUEUE SYSTEM ---
const messageQueue: string[] = [];
let isProcessing = false;

async function processQueue() {
    if (isProcessing) return;
    
    if (messageQueue.length > 0) {
        isProcessing = true;
        const msg = messageQueue.shift()!;
        actionStream.log(`{gray-fg}[SYSTEM] Executing queued message...{/gray-fg}`);
        screen.render();
        
        await atman.thinkAndAct(msg);
        
        isProcessing = false;
        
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

// Quit bindings
screen.key(['C-c'], () => {
    return process.exit(0);
});

// Focus bindings
screen.key(['tab'], () => {
    screen.focusNext();
});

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
