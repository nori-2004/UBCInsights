/**
 * NumericComparatorFilter.ts
 *
 * Handles numeric comparison filters (GT, LT, EQ)
 *
 * REFACTORING: Extracted from QueryExecutor using Strategy Pattern
 */

import { InsightError } from "../../IInsightFacade";
import { SectionRow } from "../../DataProcessor/DataProcessor";
import { FilterStrategy } from "../FilterStrategy";
import FieldMapper from "../FieldMapper";
import { QueryConstants } from "../QueryConstants";

export class NumericComparatorFilter implements FilterStrategy {
	constructor(
		private field: string,
		private target: number,
		private operator: "GT" | "LT" | "EQ"
	) {
		// Validate in constructor
		if (typeof this.target !== "number") {
			throw new InsightError(`${this.operator} comparator expects a numeric value`);
		}
	}

	public filter(rows: SectionRow[], fieldMapper: FieldMapper): SectionRow[] {
		const resolvedField = fieldMapper.resolveField(this.field);

		// Check if field is numeric
		if (!QueryConstants.NUMERIC_FIELDS.has(resolvedField)) {
			throw new InsightError(`${this.operator} can only apply to numeric fields`);
		}

		return rows.filter((row) => {
			const raw = fieldMapper.getValue(row as any, this.field);
			const val = typeof raw === "number" ? raw : Number(raw);

			if (!Number.isFinite(val)) {
				throw new InsightError(`${this.operator} can only apply to numeric fields`);
			}

			return this.compare(val);
		});
	}

	private compare(val: number): boolean {
		switch (this.operator) {
			case "GT":
				return val > this.target;
			case "LT":
				return val < this.target;
			case "EQ":
				return val === this.target;
		}
	}
}
