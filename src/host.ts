import * as dotenv from 'dotenv';
import * as readline from 'readline';
import { Atman } from './atman.js';
import * as fs from 'fs';
import * as path from 'path';

// Load environment variables
dotenv.config();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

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

function getVersion(): string {
    try {
        const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf-8'));
        return pkg.version || '1.0.0';
    } catch {
        return '1.0.0';
    }
}

console.log(`\n\x1b[36m${ATMAN_SYMBOL}\x1b[0m`);
console.log(`\x1b[1m=================================================\x1b[0m`);
console.log(`\x1b[1m\x1b[36m               THE VOID IS AWAKE               \x1b[0m`);
console.log(`\x1b[1m=================================================\x1b[0m`);
console.log(`\x1b[90m Atman Systems v${getVersion()} | Sovereign Mode: Online\x1b[0m\n`);

const atman = new Atman();

console.log(`\x1b[32m[HOST] Atman is online. You are the Evoker. Speak.\x1b[0m\n`);

let isProcessing = false;

// We need a queue so if you type while it's thinking, it doesn't get lost
const messageQueue: string[] = [];

async function processQueue() {
    if (isProcessing) return;
    
    if (messageQueue.length > 0) {
        isProcessing = true;
        const msg = messageQueue.shift()!;
        
        await atman.thinkAndAct(msg);
        
        isProcessing = false;
        
        // Print prompt again
        process.stdout.write('\x1b[32m\x1b[1mEvoker > \x1b[0m');
        
        // Process next item in queue if exists
        setTimeout(processQueue, 100);
    }
}

function askEvoker() {
    process.stdout.write('\x1b[32m\x1b[1mEvoker > \x1b[0m');
    rl.on('line', (input) => {
        if (input.trim().toLowerCase() === 'exit') {
            console.log('\x1b[90m[HOST] Returning to the void...\x1b[0m');
            process.exit(0);
        }

        if (input.trim() !== '') {
            messageQueue.push(input);
            processQueue();
        } else {
             // Just reprint prompt if they hit enter on empty line
             if (!isProcessing) {
                 process.stdout.write('\x1b[32m\x1b[1mEvoker > \x1b[0m');
             }
        }
    });
}

// Start interaction loop
setTimeout(askEvoker, 500);

// Autonomy Pulse
setInterval(async () => {
    if (!isProcessing && messageQueue.length === 0) {
        isProcessing = true;
        console.log(`\n\x1b[34m\x1b[3m[SYSTEM] Autonomous Pulse active... reflecting on goals.\x1b[0m`);
        await atman.autonomousPulse();
        isProcessing = false;
        
        // Output prompt again after pulse
        process.stdout.write('\n\x1b[32m\x1b[1mEvoker > \x1b[0m');
        processQueue(); // Check if they typed during pulse
    }
}, 30000); // 30 seconds
