/**
 * CountAggregation.ts
 *
 * Handles COUNT aggregation operation
 *
 * REFACTORING: Extracted from QueryExecutor using Strategy Pattern
 */

import { SectionRow } from "../../DataProcessor/DataProcessor";
import { AggregationStrategy } from "../AggregationStrategy";
import FieldMapper from "../FieldMapper";

export class CountAggregation implements AggregationStrategy {
	public compute(groupRows: SectionRow[], field: string, fieldMapper: FieldMapper): number {
		const unique = new Set(groupRows.map((r) => fieldMapper.getValue(r, field)));
		return unique.size;
	}
}
