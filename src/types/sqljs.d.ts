declare module 'sql.js/dist/sql-wasm-inline.js' {
  const initSqlJs: (config?: unknown) => Promise<unknown>;
  export default initSqlJs;
}
