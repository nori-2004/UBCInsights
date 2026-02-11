/**
 * AggregationStrategy.ts
 *
 * Interface for aggregation operations in APPLY clause
 *
 * REFACTORING: Strategy Pattern to make aggregations extensible
 */

import { SectionRow } from "../DataProcessor/DataProcessor";
import FieldMapper from "./FieldMapper";

/**
 * Strategy interface for aggregating grouped rows
 */
export interface AggregationStrategy {
	/**
	 * Computes the aggregation result for a group of rows
	 *
	 * @param groupRows - rows in this group
	 * @param field - the field to aggregate
	 * @param fieldMapper - for resolving field names
	 * @returns aggregated value (number)
	 */
	compute(groupRows: SectionRow[], field: string, fieldMapper: FieldMapper): number;
}
