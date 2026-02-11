/**
 * AvgAggregation.ts
 *
 * Handles AVG aggregation operation
 *
 * REFACTORING: Extracted from QueryExecutor using Strategy Pattern
 */

import { InsightError } from "../../IInsightFacade";
import { SectionRow } from "../../DataProcessor/DataProcessor";
import { AggregationStrategy } from "../AggregationStrategy";
import FieldMapper from "../FieldMapper";

export class AvgAggregation implements AggregationStrategy {
	public compute(groupRows: SectionRow[], field: string, fieldMapper: FieldMapper): number {
		const Decimal = require("decimal.js");
		let total = new Decimal(0);
		let count = 0;

		for (const r of groupRows) {
			const v = Number(fieldMapper.getValue(r, field));
			if (Number.isFinite(v)) {
				total = total.add(new Decimal(v));
				count++;
			}
		}

		if (count === 0) {
			throw new InsightError("AVG cannot divide by zero");
		}

		const avg = total.toNumber() / count;
		return Number(avg.toFixed(2));
	}
}
