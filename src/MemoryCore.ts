import * as fs from 'fs';
import * as path from 'path';

export interface MemoryEntry {
    timestamp: number;
    type: 'thought' | 'interaction' | 'action';
    content: string;
}

export class MemoryCore {
    private filepath: string;
    private memories: MemoryEntry[] = [];

    constructor() {
        this.filepath = path.resolve('memory_core.json');
        this.load();
    }

    private load() {
        if (fs.existsSync(this.filepath)) {
            try {
                const data = fs.readFileSync(this.filepath, 'utf-8');
                this.memories = JSON.parse(data);
            } catch (e) {
                this.memories = [];
            }
        }
    }

    private save() {
        fs.writeFileSync(this.filepath, JSON.stringify(this.memories, null, 2), 'utf-8');
    }

    public addMemory(type: 'thought' | 'interaction' | 'action', content: string) {
        this.memories.push({
            timestamp: Date.now(),
            type,
            content
        });
        this.save();
    }

    public getRecentMemories(limit: number = 20): MemoryEntry[] {
        return this.memories.slice(-limit);
    }
}