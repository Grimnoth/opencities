/** How many rows one page of a long list shows. */
export const EACH = 12;
export const pagesIn = (total: number, each = EACH) => Math.ceil(total / each);
