export function search(items, query) {
  return items.filter((name) => name.includes(query));
}
