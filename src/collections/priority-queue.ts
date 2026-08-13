
export default class PriorityQueue<T> {
	private queue: Array<T>;

	constructor(private compare: (a: T, b: T) => number) {
		this.queue = [];
	}

	private siftUp(index: number): void {
		if (index >= this.queue.length) return;

		while (true) { // eslint-disable-line @typescript-eslint/no-unnecessary-condition
			if (index === 0) return;
			const parent: number = Math.floor((index - 1) / 2);
			if (this.compare(this.queue[parent]!, this.queue[index]!) >= 0) {
				[this.queue[parent], this.queue[index]] = [this.queue[index]!, this.queue[parent]!];
				index = parent;
			} else break;
		}
	}

	private siftDown(index: number): void {
		if (index >= this.queue.length) return;

		while (true) { // eslint-disable-line @typescript-eslint/no-unnecessary-condition
			const left: number = index * 2 + 1;
			const right: number = index * 2 + 2;
			if (
				left < this.queue.length &&
				(right >= this.queue.length || this.compare(this.queue[right]!, this.queue[left]!) >= 0)
			) {
				if (this.compare(this.queue[index]!, this.queue[left]!) > 0) {
					[this.queue[index], this.queue[left]] = [this.queue[left]!, this.queue[index]!];
					index = left;
				} else break;
			} else if (
				right < this.queue.length &&
				(left >= this.queue.length || this.compare(this.queue[left]!, this.queue[right]!) >= 0)
			) {
				if (this.compare(this.queue[index]!, this.queue[right]!) >= 0) {
					[this.queue[index], this.queue[right]] = [this.queue[right]!, this.queue[index]!];
					index = right;
				} else break;
			} else break;
		}
	}

	public enqueue(val: T): void {
		this.queue.push(val);
		this.siftUp(this.queue.length - 1);
	}

	public dequeue(): T | undefined {
		if (this.queue.length <= 1) return this.queue.pop();
		const val: T = this.queue[0]!;
		this.queue[0] = this.queue.pop()!;
		this.siftDown(0);
		return val;
	}

	public peek(): T | undefined {
		return this.queue[0];
	}

	public toArray(): T[] {
		return [...this.queue];
	}

	public get size(): number {
		return this.queue.length;
	}
}
