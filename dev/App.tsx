import type { Component } from 'solid-js';
import { createSignal, onCleanup, onMount, For } from 'solid-js';
import { Subject } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import styles from './App.module.css';
import { Command, CommandPalette, getUsageStats, UsageEntry } from 'src';
import { match } from 'src/scoring';
import { getCommandSet } from './utils/command-generator';
import { naiveMatch } from './utils/naive-match';

const COMMAND_COUNT = 100_000;
const USAGE_STORAGE_KEY = 'nuqneh-demo-usage-history';
const RECENT_COMMANDS_LIMIT = 5;
const BENCHMARK_LIMIT = 8;
const METRICS_DEBOUNCE_MS = 150;

const readUsageHistory = (): UsageEntry[] => {
	try {
		const raw = localStorage.getItem(USAGE_STORAGE_KEY);
		return raw ? (JSON.parse(raw) as UsageEntry[]) : [];
	} catch {
		return [];
	}
};

const writeUsageHistory = (history: UsageEntry[]): void => {
	try {
		localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(history));
	} catch {
		// localStorage unavailable (private browsing, quota, etc.) — fine to
		// no-op for the demo, just means usage won't persist across reloads.
	}
};

const App: Component = () => {
	const commands = getCommandSet(COMMAND_COUNT);
	const commandById = new Map(commands.map((command) => [command.id, command] as const));
	const [open, setOpen] = createSignal(false);

	// Host-owned copy, independent of the component's own internal tracking —
	// `usageHistory()` below only ever seeds CommandPalette once, at creation.
	// It's a signal (rather than a plain variable) so the metrics panel's own
	// "recent commands" list can render reactively off it too.
	const [usageHistory, setUsageHistory] = createSignal<UsageEntry[]>(readUsageHistory());

	const runCommand = (command: Command): void => {
		const previous = getUsageStats(usageHistory(), command.id);
		console.log(command.label, previous ? `last used ${new Date(previous).toLocaleString()}` : '(first use)');

		const next: UsageEntry[] = [...usageHistory().filter(([id]) => id !== command.id), [command.id, Date.now()]];
		setUsageHistory(next);
		writeUsageHistory(next);
	}

	const recentCommands = (): Command[] => [...usageHistory()]
		.sort((a, b) => b[1] - a[1])
		.slice(0, RECENT_COMMANDS_LIMIT)
		.map(([id]) => commandById.get(id))
		.filter((command): command is Command => command !== undefined);

	// Benchmark panel: a separate, standalone input from the palette's own —
	// deliberately not wired to the live modal, so it can show raw match()
	// cost against the full 100k-command set without needing to expose any
	// of the palette's internal query state. Debounced for typing comfort;
	// the reported time is still the real, undebounced cost of a single call.
	const [matchTimeMs, setMatchTimeMs] = createSignal<number | null>(null);
	const [naiveTimeMs, setNaiveTimeMs] = createSignal<number | null>(null);
	const [resultCount, setResultCount] = createSignal(0);

	const benchmarkSubject = new Subject<string>();
	const benchmarkSubscription = benchmarkSubject.pipe(debounceTime(METRICS_DEBOUNCE_MS)).subscribe((query) => {
		const matchStart = performance.now();
		const results = match(commands, query, BENCHMARK_LIMIT, usageHistory());
		setMatchTimeMs(performance.now() - matchStart);
		setResultCount(results.length);

		const naiveStart = performance.now();
		naiveMatch(commands, query, BENCHMARK_LIMIT);
		setNaiveTimeMs(performance.now() - naiveStart);
	});
	onCleanup(() => benchmarkSubscription.unsubscribe());

	// The trigger lives here, in the host app, not inside the library —
	// CommandPalette only knows about `open`/`onOpenChange`.
	const handleKeyDown = (event: KeyboardEvent): void => {
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			setOpen(true);
		}
	};

	onMount(() => document.addEventListener('keydown', handleKeyDown));
	onCleanup(() => document.removeEventListener('keydown', handleKeyDown));

	return (
		<div class={styles.page}>
			<div class={styles.hero}>
				<h1 class={styles.title}>
					<span class={styles.accent}>Nuqneh!</span>
				</h1>
				<p class={styles.subtitle}>
					A from-scratch fuzzy-matching command palette for SolidJS — no fuse.js,
					just a custom dynamic-programming scoring engine and a bounded priority
					queue doing the ranking.
				</p>
			</div>

			<button type="button" class={styles.trigger} onClick={() => setOpen(true)}>
				<span>Search commands…</span>
				<span class={styles.kbdGroup}>
					<kbd class={styles.kbd}>Ctrl</kbd>
					<kbd class={styles.kbd}>K</kbd>
				</span>
			</button>

			<p class={styles.meta}>{commands.length.toLocaleString()} commands loaded</p>

			<div class={styles.metrics}>
				<div class={styles.metricsColumn}>
					<h2 class={styles.metricsHeading}>Recent commands</h2>
					<ol class={styles.recentList}>
						<For each={recentCommands()} fallback={<li class={styles.recentEmpty}>Nothing run yet</li>}>
							{(command) => <li class={styles.recentItem}>{command.label}</li>}
						</For>
					</ol>
				</div>

				<div class={styles.metricsColumn}>
					<h2 class={styles.metricsHeading}>Benchmark</h2>
					<input
						class={styles.benchmarkInput}
						type="text"
						placeholder="Type a query to benchmark matching…"
						onInput={(event) => benchmarkSubject.next(event.currentTarget.value)}
					/>
					<dl class={styles.metricsStats}>
						<div class={styles.metricsStatRow}>
							<dt>match()</dt>
							<dd>{matchTimeMs() === null ? '—' : `${matchTimeMs()!.toFixed(1)} ms`}</dd>
						</div>
						<div class={styles.metricsStatRow}>
							<dt>naive scan</dt>
							<dd>{naiveTimeMs() === null ? '—' : `${naiveTimeMs()!.toFixed(1)} ms`}</dd>
						</div>
						<div class={styles.metricsStatRow}>
							<dt>results</dt>
							<dd>{resultCount()} / {commands.length.toLocaleString()}</dd>
						</div>
					</dl>
				</div>
			</div>

			<CommandPalette
				commands={commands}
				onExecute={runCommand}
				limit={8}
				shouldTrack={true}
				usageHistory={usageHistory()}
				open={open()}
				onOpenChange={setOpen}
			/>
		</div>
	)
}

export default App
