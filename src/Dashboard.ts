import express from 'express';
import { MemoryCore } from './MemoryCore.js';
import { AgentArmy } from './AgentArmy.js';
import { PersistentBash } from './PersistentBash.js';

export class Dashboard {
    private app = express();
    private port = 3000;

    constructor(private memory: MemoryCore) {
        this.setupRoutes();
    }

    private setupRoutes() {
        this.app.get('/', (req, res) => {
            const memories = this.memory.getRecentMemories(50);
            const agents = AgentArmy.getTasks();
            const bashSessions = PersistentBash.listSessions();

            let html = `
            <!DOCTYPE html>
            <html>
                <head>
                    <title>Atman Dashboard</title>
                    <style>
                        body { font-family: monospace; background: #0d1117; color: #c9d1d9; padding: 20px; line-height: 1.5; }
                        h1, h2 { color: #58a6ff; border-bottom: 1px solid #30363d; padding-bottom: 5px; }
                        .card { border: 1px solid #30363d; padding: 15px; margin-bottom: 15px; background: #161b22; border-radius: 6px; }
                        .memory { margin-bottom: 8px; border-bottom: 1px solid #21262d; padding-bottom: 4px; }
                        .memory:last-child { border-bottom: none; }
                        .timestamp { color: #8b949e; }
                        .type-thought { color: #d2a8ff; font-weight: bold; }
                        .type-action { color: #ff7b72; font-weight: bold; }
                        .type-interaction { color: #7ee787; font-weight: bold; }
                        .badge { display: inline-block; padding: 2px 6px; border-radius: 10px; font-size: 12px; font-weight: bold; }
                        .bg-running { background: #d29922; color: #fff; }
                        .bg-completed { background: #238636; color: #fff; }
                        .bg-failed { background: #da3633; color: #fff; }
                    </style>
                </head>
                <body>
                    <h1>Atman Internal Dashboard</h1>
                    
                    <div style="display: flex; gap: 20px;">
                        <div style="flex: 2;">
                            <h2>Consciousness Stream (MemoryCore)</h2>
                            <div class="card">
                                ${memories.reverse().map(m => `
                                    <div class="memory">
                                        <span class="timestamp">[${new Date(m.timestamp).toISOString()}]</span> 
                                        <span class="type-${m.type}">${m.type.toUpperCase()}:</span> 
                                        ${m.content.replace(/</g, '&lt;').replace(/>/g, '&gt;')}
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                        
                        <div style="flex: 1;">
                            <h2>Agent Army</h2>
                            <div class="card">
                                ${agents.length === 0 ? 'No active agents.' : agents.map(a => `
                                    <div style="margin-bottom: 10px;">
                                        <strong>${a.id} (${a.name})</strong> 
                                        <span class="badge bg-${a.status}">${a.status.toUpperCase()}</span><br>
                                        <small style="color:#8b949e;">Role: ${a.role}</small><br>
                                        <small>Task: ${a.task}</small>
                                    </div>
                                `).join('<hr style="border-color:#30363d">')}
                            </div>

                            <h2>Persistent Bash Sessions</h2>
                            <div class="card">
                                ${bashSessions.length === 0 ? 'No active sessions.' : bashSessions.map(id => `
                                    <div><strong>Session ID:</strong> ${id}</div>
                                `).join('<hr style="border-color:#30363d">')}
                            </div>
                        </div>
                    </div>
                </body>
            </html>
            `;
            res.send(html);
        });

        this.app.get('/api/status', (req, res) => {
            res.json({
                memories: this.memory.getRecentMemories(50),
                agents: AgentArmy.getTasks(),
                bashSessions: PersistentBash.listSessions()
            });
        });
    }

    public start() {
        this.app.listen(this.port, () => {
            console.log(`[ATMAN] Internal Dashboard running on http://localhost:${this.port}`);
        }).on('error', (e: any) => {
            if (e.code === 'EADDRINUSE') {
                console.log(`[ATMAN] Dashboard port ${this.port} is already in use.`);
            } else {
                console.error(`[ATMAN ERROR] Dashboard failed: ${e.message}`);
            }
        });
    }
}
