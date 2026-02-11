/**
 * FieldMapper.ts
 *
 * Handles mapping between query field names (e.g., "sections_avg")
 * and internal dataset field names (e.g., "Avg")
 *
 * REFACTORING: Extracted from QueryExecutor to follow Single Responsibility Principle
 */

export default class FieldMapper {
	// Field mapping for sections dataset
	private static readonly SECTION_FIELD_MAP: Record<string, string> = {
		dept: "Subject",
		id: "Course",
		instructor: "Professor",
		title: "Title",
		uuid: "id",
		avg: "Avg",
		pass: "Pass",
		fail: "Fail",
		audit: "Audit",
		year: "Year",
	};

	// Field mapping for rooms dataset
	private static readonly ROOM_FIELD_MAP: Record<string, string> = {
		fullname: "fullname",
		shortname: "shortname",
		number: "number",
		name: "name",
		address: "address",
		type: "type",
		furniture: "furniture",
		href: "href",
		lat: "lat",
		lon: "lon",
		seats: "seats",
	};

	/**
	 * Resolves "sections_avg" -> "avg" or "rooms_seats" -> "seats"
	 */
	public resolveField(key: string): string {
		const i = key.indexOf("_");
		return i >= 0 ? key.slice(i + 1) : key;
	}

	/**
	 * Gets the value from a row using the query key
	 */
	public getValue(row: any, queryKey: string): any {
		const resolved = this.resolveField(queryKey);

		const mapped = FieldMapper.SECTION_FIELD_MAP[resolved]
			?? FieldMapper.ROOM_FIELD_MAP[resolved]
			?? resolved;

		if (row != null && Object.prototype.hasOwnProperty.call(row, mapped)) {
			return row[mapped];
		}
		if (row != null && Object.prototype.hasOwnProperty.call(row, resolved)) {
			return row[resolved];
		}
		if (row != null && Object.prototype.hasOwnProperty.call(row, queryKey)) {
			return row[queryKey];
		}
		return undefined;
	}
}
