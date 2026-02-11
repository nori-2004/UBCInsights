/**
 * ResultSorter.ts
 *
 * Handles ORDER operations for query results
 *
 * REFACTORING: Extracted from QueryExecutor to follow Single Responsibility Principle
 */

import { InsightError, InsightResult } from "../IInsightFacade";

export default class ResultSorter {
	public sort(rows: InsightResult[], order: any): InsightResult[] {
		const sorted = [...rows];

		if (typeof order === "string") {
			sorted.sort((a, b) => this.compareValues(a, b, order));
			return sorted;
		}

		if (typeof order === "object" && order !== null) {
			const { dir = "UP", keys } = order;
			if (!Array.isArray(keys) || keys.length === 0) {
				throw new InsightError("ORDER.keys must be a non-empty array");
			}

			sorted.sort((a, b) => {
				for (const key of keys) {
					const cmp = this.compareValues(a, b, key);
					if (cmp !== 0) return dir === "UP" ? cmp : -cmp;
				}
				return 0;
			});
			return sorted;
		}

		throw new InsightError("Invalid ORDER type");
	}

	private compareValues(a: any, b: any, key: string): number {
		const valA = a[key];
		const valB = b[key];
		if (valA === undefined || valB === undefined) {
			throw new InsightError(`ORDER key not found in result: ${key}`);
		}
		if (valA < valB) return -1;
		if (valA > valB) return 1;
		return 0;
	}
}
