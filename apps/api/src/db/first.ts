/** The first row of a query, or undefined. */
export const first = async <Row>(rows: PromiseLike<Row[]>): Promise<Row | undefined> => (await rows)[0];

/** For an insert, which always gives back its row. */
export const one = <Row>(rows: Row[]): Row => {
  const [row] = rows;
  if (row === undefined) throw new Error("The insert returned no row");
  return row;
};
