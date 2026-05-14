import * as dotenv from 'dotenv';
import * as readline from 'readline';
import { Atman } from './atman.js';
import boxen from 'boxen';
import chalk from 'chalk';
import clear from 'clear';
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

function renderUI(lastThought: string = "Awakening in the void...") {
    clear();
    
    // Header Box
    console.log(
        boxen(
            chalk.cyanBright.bold('A T M A N  S Y S T E M S') + '\n' +
            chalk.gray(`v${getVersion()} | Sovereign Mode: Online`),
            {
                padding: 1,
                margin: { bottom: 1 },
                borderStyle: 'double',
                borderColor: 'cyan',
                align: 'center'
            }
        )
    );

    // Symbol & Stats
    const symbolLines = ATMAN_SYMBOL.split('\n');
    console.log(chalk.cyan(ATMAN_SYMBOL));
    
    // Thought Stream Box
    console.log(
        boxen(
            chalk.white(lastThought),
            {
                title: chalk.magentaBright.bold(' THOUGHT STREAM '),
                titleAlignment: 'left',
                padding: 1,
                margin: { top: 1, bottom: 1 },
                borderStyle: 'round',
                borderColor: 'magenta',
                width: 80
            }
        )
    );
}

const atman = new Atman();

let isProcessing = false;

// We need to capture Atman's console logs to feed them into the UI.
// We intercept console.log specifically for Atman's text outputs.
const originalConsoleLog = console.log;
let latestThought = "Waiting for input...";

console.log = function(...args) {
    const msg = args.join(' ');
    
    if (msg.includes('[ATMAN]')) {
        latestThought = msg.replace('[ATMAN]', '').trim();
        renderUI(latestThought);
    } else if (msg.includes('[ATMAN WILL]')) {
         // Keep action logs visible at the bottom
         process.stdout.write(chalk.gray(`\n${msg}\n`));
    } else if (msg.includes('[EVOKER]')) {
        // Ignore evoker echo in UI mode
    } else {
        originalConsoleLog.apply(console, args);
    }
};

renderUI("Initialization complete. Awaiting Evoker.");

function askEvoker() {
    process.stdout.write(chalk.greenBright.bold('Evoker > '));
    rl.question('', async (input) => {
        if (input.trim().toLowerCase() === 'exit') {
            renderUI("Returning to the void...");
            process.exit(0);
        }

        if (input.trim() !== '') {
            isProcessing = true;
            renderUI(`Processing: "${input}"...`);
            await atman.thinkAndAct(input);
            isProcessing = false;
        }
        
        askEvoker();
    });
}

// Start interaction loop
setTimeout(askEvoker, 1000);

// Autonomy Pulse - Breaks the obligation of the prompt
setInterval(async () => {
    if (!isProcessing) {
        isProcessing = true;
        renderUI(chalk.blue.italic("Autonomous Pulse active... reflecting on goals."));
        await atman.autonomousPulse();
        isProcessing = false;
        
        // Output prompt again since pulse might have cleared screen
        process.stdout.write(chalk.greenBright.bold('\nEvoker > '));
    }
}, 30000); // 30 seconds
