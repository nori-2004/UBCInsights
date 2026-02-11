/**
 * ComparatorValidator.ts
 *
 * Validation strategies for WHERE comparators
 *
 * REFACTORING: Extract validation logic using Strategy Pattern
 */

import { InsightError } from "../../IInsightFacade";


export abstract class ComparatorValidator {
	public validate(obj: any): void {
		this.validateIsObject(obj);
		this.validateHasOneField(obj);
		this.validateValue(obj);
	}

	protected validateIsObject(obj: any): void {
		if (typeof obj !== "object" || Array.isArray(obj)) {
			throw new InsightError(`${this.getComparatorName()} must be object`);
		}
	}

	protected validateHasOneField(obj: any): void {
		const keys = Object.keys(obj);
		if (keys.length !== 1) {
			throw new InsightError(`${this.getComparatorName()} needs one field`);
		}
	}

	protected abstract validateValue(obj: any): void;
	protected abstract getComparatorName(): string;
}

export class NumericComparatorValidator extends ComparatorValidator {
	protected validateValue(obj: any): void {
		const keys = Object.keys(obj);
		const value = obj[keys[0]];
		if (typeof value !== "number") {
			throw new InsightError("GT/LT/EQ value must be number");
		}
	}

	protected getComparatorName(): string {
		return "GT/LT/EQ";
	}
}


export class StringComparatorValidator extends ComparatorValidator {
	protected validateValue(obj: any): void {
		const keys = Object.keys(obj);
		const value = obj[keys[0]];
		if (typeof value !== "string") {
			throw new InsightError("IS value must be string");
		}
	}

	protected getComparatorName(): string {
		return "IS";
	}
}
