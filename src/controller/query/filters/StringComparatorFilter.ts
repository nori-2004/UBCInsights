/**
 * StringComparatorFilter.ts
 *
 * Handles string pattern matching with wildcards (IS comparator)
 *
 * REFACTORING: Extracted from QueryExecutor using Strategy Pattern
 */

import { InsightError } from "../../IInsightFacade";
import { SectionRow } from "../../DataProcessor/DataProcessor";
import { FilterStrategy } from "../FilterStrategy";
import FieldMapper from "../FieldMapper";
import { QueryConstants } from "../QueryConstants";

export class StringComparatorFilter implements FilterStrategy {
	private regex: RegExp;

	constructor(private field: string, private pattern: string) {
		this.regex = this.buildRegex(pattern);
	}

	public filter(rows: SectionRow[], fieldMapper: FieldMapper): SectionRow[] {
		const resolvedField = fieldMapper.resolveField(this.field);

		if (!QueryConstants.STRING_FIELDS.has(resolvedField)) {
			throw new InsightError("IS can only be used on string fields");
		}

		const sample = rows[0] ? fieldMapper.getValue(rows[0] as any, this.field) : undefined;
		if (sample !== undefined && typeof sample !== "string") {
			throw new InsightError("IS can only be used on string fields");
		}

		return rows.filter((row) => {
			const val = fieldMapper.getValue(row as any, this.field);
			return typeof val === "string" && this.regex.test(val);
		});
	}

	/**
	 * Builds regex from wildcard pattern
	 */
	private buildRegex(target: string): RegExp {

		const starCount = (target.match(/\*/g) || []).length;
		if (starCount > 2) {
			throw new InsightError("Invalid wildcard usage");
		}

		if (!/^\*?[^*]*\*?$/.test(target)) {
			throw new InsightError("Invalid wildcard placement in IS comparator");
		}

		const escaped = target.replace(/([.+?^=!:${}()|[\]/\\])/g, "\\$1");
		const regexStr = `^${escaped.replace(/\*/g, ".*")}$`;
		return new RegExp(regexStr);
	}
}
