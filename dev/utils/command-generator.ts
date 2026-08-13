import { faker } from '@faker-js/faker';
import type { Command } from 'src';

faker.seed(12345);

export const generateFakeCommand = (): Command => {
	const sentence: string = randomSentence();
	return {
		id: sentence.toLowerCase().split(' ').join('-'),
		label: sentence,
	}
}

const randomSentence = (): string => {
	let verb: string = faker.hacker.verb();
	verb = `${verb.substring(0, 1).toUpperCase()}${verb.substring(1)}`;
	return `${verb} ${faker.commerce.productName().toLowerCase()}`;
}

export const getCommandSet = (count: number): Command[] => {
	const phrases: Set<string> = new Set<string>();
	let dupes: number = 0;
	while (phrases.size < count) {
		const sentence: string = randomSentence();
		if (phrases.has(sentence)) dupes++;
		phrases.add(sentence);
	}
	const commands: Command[] = [];
	for (let phrase of phrases) {
		commands.push({
			id: phrase.toLowerCase().split(' ').join('-'),
			label: phrase
		});
	}
	console.log(`for ${count}: ${dupes} duplicates`);
	return commands;
}
