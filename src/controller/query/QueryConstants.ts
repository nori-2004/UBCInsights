/**
 * QueryConstants.ts
 *
 * Centralized constants for query operations
 *
 * REFACTORING: Extracted magic strings/numbers to improve maintainability
 */

export class QueryConstants {
	public static readonly NUMERIC_FIELDS = new Set([
		"avg", "pass", "fail", "audit", "year",
		"lat", "lon", "seats"
	]);

	public static readonly STRING_FIELDS = new Set([
		"dept", "id", "instructor", "title", "uuid",
		"fullname", "shortname", "number", "name",
		"address", "type", "furniture", "href"
	]);

	public static readonly MCOMPARATORS = ["GT", "LT", "EQ"];
	public static readonly SCOMPARATOR = "IS";
	public static readonly LOGIC_COMPARATORS = ["AND", "OR"];
	public static readonly NOT_COMPARATOR = "NOT";

	public static readonly NUMERIC_APPLY_OPS = ["MAX", "MIN", "AVG", "SUM"];
	public static readonly APPLY_OPS = ["MAX", "MIN", "AVG", "SUM", "COUNT"];
}
