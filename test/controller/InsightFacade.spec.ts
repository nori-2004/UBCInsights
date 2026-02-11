import {
	IInsightFacade,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
	ResultTooLargeError,
} from "../../src/controller/IInsightFacade";
import InsightFacade from "../../src/controller/InsightFacade";
import { clearDisk, getContentFromArchives, loadTestQuery } from "../TestUtil";

import { expect, use } from "chai";
import chaiAsPromised from "chai-as-promised";

use(chaiAsPromised);

export interface ITestQuery {
	title?: string;
	input: unknown;
	errorExpected: boolean;
	expected: any;
}

describe("InsightFacade", function () {
	let facade: IInsightFacade;

	// Declare datasets used in tests. You should add more datasets like this!
	let sections: string;
	let nocourses: string;
	let invalid: string;
	let missing: string;
	let notjson: string;
	let notzip: string;
	let small: string;
	let chemcsmath: string;
	let emptycourses: string;
	let rooms: string;
	let noIndex: string;
	let allInRoot: string;
	let noBuilding: string;

	before(async function () {
		// This block runs once and loads the datasets.
		sections = await getContentFromArchives("pair.zip");
		nocourses = await getContentFromArchives("no_courses.zip");
		invalid = await getContentFromArchives("invalid_section.zip");
		missing = await getContentFromArchives("missing.zip");
		notjson = await getContentFromArchives("notjson.zip");
		notzip = await getContentFromArchives("AANB500");
		small = await getContentFromArchives("small_valid.zip");
		chemcsmath = await getContentFromArchives("chemcsmath.zip");
		emptycourses = await getContentFromArchives("empty_courses.zip");

		// Rooms
		rooms = await getContentFromArchives("small_rooms.zip");
		noIndex = await getContentFromArchives("noIndex.zip");
		allInRoot = await getContentFromArchives("allInRoot.zip");
		noBuilding = await getContentFromArchives("noBuilding.zip");

		// Just in case there is anything hanging around from a previous run of the test suite
		await clearDisk();
	});

	describe("AddDataset", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should reject with  an empty dataset id", async function () {
			try {
				await facade.addDataset("", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject with an whitespace id", async function () {
			try {
				await facade.addDataset(" ", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should accept dataset with a valid id", async function () {
			const result = await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
			return expect(result).to.have.members(["ubc"]);
		});

		it("should reject duplicate id", async function () {
			await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
			try {
				await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject with no courses/ folder", async function () {
			try {
				await facade.addDataset("ubc", nocourses, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject with missing results key", async function () {
			try {
				await facade.addDataset("ubc", invalid, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject with missing query keys", async function () {
			try {
				await facade.addDataset("ubc", missing, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject with no json files", async function () {
			try {
				await facade.addDataset("ubc", notjson, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject with not zip file", async function () {
			try {
				await facade.addDataset("ubc", notzip, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject with not zip file (rooms)", async function () {
			try {
				await facade.addDataset("ubc", notzip, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject with nothing inside courses", async function () {
			try {
				await facade.addDataset("ubc", emptycourses, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should insert valid rooms", async function () {
			const result = await facade.addDataset("ubc", rooms, InsightDatasetKind.Rooms);
			expect(result).to.have.length(1);
			expect(result[0]).to.be.equal("ubc");
		});

		it("should reject with no index file", async function () {
			try {
				await facade.addDataset("ubc", noIndex, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject all in root", async function () {
			try {
				await facade.addDataset("ubc", allInRoot, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject with no building", async function () {
			try {
				await facade.addDataset("ubc", noBuilding, InsightDatasetKind.Rooms);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});
	});

	describe("removeDataset", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should reject removal with invalid id", async function () {
			await facade.addDataset("ubc", small, InsightDatasetKind.Sections);
			await facade.addDataset("other", small, InsightDatasetKind.Sections);

			try {
				await facade.removeDataset("");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject removal with invalid id whitespace", async function () {
			await facade.addDataset("ubc", small, InsightDatasetKind.Sections);
			await facade.addDataset("other", small, InsightDatasetKind.Sections);

			try {
				await facade.removeDataset(" ");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject removal with invalid id underscore", async function () {
			await facade.addDataset("ubc", small, InsightDatasetKind.Sections);
			await facade.addDataset("other", small, InsightDatasetKind.Sections);

			try {
				await facade.removeDataset("other_ubc");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject removal of non existent dataset", async function () {
			await facade.addDataset("ubc", small, InsightDatasetKind.Sections);
			await facade.addDataset("other", small, InsightDatasetKind.Sections);

			try {
				await facade.removeDataset("tiny");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(NotFoundError);
			}
		});

		it("should reject double removal with notfound", async function () {
			await facade.addDataset("ubc", small, InsightDatasetKind.Sections);
			await facade.addDataset("other", small, InsightDatasetKind.Sections);
			await facade.removeDataset("ubc");
			try {
				await facade.removeDataset("ubc");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(NotFoundError);
			}
		});

		it("should correctly remove", async function () {
			await facade.addDataset("ubc", small, InsightDatasetKind.Sections);
			await facade.addDataset("other", small, InsightDatasetKind.Sections);
			await facade.addDataset("rooms", rooms, InsightDatasetKind.Rooms);
			const removed = await facade.removeDataset("ubc");
			expect(removed).to.equal("ubc");
			const removed2 = await facade.removeDataset("rooms");
			expect(removed2).to.equal("rooms");
			const result = await facade.addDataset("tiny", small, InsightDatasetKind.Sections);
			expect(result).to.have.members(["tiny", "other"]);
		});
	});

	describe("listDatasets", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should return empty array when no datasets added", async function () {
			const list = await facade.listDatasets();
			expect(list).to.be.an("array").that.is.empty;
		});

		it("should correctly display one dataset", async function () {
			await facade.addDataset("tiny", small, InsightDatasetKind.Sections);
			const list = await facade.listDatasets();
			expect(list).to.have.length(1);
			// AI generated block
			expect(list[0]).to.deep.include({
				id: "tiny",
				kind: InsightDatasetKind.Sections,
				numRows: 2,
			});
			// AI generated block ended
		});

		it("should display correcly after removal", async function () {
			await facade.addDataset("tiny", small, InsightDatasetKind.Sections);
			await facade.addDataset("tiny2", small, InsightDatasetKind.Sections);
			const list = await facade.listDatasets();
			expect(list).to.have.length(2);
			await facade.removeDataset("tiny2");
			const listAfter = await facade.listDatasets();
			expect(listAfter).to.have.length(1);
			expect(listAfter[0]).to.deep.include({
				id: "tiny",
				kind: InsightDatasetKind.Sections,
				numRows: 2,
			});
		});
	});

	describe("PerformQuery", function () {
		/**
		 * Loads the TestQuery specified in the test name and asserts the behaviour of performQuery.
		 *
		 * Note: the 'this' parameter is automatically set by Mocha and contains information about the test.
		 */
		async function checkQuery(this: Mocha.Context): Promise<void> {
			if (!this.test) {
				throw new Error(
					"Invalid call to checkQuery." +
						"Usage: 'checkQuery' must be passed as the second parameter of Mocha's it(..) function." +
						"Do not invoke the function directly."
				);
			}
			// Destructuring assignment to reduce property accesses
			const { input, expected, errorExpected } = await loadTestQuery(this.test.title);
			let result: InsightResult[] = []; // dummy value before being reassigned
			try {
				result = await facade.performQuery(input);
			} catch (err) {
				if (!errorExpected) {
					expect.fail(`performQuery threw unexpected error: ${err}`);
				}
				let expectedName: string | undefined;

				if (typeof expected === "string") {
					expectedName = expected;
				} else {
					expectedName = undefined;
				}

				const e: any = err;
				if (expectedName === "ResultTooLargeError") {
					expect(e).to.be.instanceOf(ResultTooLargeError);
				} else if (expectedName === "InsightError") {
					expect(e).to.be.instanceOf(InsightError);
				} else {
					expect.fail(`Unknown expected error name: ${expectedName}`);
				}
				return;
			}

			if (errorExpected) {
				expect.fail(`performQuery resolved when it should have rejected with ${expected}`);
			}
			// AI generated block
			if (!Array.isArray(expected)) {
				expect.fail("Invalid test: expected must be an array when errorExpected=false");
			}

			expect(result).to.have.deep.members(expected as any[]);
			expect(result).to.have.lengthOf(expected.length);
			// return expect.fail("Write your assertion(s) here.");
			// AI generated block ended
		}

		before(async function () {
			facade = new InsightFacade();

			// Add the datasets to InsightFacade once.
			// Will *fail* if there is a problem reading ANY dataset.
			const loadDatasetPromises: Promise<string[]>[] = [
				facade.addDataset("sections", chemcsmath, InsightDatasetKind.Sections),
			];

			try {
				await Promise.all(loadDatasetPromises);
			} catch (err) {
				throw new Error(`In PerformQuery Before hook, dataset(s) failed to be added. \n${err}`);
			}
		});

		after(async function () {
			await clearDisk();
		});

		// Examples demonstrating how to test performQuery using the JSON Test Queries.
		// The relative path to the query file must be given in square brackets.
		// AI used within json files
		// valid
		it("[valid/avg_97.json] avg > 97", checkQuery);
		// it("[valid/avgGt95OrChem.json] avg>95 OR dept=chem", checkQuery);
		it("[valid/avgLt60.json] avg < 60", checkQuery);
		it("[valid/cpsc_valid.json] cpsc sample query", checkQuery);
		it("[valid/depwithps.json] dept contains 'ps'", checkQuery);
		it("[valid/emptyMathGt100.json] math & avg > 100 (empty result)", checkQuery);
		it("[valid/endswithpsc.json] dept ends with 'psc'", checkQuery);
		it("[valid/excludeChemWithAvgGt80.json] NOT(chem ∧ avg>80)", checkQuery);
		it("[valid/notCpsc.json] NOT dept=cpsc", checkQuery);
		it("[valid/numerical.json] numeric filter with dept prefix", checkQuery);
		it("[valid/simple.json] simple query", checkQuery);
		it("[valid/startswithc.json] dept starts with 'c'", checkQuery);
		it("[valid/year2015.json] year == 2015", checkQuery);
		it("[valid/validOr.json] valid or", checkQuery);

		// invalid
		it("[invalid/wildcard-middle.json] IS with 'c*sc' is invalid", checkQuery);
		it("[invalid/invalid.json] Query missing WHERE", checkQuery);
		it("[invalid/toobig.json] result too big", checkQuery);
		it("[invalid/numberastrix.json] number is astrix should fail", checkQuery);
		it("[invalid/andEmpty.json] and empty should fail", checkQuery);
		it("[invalid/gtMultipleKeys.json] GT with multiple mkeys", checkQuery);
		it("[invalid/gtValueIsString.json] GT value is a string", checkQuery);
		// it("[invalid/isNumericOnField.json] IS used on numeric field", checkQuery);
		it("[invalid/ltOnStringField.json] LT used on string field", checkQuery);
		it("[invalid/multipleTypesAtOnce.json] multiple filter types at same level", checkQuery);
		it("[invalid/notArray.json] NOT with array payload", checkQuery);
		it("[invalid/whereMissing.json] missing WHERE", checkQuery);
		it("[invalid/orderNotInColumns.json] ORDER not in COLUMNS", checkQuery);
		it("[invalid/orEmpty.json] OR empty list", checkQuery);
		it("[invalid/non-ObjectQuery.json] non object query", checkQuery);
		it("[invalid/mixedIds.json] non object query", checkQuery);
		it("[invalid/unsupportedWhere.json] invalid where", checkQuery);
		it("[invalid/threestars.json] invalid use of stars (more than 2)", checkQuery);
		it("[invalid/2KeysOnIS.json] more than 1 key on IS", checkQuery);
		it("[invalid/optionsMissingColumns.json] options missing columns", checkQuery);
		it("[invalid/invalidKeyInColumns.json] numeric key in columns", checkQuery);
	});

	describe("Manual Transformations", function () {
		let facade: InsightFacade;

		before(async function () {
			facade = new InsightFacade();
			const sections = await getContentFromArchives("small_valid.zip");
			await facade.addDataset("sections", sections, InsightDatasetKind.Sections);
		});

		it("should group by dept and sort by avg descending", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgPerDept"],
					ORDER: { dir: "DOWN", keys: ["avgPerDept", "sections_dept"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgPerDept: { AVG: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			if (result.length > 1) {
				expect(Number(result[0].avgPerDept)).to.be.gte(Number(result[result.length - 1].avgPerDept));
			}
		});

		it("should group by dept and count unique instructors", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "uniqueInstructors"],
					ORDER: "sections_dept",
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ uniqueInstructors: { COUNT: "sections_instructor" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
		});

		it("should sum all passing students per department", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "totalPass"],
					ORDER: { dir: "DOWN", keys: ["totalPass"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ totalPass: { SUM: "sections_pass" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
		});

		it("should calculate average section score rounded to two decimals", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgScore"],
					ORDER: { dir: "UP", keys: ["avgScore"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgScore: { AVG: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.avgScore).to.be.a("number");
				expect(r.avgScore.toString()).to.match(/^\d+(\.\d{1,2})?$/);
			}
		});

		it("should group by dept and return max avg per dept", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "maxAvg"],
					ORDER: { dir: "DOWN", keys: ["maxAvg"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ maxAvg: { MAX: "sections_avg" } }],
				},
			};

			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) expect(r.maxAvg).to.be.a("number");
			if (result.length > 1) expect(Number(result[0].maxAvg)).to.be.gte(Number(result[result.length - 1].maxAvg));
		});

		it("should group by dept and calculate average pass rate rounded to two decimals", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgPass"],
					ORDER: { dir: "UP", keys: ["avgPass"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgPass: { AVG: "sections_pass" } }],
				},
			};

			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.avgPass).to.be.a("number");
				expect(r.avgPass.toString()).to.match(/^\d+(\.\d{1,2})?$/);
			}
			if (result.length > 1) expect(Number(result[0].avgPass)).to.be.lte(Number(result[result.length - 1].avgPass));
		});

		it("should count unique instructors per dept", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "uniqueInstructors"],
					ORDER: "sections_dept",
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ uniqueInstructors: { COUNT: "sections_instructor" } }],
				},
			};

			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) expect(r.uniqueInstructors).to.be.a("number");
		});

		it("should sort by avg descending, then dept ascending when tied", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgPerDept"],
					ORDER: { dir: "DOWN", keys: ["avgPerDept", "sections_dept"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgPerDept: { AVG: "sections_avg" } }],
				},
			};

			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			if (result.length > 1)
				expect(Number(result[0].avgPerDept)).to.be.gte(Number(result[result.length - 1].avgPerDept));
		});

		it("should compute MAX correctly for numeric fields", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "maxAvg"],
					ORDER: { dir: "DOWN", keys: ["maxAvg"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ maxAvg: { MAX: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) expect(r.maxAvg).to.be.a("number");
		});

		it("should correctly calculate AVG with mixed numeric strings", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgScore"],
					ORDER: { dir: "DOWN", keys: ["avgScore"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgScore: { AVG: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.avgScore).to.be.a("number");
				expect(r.avgScore.toString()).to.match(/^\d+(\.\d{1,2})?$/);
			}
		});

		it("should throw InsightError if ORDER keys array is empty", async function () {
			const badQuery = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgScore"],
					ORDER: { dir: "UP", keys: [] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgScore: { AVG: "sections_avg" } }],
				},
			};
			try {
				await facade.performQuery(badQuery);
				expect.fail("Expected InsightError but got success");
			} catch (err: any) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should sort by multiple keys in correct direction", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgScore"],
					ORDER: { dir: "UP", keys: ["avgScore", "sections_dept"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgScore: { AVG: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
		});

		it("should count unique instructors correctly", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "numInstructors"],
					ORDER: "sections_dept",
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ numInstructors: { COUNT: "sections_instructor" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) expect(r.numInstructors).to.be.a("number");
		});

		it("should calculate AVG with exactly 2 decimal places", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgScore"],
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgScore: { AVG: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.avgScore).to.be.a("number");
				// Check it has at most 2 decimal places
				const str = r.avgScore.toString();
				if (str.includes(".")) {
					const decimals = str.split(".")[1];
					expect(decimals.length).to.be.lte(2);
				}
			}
		});

		// Test SUM rounds to exactly 2 decimals
		it("should calculate SUM with exactly 2 decimal places", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "totalPass"],
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ totalPass: { SUM: "sections_pass" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.totalPass).to.be.a("number");
				const str = r.totalPass.toString();
				if (str.includes(".")) {
					const decimals = str.split(".")[1];
					expect(decimals.length).to.be.lte(2);
				}
			}
		});

		// Test MAX on numeric field
		it("should find MAX avg per department", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "maxAvg"],
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ maxAvg: { MAX: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.maxAvg).to.be.a("number");
			}
		});

		// Test MIN on numeric field
		it("should find MIN avg per department", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "minAvg"],
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ minAvg: { MIN: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.minAvg).to.be.a("number");
			}
		});

		// Test COUNT on string field
		it("should COUNT unique instructors per department", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "numInstructors"],
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ numInstructors: { COUNT: "sections_instructor" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.numInstructors).to.be.a("number");
				expect(r.numInstructors).to.be.gte(0);
			}
		});

		// Test sorting with multiple keys UP
		// Test sorting with multiple keys UP
		it("should sort by multiple keys in UP direction", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgScore"],
					ORDER: { dir: "UP", keys: ["avgScore", "sections_dept"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgScore: { AVG: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			// Verify ascending order
			if (result.length > 1) {
				for (let i = 0; i < result.length - 1; i++) {
					const curr = Number(result[i].avgScore);
					const next = Number(result[i + 1].avgScore);
					expect(curr).to.be.lte(next);
				}
			}
		});

		// Test sorting with multiple keys DOWN
		it("should sort by multiple keys in DOWN direction", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "totalPass"],
					ORDER: { dir: "DOWN", keys: ["totalPass", "sections_dept"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ totalPass: { SUM: "sections_pass" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			// Verify descending order
			if (result.length > 1) {
				for (let i = 0; i < result.length - 1; i++) {
					const curr = Number(result[i].totalPass);
					const next = Number(result[i + 1].totalPass);
					expect(curr).to.be.gte(next);
				}
			}
		});

		// Test multiple APPLY rules at once
		it("should handle multiple APPLY rules", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgScore", "maxScore", "minScore", "totalPass", "numSections"],
					ORDER: { dir: "DOWN", keys: ["avgScore"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [
						{ avgScore: { AVG: "sections_avg" } },
						{ maxScore: { MAX: "sections_avg" } },
						{ minScore: { MIN: "sections_avg" } },
						{ totalPass: { SUM: "sections_pass" } },
						{ numSections: { COUNT: "sections_uuid" } },
					],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.avgScore).to.be.a("number");
				expect(r.maxScore).to.be.a("number");
				expect(r.minScore).to.be.a("number");
				expect(r.totalPass).to.be.a("number");
				expect(r.numSections).to.be.a("number");
				// Logical check: max >= avg >= min (convert to number explicitly)
				expect(Number(r.maxScore)).to.be.gte(Number(r.avgScore));
				expect(Number(r.avgScore)).to.be.gte(Number(r.minScore));
			}
		});

		// Test GROUP by multiple keys
		it("should group by multiple keys", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_id", "avgScore"],
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept", "sections_id"],
					APPLY: [{ avgScore: { AVG: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			// Check all results have both group keys
			for (const r of result) {
				expect(r).to.have.property("sections_dept");
				expect(r).to.have.property("sections_id");
				expect(r).to.have.property("avgScore");
			}
		});

		// Test empty ORDER keys should throw error
		it("should reject query with empty ORDER keys array", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgScore"],
					ORDER: { dir: "UP", keys: [] }, // Empty array!
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgScore: { AVG: "sections_avg" } }],
				},
			};
			try {
				await facade.performQuery(query);
				expect.fail("Should have thrown InsightError");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Test WHERE filter with TRANSFORMATIONS
		it("should apply WHERE filter before TRANSFORMATIONS", async function () {
			const query = {
				WHERE: { GT: { sections_avg: 90 } },
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgHighScores"],
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgHighScores: { AVG: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array");
			// All averages should be > 90 since we filtered first
			for (const r of result) {
				expect(r.avgHighScores).to.be.gt(90);
			}
		});

		// Test TRANSFORMATIONS with simple string ORDER
		it("should handle simple string ORDER with TRANSFORMATIONS", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "avgScore"],
					ORDER: "sections_dept", // Simple string order
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ avgScore: { AVG: "sections_avg" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			// Verify alphabetical order by dept
			if (result.length > 1) {
				for (let i = 0; i < result.length - 1; i++) {
					const curr = String(result[i].sections_dept);
					const next = String(result[i + 1].sections_dept);
					expect(curr.localeCompare(next)).to.be.lte(0);
				}
			}
		});
		// Test COUNT counts unique values only
		it("should COUNT only unique values", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "uniqueYears"],
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [{ uniqueYears: { COUNT: "sections_year" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.uniqueYears).to.be.a("number");
				expect(r.uniqueYears).to.be.gte(1);
			}
		});
	});

	describe("Room Queries", function () {
		let facade: InsightFacade;

		before(async function () {
			facade = new InsightFacade();
			const rooms = await getContentFromArchives("small_rooms.zip");
			await facade.addDataset("rooms", rooms, InsightDatasetKind.Rooms);
		});

		after(async function () {
			await clearDisk();
		});

		it("should query rooms by seats greater than value", async function () {
			const query = {
				WHERE: { GT: { rooms_seats: 50 } },
				OPTIONS: {
					COLUMNS: ["rooms_shortname", "rooms_number", "rooms_seats"],
					ORDER: "rooms_seats",
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array");
			for (const r of result) {
				expect(r.rooms_seats).to.be.gt(50);
			}
		});

		it("should query rooms by building name", async function () {
			const query = {
				WHERE: { IS: { rooms_shortname: "DMP" } },
				OPTIONS: {
					COLUMNS: ["rooms_shortname", "rooms_number", "rooms_seats"],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array");
			for (const r of result) {
				expect(r.rooms_shortname).to.equal("DMP");
			}
		});

		it("should query rooms with wildcard", async function () {
			const query = {
				WHERE: { IS: { rooms_furniture: "*Tables*" } },
				OPTIONS: {
					COLUMNS: ["rooms_fullname", "rooms_furniture", "rooms_seats"],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array");
			for (const r of result) {
				expect(r.rooms_furniture).to.include("Tables");
			}
		});

		it("should filter by lat/lon", async function () {
			const query = {
				WHERE: {
					AND: [{ GT: { rooms_lat: 49.26 } }, { LT: { rooms_lat: 49.27 } }],
				},
				OPTIONS: {
					COLUMNS: ["rooms_shortname", "rooms_lat", "rooms_lon"],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array");
			for (const r of result) {
				expect(r.rooms_lat).to.be.gt(49.26);
				expect(r.rooms_lat).to.be.lt(49.27);
			}
		});

		it("should handle rooms TRANSFORMATIONS - avg seats per building", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["rooms_shortname", "avgSeats"],
					ORDER: { dir: "DOWN", keys: ["avgSeats"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["rooms_shortname"],
					APPLY: [{ avgSeats: { AVG: "rooms_seats" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.avgSeats).to.be.a("number");
			}
		});

		it("should handle rooms TRANSFORMATIONS - max seats per building", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["rooms_shortname", "maxSeats"],
				},
				TRANSFORMATIONS: {
					GROUP: ["rooms_shortname"],
					APPLY: [{ maxSeats: { MAX: "rooms_seats" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.maxSeats).to.be.a("number");
			}
		});

		it("should count rooms per building", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["rooms_shortname", "numRooms"],
					ORDER: { dir: "DOWN", keys: ["numRooms"] },
				},
				TRANSFORMATIONS: {
					GROUP: ["rooms_shortname"],
					APPLY: [{ numRooms: { COUNT: "rooms_number" } }],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			for (const r of result) {
				expect(r.numRooms).to.be.a("number");
				expect(r.numRooms).to.be.gte(1);
			}
		});

		it("should query all room fields", async function () {
			const query = {
				WHERE: {},
				OPTIONS: {
					COLUMNS: [
						"rooms_fullname",
						"rooms_shortname",
						"rooms_number",
						"rooms_name",
						"rooms_address",
						"rooms_lat",
						"rooms_lon",
						"rooms_seats",
						"rooms_type",
						"rooms_furniture",
						"rooms_href",
					],
				},
			};
			const result = await facade.performQuery(query);
			expect(result).to.be.an("array").that.is.not.empty;
			// Verify all fields are present
			const first = result[0];
			expect(first).to.have.property("rooms_fullname");
			expect(first).to.have.property("rooms_shortname");
			expect(first).to.have.property("rooms_number");
			expect(first).to.have.property("rooms_name");
			expect(first).to.have.property("rooms_address");
			expect(first).to.have.property("rooms_lat");
			expect(first).to.have.property("rooms_lon");
			expect(first).to.have.property("rooms_seats");
			expect(first).to.have.property("rooms_type");
			expect(first).to.have.property("rooms_furniture");
			expect(first).to.have.property("rooms_href");
		});
	});
});
