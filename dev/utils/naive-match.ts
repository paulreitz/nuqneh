import type { Command } from 'src';

// Deliberately dumb baseline for the benchmark panel: plain substring
// filter, no fuzzy matching, no scoring/ranking, no bounded queue. Exists
// purely as a "before" comparison against `match`'s DP + priority-queue
// approach — not a real alternative implementation.
export const naiveMatch = (commands: Command[], query: string, k: number): Command[] => {
	if (!query.length) return commands.slice(0, k);

	const q = query.toLowerCase();
	const results: Command[] = [];
	for (const command of commands) {
		if (command.label.toLowerCase().includes(q)) {
			results.push(command);
			if (results.length >= k) break;
		}
	}
	return results;
};
