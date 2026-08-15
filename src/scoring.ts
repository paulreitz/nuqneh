import type { Command } from './types/command';
import type { UsageEntry } from './types/usage-entry';
import BoundedPriorityQueue from './collections/bounded-priority-queue';

type CommandWrapper = {
	command: Command;
	score: number;
};

type Cell = {
	score: number;
	lastMatchIndex: number;
}

export const match = (
	commands:	Command[],
	query:		string,
	k:			number,
	history: 	UsageEntry[] = [],
): Command[] => {
	const queue: BoundedPriorityQueue<CommandWrapper> = new BoundedPriorityQueue<CommandWrapper>(compare, k);
	const historyMap: Map<string, number> = new Map<string, number>();
	let oldest: number = Infinity;
	let newest: number = -Infinity;
	for (const item of history) {
		historyMap.set(item[0], item[1]);
		oldest = Math.min(oldest, item[1]);
		newest = Math.max(newest, item[1]);
	}
	const range = newest - oldest || 1;

	const noSignal = !query.length && !history.length;

	for (const command of commands) {
		let score = 0;
		if (query.length) {
			if (!containsQuery(query, command.label)) continue;
			const matchScore: number | null = scoreMatch(query, command.label);
			if (matchScore === null) continue;
			score = matchScore;
		}

		if (historyMap.has(command.id)) {
			const lastUsed = historyMap.get(command.id)!;
			score += ((lastUsed - oldest) / range) * 10;
		}

		queue.enqueue({ command, score });
		if (noSignal && queue.size >= k) break;
	}
	return queue
			.toArray()
			.sort((a: CommandWrapper, b: CommandWrapper) => b.score - a.score)
			.map((wrapper: CommandWrapper) => wrapper.command);
}

const containsQuery = (query: string, candidate: string): boolean => {
	if (!query.length) return true;
	let q: number = 0;
	for (let i = 0; i < candidate.length; i++) {
		if (candidate.charAt(i).toLowerCase() === query.charAt(q).toLowerCase()) {
			q++;
		}
		if (q >= query.length) return true;
	}
	return false;
}

const compare = (a: CommandWrapper, b: CommandWrapper): number => {
	return a.score - b.score;
}

// Pure lookup, not a component method — a host already holding a
// `UsageEntry[]` (their own persisted copy, or a `usageHistory` seed) can
// call this directly without needing a live handle into the component.
export const getUsageStats = (history: UsageEntry[], commandId: string): number | null => {
	const entry = history.find((item) => item[0] === commandId);
	return entry ? entry[1] : null;
}

const isBoundary = (candidate: string, j: number): boolean => {
	if (j === 0) return true;
	const left = candidate.charAt(j - 1);
	if (
		left === ' ' ||
		left === '-' ||
		left === '_'
	) return true;
	return !!candidate.charAt(j).match(/[A-Z]/);
}

const scoreMatch = (query: string, candidate: string): number | null => {
	const tabulationTable: Cell[][] = [];

	for (let i = 0; i <= query.length; i++) {
		tabulationTable[i] = Array.from(
			{ length: candidate.length + 1},
			(element: any, index: number) => {
				return { score: (index === 0 && i > 0) ? -Infinity : 0, lastMatchIndex: -1};
			}
		)
	}

	for (let i = 1; i < tabulationTable.length; i++) {
		const queryChar = query.charAt(i - 1).toLowerCase();
		for (let j = 1; j < tabulationTable[i]!.length; j++) {
			const candidateChar = candidate.charAt(j - 1).toLowerCase();
			const skip: Cell = tabulationTable[i]![j-1]!;
			if (queryChar === candidateChar) {
				let scoreAdjustor = isBoundary(candidate, j-1) ? 2 : 1;
				const diagonal: Cell = tabulationTable[i - 1]![j - 1]!;
				if (diagonal.lastMatchIndex !== -1 && diagonal.lastMatchIndex === j - 2) scoreAdjustor += 2;
				let use: number = tabulationTable[i-1]![j-1]!.score;
				use += scoreAdjustor;
				if (use > skip.score) {
					tabulationTable[i]![j] = {
						score: use,
						lastMatchIndex: j - 1
					};
				}else {
					tabulationTable[i]![j] = {...skip};
				}
			} else {
				tabulationTable[i]![j] = {...skip};
			}
		}
	}
	const finalScore = tabulationTable.at(-1)!.at(-1)!.score;
	return (finalScore === -Infinity) ? null : finalScore;
}
