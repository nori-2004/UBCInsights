/**
 * QueryExecutor.ts
 *
 * Handles executing a validated query on a dataset.
 * This file will use recursion for WHERE logic and apply filters, projections, and sorting.
 *
 */

import { InsightResult } from "../IInsightFacade";
import { SectionRow } from "../DataProcessor/DataProcessor";
import FieldMapper from "./FieldMapper";
import ResultSorter from "./ResultSorter";
import { FilterFactory } from "./FilterFactory";
import { AggregationFactory } from "./AggregationFactory";
import { TransformationEngine } from "./TransformationEngine";

export default class QueryExecutor {
	private fieldMapper: FieldMapper;
	private sorter: ResultSorter;
	private filterFactory: FilterFactory;
	private aggregationFactory: AggregationFactory;
	private transformationEngine: TransformationEngine;

	constructor() {
		this.fieldMapper = new FieldMapper();
		this.sorter = new ResultSorter();
		this.filterFactory = new FilterFactory();
		this.aggregationFactory = new AggregationFactory();
		this.transformationEngine = new TransformationEngine(
			this.fieldMapper,
			this.aggregationFactory
		);

	}

	public execute(query: any, dataset: SectionRow[]): InsightResult[] {
		const where = query.WHERE;
		const options = query.OPTIONS;

		const filtered = this.applyWhere(where, dataset);

		let transformed: any[] = filtered;
		if ("TRANSFORMATIONS" in query) {
			transformed = this.transformationEngine.transform(query.TRANSFORMATIONS, filtered);
		}

		const columns = options.COLUMNS;
		let projected = this.applyColumns(transformed, columns);

		if (options.ORDER) {
			projected = this.sorter.sort(projected, options.ORDER);
		}

		return projected;
	}

	// filters dataset based on WHERE
	private applyWhere(where: any, rows: SectionRow[]): SectionRow[] {
		const filter = this.filterFactory.createFilter(where);

		if (filter === null) {
			return rows;
		}

		return filter.filter(rows, this.fieldMapper);
	}

	// keeps only columns listed in COLUMNS
	private applyColumns(rows: SectionRow[], columns: string[]): InsightResult[] {
		return rows.map((row) => {
			const result: any = {};
			for (const col of columns) {
				result[col] = this.fieldMapper.getValue(row as any, col);
			}
			return result;
		});
	}
}
