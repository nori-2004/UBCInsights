/**
 * TransformationsValidator.ts
 *
 * Validates TRANSFORMATIONS clause (GROUP and APPLY)
 *
 * REFACTORING: Extracted from QueryValidator to follow Single Responsibility Principle
 */

import { InsightError } from "../../IInsightFacade";
import { QueryConstants } from "../QueryConstants";

export class TransformationsValidator {
	public validate(t: any): void {
		this.validateStructure(t);
		this.validateGroup(t.GROUP);
		this.validateApply(t.APPLY);
	}

	private validateStructure(t: any): void {
		if (typeof t !== "object" || t === null || Array.isArray(t)) {
			throw new InsightError("TRANSFORMATIONS must be an object");
		}

		const keys = Object.keys(t);
		if (!keys.includes("GROUP") || !keys.includes("APPLY")) {
			throw new InsightError("TRANSFORMATIONS must have GROUP and APPLY");
		}
	}

	private validateGroup(group: any): void {
		if (!Array.isArray(group) || group.length === 0) {
			throw new InsightError("GROUP must be a non-empty array");
		}

		for (const key of group) {
			if (typeof key !== "string") {
				throw new InsightError("GROUP keys must be strings");
			}

			if (!this.isValidKey(key)) {
				throw new InsightError("Invalid key format in GROUP");
			}
		}
	}


	private validateApply(apply: any): void {
		if (!Array.isArray(apply)) {
			throw new InsightError("APPLY must be an array");
		}

		const applyKeys = new Set<string>();

		for (const rule of apply) {
			this.validateApplyRule(rule, applyKeys);
		}
	}

	private validateApplyRule(rule: any, applyKeys: Set<string>): void {
		if (typeof rule !== "object" || rule === null || Array.isArray(rule)) {
			throw new InsightError("Each APPLY rule must be an object");
		}

		const ruleKeys = Object.keys(rule);
		if (ruleKeys.length !== 1) {
			throw new InsightError("Each APPLY rule must have exactly one key");
		}

		const applyKey = ruleKeys[0];

		if (applyKey.includes("_")) {
			throw new InsightError("APPLY key cannot contain underscore");
		}

		if (applyKeys.has(applyKey)) {
			throw new InsightError("APPLY keys must be unique");
		}
		applyKeys.add(applyKey);

		const body = rule[applyKey];
		this.validateApplyBody(body);
	}


	private validateApplyBody(body: any): void {
		if (typeof body !== "object" || body === null || Array.isArray(body)) {
			throw new InsightError("Invalid APPLY body");
		}

		const ops = Object.keys(body);
		if (ops.length !== 1) {
			throw new InsightError("APPLY body must have exactly one operator");
		}

		const op = ops[0];
		const validOps = ["MAX", "MIN", "AVG", "SUM", "COUNT"];
		if (!validOps.includes(op)) {
			throw new InsightError(`Invalid APPLY token: ${op}`);
		}

		const field = body[op];
		if (typeof field !== "string") {
			throw new InsightError("APPLY field must be a string");
		}

		if (!this.isValidKey(field)) {
			throw new InsightError("Invalid field format in APPLY");
		}

		if (["MAX", "MIN", "AVG", "SUM"].includes(op)) {
			const fieldName = field.split("_")[1];
			if (!QueryConstants.NUMERIC_FIELDS.has(fieldName)) {
				throw new InsightError(
					`${op} can only be applied to numeric fields`
				);
			}
		}
	}

	private isValidKey(key: string): boolean {
		const parts = key.split("_");
		if (parts.length !== 2) return false;

		if (parts[0].length === 0 || parts[1].length === 0) return false;

		return true;
	}
}
