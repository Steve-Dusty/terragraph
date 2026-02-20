import neo4j, { type Driver, type Record as Neo4jRecord } from 'neo4j-driver';

let driver: Driver | null = null;

export function getDriver(): Driver {
  if (driver) return driver;

  const uri = process.env.NEO4J_URI;
  const user = process.env.NEO4J_USERNAME;
  const password = process.env.NEO4J_PASSWORD;

  if (!uri || !user || !password) {
    throw new Error('Missing NEO4J_URI, NEO4J_USERNAME, or NEO4J_PASSWORD env vars');
  }

  driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  return driver;
}

export async function runCypher<T = Record<string, unknown>>(
  query: string,
  params: Record<string, unknown> = {},
): Promise<T[]> {
  const session = getDriver().session();
  try {
    const result = await session.run(query, params);
    return result.records.map((r: Neo4jRecord) => {
      const obj: Record<string, unknown> = {};
      r.keys.forEach((key) => {
        const val = r.get(key);
        // Convert Neo4j integers to JS numbers
        obj[key as string] = neo4j.isInt(val) ? val.toNumber() : val;
      });
      return obj as T;
    });
  } finally {
    await session.close();
  }
}
