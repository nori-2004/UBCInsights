/**
 * FilterFactory.ts
 *
 * Factory for creating FilterStrategy objects from WHERE clause
 *
 * REFACTORING: Factory Pattern to encapsulate filter creation logic
 */

import { InsightError } from "../IInsightFacade";
import { FilterStrategy } from "./FilterStrategy";
import { NumericComparatorFilter } from "./filters/NumericComparatorFilter";
import { StringComparatorFilter } from "./filters/StringComparatorFilter";
import { LogicCompositeFilter } from "./filters/LogicCompositeFilter";
import { NotFilter } from "./filters/NotFilter";

export class FilterFactory {
	/**
	 * Creates a FilterStrategy from a WHERE clause object
	 * Returns null for empty WHERE (no filtering needed)
	 */
	public createFilter(where: any): FilterStrategy | null {
		if (Object.keys(where).length === 0) {
			return null;
		}

		const key = Object.keys(where)[0];
		const value = where[key];

		switch (key) {
			case "GT":
			case "LT":
			case "EQ":
				return this.createNumericFilter(key, value);

			case "IS":
				return this.createStringFilter(value);

			case "AND":
			case "OR":
				return this.createLogicFilter(key, value);

			case "NOT":
				return this.createNotFilter(value);

			default:
				throw new InsightError(`Unsupported WHERE key: ${key}`);
		}
	}

	private createNumericFilter(op: "GT" | "LT" | "EQ", obj: any): FilterStrategy {
		const field = Object.keys(obj)[0];
		const target = obj[field];
		return new NumericComparatorFilter(field, target, op);
	}

	private createStringFilter(obj: any): FilterStrategy {
		const field = Object.keys(obj)[0];
		const pattern = obj[field];
		return new StringComparatorFilter(field, pattern);
	}

	private createLogicFilter(op: "AND" | "OR", arr: any[]): FilterStrategy {
		const subFilters = arr.map((condition: any) => this.createFilter(condition)!);
		return new LogicCompositeFilter(op, subFilters);
	}

	private createNotFilter(obj: any): FilterStrategy {
		if (obj === null || Array.isArray(obj) || typeof obj !== "object") {
			throw new InsightError("NOT expects an object");
		}
		const innerFilter = this.createFilter(obj)!;
		return new NotFilter(innerFilter);
	}
}
