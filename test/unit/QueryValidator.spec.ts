import { expect } from "chai";
import QueryValidator from "../../src/controller/query/QueryValidator";

describe("QueryValidator", () => {
	const validator = new QueryValidator();

	it("should pass for a valid simple query", () => {
		const query = {
			WHERE: { GT: { sections_avg: 90 } },
			OPTIONS: { COLUMNS: ["sections_avg"], ORDER: "sections_avg" },
		};
		expect(validator.validateQuery(query)).to.be.true;
	});

	it("should pass for empty WHERE", () => {
		const query = {
			WHERE: {},
			OPTIONS: { COLUMNS: ["sections_avg"] },
		};
		expect(validator.validateQuery(query)).to.be.true;
	});

	it("should throw if missing OPTIONS", () => {
		const badQuery = { WHERE: {} };
		expect(() => validator.validateQuery(badQuery)).to.throw();
	});

	it("should throw if ORDER not in COLUMNS", () => {
		const badQuery = {
			WHERE: { LT: { sections_avg: 50 } },
			OPTIONS: { COLUMNS: ["sections_avg"], ORDER: "sections_dept" },
		};
		expect(() => validator.validateQuery(badQuery)).to.throw();
	});
});
