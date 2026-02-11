/**
 * MinAggregation.ts
 *
 * Handles MIN aggregation operation
 *
 * REFACTORING: Extracted from QueryExecutor using Strategy Pattern
 */

import { InsightError } from "../../IInsightFacade";
import { SectionRow } from "../../DataProcessor/DataProcessor";
import { AggregationStrategy } from "../AggregationStrategy";
import FieldMapper from "../FieldMapper";

export class MinAggregation implements AggregationStrategy {
	public compute(groupRows: SectionRow[], field: string, fieldMapper: FieldMapper): number {
		const values = groupRows.map((r) => Number(fieldMapper.getValue(r, field)));

		if (values.length === 0) {
			throw new InsightError("MIN on empty group");
		}

		if (values.some((v) => !Number.isFinite(v))) {
			throw new InsightError("MIN on non-numeric field");
		}

		return Math.min(...values);
	}
}
