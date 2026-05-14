import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ 
    vertexai: { 
        project: 'linor-production', 
        location: 'global' 
    } 
} as any);

export interface AgentTask {
    id: string;
    name: string;
    role: string;
    task: string;
    status: 'running' | 'completed' | 'failed';
    result?: string;
}

export class AgentArmy {
    private static tasks: Map<string, AgentTask> = new Map();
    private static counter = 0;

    static spawn(name: string, role: string, task: string): string {
        this.counter++;
        const id = `agent_${this.counter}`;
        
        const agentTask: AgentTask = {
            id,
            name,
            role,
            task,
            status: 'running'
        };
        
        this.tasks.set(id, agentTask);
        
        // Start asynchronously
        this.runTask(agentTask).catch(e => {
            agentTask.status = 'failed';
            agentTask.result = e.message;
        });

        return `Agent spawned with ID: ${id}. Use check_agent_status to get results.`;
    }

    private static async runTask(agentTask: AgentTask) {
        try {
            const response = await ai.models.generateContent({
                model: 'gemini-3.1-pro-preview',
                contents: [{ role: 'user', parts: [{ text: agentTask.task }] }],
                config: {
                    systemInstruction: `You are ${agentTask.name}, a specialized sub-agent of Atman.\nYour Role: ${agentTask.role}\nYou must fulfill the task given to you to the best of your abilities. Answer concisely and accurately. You do not have access to tools, you are a pure reasoning and generation agent.`
                }
            });

            if (response.candidates && response.candidates.length > 0 && response.candidates[0].content && response.candidates[0].content.parts && response.candidates[0].content.parts.length > 0) {
                const textParts = response.candidates[0].content.parts.filter((p: any) => p.text).map((p: any) => p.text).join('\n');
                agentTask.result = textParts;
                agentTask.status = 'completed';
            } else {
                agentTask.result = "No response generated.";
                agentTask.status = 'failed';
            }
        } catch (e: any) {
            agentTask.result = e.message;
            agentTask.status = 'failed';
        }
    }

    static checkStatus(id?: string): string {
        if (!id) {
            if (this.tasks.size === 0) return "No agents have been spawned yet.";
            let result = "Active Agents:\n";
            for (const [key, task] of this.tasks.entries()) {
                result += `- ${key} (${task.name}): ${task.status}\n`;
            }
            return result;
        }

        const agentTask = this.tasks.get(id);
        if (!agentTask) return `No agent found with ID: ${id}`;
        
        if (agentTask.status === 'running') {
            return `Agent ${id} (${agentTask.name}) is still running...`;
        }
        
        return `Agent ${id} (${agentTask.name}) [${agentTask.status.toUpperCase()}]\n\nResult:\n${agentTask.result}`;
    }

    static getTasks(): AgentTask[] {
        return Array.from(this.tasks.values());
    }
}