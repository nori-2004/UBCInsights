/**
 * FilterStrategy.ts
 *
 * Interface for filter operations in WHERE clause
 *
 * REFACTORING: Strategy Pattern to make filters extensible (Open/Closed Principle)
 */

import { SectionRow } from "../DataProcessor/DataProcessor";
import FieldMapper from "./FieldMapper";

/**
 * Strategy interface for filtering rows based on WHERE conditions
 */
export interface FilterStrategy {
	/**
	 * Filters rows based on the strategy's criteria
	 *
	 * @param rows - rows to filter
	 * @param fieldMapper - for resolving field names
	 * @returns filtered rows
	 */
	filter(rows: SectionRow[], fieldMapper: FieldMapper): SectionRow[];
}
