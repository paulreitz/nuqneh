import PriorityQueue from './priority-queue';

export default class BoundedPriorityQueue<T> extends PriorityQueue<T> {

	constructor(compare: (a: T, b: T) => number, private k: number) {
		super(compare);
	}

	public override enqueue(val: T): void {
		super.enqueue(val);
		while (this.size > this.k) {
			this.dequeue();
		}
	}
}
