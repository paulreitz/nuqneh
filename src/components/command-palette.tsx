import { createEffect, createSignal, onCleanup, For, Show } from 'solid-js';
import type { Component } from 'solid-js';
import { Subject } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import type { Command } from '../types/command';
import type { UsageEntry } from '../types/usage-entry';
import { match } from '../scoring';
import './command-palette.css';

const QUERY_DEBOUNCE_MS = 150;

interface CommandPaletteProps {
	commands: Command[];
	onExecute: (command: Command) => void;
	limit: number;
	shouldTrack: boolean;
	usageHistory?: UsageEntry[];
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

const CommandPalette: Component<CommandPaletteProps> = (props: CommandPaletteProps) => {
	const [query, setQuery] = createSignal('');
	const [debouncedQuery, setDebouncedQuery] = createSignal('');
	let inputRef: HTMLInputElement | undefined;

	// Raw keystrokes are pushed here immediately; `match` only runs against
	// the debounced value, so typing quickly doesn't trigger a full
	// score/rank pass on every keystroke.
	const querySubject = new Subject<string>();
	const subscription = querySubject.pipe(debounceTime(QUERY_DEBOUNCE_MS)).subscribe(setDebouncedQuery);
	onCleanup(() => subscription.unsubscribe());

	// The component owns canonical usage state internally — `usageHistory`
	// is only a one-time seed. `historyMap` is the source of truth (O(1)
	// lookup/overwrite, recency-only — each execution just overwrites the
	// command's timestamp); `historyEntries` is a signal mirroring it as a
	// plain array, so `match` always sees a fresh, reactive snapshot.
	const historyMap = new Map<string, number>(props.usageHistory);
	const [historyEntries, setHistoryEntries] = createSignal<UsageEntry[]>([...historyMap.entries()]);

	const recordUsage = (command: Command): void => {
		if (!props.shouldTrack) return;
		if (command.trackable === false) return;
		historyMap.set(command.id, Date.now());
		setHistoryEntries([...historyMap.entries()]);
	};

	const visibleCommands = (): Command[] => match(props.commands, debouncedQuery(), props.limit, historyEntries());

	// Reset the query and focus the input every time the palette opens.
	createEffect(() => {
		if (props.open) {
			setQuery('');
			setDebouncedQuery('');
			queueMicrotask(() => inputRef?.focus());
		}
	});

	const close = (): void => props.onOpenChange(false);

	const handleKeyDown = (event: KeyboardEvent): void => {
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
		}
	};

	const handleBackdropClick = (event: MouseEvent): void => {
		// Only close on a click that lands on the backdrop itself, not one
		// that bubbled up from inside the panel.
		if (event.target === event.currentTarget) close();
	};

	const handleExecute = (command: Command): void => {
		recordUsage(command);
		props.onExecute(command);
		close();
	};

	return (
		<Show when={props.open}>
			<div class="nuqneh-backdrop" onClick={handleBackdropClick} onKeyDown={handleKeyDown}>
				<div class="nuqneh-panel" role="dialog" aria-modal="true" aria-label="Command palette">
					<input
						ref={inputRef}
						class="nuqneh-input"
						type="text"
						role="combobox"
						aria-expanded="true"
						aria-controls="nuqneh-list"
						aria-autocomplete="list"
						placeholder="Type a command..."
						value={query()}
						onInput={(event) => {
							const value = event.currentTarget.value;
							setQuery(value);
							querySubject.next(value);
						}}
					/>
					<ul id="nuqneh-list" class="nuqneh-list" role="listbox">
						<For each={visibleCommands()} fallback={<li class="nuqneh-empty">No commands</li>}>
							{(command) => (
								<li class="nuqneh-item" role="option" onClick={() => handleExecute(command)}>
									{command.label}
								</li>
							)}
						</For>
					</ul>
				</div>
			</div>
		</Show>
	);
}

export default CommandPalette;
