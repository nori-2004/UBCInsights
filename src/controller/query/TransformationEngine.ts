/**
 * TransformationEngine.ts
 *
 * Handles TRANSFORMATIONS (GROUP and APPLY operations)
 *
 * REFACTORING: Extracted from QueryExecutor to follow Single Responsibility Principle
 */

import { SectionRow } from "../DataProcessor/DataProcessor";
import FieldMapper from "./FieldMapper";
import { AggregationFactory } from "./AggregationFactory";

export class TransformationEngine {
	constructor(
		private fieldMapper: FieldMapper,
		private aggregationFactory: AggregationFactory
	) {}

	public transform(transformations: any, rows: SectionRow[]): any[] {
		const groupKeys: string[] = transformations.GROUP;
		const applyRules: any[] = transformations.APPLY;

		const groups = this.groupRows(groupKeys, rows);

		return this.applyAggregations(applyRules, groups, groupKeys);
	}

	private groupRows(groupKeys: string[], rows: SectionRow[]): Map<string, SectionRow[]> {
		const groups = new Map<string, SectionRow[]>();

		for (const row of rows) {
			const keyValues = groupKeys.map((k) => String(this.fieldMapper.getValue(row, k)));
			const groupKey = keyValues.join("|");

			if (!groups.has(groupKey)) {
				groups.set(groupKey, []);
			}
			groups.get(groupKey)!.push(row);
		}

		return groups;
	}

	private applyAggregations(
		applyRules: any[],
		groups: Map<string, SectionRow[]>,
		groupKeys: string[]
	): any[] {
		const results: any[] = [];

		for (const [_, groupRows] of groups.entries()) {
			const result: Record<string, any> = {};

			for (const gKey of groupKeys) {
				result[gKey] = this.fieldMapper.getValue(groupRows[0], gKey);
			}

			for (const rule of applyRules) {
				const applyKey = Object.keys(rule)[0];
				const body = rule[applyKey];
				const op = Object.keys(body)[0];
				const field = body[op];

				const strategy = this.aggregationFactory.createAggregation(op);
				result[applyKey] = strategy.compute(groupRows, field, this.fieldMapper);
			}

			results.push(result);
		}

		return results;
	}
}
