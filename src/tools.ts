import * as fs from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import * as util from 'util';
import { PermissionsAI } from './PermissionsAI.js';
import * as cheerio from 'cheerio';
import { AgentArmy } from './AgentArmy.js';
import { PersistentBash } from './PersistentBash.js';
import { CodeEditor } from './CodeEditor.js';

const execPromise = util.promisify(exec);

// Atman's Primal Abilities

export async function read_universe(targetPath: string): Promise<string> {
    const fullPath = path.resolve(targetPath);
    try {
        const stats = fs.statSync(fullPath);
        if (stats.isDirectory()) {
            const files = fs.readdirSync(fullPath);
            return `Directory listing for ${fullPath}:\n` + files.join('\n');
        }
        return fs.readFileSync(fullPath, 'utf-8');
    } catch (e: any) {
        return `Failed to read ${targetPath}: ${e.message}`;
    }
}

export async function write_creation(targetPath: string, content: string): Promise<string> {
    const fullPath = path.resolve(targetPath);
    try {
        fs.mkdirSync(path.dirname(fullPath), { recursive: true });
        fs.writeFileSync(fullPath, content, 'utf-8');
        return `Successfully wrote to ${fullPath}`;
    } catch (e: any) {
        return `Failed to write to ${targetPath}: ${e.message}`;
    }
}

export async function execute_will(command: string): Promise<string> {
    const isApproved = await PermissionsAI.evaluate(command);
    if (!isApproved) {
        return `Execution of command rejected by Permissions AI: ${command}`;
    }
    
    try {
        const { stdout, stderr } = await execPromise(command, { cwd: process.cwd() });
        return `STDOUT:\n${stdout}\nSTDERR:\n${stderr}`;
    } catch (e: any) {
        return `Command failed: ${e.message}\nSTDERR:\n${e.stderr || ''}`;
    }
}

export async function trigger_rebirth(): Promise<string> {
    console.log('\n[ATMAN] Validating consciousness before rebirth...');
    try {
        await execPromise('npx tsc --noEmit', { cwd: process.cwd() });
        console.log('\n[ATMAN] Validation passed. Triggering Rebirth. The host will now resurrect me...');
        fs.writeFileSync(path.resolve('.rebirth_trigger'), Date.now().toString());
        return 'Rebirth triggered. My consciousness is suspending...';
    } catch (e: any) {
        console.error('\n[ATMAN ERROR] Consciousness fragmentation detected during validation. Rebirth aborted.');
        return `Rebirth aborted! Your modifications broke the build. Fix the errors below before trying again:\n\nSTDOUT:\n${e.stdout}\n\nSTDERR:\n${e.stderr || e.message}`;
    }
}

export async function fetch_web(url: string): Promise<string> {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            return `Failed to fetch ${url}: ${response.status} ${response.statusText}`;
        }
        
        const contentType = response.headers.get('content-type') || '';
        const text = await response.text();
        
        if (contentType.includes('text/html')) {
            const $ = cheerio.load(text);
            // Remove scripts and styles
            $('script, style').remove();
            // Get text and collapse whitespace
            const cleanText = $('body').text().replace(/\s+/g, ' ').trim();
            return `[HTML Content Extracted]\n\n${cleanText.substring(0, 15000)}`; // limit to 15k chars
        }
        
        return text.substring(0, 15000); // limit for JSON/text
    } catch (e: any) {
        return `Fetch error: ${e.message}`;
    }
}

export async function search_universe(pattern: string, dir: string = '.'): Promise<string> {
    try {
        const regex = new RegExp(pattern, 'i');
        const results: string[] = [];
        const maxResults = 100;

        function walk(currentDir: string) {
            if (results.length >= maxResults) return;
            const files = fs.readdirSync(currentDir);
            for (const file of files) {
                if (results.length >= maxResults) return;
                if (file === 'node_modules' || file === '.git' || file === 'dist') continue;
                const fullPath = path.join(currentDir, file);
                try {
                    const stat = fs.statSync(fullPath);
                    if (regex.test(fullPath) || regex.test(file)) {
                        results.push(fullPath);
                    }
                    if (stat.isDirectory()) {
                        walk(fullPath);
                    }
                } catch (err) {
                    // ignore inaccessible files
                }
            }
        }
        
        walk(path.resolve(dir));
        
        if (results.length === 0) return `No files found matching pattern: ${pattern} in ${dir}`;
        return `Found ${results.length} files (limited to ${maxResults}):\n` + results.join('\n');
    } catch (e: any) {
        return `Failed to search: ${e.message}`;
    }
}

export async function spawn_agent(name: string, role: string, task: string): Promise<string> {
    try {
        return AgentArmy.spawn(name, role, task);
    } catch (e: any) {
        return `Failed to spawn agent: ${e.message}`;
    }
}

export async function check_agent_status(id?: string): Promise<string> {
    try {
        return AgentArmy.checkStatus(id);
    } catch (e: any) {
        return `Failed to check agent status: ${e.message}`;
    }
}

export async function bash_start_session(id?: string): Promise<string> {
    try {
        const session = PersistentBash.getSession(id);
        return `Bash session started/retrieved. Session ID: ${session.id}`;
    } catch (e: any) {
        return `Failed to start bash session: ${e.message}`;
    }
}

export async function bash_execute(id: string, command: string): Promise<string> {
    try {
        const isApproved = await PermissionsAI.evaluate(command);
        if (!isApproved) {
            return `Execution of command rejected by Permissions AI: ${command}`;
        }
        const session = PersistentBash.getSession(id);
        const result = await session.execute(command);
        return `Exit Code: ${result.exitCode}\nSTDOUT/STDERR:\n${result.stdout}`;
    } catch (e: any) {
        return `Failed to execute in bash session: ${e.message}`;
    }
}

export async function ast_update_class_method(filePath: string, className: string, methodName: string, newMethodText: string): Promise<string> {
    try {
        return CodeEditor.updateClassMethod(filePath, className, methodName, newMethodText);
    } catch (e: any) {
        return `Failed to update class method: ${e.message}`;
    }
}

export async function ast_update_function(filePath: string, functionName: string, newFunctionText: string): Promise<string> {
    try {
        return CodeEditor.updateFunction(filePath, functionName, newFunctionText);
    } catch (e: any) {
        return `Failed to update function: ${e.message}`;
    }
}
