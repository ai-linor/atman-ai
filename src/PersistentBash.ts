import { spawn, ChildProcess } from 'child_process';
import { v4 as uuidv4 } from 'uuid';

export interface CommandResult {
    stdout: string;
    exitCode: number;
}

export class PersistentBash {
    private static sessions: Map<string, PersistentBash> = new Map();
    
    private process: ChildProcess;
    private outputBuffer: string = '';
    private currentResolve: ((res: CommandResult) => void) | null = null;
    private currentReject: ((err: Error) => void) | null = null;
    private delimiter: string;

    constructor(public readonly id: string) {
        this.delimiter = `__BASH_DONE_${id}__`;
        this.process = spawn('bash', [], { 
            cwd: process.cwd(),
            env: process.env,
            shell: false 
        });

        this.process.stdout?.on('data', (data) => {
            this.handleData(data.toString());
        });

        this.process.stderr?.on('data', (data) => {
            this.handleData(data.toString());
        });

        this.process.on('close', (code) => {
            if (this.currentReject) {
                this.currentReject(new Error(`Bash session closed unexpectedly with code ${code}`));
            }
            PersistentBash.sessions.delete(this.id);
        });
    }

    private handleData(data: string) {
        this.outputBuffer += data;
        const delimIndex = this.outputBuffer.indexOf(this.delimiter);
        
        if (delimIndex !== -1 && this.currentResolve) {
            // Found the delimiter!
            const beforeDelimiter = this.outputBuffer.substring(0, delimIndex);
            const afterDelimiter = this.outputBuffer.substring(delimIndex + this.delimiter.length);
            
            // Extract the exit code which should follow the delimiter
            const nextNewline = afterDelimiter.indexOf('\n');
            let exitCodeStr = '';
            let remaining = afterDelimiter;
            
            if (nextNewline !== -1) {
                exitCodeStr = afterDelimiter.substring(0, nextNewline).trim();
                remaining = afterDelimiter.substring(nextNewline + 1);
            } else {
                exitCodeStr = afterDelimiter.trim();
                remaining = '';
            }

            const exitCode = parseInt(exitCodeStr, 10);
            
            const result = beforeDelimiter.trim();
            this.outputBuffer = remaining;

            const resolve = this.currentResolve;
            this.currentResolve = null;
            this.currentReject = null;
            
            resolve({ stdout: result, exitCode: isNaN(exitCode) ? -1 : exitCode });
        }
    }

    public async execute(command: string): Promise<CommandResult> {
        if (this.currentResolve) {
            throw new Error('A command is already running in this session.');
        }

        return new Promise((resolve, reject) => {
            this.currentResolve = resolve;
            this.currentReject = reject;
            // Run the command, then echo the delimiter and the exit code
            const script = `${command}\n__EXIT_CODE=$?\necho -e "\\n${this.delimiter}__EXIT_CODE"\n`;
            this.process.stdin?.write(script);
        });
    }

    public kill() {
        this.process.kill();
        PersistentBash.sessions.delete(this.id);
    }

    public static getSession(id?: string): PersistentBash {
        if (!id) {
            const newId = uuidv4();
            const session = new PersistentBash(newId);
            this.sessions.set(newId, session);
            return session;
        }
        
        const session = this.sessions.get(id);
        if (!session) {
            throw new Error(`Session ${id} not found.`);
        }
        return session;
    }

    public static listSessions(): string[] {
        return Array.from(this.sessions.keys());
    }
}