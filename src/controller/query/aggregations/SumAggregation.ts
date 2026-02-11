/**
 * SumAggregation.ts
 *
 * Handles SUM aggregation operation
 *
 * REFACTORING: Extracted from QueryExecutor using Strategy Pattern
 */

import { SectionRow } from "../../DataProcessor/DataProcessor";
import { AggregationStrategy } from "../AggregationStrategy";
import FieldMapper from "../FieldMapper";

export class SumAggregation implements AggregationStrategy {
	public compute(groupRows: SectionRow[], field: string, fieldMapper: FieldMapper): number {
		const values = groupRows.map((r) => Number(fieldMapper.getValue(r, field)));
		const sum = values.reduce((acc, v) => acc + v, 0);
		return Number(sum.toFixed(2));
	}
}
