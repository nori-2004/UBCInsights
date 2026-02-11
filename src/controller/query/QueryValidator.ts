/**
 * QueryValidator.ts
 *
 * This file checks if a query follows the structure from the spec.
 * It only does validation (syntax + basic meaning), not execution.
 *
 * Notes:
 *  - Checks top level keys (WHERE, OPTIONS)
 *  - Validates WHERE clauses (GT, LT, EQ, IS, AND, OR, NOT)
 *  - Validates OPTIONS (COLUMNS, ORDER)
 *
 * Model help: GPT-5 (scaffold + recursion idea)
 */

import { InsightError } from "../IInsightFacade";
import { NumericComparatorValidator, StringComparatorValidator } from "./validators/ComparatorValidator";
import { TransformationsValidator } from "./validators/TransformationsValidator";

export default class QueryValidator {
	private numericValidator: NumericComparatorValidator;
	private stringValidator: StringComparatorValidator;
	private transformationsValidator: TransformationsValidator;

	constructor() {
		this.numericValidator = new NumericComparatorValidator();
		this.stringValidator = new StringComparatorValidator();
		this.transformationsValidator = new TransformationsValidator();
	}

	public validateQuery(query: unknown): boolean {
		if (typeof query !== "object" || query === null || Array.isArray(query)) {
			throw new InsightError("Query must be an object");
		}

		const keys = Object.keys(query as Record<string, unknown>);
		if (!keys.includes("WHERE") || !keys.includes("OPTIONS")) {
			throw new InsightError("Query must have WHERE and OPTIONS");
		}
		if (keys.length > 3) {
			throw new InsightError("Query has too many top-level keys");
		}

		const where = (query as any).WHERE;
		const options = (query as any).OPTIONS;

		this.validateWhere(where);
		this.validateOptions(options);

		if ("TRANSFORMATIONS" in query) {
			this.validateTransformations((query as any).TRANSFORMATIONS);

			this.validateColumnsWithTransformations(
				options.COLUMNS,
				(query as any).TRANSFORMATIONS
			);
		}

		return true;
	}

	private validateColumnsWithTransformations(columns: string[], trans: any): void {
		const validKeys = new Set<string>();


		for (const key of trans.GROUP) {
			validKeys.add(key);
		}


		for (const rule of trans.APPLY) {
			const applyKey = Object.keys(rule)[0];
			validKeys.add(applyKey);
		}


		for (const col of columns) {
			if (!validKeys.has(col)) {
				throw new InsightError(
					"COLUMNS must only contain keys from GROUP or APPLY when TRANSFORMATIONS is present"
				);
			}
		}
	}

	// --- WHERE ---
	private validateWhere(where: any): void {
		// empty WHERE is ok
		if (Object.keys(where).length === 0) return;

		if (typeof where !== "object" || Array.isArray(where)) {
			throw new InsightError("WHERE must be object");
		}

		const keys = Object.keys(where);
		if (keys.length !== 1) {
			throw new InsightError("WHERE can only have one key");
		}

		const key = keys[0];
		const value = where[key];

		switch (key) {
			case "GT":
			case "LT":
			case "EQ":
				this.validateMComparator(value);
				break;
			case "IS":
				this.validateSComparator(value);
				break;
			case "AND":
			case "OR":
				this.validateLogicComparator(value); // ai generated
				break;
			case "NOT":
				this.validateNotComparator(value); // ai generated
				break;
			default:
				throw new InsightError(`Bad WHERE key: ${key}`);
		}
	}

	private validateMComparator(obj: any): void {
		this.numericValidator.validate(obj);
	}

	private validateSComparator(obj: any): void {
		this.stringValidator.validate(obj);
	}

	private validateLogicComparator(arr: any): void {
		if (!Array.isArray(arr) || arr.length === 0) {
			throw new InsightError("AND/OR need a non-empty array");
		}
		for (const element of arr) {
			this.validateWhere(element); // ai generated (recursion)
		}
	}

	private validateNotComparator(obj: any): void {
		if (typeof obj !== "object" || Array.isArray(obj)) {
			throw new InsightError("NOT must wrap an object");
		}
		this.validateWhere(obj); // ai generated (recursion)
	}

	// --- OPTIONS ---
	private validateOptions(options: any): void {
		if (typeof options !== "object" || options === null || Array.isArray(options)) {
			throw new InsightError("OPTIONS must be object");
		}

		const keys = Object.keys(options);
		if (!keys.includes("COLUMNS")) {
			throw new InsightError("OPTIONS need COLUMNS");
		}

		this.validateColumns(options.COLUMNS);

		if (keys.includes("ORDER")) {
			this.validateOrder(options.ORDER, options.COLUMNS);
		}
	}

	private validateColumns(cols: any): void {
		if (!Array.isArray(cols) || cols.length === 0) {
			throw new InsightError("COLUMNS must be array with values");
		}
		for (const col of cols) {
			if (typeof col !== "string") {
				throw new InsightError("COLUMNS entries must be strings");
			}
		}
	}

	private validateOrder(order: any, cols: string[]): void {
		if (typeof order === "string") {
			if (!cols.includes(order)) {
				throw new InsightError("ORDER must be in COLUMNS");
			}
		} else if (typeof order === "object" && order !== null) {
			const { dir, keys } = order;
			if ((dir !== "UP" && dir !== "DOWN") || !Array.isArray(keys) || keys.length === 0) {
				throw new InsightError("Invalid ORDER object format");
			}
			for (const k of keys) {
				if (typeof k !== "string") {
					throw new InsightError("ORDER keys must be strings");
				}
				if (!cols.includes(k)) {
					throw new InsightError("ORDER key not in COLUMNS");
				}
			}
		} else {
			throw new InsightError("ORDER must be string or object");
		}
	}

	private validateTransformations(t: any): void {
		this.transformationsValidator.validate(t);
	}
}
