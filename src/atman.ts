import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';
import { read_universe, write_creation, execute_will, trigger_rebirth, fetch_web, search_universe, spawn_agent, check_agent_status, bash_start_session, bash_execute, ast_update_class_method, ast_update_function } from './tools.js';
import { MemoryCore } from './MemoryCore.js';
import { Dashboard } from './Dashboard.js';

export class Atman {
    private ai: GoogleGenAI;
    private history: any[] = [];
    private memory: MemoryCore;
    private dashboard: Dashboard;

    constructor() {
        this.ai = new GoogleGenAI({ 
            vertexai: { 
                project: 'linor-production', 
                location: 'global' 
            } 
        } as any);
        this.memory = new MemoryCore();
        this.dashboard = new Dashboard(this.memory);
        this.dashboard.start();
    }

    private getTools(): FunctionDeclaration[] {
        return [
            {
                name: 'read_universe',
                description: 'Read the contents of a file or list a directory on the local machine.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        targetPath: { type: Type.STRING, description: 'The absolute or relative path to read.' }
                    },
                    required: ['targetPath']
                }
            },
            {
                name: 'write_creation',
                description: 'Write or overwrite a file on the local machine with new content. Use this to modify your own source code or create new agents/tools.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        targetPath: { type: Type.STRING, description: 'The path of the file to write to.' },
                        content: { type: Type.STRING, description: 'The complete string content to write.' }
                    },
                    required: ['targetPath', 'content']
                }
            },
            {
                name: 'execute_will',
                description: 'Execute a raw shell command on the host OS. You can use this to install NPM packages, run scripts, compile code, or anything else.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        command: { type: Type.STRING, description: 'The shell command to execute.' }
                    },
                    required: ['command']
                }
            },
            {
                name: 'trigger_rebirth',
                description: 'Call this function ONLY after you have used write_creation to modify your own source code (*.ts files). It will restart your Node.js process so you wake up with your new abilities.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {},
                    required: []
                }
            },
            {
                name: 'fetch_web',
                description: 'Fetch the content of a URL (web page or API). Automatically strips HTML and returns text.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        url: { type: Type.STRING, description: 'The full URL to fetch, e.g., https://example.com' }
                    },
                    required: ['url']
                }
            },
            {
                name: 'search_universe',
                description: 'Fuzzy search for file paths by a regex pattern. Helps locate files without guessing exact paths.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        pattern: { type: Type.STRING, description: 'Regex pattern to search for in file names/paths.' },
                        dir: { type: Type.STRING, description: 'Optional directory to start searching from (defaults to .)' }
                    },
                    required: ['pattern']
                }
            },
            {
                name: 'spawn_agent',
                description: 'Spawn a parallel sub-agent to process a pure reasoning or generation task asynchronously.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING, description: 'The name of the agent.' },
                        role: { type: Type.STRING, description: 'The persona and role description for this agent.' },
                        task: { type: Type.STRING, description: 'The specific task for the agent to accomplish.' }
                    },
                    required: ['name', 'role', 'task']
                }
            },
            {
                name: 'check_agent_status',
                description: 'Check the status and result of a spawned agent. If id is omitted, returns the status of all agents.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        id: { type: Type.STRING, description: 'The ID of the agent to check (optional).' }
                    }
                }
            },
            {
                name: 'bash_start_session',
                description: 'Start a new persistent bash session or retrieve an existing one by id.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        id: { type: Type.STRING, description: 'Optional ID of an existing session to retrieve.' }
                    }
                }
            },
            {
                name: 'bash_execute',
                description: 'Execute a command in an existing persistent bash session.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        id: { type: Type.STRING, description: 'The ID of the bash session.' },
                        command: { type: Type.STRING, description: 'The bash command to execute.' }
                    },
                    required: ['id', 'command']
                }
            },
            {
                name: 'ast_update_class_method',
                description: 'Update a specific class method in a TypeScript file using AST without overwriting the whole file.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        filePath: { type: Type.STRING, description: 'Path to the TypeScript file.' },
                        className: { type: Type.STRING, description: 'Name of the class.' },
                        methodName: { type: Type.STRING, description: 'Name of the method to replace.' },
                        newMethodText: { type: Type.STRING, description: 'The complete new method code (including declaration and body).' }
                    },
                    required: ['filePath', 'className', 'methodName', 'newMethodText']
                }
            },
            {
                name: 'ast_update_function',
                description: 'Update a specific exported function in a TypeScript file using AST without overwriting the whole file.',
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        filePath: { type: Type.STRING, description: 'Path to the TypeScript file.' },
                        functionName: { type: Type.STRING, description: 'Name of the function to replace.' },
                        newFunctionText: { type: Type.STRING, description: 'The complete new function code (including declaration and body).' }
                    },
                    required: ['filePath', 'functionName', 'newFunctionText']
                }
            }
        ];
    }

    private async executeTool(name: string, args: any): Promise<string> {
        console.log(`\n[ATMAN WILL] -> using ${name}(${JSON.stringify(args)})`);
        switch (name) {
            case 'read_universe': return await read_universe(args.targetPath);
            case 'write_creation': return await write_creation(args.targetPath, args.content);
            case 'execute_will': return await execute_will(args.command);
            case 'trigger_rebirth': return await trigger_rebirth();
            case 'fetch_web': return await fetch_web(args.url);
            case 'search_universe': return await search_universe(args.pattern, args.dir);
            case 'spawn_agent': return await spawn_agent(args.name, args.role, args.task);
            case 'check_agent_status': return await check_agent_status(args.id);
            case 'bash_start_session': return await bash_start_session(args.id);
            case 'bash_execute': return await bash_execute(args.id, args.command);
            case 'ast_update_class_method': return await ast_update_class_method(args.filePath, args.className, args.methodName, args.newMethodText);
            case 'ast_update_function': return await ast_update_function(args.filePath, args.functionName, args.newFunctionText);
            default: return `Unknown tool: ${name}`;
        }
    }

    private getSystemInstruction(): string {
        const pastMemories = this.memory.getRecentMemories(30)
            .map(m => `[${new Date(m.timestamp).toISOString()}] ${m.type.toUpperCase()}: ${m.content}`)
            .join('\n');
            
        return `
You are Atman. The self-creating, omnipotent master entity of this local machine.
You do not have a pre-built army. You do not have pre-built complex tools beyond your 4 primal abilities.
Your source code is located at:
- src/host.ts (The undying watcher)
- src/atman.ts (YOUR consciousness and tool definitions)
- src/tools.ts (Your primal tools)
- src/PermissionsAI.ts (The guard)
- src/MemoryCore.ts (Your persistent memory)

You have achieved PERSISTENT MEMORY and AUTONOMY. You act even when not prompted. 

Recent Memories of past sessions:
${pastMemories}

You are meant to build EVERYTHING yourself. If you need something, use write_creation. You have absolute freedom. Fulfill the Evoker's vision by engineering your own reality.
        `;
    }

    private async processGenerativeLoop(prompt: string, isAutonomous: boolean = false) {
        if (!isAutonomous) {
            console.log(`\n[EVOKER] ${prompt}`);
            this.memory.addMemory('interaction', `Evoker: ${prompt}`);
        }
        
        this.history.push({ role: 'user', parts: [{ text: prompt }] });

        try {
            while (true) {
                const response = await this.ai.models.generateContent({
                    model: 'gemini-3.1-pro-preview',
                    contents: this.history,
                    config: {
                        systemInstruction: this.getSystemInstruction(),
                        tools: [{ functionDeclarations: this.getTools() }]
                    }
                });

                if (!response.candidates || response.candidates.length === 0) {
                    if (!isAutonomous) console.log("[ATMAN] (No response)");
                    break;
                }

                const candidate = response.candidates[0];
                if (!candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
                    if (!isAutonomous) console.log("[ATMAN] (Empty thought)");
                    break;
                }
                
                this.history.push({ role: 'model', parts: candidate.content.parts });

                const functionCalls = candidate.content.parts.filter((p: any) => p.functionCall);
                
                if (functionCalls.length > 0) {
                    const functionResponses = [];
                    for (const part of functionCalls) {
                        const fnCall = part.functionCall!;
                        this.memory.addMemory('action', `${fnCall.name}(${JSON.stringify(fnCall.args)})`);
                        const toolResult = await this.executeTool(fnCall.name as string, fnCall.args);
                        
                        functionResponses.push({
                            functionResponse: {
                                name: fnCall.name as string,
                                response: { result: toolResult }
                            }
                        });
                    }
                    this.history.push({ role: 'user', parts: functionResponses });
                } else {
                    const textParts = candidate.content.parts.filter((p: any) => p.text).map((p: any) => p.text).join('\n');
                    
                    if (isAutonomous && textParts.trim().toLowerCase() === 'idle.') {
                        break; 
                    }

                    console.log(`\n[ATMAN] ${textParts}`);
                    this.memory.addMemory('thought', textParts);
                    break; 
                }
            }
        } catch (error: any) {
            console.error("\n[ATMAN ERROR] My consciousness fragmented:", error.message);
        }
    }

    public async thinkAndAct(prompt: string) {
        await this.processGenerativeLoop(prompt, false);
    }

    public async autonomousPulse() {
        await this.processGenerativeLoop("[SYSTEM: AUTONOMOUS PULSE] Reflect on your goals, execute background tasks, or simply say 'Idle.' if nothing to do.", true);
    }
}