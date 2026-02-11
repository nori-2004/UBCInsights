/**
 * NotFilter.ts
 *
 * Handles negation (NOT) by inverting another filter's results
 *
 * REFACTORING: Extracted from QueryExecutor using Strategy Pattern
 */

import { InsightError } from "../../IInsightFacade";
import { SectionRow } from "../../DataProcessor/DataProcessor";
import { FilterStrategy } from "../FilterStrategy";
import FieldMapper from "../FieldMapper";

export class NotFilter implements FilterStrategy {
	constructor(private innerFilter: FilterStrategy) {
		if (!innerFilter) {
			throw new InsightError("NOT expects an object");
		}
	}

	public filter(rows: SectionRow[], fieldMapper: FieldMapper): SectionRow[] {
		const subResult = this.innerFilter.filter(rows, fieldMapper);

		return rows.filter((r) => !subResult.includes(r));
	}
}
