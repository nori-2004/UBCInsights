/**
 * AggregationFactory.ts
 *
 * Factory for creating AggregationStrategy objects from APPLY operations
 *
 * REFACTORING: Factory Pattern to encapsulate aggregation creation logic
 */

import { InsightError } from "../IInsightFacade";
import { AggregationStrategy } from "./AggregationStrategy";
import { MaxAggregation } from "./aggregations/MaxAggregation";
import { MinAggregation } from "./aggregations/MinAggregation";
import { SumAggregation } from "./aggregations/SumAggregation";
import { AvgAggregation } from "./aggregations/AvgAggregation";
import { CountAggregation } from "./aggregations/CountAggregation";

export class AggregationFactory {
	/**
	 * Creates an AggregationStrategy based on the operation type
	 */
	public createAggregation(operation: string): AggregationStrategy {
		switch (operation) {
			case "MAX":
				return new MaxAggregation();
			case "MIN":
				return new MinAggregation();
			case "SUM":
				return new SumAggregation();
			case "AVG":
				return new AvgAggregation();
			case "COUNT":
				return new CountAggregation();
			default:
				throw new InsightError(`Unknown APPLY token: ${operation}`);
		}
	}
}
