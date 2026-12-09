export type FilterFunction<T> = (items: T[], filterValue: string) => T[];

/**
 * Creates a text search filter that searches in specified fields
 */
export function createTextFilter<T>(searchFields: (keyof T)[]): FilterFunction<T> {
  return (items: T[], searchValue: string) => {
    const lowercaseSearch = searchValue.toLowerCase();
    return items.filter((item) =>
      searchFields.some((field) => {
        const fieldValue = item[field];
        if (typeof fieldValue === 'string') {
          return fieldValue.toLowerCase().includes(lowercaseSearch);
        }
        if (typeof fieldValue === 'number') {
          return fieldValue.toString().includes(lowercaseSearch);
        }
        return false;
      })
    );
  };
}
