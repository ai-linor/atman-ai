import { EventEmitter } from 'events';

// The Universal Bus: All agents, including Atman, will eventually connect to this
// to broadcast messages, thoughts, and requests.
class UniversalBus extends EventEmitter {}

export const universeBus = new UniversalBus();
