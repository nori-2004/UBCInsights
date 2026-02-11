/**
 * LogicCompositeFilter.ts
 *
 * Handles logical operations (AND, OR) by composing multiple filters
 *
 * REFACTORING: Extracted from QueryExecutor using Strategy + Composite Pattern
 */

import { InsightError } from "../../IInsightFacade";
import { SectionRow } from "../../DataProcessor/DataProcessor";
import { FilterStrategy } from "../FilterStrategy";
import FieldMapper from "../FieldMapper";

export class LogicCompositeFilter implements FilterStrategy {
	constructor(
		private operator: "AND" | "OR",
		private subFilters: FilterStrategy[]
	) {
		if (!Array.isArray(subFilters) || subFilters.length === 0) {
			throw new InsightError(`${operator} expects a non-empty array`);
		}
	}

	public filter(rows: SectionRow[], fieldMapper: FieldMapper): SectionRow[] {
		if (this.operator === "AND") {
			return rows.filter((row) =>
				this.subFilters.every((filter) =>
					filter.filter([row], fieldMapper).length > 0
				)
			);
		} else {
			return rows.filter((row) =>
				this.subFilters.some((filter) =>
					filter.filter([row], fieldMapper).length > 0
				)
			);
		}
	}
}
